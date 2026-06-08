import React, { useState, useEffect, useCallback } from 'react';
import { Plus, X, Heart, Droplets, Weight, TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { vitalsDB, waterDB, goalsDB } from '../db/database';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import './Vitals.css';

const VITAL_TYPES = [
  { id: 'weight', label: 'Weight', unit: 'kg', icon: '⚖️', color: 'var(--accent-primary)', fields: [{ key: 'value1', label: 'Weight (kg)', placeholder: '70.5' }] },
  { id: 'blood_pressure', label: 'Blood Pressure', unit: 'mmHg', icon: '🩺', color: 'var(--accent-danger)', fields: [{ key: 'value1', label: 'Systolic', placeholder: '120' }, { key: 'value2', label: 'Diastolic', placeholder: '80' }] },
  { id: 'heart_rate', label: 'Heart Rate', unit: 'bpm', icon: '❤️', color: 'var(--accent-danger)', fields: [{ key: 'value1', label: 'BPM', placeholder: '72' }] },
  { id: 'spo2', label: 'SpO2', unit: '%', icon: '🫀', color: 'var(--accent-secondary)', fields: [{ key: 'value1', label: 'SpO2 (%)', placeholder: '98' }] },
  { id: 'temperature', label: 'Temperature', unit: '°C', icon: '🌡️', color: 'var(--accent-tertiary)', fields: [{ key: 'value1', label: 'Temp (°C)', placeholder: '36.6' }] },
  { id: 'bmi', label: 'BMI', unit: '', icon: '📊', color: 'var(--accent-lime)', fields: [{ key: 'value1', label: 'BMI', placeholder: '22.5' }] },
];

const WATER_AMOUNTS = [150, 200, 250, 350, 500, 750];

export default function Vitals() {
  const [activeTab, setActiveTab] = useState('water');
  const [waterEntries, setWaterEntries] = useState([]);
  const [waterGoal, setWaterGoal] = useState(2500);
  const [vitalData, setVitalData] = useState({});
  const [showModal, setShowModal] = useState(null); // vital type id
  const [addingWater, setAddingWater] = useState(false);

  const load = useCallback(async () => {
    const goals = await goalsDB.getAll();
    setWaterGoal(goals.water || 2500);
    const water = await waterDB.getToday();
    setWaterEntries(water);

    const vitals = {};
    for (const vt of VITAL_TYPES) {
      const records = await vitalsDB.getLast30Days(vt.id);
      vitals[vt.id] = records;
    }
    setVitalData(vitals);
  }, []);

  useEffect(() => { load(); }, [load]);

  const totalWater = waterEntries.reduce((s, e) => s + (e.amount_ml || 0), 0);
  const waterPct = Math.min(Math.round((totalWater / waterGoal) * 100), 100);

  const handleAddWater = async (ml) => {
    setAddingWater(true);
    await waterDB.add(ml);
    await load();
    setAddingWater(false);
  };

  const handleDeleteWater = async (id) => {
    await waterDB.delete(id);
    load();
  };

  const tabs = [
    { id: 'water', label: '💧 Water' },
    { id: 'vitals', label: '📊 Vitals' },
  ];

  return (
    <div className="page hud-bg vitals-page">
      <div className="page-header safe-top">
        <div className="page-title-group">
          <div className="page-title font-display">VITALS</div>
          <div className="page-subtitle font-mono">{format(new Date(), 'EEE, MMM d')}</div>
        </div>
      </div>

      {/* Tab switcher */}
      <div style={{ padding: '0 12px', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-elevated)', borderRadius: 12, padding: 4 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
              flex: 1, padding: '10px 8px', fontSize: 13, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: activeTab === t.id ? 'var(--bg-card)' : 'transparent',
              border: 'none', borderRadius: 9, cursor: 'pointer',
              color: activeTab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: 1,
              boxShadow: activeTab === t.id ? 'var(--glow-primary)' : 'none',
              transition: 'all 0.2s',
            }}>{t.label}</button>
          ))}
        </div>
      </div>

      <div className="vitals__content">
        {activeTab === 'water' ? (
          <WaterTab
            total={totalWater}
            goal={waterGoal}
            pct={waterPct}
            entries={waterEntries}
            onAdd={handleAddWater}
            onDelete={handleDeleteWater}
            adding={addingWater}
          />
        ) : (
          <VitalsTab vitalData={vitalData} onAdd={(type) => setShowModal(type)} />
        )}
      </div>

      {showModal && (
        <VitalModal
          type={VITAL_TYPES.find(t => t.id === showModal)}
          onClose={() => { setShowModal(null); load(); }}
        />
      )}
    </div>
  );
}

