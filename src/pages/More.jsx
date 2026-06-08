import React, { useState, useEffect, useCallback } from 'react';
import { SmilePlus, Target, BarChart3, ChevronRight, X, Check, Brain, Zap, Wind } from 'lucide-react';
import { format } from 'date-fns';
import { moodDB, goalsDB } from '../db/database';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import './More.css';

const MOOD_EMOJIS = ['😞', '😔', '😐', '😊', '😄'];
const MOOD_LABELS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
const MOOD_COLORS = ['var(--accent-danger)', 'var(--accent-warning)', 'var(--accent-tertiary)', 'var(--accent-primary)', 'var(--accent-success)'];
const MOOD_TAGS = ['Energized', 'Focused', 'Stressed', 'Anxious', 'Calm', 'Happy', 'Tired', 'Motivated', 'Sore', 'Productive'];

export default function More() {
  const [activeSection, setActiveSection] = useState('mood');
  const [todayMood, setTodayMood] = useState(null);
  const [moodHistory, setMoodHistory] = useState([]);
  const [goals, setGoals] = useState({});
  const [showGoalModal, setShowGoalModal] = useState(null);

  const load = useCallback(async () => {
    const today = await moodDB.getToday();
    const week = await moodDB.getLast30Days();
    const g = await goalsDB.getAll();
    setTodayMood(today);
    setMoodHistory(week);
    setGoals(g);
  }, []);

  useEffect(() => { load(); }, [load]);

  const weekMood = (() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const entry = moodHistory.find(m => m.date === ds);
      days.push({ day: format(d, 'EEE'), score: entry?.score || 0, energy: entry?.energy || 0, stress: entry?.stress || 0 });
    }
    return days;
  })();

  const avgMood = moodHistory.length ? (moodHistory.reduce((s, e) => s + (e.score || 0), 0) / moodHistory.length).toFixed(1) : 0;

  const sections = [
    { id: 'mood', label: '🧠 Mood', icon: <Brain size={18} /> },
    { id: 'goals', label: '🎯 Goals', icon: <Target size={18} /> },
    { id: 'stats', label: '📊 Stats', icon: <BarChart3 size={18} /> },
  ];

  return (
    <div className="page hud-bg more-page">
      <div className="page-header safe-top">
        <div className="page-title-group">
          <div className="page-title font-display">MORE</div>
          <div className="page-subtitle font-mono">Insights & Settings</div>
        </div>
      </div>

      {/* Section tabs */}
      <div style={{ padding: '0 12px', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 6, background: 'var(--bg-elevated)', borderRadius: 12, padding: 4 }}>
          {sections.map(s => (
            <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
              flex: 1, padding: '9px 4px', fontSize: 11, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: activeSection === s.id ? 'var(--bg-card)' : 'transparent',
              border: 'none', borderRadius: 9, cursor: 'pointer',
              color: activeSection === s.id ? 'var(--accent-primary)' : 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: 1,
              transition: 'all 0.2s',
            }}>{s.label}</button>
          ))}
        </div>
      </div>

      <div className="more__content">
        {activeSection === 'mood' && <MoodSection today={todayMood} weekData={weekMood} avgMood={avgMood} onRefresh={load} />}
        {activeSection === 'goals' && <GoalsSection goals={goals} onEdit={(type) => setShowGoalModal(type)} />}
        {activeSection === 'stats' && <StatsSection moodHistory={moodHistory} weekMood={weekMood} />}
      </div>

      {showGoalModal && (
        <GoalModal
          type={showGoalModal}
          current={goals[showGoalModal]}
          onClose={() => { setShowGoalModal(null); load(); }}
        />
      )}
    </div>
  );
}

