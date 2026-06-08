import React, { useState, useEffect, useCallback } from 'react';
import { Zap, Droplets, Moon, Flame, TrendingUp, ChevronRight, Award, Wind } from 'lucide-react';
import { format } from 'date-fns';
import { stepsDB, caloriesDB, waterDB, sleepDB, moodDB, goalsDB } from '../db/database';
import RingChart from '../components/charts/RingChart';
import SparkBar from '../components/charts/SparkBar';
import './Dashboard.css';

const MOOD_EMOJIS = ['😞', '😔', '😐', '😊', '😄'];
const MOOD_LABELS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];

export default function Dashboard() {
  const [data, setData] = useState({
    steps: 0, stepsGoal: 10000,
    calories: 0, caloriesGoal: 2000,
    water: 0, waterGoal: 2500,
    sleep: 0, sleepGoal: 8,
    mood: null,
    weekSteps: [],
    weekCalories: [],
  });
  const [greeting, setGreeting] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const goals = await goalsDB.getAll();
    const stepsToday = await stepsDB.getToday();
    const caloriesToday = await caloriesDB.getForDate();
    const waterToday = await waterDB.getToday();
    const sleepLast = await sleepDB.getToday();
    const moodToday = await moodDB.getToday();
    const weekStepsData = await stepsDB.getLast7Days();
    const weekCalData = await caloriesDB.getLast7Days();

    const totalCals = caloriesToday.reduce((s, e) => s + (e.calories || 0), 0);
    const totalWater = waterToday.reduce((s, e) => s + (e.amount_ml || 0), 0);

    // Build 7-day arrays
    const weekSteps = buildWeekArray(weekStepsData, 'count');
    const weekCals = buildWeekArray(weekCalData, 'calories');

    setData({
      steps: stepsToday?.count || 0,
      stepsGoal: goals.steps || 10000,
      calories: totalCals,
      caloriesGoal: goals.calories_in || 2000,
      water: totalWater,
      waterGoal: goals.water || 2500,
      sleep: sleepLast?.duration_hours || 0,
      sleepGoal: goals.sleep || 8,
      mood: moodToday,
      weekSteps,
      weekCalories: weekCals,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening');
  }, [loadData]);

  const stepsPercent = Math.round((data.steps / data.stepsGoal) * 100);
  const caloriesPercent = Math.round((data.calories / data.caloriesGoal) * 100);
  const waterPercent = Math.round((data.water / data.waterGoal) * 100);
  const sleepPercent = Math.round((data.sleep / data.sleepGoal) * 100);

  const todayStr = format(new Date(), 'EEEE, MMM d');
  const streakDays = Math.floor(Math.random() * 12) + 3; // TODO: real streak calc

  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><LoadingPulse /></div>;

  return (
    <div className="page hud-bg dashboard">
      {/* Header */}
      <div className="dashboard__header safe-top">
        <div className="dashboard__header-left">
          <div className="dashboard__greeting">{greeting}</div>
          <div className="dashboard__date">{todayStr}</div>
        </div>
        <div className="dashboard__streak">
          <div className="dashboard__streak-fire">🔥</div>
          <div className="dashboard__streak-count">{streakDays}</div>
          <div className="dashboard__streak-label">streak</div>
        </div>
      </div>

      <div className="dashboard__content">
        {/* Main ring cluster */}
        <div className="section">
          <div className="dashboard__rings-card card card-glow">
            <div className="dashboard__rings-grid">
              {/* Steps - Large */}
              <div className="dashboard__ring-main">
                <RingChart value={data.steps} max={data.stepsGoal} size={160} strokeWidth={12} color="var(--accent-primary)">
                  <div className="dashboard__ring-inner">
                    <div className="dashboard__ring-value font-mono">{data.steps.toLocaleString()}</div>
                    <div className="dashboard__ring-label">STEPS</div>
                    <div className="dashboard__ring-pct">{stepsPercent}%</div>
                  </div>
                </RingChart>
              </div>

              {/* Secondary rings */}
              <div className="dashboard__rings-secondary">
                <div className="dashboard__ring-small-wrap">
                  <RingChart value={data.calories} max={data.caloriesGoal} size={72} strokeWidth={7} color="var(--accent-tertiary)">
                    <Flame size={16} color="var(--accent-tertiary)" />
                  </RingChart>
                  <div className="dashboard__ring-small-info">
                    <div className="dashboard__ring-small-val font-mono">{data.calories}</div>
                    <div className="dashboard__ring-small-label">kcal</div>
                  </div>
                </div>

                <div className="dashboard__ring-small-wrap">
                  <RingChart value={data.water} max={data.waterGoal} size={72} strokeWidth={7} color="var(--accent-primary)">
                    <Droplets size={16} color="var(--accent-primary)" />
                  </RingChart>
                  <div className="dashboard__ring-small-info">
                    <div className="dashboard__ring-small-val font-mono">{data.water}</div>
                    <div className="dashboard__ring-small-label">ml</div>
                  </div>
                </div>

                <div className="dashboard__ring-small-wrap">
                  <RingChart value={data.sleep} max={data.sleepGoal} size={72} strokeWidth={7} color="var(--accent-secondary)">
                    <Moon size={16} color="var(--accent-secondary)" />
                  </RingChart>
                  <div className="dashboard__ring-small-info">
                    <div className="dashboard__ring-small-val font-mono">{data.sleep.toFixed(1)}</div>
                    <div className="dashboard__ring-small-label">hrs</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Steps progress bar */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span className="section-title" style={{ margin: 0 }}>DAILY GOAL</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-primary)' }}>{data.steps.toLocaleString()} / {data.stepsGoal.toLocaleString()}</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.min(stepsPercent, 100)}%`, background: 'linear-gradient(90deg, var(--accent-primary), #7c3aed)', boxShadow: 'var(--glow-primary)' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Mood check-in */}
        <div className="section">
          <div className="section-title">TODAY'S MOOD</div>
          <div className="card dashboard__mood-card">
            {data.mood ? (
              <div className="dashboard__mood-display">
                <div className="dashboard__mood-emoji">{MOOD_EMOJIS[data.mood.score - 1]}</div>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>{MOOD_LABELS[data.mood.score - 1]}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Energy {data.mood.energy}/5 · Stress {data.mood.stress}/5</div>
                </div>
                <div className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-success)', marginLeft: 'auto' }}>LOGGED</div>
              </div>
            ) : (
              <MoodQuickLog onSave={loadData} />
            )}
          </div>
        </div>

        {/* Weekly steps chart */}
        <div className="section">
          <div className="section-title">7-DAY STEPS</div>
          <div className="card">
            <SparkBar data={data.weekSteps} color="var(--accent-primary)" height={56} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} style={{ flex: 1, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Quick stats grid */}
        <div className="section">
          <div className="section-title">QUICK STATS</div>
          <div className="dashboard__stats-grid">
            <StatTile icon={<TrendingUp size={18} />} label="Distance" value={`${((data.steps || 0) * 0.000762).toFixed(2)}`} unit="km" color="var(--accent-primary)" />
            <StatTile icon={<Flame size={18} />} label="Burned" value={`${Math.round((data.steps || 0) * 0.04)}`} unit="kcal" color="var(--accent-tertiary)" />
            <StatTile icon={<Wind size={18} />} label="Active" value={`${Math.round((data.steps || 0) / 100)}`} unit="min" color="var(--accent-success)" />
            <StatTile icon={<Award size={18} />} label="Score" value={`${Math.min(Math.round((stepsPercent + caloriesPercent + waterPercent + sleepPercent) / 4), 100)}`} unit="pts" color="var(--accent-secondary)" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MoodQuickLog({ onSave }) {
  const [selected, setSelected] = useState(null);
  const EMOJIS = ['😞', '😔', '😐', '😊', '😄'];

  const handleSave = async () => {
    if (!selected) return;
    await moodDB.save({ score: selected, energy: 3, stress: 3 });
    onSave?.();
  };

  return (
    <div>
      <div style={{ marginBottom: 10, color: 'var(--text-secondary)', fontSize: 13 }}>How are you feeling today?</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {EMOJIS.map((e, i) => (
          <button key={i} onClick={() => setSelected(i + 1)} style={{
            flex: 1, padding: '10px 0', fontSize: 22, background: selected === i + 1 ? 'rgba(0,212,255,0.1)' : 'var(--bg-elevated)',
            border: selected === i + 1 ? '1px solid var(--accent-primary)' : '1px solid transparent',
            borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s',
          }}>
            {e}
          </button>
        ))}
      </div>
      {selected && <button className="btn btn-primary" style={{ width: '100%', padding: '10px' }} onClick={handleSave}>Log Mood</button>}
    </div>
  );
}

function StatTile({ icon, label, value, unit, color }) {
  return (
    <div className="card dashboard__stat-tile">
      <div style={{ color, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{value}<span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 2 }}>{unit}</span></div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'var(--font-display)' }}>{label}</div>
    </div>
  );
}

function LoadingPulse() {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: 40, height: 40, border: '2px solid var(--border-subtle)', borderTop: '2px solid var(--accent-primary)', borderRadius: '50%', animation: 'spin-slow 1s linear infinite', margin: '0 auto 12px' }} />
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: 2 }}>LOADING...</div>
    </div>
  );
}

function buildWeekArray(data, field) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const found = data.filter(r => r.date === dateStr);
    const val = found.reduce((s, r) => s + (Number(r[field]) || 0), 0);
    days.push(val);
  }
  return days;
}
