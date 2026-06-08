// db/database.js - SQLite (Android) / IndexedDB fallback (Web)
// Uses @capacitor-community/sqlite on Android

import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

// ─── Web fallback: IndexedDB wrapper ───────────────────────────────────────
class IndexedDBStorage {
  constructor() {
    this.db = null;
    this.dbName = 'fitpulse_db';
    this.version = 1;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, this.version);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        const stores = [
          { name: 'steps', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: true }] },
          { name: 'calories', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'meal_type', keyPath: 'meal_type', unique: false }] },
          { name: 'sleep', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: true }] },
          { name: 'water', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: false }] },
          { name: 'vitals', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'type', keyPath: 'type', unique: false }] },
          { name: 'workouts', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: false }] },
          { name: 'mood', keyPath: 'id', indices: [{ name: 'date', keyPath: 'date', unique: true }] },
          { name: 'goals', keyPath: 'id', indices: [{ name: 'type', keyPath: 'type', unique: true }] },
        ];
        stores.forEach(({ name, keyPath, indices }) => {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath, autoIncrement: true });
            indices?.forEach(idx => store.createIndex(idx.name, idx.keyPath, { unique: idx.unique }));
          }
        });
      };
      req.onsuccess = (e) => { this.db = e.target.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  }

  async getAll(store, index, value) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, 'readonly');
      const s = tx.objectStore(store);
      let req;
      if (index && value) {
        const idx = s.index(index);
        req = idx.getAll(value);
      } else {
        req = s.getAll();
      }
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getRange(store, index, lower, upper) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, 'readonly');
      const s = tx.objectStore(store);
      const idx = s.index(index);
      const range = IDBKeyRange.bound(lower, upper);
      const req = idx.getAll(range);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async put(store, data) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, 'readwrite');
      const s = tx.objectStore(store);
      const item = { ...data, updated_at: new Date().toISOString() };
      if (!item.created_at) item.created_at = item.updated_at;
      const req = s.put(item);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(store, id) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, 'readwrite');
      const s = tx.objectStore(store);
      const req = s.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async getByIndex(store, index, value) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, 'readonly');
      const s = tx.objectStore(store);
      const idx = s.index(index);
      const req = idx.get(value);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
}

// ─── SQLite wrapper (Android) ──────────────────────────────────────────────
class SQLiteStorage {
  constructor() {
    this.sqlite = null;
    this.db = null;
  }

  async init() {
    const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
    this.db = await this.sqlite.createConnection('fitpulse', false, 'no-encryption', 1, false);
    await this.db.open();
    await this._createTables();
  }