function MoodSection({ today, weekData, avgMood, onRefresh }) {
  const [score, setScore] = useState(today?.score || 0);
  const [energy, setEnergy] = useState(today?.energy || 3);
  const [stress, setStress] = useState(today?.stress || 3);
  const [selectedTags, setSelectedTags] = useState(today?.tags ? JSON.parse(today.tags) : []);
  const [notes, setNotes] = useState(today?.notes || '');
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag) => setSelectedTags(t => t.includes(tag) ? t.filter(x => x !== tag) : [...t, tag]);

  const save = async () => {
    if (!score) return;
    setSaving(true);
    await moodDB.save({ score, energy, stress, tags: JSON.stringify(selectedTags), notes });
    await onRefresh();
    setSaving(false);
  };

  return (
    <>
      {/* Log mood */}
      <div className="section">
        <div className="section-title">HOW ARE YOU FEELING TODAY?</div>
        <div className="card">
          {/* Emoji selector */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {MOOD_EMOJIS.map((e, i) => (
              <button key={i} onClick={() => setScore(i + 1)} style={{
                flex: 1, padding: '12px 0', fontSize: 24, textAlign: 'center',
                background: score === i + 1 ? `${MOOD_COLORS[i]}22` : 'var(--bg-elevated)',
                border: score === i + 1 ? `2px solid ${MOOD_COLORS[i]}` : '2px solid transparent',
                borderRadius: 12, cursor: 'pointer',
                transform: score === i + 1 ? 'scale(1.1)' : 'scale(1)',
                transition: 'all 0.2s',
              }}>{e}</button>
            ))}
          </div>
          {score > 0 && <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: MOOD_COLORS[score - 1], marginBottom: 16, letterSpacing: 2, textTransform: 'uppercase' }}>{MOOD_LABELS[score - 1]}</div>}

          {/* Energy & Stress sliders */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <SliderInput label="⚡ Energy" value={energy} onChange={setEnergy} color="var(--accent-tertiary)" />
            <SliderInput label="🌀 Stress" value={stress} onChange={setStress} color="var(--accent-danger)" />
          </div>

          {/* Tags */}
          <div className="section-title">TAGS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {MOOD_TAGS.map(tag => (
              <button key={tag} onClick={() => toggleTag(tag)} style={{
                padding: '5px 10px', fontSize: 11, fontFamily: 'var(--font-display)', fontWeight: 600,
                background: selectedTags.includes(tag) ? 'rgba(0,212,255,0.15)' : 'var(--bg-elevated)',
                border: selectedTags.includes(tag) ? '1px solid var(--accent-primary)' : '1px solid transparent',
                borderRadius: 20, cursor: 'pointer',
                color: selectedTags.includes(tag) ? 'var(--accent-primary)' : 'var(--text-muted)',
                letterSpacing: 0.5,
              }}>{tag}</button>
            ))}
          </div>

          <textarea className="input" placeholder="Notes... how was your day?" value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ resize: 'none', marginBottom: 12 }} />

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={save} disabled={!score || saving}>
            {saving ? 'Saving...' : today ? '✓ Update Mood' : '+ Log Mood'}
          </button>
        </div>
      </div>

      {/* 7-day mood chart */}
      <div className="section">
        <div className="section-title">7-DAY MOOD TREND</div>
        <div className="card" style={{ padding: '16px 8px 8px' }}>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={weekData}>
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis hide domain={[0, 5]} />
              <Tooltip content={({ active, payload, label }) => active && payload?.length && payload[0].value > 0 ? (
                <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: 8, padding: '6px 10px' }}>
                  <div style={{ fontSize: 18 }}>{MOOD_EMOJIS[(payload[0].value || 1) - 1]}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: MOOD_COLORS[(payload[0].value || 1) - 1] }}>{MOOD_LABELS[(payload[0].value || 1) - 1]}</div>
                </div>
              ) : null} />
              <Bar dataKey="score" radius={[6, 6, 0, 0]} barSize={28}>
                {weekData.map((d, i) => <Cell key={i} fill={d.score > 0 ? MOOD_COLORS[d.score - 1] : 'var(--bg-elevated)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Average */}
      {avgMood > 0 && (
        <div className="section">
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16 }}>
            <div style={{ fontSize: 40 }}>{MOOD_EMOJIS[Math.round(avgMood) - 1]}</div>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: MOOD_COLORS[Math.round(avgMood) - 1] }}>{avgMood}<span style={{ fontSize: 12, color: 'var(--text-muted)' }}> / 5</span></div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>30-day avg mood</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SliderInput({ label, value, onChange, color }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color }}>{value}/5</span>
      </div>
      <input
        type="range" min="1" max="5" value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: color }}
      />
    </div>
  );
}

