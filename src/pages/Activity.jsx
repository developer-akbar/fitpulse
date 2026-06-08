import React, { useState, useEffect, useCallback } from 'react';
import { Play, Square, Plus, Trash2, Timer, Zap, Footprints, Dumbbell, ChevronDown, X, Check } from 'lucide-react';
import { format } from 'date-fns';
import { useStepCounter } from '../hooks/useStepCounter';
import { workoutsDB, goalsDB, stepsDB } from '../db/database';
import RingChart from '../components/charts/RingChart';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import './Activity.css';

const WORKOUT_TYPES = [
  { id: 'running', label: 'Running', icon: '🏃' },
  { id: 'cycling', label: 'Cycling', icon: '🚴' },
  { id: 'swimming', label: 'Swimming', icon: '🏊' },
  { id: 'weights', label: 'Weights', icon: '🏋️' },
  { id: 'yoga', label: 'Yoga', icon: '🧘' },
  { id: 'hiit', label: 'HIIT', icon: '⚡' },
  { id: 'walk', label: 'Walk', icon: '🚶' },
  { id: 'other', label: 'Other', icon: '🎯' },
];

const INTENSITY = ['Easy', 'Light', 'Moderate', 'Hard', 'Max'];

export default function Activity() {
  const { steps, isTracking, savedData, startTracking, stopTracking, manualAdd } = useStepCounter();
  const [workouts, setWorkouts] = useState([]);
  const [stepsGoal, setStepsGoal] = useState(10000);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [weekData, setWeekData] = useState([]);
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);

  const load = useCallback(async () => {
    const goals = await goalsDB.getAll();
    const w = await workoutsDB.getLast7Days();
    const stepHistory = await stepsDB.getLast7Days();
    setStepsGoal(goals.steps || 10000);
    setWorkouts(w);
    // build week chart data
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const daySteps = stepHistory.find(s => s.date === ds);
      days.push({ day: format(d, 'EEE'), steps: daySteps?.count || 0, goal: goals.steps || 10000 });
    }
    setWeekData(days);
  }, []);

  useEffect(() => { load(); }, [load]);

  const todayWorkouts = workouts.filter(w => w.date === new Date().toISOString().split('T')[0]);

  const handleDeleteWorkout = async (id) => {
    await workoutsDB.delete(id);
    load();
  };

  return (
    <div className="page hud-bg activity">
      {/* Header */}
      <div className="page-header safe-top">
        <div className="page-title-group">
          <div className="page-title font-display">ACTIVITY</div>
          <div className="page-subtitle font-mono">{format(new Date(), 'EEE, MMM d')}</div>
        </div>
        <button className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowWorkoutModal(true)}>
          <Plus size={15} /> LOG
        </button>
      </div>

      <div className="activity__content">
        {/* Step tracker hero */}
        <div className="section">
          <div className="card card-glow activity__step-hero">
            <div className="activity__step-top">
              <RingChart value={steps} max={stepsGoal} size={140} strokeWidth={11} color={isTracking ? 'var(--accent-success)' : 'var(--accent-primary)'}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{steps.toLocaleString()}</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase' }}>steps</div>
                  {isTracking && <div className="activity__tracking-dot" />}
                </div>
              </RingChart>

              <div className="activity__step-stats">
                <StatRow label="Goal" value={stepsGoal.toLocaleString()} unit="steps" />
                <StatRow label="Distance" value={((steps * 0.000762)).toFixed(2)} unit="km" />
                <StatRow label="Burned" value={Math.round(steps * 0.04)} unit="kcal" />
                <StatRow label="Active" value={Math.round(steps / 100)} unit="min" />
              </div>
            </div>

            <div className="activity__step-actions">
              {!isTracking ? (
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={startTracking}>
                  <Play size={16} /> Start Tracking
                </button>
              ) : (
                <button className="btn" style={{ flex: 1, background: 'var(--accent-danger)', color: '#fff', boxShadow: 'var(--glow-danger)' }} onClick={stopTracking}>
                  <Square size={16} /> Stop & Save
                </button>
              )}
              <button className="btn btn-ghost" onClick={() => setShowManual(!showManual)}>
                <Footprints size={16} />
              </button>
            </div>

            {showManual && (
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <input className="input" type="number" placeholder="Enter step count manually" value={manualInput} onChange={e => setManualInput(e.target.value)} />
                <button className="btn btn-primary" style={{ flexShrink: 0, padding: '10px 16px' }} onClick={() => { manualAdd(Number(manualInput)); setManualInput(''); setShowManual(false); }}>
                  <Check size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 7-day chart */}
        {weekData.length > 0 && (
          <div className="section">
            <div className="section-title">7-DAY STEPS</div>
            <div className="card" style={{ padding: '16px 8px 8px' }}>
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={weekData}>
                  <defs>
                    <linearGradient id="stepGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip content={<StepTooltip />} />
                  <Area type="monotone" dataKey="steps" stroke="var(--accent-primary)" strokeWidth={2} fill="url(#stepGrad)" dot={{ fill: 'var(--accent-primary)', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: 'var(--accent-primary)' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Today's workouts */}
        <div className="section">
          <div className="section-title">TODAY'S WORKOUTS</div>
          {todayWorkouts.length === 0 ? (
            <EmptyState icon={<Dumbbell size={32} />} message="No workouts logged yet" sub="Tap LOG to add a workout" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {todayWorkouts.map(w => <WorkoutCard key={w.id} workout={w} onDelete={handleDeleteWorkout} />)}
            </div>
          )}
        </div>

        {/* Recent workouts */}
        {workouts.filter(w => w.date !== new Date().toISOString().split('T')[0]).length > 0 && (
          <div className="section">
            <div className="section-title">RECENT WORKOUTS</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {workouts.filter(w => w.date !== new Date().toISOString().split('T')[0]).slice(0, 5).map(w => (
                <WorkoutCard key={w.id} workout={w} onDelete={handleDeleteWorkout} />
              ))}
            </div>
          </div>
        )}
      </div>

      {showWorkoutModal && <WorkoutModal onClose={() => { setShowWorkoutModal(false); load(); }} />}
    </div>
  );
}

function StatRow({ label, value, unit }) {
  return (
    <div className="activity__stat-row">
      <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--text-primary)' }}>{value}<span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 2 }}>{unit}</span></span>
    </div>
  );
}

function WorkoutCard({ workout, onDelete }) {
  const type = WORKOUT_TYPES.find(t => t.id === workout.type) || WORKOUT_TYPES[7];
  return (
    <div className="card activity__workout-card animate-fade-in-up">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="activity__workout-icon">{type.icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600 }}>{type.label}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}><Timer size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />{workout.duration_minutes}min</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-tertiary)' }}>{workout.calories_burned} kcal</span>
            <span className="badge" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--accent-secondary)', padding: '1px 6px' }}>{INTENSITY[workout.intensity_level || 2]}</span>
          </div>
        </div>
        <button onClick={() => onDelete(workout.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
          <Trash2 size={15} />
        </button>
      </div>
      {workout.notes && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)', paddingLeft: 44 }}>{workout.notes}</div>}
    </div>
  );
}

