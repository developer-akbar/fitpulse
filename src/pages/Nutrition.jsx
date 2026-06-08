import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, X, Search, Flame, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { caloriesDB, goalsDB } from '../db/database';
import RingChart from '../components/charts/RingChart';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import './Nutrition.css';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const MEAL_ICONS = { Breakfast: '🌅', Lunch: '☀️', Dinner: '🌙', Snack: '🍎' };
const MEAL_COLORS = { Breakfast: 'var(--accent-tertiary)', Lunch: 'var(--accent-primary)', Dinner: 'var(--accent-secondary)', Snack: 'var(--accent-success)' };

// Common foods quick-add
const QUICK_FOODS = [
  { name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
  { name: 'Apple', calories: 52, protein: 0.3, carbs: 14, fat: 0.2 },
  { name: 'Boiled Egg', calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3 },
  { name: 'Brown Rice (100g)', calories: 216, protein: 4.5, carbs: 45, fat: 1.8 },
  { name: 'Chicken Breast (100g)', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Dal (1 cup)', calories: 230, protein: 15, carbs: 40, fat: 0.9 },
  { name: 'Chapati', calories: 104, protein: 3, carbs: 18, fat: 3 },
  { name: 'Milk (200ml)', calories: 130, protein: 6.8, carbs: 9.6, fat: 6.8 },
  { name: 'Curd (100g)', calories: 61, protein: 3.5, carbs: 4.7, fat: 3.3 },
  { name: 'Oats (40g)', calories: 148, protein: 5, carbs: 27, fat: 2.5 },
  { name: 'Almonds (10)', calories: 69, protein: 2.5, carbs: 2.4, fat: 6 },
  { name: 'Protein Shake', calories: 150, protein: 25, carbs: 8, fat: 3 },
];

export default function Nutrition() {
  const [entries, setEntries] = useState([]);
  const [goal, setGoal] = useState(2000);
  const [showModal, setShowModal] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState('Breakfast');
  const [weekData, setWeekData] = useState([]);

  const load = useCallback(async () => {
    const goals = await goalsDB.getAll();
    const today = await caloriesDB.getForDate();
    const week = await caloriesDB.getLast7Days();
    setGoal(goals.calories_in || 2000);
    setEntries(today);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const dayCals = week.filter(e => e.date === ds).reduce((s, e) => s + (e.calories || 0), 0);
      days.push({ day: format(d, 'EEE'), cals: dayCals });
    }
    setWeekData(days);
  }, []);

  useEffect(() => { load(); }, [load]);

  const totalCals = entries.reduce((s, e) => s + (e.calories || 0), 0);
  const totalProtein = entries.reduce((s, e) => s + (e.protein_g || 0), 0);
  const totalCarbs = entries.reduce((s, e) => s + (e.carbs_g || 0), 0);
  const totalFat = entries.reduce((s, e) => s + (e.fat_g || 0), 0);
  const remaining = goal - totalCals;

  const byMeal = MEAL_TYPES.reduce((acc, m) => {
    acc[m] = entries.filter(e => e.meal_type === m);
    return acc;
  }, {});

  const handleDelete = async (id) => {
    await caloriesDB.delete(id);
    load();
  };

  const macroData = [
    { name: 'Protein', g: Math.round(totalProtein), color: 'var(--accent-primary)', pct: Math.round((totalProtein * 4 / Math.max(totalCals, 1)) * 100) },
    { name: 'Carbs', g: Math.round(totalCarbs), color: 'var(--accent-tertiary)', pct: Math.round((totalCarbs * 4 / Math.max(totalCals, 1)) * 100) },
    { name: 'Fat', g: Math.round(totalFat), color: 'var(--accent-secondary)', pct: Math.round((totalFat * 9 / Math.max(totalCals, 1)) * 100) },
  ];

  return (
    <div className="page hud-bg nutrition">
      <div className="page-header safe-top">
        <div className="page-title-group">
          <div className="page-title font-display">NUTRITION</div>
          <div className="page-subtitle font-mono">{format(new Date(), 'EEE, MMM d')}</div>
        </div>
        <button className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowModal(true)}>
          <Plus size={15} /> ADD
        </button>
      </div>

      <div className="nutrition__content">
        {/* Calorie ring + summary */}
        <div className="section">
          <div className="card card-glow nutrition__hero">
            <RingChart value={totalCals} max={goal} size={130} strokeWidth={11} color="var(--accent-tertiary)">
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{totalCals}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>kcal</div>
              </div>
            </RingChart>

            <div className="nutrition__hero-stats">
              <div className="nutrition__hero-stat">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: remaining >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>{Math.abs(remaining)}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{remaining >= 0 ? 'remaining' : 'over goal'}</div>
              </div>
              <div className="divider" />
              <div className="nutrition__hero-stat">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: 'var(--accent-tertiary)' }}>{goal}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>daily goal</div>
              </div>
            </div>
          </div>
        </div>

        {/* Macros */}
        <div className="section">
          <div className="section-title">MACRONUTRIENTS</div>
          <div className="card">
            <div className="nutrition__macros">
              {macroData.map(m => (
                <div key={m.name} className="nutrition__macro-item">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: m.color }}>{m.g}g</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{m.name}</div>
                  <div className="progress-track" style={{ marginTop: 4 }}>
                    <div className="progress-fill" style={{ width: `${Math.min(m.pct, 100)}%`, background: m.color }} />
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>{m.pct}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Meal log */}
        <div className="section">
          <div className="section-title">MEAL LOG</div>
          {MEAL_TYPES.map(meal => {
            const mealEntries = byMeal[meal];
            const mealCals = mealEntries.reduce((s, e) => s + (e.calories || 0), 0);
            return (
              <div key={meal} className="card nutrition__meal-group">
                <div className="nutrition__meal-header">
                  <span style={{ fontSize: 18 }}>{MEAL_ICONS[meal]}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, flex: 1, marginLeft: 8 }}>{meal}</span>
                  {mealCals > 0 && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: MEAL_COLORS[meal] }}>{mealCals} kcal</span>}
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', marginLeft: 8, padding: 4 }} onClick={() => { setSelectedMeal(meal); setShowModal(true); }}>
                    <Plus size={16} />
                  </button>
                </div>
                {mealEntries.map(e => (
                  <div key={e.id} className="nutrition__food-item">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{e.food_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        P:{Math.round(e.protein_g)}g · C:{Math.round(e.carbs_g)}g · F:{Math.round(e.fat_g)}g
                      </div>
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--accent-tertiary)', marginRight: 8 }}>{e.calories}</span>
                    <button onClick={() => handleDelete(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}><Trash2 size={13} /></button>
                  </div>
                ))}
                {mealEntries.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '6px 0 2px' }}>Nothing logged yet</div>}
              </div>
            );
          })}
        </div>

        {/* Week calories chart */}
        {weekData.length > 0 && (
          <div className="section">
            <div className="section-title">7-DAY CALORIES</div>
            <div className="card" style={{ padding: '16px 8px 8px' }}>
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={weekData} barSize={22}>
                  <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: 8, padding: '6px 10px' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-tertiary)' }}>{label}: {payload[0].value} kcal</div>
                    </div>
                  ) : null} />
                  <Bar dataKey="cals" radius={[4, 4, 0, 0]}>
                    {weekData.map((_, i) => <Cell key={i} fill={i === weekData.length - 1 ? 'var(--accent-tertiary)' : 'var(--bg-elevated)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {showModal && <AddFoodModal meal={selectedMeal} onClose={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function AddFoodModal({ meal, onClose }) {
  const [mealType, setMealType] = useState(meal);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [tab, setTab] = useState('quick'); // 'quick' | 'custom'

  const filtered = QUICK_FOODS.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  const quickAdd = async (food) => {
    await caloriesDB.add({ meal_type: mealType, food_name: food.name, calories: food.calories, protein_g: food.protein, carbs_g: food.carbs, fat_g: food.fat });
    onClose();
  };

  const save = async () => {
    if (!name || !calories) return;
    await caloriesDB.add({ meal_type: mealType, food_name: name, calories: Number(calories), protein_g: Number(protein) || 0, carbs_g: Number(carbs) || 0, fat_g: Number(fat) || 0 });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>ADD FOOD</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {/* Meal selector */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {MEAL_TYPES.map(m => (
            <button key={m} onClick={() => setMealType(m)} style={{
              flex: 1, padding: '8px 4px', fontSize: 10, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: mealType === m ? 'rgba(0,212,255,0.15)' : 'var(--bg-elevated)',
              border: mealType === m ? '1px solid var(--accent-primary)' : '1px solid transparent',
              borderRadius: 8, cursor: 'pointer', color: mealType === m ? 'var(--accent-primary)' : 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: 0.5,
            }}>{MEAL_ICONS[m]}<br/>{m}</button>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 14, background: 'var(--bg-elevated)', borderRadius: 10, padding: 4 }}>
          {['quick', 'custom'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: '8px', fontSize: 12, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: tab === t ? 'var(--bg-card)' : 'transparent',
              border: 'none', borderRadius: 7, cursor: 'pointer',
              color: tab === t ? 'var(--accent-primary)' : 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: 1,
            }}>{t === 'quick' ? '⚡ Quick Add' : '✏️ Custom'}</button>
          ))}
        </div>

        {tab === 'quick' ? (
          <>
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input" style={{ paddingLeft: 32 }} placeholder="Search foods..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filtered.map(f => (
                <button key={f.name} onClick={() => quickAdd(f)} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'var(--bg-elevated)', border: 'none', borderRadius: 10, padding: '10px 14px',
                  cursor: 'pointer', textAlign: 'left', width: '100%',
                }}>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-body)' }}>{f.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>P:{f.protein}g · C:{f.carbs}g · F:{f.fat}g</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--accent-tertiary)', fontWeight: 700 }}>{f.calories}</div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div style={{ marginBottom: 10 }}>
              <div className="section-title">FOOD NAME</div>
              <input className="input" placeholder="e.g. Idli (2 pieces)" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
              {[{ label: 'Calories', key: 'calories', val: calories, set: setCalories, color: 'var(--accent-tertiary)' },
                { label: 'Protein (g)', key: 'protein', val: protein, set: setProtein, color: 'var(--accent-primary)' },
                { label: 'Carbs (g)', key: 'carbs', val: carbs, set: setCarbs, color: 'var(--accent-tertiary)' },
                { label: 'Fat (g)', key: 'fat', val: fat, set: setFat, color: 'var(--accent-secondary)' },
              ].map(f => (
                <div key={f.key}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 1, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>{f.label}</div>
                  <input className="input" type="number" style={{ padding: '10px 8px', textAlign: 'center', borderColor: f.val ? f.color : undefined }} value={f.val} onChange={e => f.set(e.target.value)} />
                </div>
              ))}
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={save}>Add Food</button>
          </>
        )}
      </div>
    </div>
  );
}