  async _createTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS steps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        count INTEGER DEFAULT 0,
        goal INTEGER DEFAULT 10000,
        distance_km REAL DEFAULT 0,
        calories_burned INTEGER DEFAULT 0,
        active_minutes INTEGER DEFAULT 0,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS calories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        meal_type TEXT NOT NULL,
        food_name TEXT NOT NULL,
        calories INTEGER NOT NULL,
        protein_g REAL DEFAULT 0,
        carbs_g REAL DEFAULT 0,
        fat_g REAL DEFAULT 0,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS sleep (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        bedtime TEXT,
        wake_time TEXT,
        duration_hours REAL DEFAULT 0,
        quality INTEGER DEFAULT 3,
        deep_sleep_pct INTEGER DEFAULT 20,
        rem_sleep_pct INTEGER DEFAULT 25,
        notes TEXT,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS water (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        amount_ml INTEGER NOT NULL,
        time TEXT,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS vitals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        type TEXT NOT NULL,
        value1 REAL,
        value2 REAL,
        unit TEXT,
        notes TEXT,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        type TEXT NOT NULL,
        duration_minutes INTEGER DEFAULT 0,
        calories_burned INTEGER DEFAULT 0,
        intensity TEXT DEFAULT 'moderate',
        notes TEXT,
        exercises TEXT,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS mood (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        score INTEGER NOT NULL,
        energy INTEGER DEFAULT 3,
        stress INTEGER DEFAULT 3,
        tags TEXT,
        notes TEXT,
        created_at TEXT, updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS goals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT UNIQUE NOT NULL,
        value REAL NOT NULL,
        unit TEXT,
        created_at TEXT, updated_at TEXT
      )`,
    ];
    for (const q of queries) {
      await this.db.execute(q);
    }
  }

  async getAll(table, where = '', params = []) {
    const sql = `SELECT * FROM ${table}${where ? ' WHERE ' + where : ''} ORDER BY id DESC`;
    const result = await this.db.query(sql, params);
    return result.values || [];
  }

  async getRange(table, dateCol, lower, upper) {
    const sql = `SELECT * FROM ${table} WHERE ${dateCol} BETWEEN ? AND ? ORDER BY ${dateCol} DESC`;
    const result = await this.db.query(sql, [lower, upper]);
    return result.values || [];
  }

  async put(table, data) {
    const now = new Date().toISOString();
    data.updated_at = now;
    if (!data.created_at) data.created_at = now;

    if (data.id) {
      const keys = Object.keys(data).filter(k => k !== 'id');
      const sets = keys.map(k => `${k} = ?`).join(', ');
      const vals = [...keys.map(k => data[k]), data.id];
      await this.db.run(`UPDATE ${table} SET ${sets} WHERE id = ?`, vals);
      return data.id;
    } else {
      const keys = Object.keys(data);
      const cols = keys.join(', ');
      const placeholders = keys.map(() => '?').join(', ');
      const vals = keys.map(k => data[k]);
      const result = await this.db.run(`INSERT INTO ${table} (${cols}) VALUES (${placeholders})`, vals);
      return result.changes?.lastId;
    }
  }

  async delete(table, id) {
    await this.db.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
  }

  async getByIndex(table, col, value) {
    const result = await this.db.query(`SELECT * FROM ${table} WHERE ${col} = ? LIMIT 1`, [value]);
    return result.values?.[0] || null;
  }
}

// ─── Unified DB API ────────────────────────────────────────────────────────
let storage = null;

export async function initDB() {
  if (storage) return;
  if (isNative) {
    storage = new SQLiteStorage();
  } else {
    storage = new IndexedDBStorage();
  }
  await storage.init();
  await seedDefaultGoals();
}

async function seedDefaultGoals() {
  const defaults = [
    { type: 'steps', value: 10000, unit: 'steps' },
    { type: 'calories_in', value: 2000, unit: 'kcal' },
    { type: 'water', value: 2500, unit: 'ml' },
    { type: 'sleep', value: 8, unit: 'hours' },
    { type: 'weight', value: 70, unit: 'kg' },
  ];
  for (const g of defaults) {
    const existing = isNative
      ? await storage.getByIndex('goals', 'type', g.type)
      : await storage.getByIndex('goals', 'type', g.type);
    if (!existing) await storage.put('goals', g);
  }
}

// ─── Steps ─────────────────────────────────────────────────────────────────
export const stepsDB = {
  async getToday() {
    const date = today();
    return isNative
      ? await storage.getByIndex('steps', 'date', date)
      : await storage.getByIndex('steps', 'date', date);
  },
  async save(data) {
    const existing = await this.getToday();
    return storage.put('steps', { ...(existing || {}), ...data, date: today() });
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('steps', 'date', start, end);
  },
  async getLast30Days() {
    const { start, end } = lastNDays(30);
    return storage.getRange('steps', 'date', start, end);
  },
};

// ─── Calories ──────────────────────────────────────────────────────────────
export const caloriesDB = {
  async getForDate(date = today()) {
    return isNative
      ? await storage.getAll('calories', 'date = ?', [date])
      : await storage.getAll('calories', 'date', date);
  },
  async add(data) {
    return storage.put('calories', { ...data, date: data.date || today() });
  },
  async delete(id) {
    return storage.delete('calories', id);
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('calories', 'date', start, end);
  },
};

// ─── Sleep ─────────────────────────────────────────────────────────────────
export const sleepDB = {
  async getToday() {
    const date = today();
    return isNative
      ? await storage.getByIndex('sleep', 'date', date)
      : await storage.getByIndex('sleep', 'date', date);
  },
  async save(data) {
    const existing = await this.getToday();
    return storage.put('sleep', { ...(existing || {}), ...data, date: data.date || today() });
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('sleep', 'date', start, end);
  },
  async getLast30Days() {
    const { start, end } = lastNDays(30);
    return storage.getRange('sleep', 'date', start, end);
  },
};

// ─── Water ─────────────────────────────────────────────────────────────────
export const waterDB = {
  async getToday() {
    return isNative
      ? await storage.getAll('water', 'date = ?', [today()])
      : await storage.getAll('water', 'date', today());
  },
  async add(amount_ml) {
    return storage.put('water', { date: today(), amount_ml, time: new Date().toISOString() });
  },
  async delete(id) {
    return storage.delete('water', id);
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('water', 'date', start, end);
  },
};

// ─── Vitals ────────────────────────────────────────────────────────────────
export const vitalsDB = {
  async getRecent(type, limit = 10) {
    const all = isNative
      ? await storage.getAll('vitals', 'type = ?', [type])
      : await storage.getAll('vitals', 'type', type);
    return all.slice(0, limit);
  },
  async add(data) {
    return storage.put('vitals', { ...data, date: data.date || today() });
  },
  async delete(id) {
    return storage.delete('vitals', id);
  },
  async getLast30Days(type) {
    const { start, end } = lastNDays(30);
    const all = await storage.getRange('vitals', 'date', start, end);
    return all.filter(v => v.type === type);
  },
};

// ─── Workouts ──────────────────────────────────────────────────────────────
export const workoutsDB = {
  async getAll() {
    return isNative
      ? await storage.getAll('workouts')
      : await storage.getAll('workouts');
  },
  async getForDate(date = today()) {
    return isNative
      ? await storage.getAll('workouts', 'date = ?', [date])
      : await storage.getAll('workouts', 'date', date);
  },
  async add(data) {
    return storage.put('workouts', { ...data, date: data.date || today() });
  },
  async delete(id) {
    return storage.delete('workouts', id);
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('workouts', 'date', start, end);
  },
};

// ─── Mood ──────────────────────────────────────────────────────────────────
export const moodDB = {
  async getToday() {
    return isNative
      ? await storage.getByIndex('mood', 'date', today())
      : await storage.getByIndex('mood', 'date', today());
  },
  async save(data) {
    const existing = await this.getToday();
    return storage.put('mood', { ...(existing || {}), ...data, date: today() });
  },
  async getLast7Days() {
    const { start, end } = lastNDays(7);
    return storage.getRange('mood', 'date', start, end);
  },
  async getLast30Days() {
    const { start, end } = lastNDays(30);
    return storage.getRange('mood', 'date', start, end);
  },
};

// ─── Goals ─────────────────────────────────────────────────────────────────
export const goalsDB = {
  async getAll() {
    const all = isNative
      ? await storage.getAll('goals')
      : await storage.getAll('goals');
    return Object.fromEntries(all.map(g => [g.type, g.value]));
  },
  async set(type, value) {
    const existing = isNative
      ? await storage.getByIndex('goals', 'type', type)
      : await storage.getByIndex('goals', 'type', type);
    return storage.put('goals', { ...(existing || {}), type, value });
  },
};

// ─── Utils ─────────────────────────────────────────────────────────────────
function today() {
  return new Date().toISOString().split('T')[0];
}

function lastNDays(n) {
  const end = today();
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  const start = d.toISOString().split('T')[0];
  return { start, end };
}

export { today, lastNDays };