function WorkoutModal({ onClose }) {
  const [type, setType] = useState('running');
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');
  const [intensity, setIntensity] = useState(2);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!type || !duration) return;
    setSaving(true);
    await workoutsDB.add({ type, duration_minutes: Number(duration), calories_burned: Number(calories) || Math.round(Number(duration) * 6), intensity_level: intensity, notes });
    onClose();
  };

  // Auto-estimate calories
  useEffect(() => {
    const mets = { running: 9, cycling: 7, swimming: 8, weights: 5, yoga: 3, hiit: 10, walk: 4, other: 5 };
    const met = mets[type] || 5;
    const intensityMult = [0.7, 0.85, 1, 1.2, 1.4][intensity];
    const est = Math.round(Number(duration) * met * intensityMult * 0.0175 * 70);
    if (duration) setCalories(est.toString());
  }, [type, duration, intensity]);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>LOG WORKOUT</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        <div className="section-title">TYPE</div>
        <div className="activity__type-grid">
          {WORKOUT_TYPES.map(t => (
            <button key={t.id} onClick={() => setType(t.id)} className={`activity__type-btn ${type === t.id ? 'active' : ''}`}>
              <span style={{ fontSize: 20 }}>{t.icon}</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 600 }}>{t.label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
          <div>
            <div className="section-title">DURATION (min)</div>
            <input className="input" type="number" placeholder="30" value={duration} onChange={e => setDuration(e.target.value)} />
          </div>
          <div>
            <div className="section-title">CALORIES (kcal)</div>
            <input className="input" type="number" placeholder="auto" value={calories} onChange={e => setCalories(e.target.value)} />
          </div>
        </div>

        <div className="section-title">INTENSITY</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {INTENSITY.map((label, i) => (
            <button key={i} onClick={() => setIntensity(i)} style={{
              flex: 1, padding: '8px 0', fontSize: 10, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: intensity === i ? 'rgba(0,212,255,0.15)' : 'var(--bg-elevated)',
              border: intensity === i ? '1px solid var(--accent-primary)' : '1px solid transparent',
              borderRadius: 8, cursor: 'pointer', color: intensity === i ? 'var(--accent-primary)' : 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: 0.5,
            }}>{label}</button>
          ))}
        </div>

        <div className="section-title">NOTES (optional)</div>
        <textarea className="input" placeholder="How did it feel?" value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ resize: 'none', marginBottom: 16 }} />

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save Workout'}
        </button>
      </div>
    </div>
  );
}

function EmptyState({ icon, message, sub }) {
  return (
    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
      <div style={{ opacity: 0.3, marginBottom: 10 }}>{icon}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, marginBottom: 4 }}>{message}</div>
      <div style={{ fontSize: 12 }}>{sub}</div>
    </div>
  );
}

function StepTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: 8, padding: '6px 10px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-primary)' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--text-primary)' }}>{(payload[0]?.value || 0).toLocaleString()} steps</div>
    </div>
  );
}