function GoalsSection({ goals, onEdit }) {
  const GOAL_CONFIG = [
    { type: 'steps', label: 'Daily Steps', icon: '👟', unit: 'steps', color: 'var(--accent-primary)', default: 10000 },
    { type: 'calories_in', label: 'Calorie Intake', icon: '🔥', unit: 'kcal', color: 'var(--accent-tertiary)', default: 2000 },
    { type: 'water', label: 'Water Intake', icon: '💧', unit: 'ml', color: 'var(--accent-primary)', default: 2500 },
    { type: 'sleep', label: 'Sleep Duration', icon: '😴', unit: 'hrs', color: 'var(--accent-secondary)', default: 8 },
    { type: 'weight', label: 'Target Weight', icon: '⚖️', unit: 'kg', color: 'var(--accent-lime)', default: 70 },
  ];

  return (
    <div className="section">
      <div className="section-title">YOUR DAILY GOALS</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GOAL_CONFIG.map(g => (
          <button key={g.type} onClick={() => onEdit(g.type)} style={{
            display: 'flex', alignItems: 'center', gap: 14,
            background: 'var(--bg-card)', border: '1px solid var(--border-panel)',
            borderRadius: 14, padding: '14px 16px', cursor: 'pointer', textAlign: 'left', width: '100%',
            transition: 'all 0.2s',
          }}>
            <span style={{ fontSize: 24 }}>{g.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{g.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: g.color, marginTop: 2 }}>
                {(goals[g.type] || g.default).toLocaleString()}
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>{g.unit}</span>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-muted)" />
          </button>
        ))}
      </div>
    </div>
  );
}

function StatsSection({ moodHistory, weekMood }) {
  const radarData = [
    { subject: 'Sleep', value: 72 },
    { subject: 'Steps', value: 85 },
    { subject: 'Nutrition', value: 60 },
    { subject: 'Water', value: 78 },
    { subject: 'Mood', value: weekMood.filter(d => d.score > 0).reduce((s, d) => s + d.score, 0) / Math.max(weekMood.filter(d => d.score > 0).length, 1) * 20 },
    { subject: 'Workout', value: 65 },
  ];

  return (
    <>
      <div className="section">
        <div className="section-title">WELLNESS RADAR</div>
        <div className="card" style={{ padding: '20px 8px' }}>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border-panel)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10 }} />
              <Radar dataKey="value" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.15} strokeWidth={2} dot={{ fill: 'var(--accent-primary)', r: 3 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="section">
        <div className="section-title">WELLNESS SCORES</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {radarData.map(d => (
            <div key={d.subject} className="card" style={{ padding: '14px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: d.value >= 70 ? 'var(--accent-success)' : d.value >= 50 ? 'var(--accent-tertiary)' : 'var(--accent-danger)' }}>{Math.round(d.value)}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }}>{d.subject}</div>
              <div className="progress-track" style={{ marginTop: 6 }}>
                <div className="progress-fill" style={{ width: `${d.value}%`, background: d.value >= 70 ? 'var(--accent-success)' : d.value >= 50 ? 'var(--accent-tertiary)' : 'var(--accent-danger)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function GoalModal({ type, current, onClose }) {
  const [value, setValue] = useState(current?.toString() || '');
  const [saving, setSaving] = useState(false);

  const LABELS = { steps: 'Daily Steps', calories_in: 'Calorie Goal (kcal)', water: 'Water Goal (ml)', sleep: 'Sleep Goal (hours)', weight: 'Target Weight (kg)' };

  const save = async () => {
    setSaving(true);
    await goalsDB.set(type, Number(value));
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>EDIT GOAL</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
        </div>
        <div className="section-title">{LABELS[type]}</div>
        <input
          className="input"
          type="number"
          value={value}
          onChange={e => setValue(e.target.value)}
          style={{ fontSize: 28, textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700, marginBottom: 20 }}
          autoFocus
        />
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={save} disabled={!value || saving}>
          <Check size={16} /> Save Goal
        </button>
      </div>
    </div>
  );
}