function WaterTab({ total, goal, pct, entries, onAdd, onDelete, adding }) {
  const glasses = Math.floor(total / 250);

  return (
    <>
      {/* Big water display */}
      <div className="section">
        <div className="card card-glow vitals__water-hero">
          <div className="vitals__water-visual">
            <div className="vitals__water-bottle">
              <div className="vitals__water-fill" style={{ height: `${pct}%` }} />
              <div className="vitals__water-label">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: 'var(--accent-primary)' }}>{total}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 2, textTransform: 'uppercase' }}>ml</div>
              </div>
            </div>
            <div className="vitals__water-stats">
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: pct >= 100 ? 'var(--accent-success)' : 'var(--text-secondary)' }}>{pct}%</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1.5, textTransform: 'uppercase' }}>of goal</div>
              </div>
              <div className="divider" />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: 'var(--accent-primary)' }}>{glasses}🥛</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1.5, textTransform: 'uppercase' }}>glasses</div>
              </div>
              <div className="divider" />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: 'var(--text-secondary)' }}>{Math.max(goal - total, 0)}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1.5, textTransform: 'uppercase' }}>ml left</div>
              </div>
            </div>
          </div>

          {/* Quick add buttons */}
          <div className="section-title" style={{ marginTop: 16 }}>QUICK ADD</div>
          <div className="vitals__water-quick">
            {WATER_AMOUNTS.map(ml => (
              <button key={ml} onClick={() => onAdd(ml)} disabled={adding} className="vitals__water-btn">
                <Droplets size={14} color="var(--accent-primary)" />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>{ml}</span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>ml</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Log entries */}
      {entries.length > 0 && (
        <div className="section">
          <div className="section-title">TODAY'S LOG</div>
          <div className="card">
            {entries.map((e, i) => (
              <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: i > 0 ? '1px solid var(--border-panel)' : 'none' }}>
                <Droplets size={16} color="var(--accent-primary)" />
                <div style={{ flex: 1 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'var(--accent-primary)' }}>{e.amount_ml} ml</span>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                  {e.time ? format(new Date(e.time), 'h:mm a') : ''}
                </span>
                <button onClick={() => onDelete(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function VitalsTab({ vitalData, onAdd }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {VITAL_TYPES.map(vt => {
        const records = vitalData[vt.id] || [];
        const latest = records[0];
        const prev = records[1];
        const trend = latest && prev ? (latest.value1 - prev.value1) : null;
        const chartData = [...records].reverse().slice(-14).map(r => ({
          date: format(new Date(r.date + 'T00:00:00'), 'MMM d'),
          value: r.value1,
          value2: r.value2,
        }));

        return (
          <div key={vt.id} className="card vitals__vital-card">
            <div className="vitals__vital-header">
              <span style={{ fontSize: 22 }}>{vt.icon}</span>
              <div style={{ flex: 1, marginLeft: 10 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{vt.label}</div>
                {latest ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: vt.color }}>
                      {vt.id === 'blood_pressure' ? `${latest.value1}/${latest.value2}` : latest.value1}
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 3 }}>{vt.unit}</span>
                    </span>
                    {trend !== null && (
                      <span style={{ color: trend > 0 ? 'var(--accent-danger)' : trend < 0 ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                        {trend > 0 ? <TrendingUp size={14} /> : trend < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                      </span>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No data yet</div>
                )}
              </div>
              <button className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => onAdd(vt.id)}>
                <Plus size={13} /> Log
              </button>
            </div>

            {chartData.length > 1 && (
              <div style={{ marginTop: 12 }}>
                <ResponsiveContainer width="100%" height={70}>
                  <LineChart data={chartData}>
                    <XAxis dataKey="date" hide />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip content={({ active, payload }) => active && payload?.length ? (
                      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: 6, padding: '4px 8px', fontSize: 11, fontFamily: 'var(--font-mono)', color: vt.color }}>
                        {vt.id === 'blood_pressure' ? `${payload[0].value}/${payload[0].payload.value2}` : payload[0].value} {vt.unit}
                      </div>
                    ) : null} />
                    <Line type="monotone" dataKey="value" stroke={vt.color} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: vt.color }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {records.length > 0 && (
              <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {records.slice(0, 3).map(r => (
                  <div key={r.id} style={{ background: 'var(--bg-elevated)', borderRadius: 6, padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: 10 }}>
                    <span style={{ color: vt.color }}>{vt.id === 'blood_pressure' ? `${r.value1}/${r.value2}` : r.value1}</span>
                    <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>{format(new Date(r.date + 'T00:00:00'), 'MMM d')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VitalModal({ type, onClose }) {
  const [values, setValues] = useState({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await vitalsDB.add({
      type: type.id,
      value1: Number(values.value1) || null,
      value2: Number(values.value2) || null,
      unit: type.unit,
      notes,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>
            {type.icon} {type.label.toUpperCase()}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {type.fields.map(f => (
          <div key={f.key} style={{ marginBottom: 12 }}>
            <div className="section-title">{f.label}</div>
            <input
              className="input"
              type="number"
              step="0.1"
              placeholder={f.placeholder}
              value={values[f.key] || ''}
              onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
              style={{ fontSize: 22, textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700, borderColor: values[f.key] ? type.color : undefined }}
            />
          </div>
        ))}

        <div style={{ marginBottom: 16 }}>
          <div className="section-title">NOTES (optional)</div>
          <input className="input" placeholder="After workout, fasted, etc." value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={save} disabled={saving || !values.value1}>
          {saving ? 'Saving...' : `Save ${type.label}`}
        </button>
      </div>
    </div>
  );
}
