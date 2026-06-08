import React, { useState, useEffect, useCallback } from 'react';
import { Moon, Sun, Plus, X, Star } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { sleepDB, goalsDB } from '../db/database';
import RingChart from '../components/charts/RingChart';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import './Sleep.css';

const QUALITY_LABELS = ['Terrible', 'Poor', 'Fair', 'Good', 'Excellent'];
const QUALITY_COLORS = ['var(--accent-danger)', 'var(--accent-warning)', 'var(--accent-tertiary)', 'var(--accent-primary)', 'var(--accent-success)'];

export default function Sleep() {
  const [todaySleep, setTodaySleep] = useState(null);
  const [history, setHistory] = useState([]);
  const [goal, setGoal] = useState(8);
  const [showModal, setShowModal] = useState(false);
  const [weekData, setWeekData] = useState([]);

  const load = useCallback(async () => {
    const goals = await goalsDB.getAll();
    const today = await sleepDB.getToday();
    const week = await sleepDB.getLast7Days();
    const month = await sleepDB.getLast30Days();
    setGoal(goals.sleep || 8);
    setTodaySleep(today);
    setHistory(month);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const entry = week.find(s => s.date === ds);
      days.push({ day: format(d, 'EEE'), hours: entry?.duration_hours || 0, quality: entry?.quality || 0 });
    }
    setWeekData(days);
  }, []);

  useEffect(() => { load(); }, [load]);

  const avgSleep = history.length ? (history.reduce((s, e) => s + (e.duration_hours || 0), 0) / history.length).toFixed(1) : 0;
  const avgQuality = history.length ? (history.reduce((s, e) => s + (e.quality || 0), 0) / history.length).toFixed(1) : 0;

  return (
    <div className="page hud-bg sleep-page">
      <div className="page-header safe-top">
        <div className="page-title-group">
          <div className="page-title font-display">SLEEP</div>
          <div className="page-subtitle font-mono">{format(new Date(), 'EEE, MMM d')}</div>
        </div>
        <button className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowModal(true)}>
          <Plus size={15} /> LOG
        </button>
      </div>

      <div className="sleep__content">
        {/* Today card */}
        <div className="section">
          {todaySleep ? (
            <div className="card card-glow sleep__today-card">
              <div className="sleep__today-top">
                <RingChart value={todaySleep.duration_hours || 0} max={goal} size={130} strokeWidth={11} color="var(--accent-secondary)">
                  <div style={{ textAlign: 'center' }}>
                    <Moon size={16} color="var(--accent-secondary)" style={{ margin: '0 auto 2px' }} />
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, lineHeight: 1 }}>{(todaySleep.duration_hours || 0).toFixed(1)}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>hours</div>
                  </div>
                </RingChart>
                <div className="sleep__today-details">
                  <div className="sleep__time-row">
                    <div className="sleep__time-block">
                      <Moon size={14} color="var(--accent-secondary)" />
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700 }}>{todaySleep.bedtime ? format(new Date(`2000-01-01T${todaySleep.bedtime}`), 'h:mm a') : '--'}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Bedtime</div>
                      </div>
                    </div>
                    <div style={{ width: 1, background: 'var(--border-panel)', alignSelf: 'stretch' }} />
                    <div className="sleep__time-block">
                      <Sun size={14} color="var(--accent-tertiary)" />
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700 }}>{todaySleep.wake_time ? format(new Date(`2000-01-01T${todaySleep.wake_time}`), 'h:mm a') : '--'}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Wake Up</div>
                      </div>
                    </div>
                  </div>

                  {/* Quality */}
                  <div style={{ marginTop: 10 }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <Star key={i} size={16} fill={i <= (todaySleep.quality || 0) ? QUALITY_COLORS[todaySleep.quality - 1] : 'transparent'} color={i <= (todaySleep.quality || 0) ? QUALITY_COLORS[todaySleep.quality - 1] : 'var(--text-muted)'} />
                      ))}
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: QUALITY_COLORS[(todaySleep.quality || 1) - 1], marginTop: 3, textTransform: 'uppercase', letterSpacing: 1 }}>
                      {QUALITY_LABELS[(todaySleep.quality || 1) - 1]}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sleep stages */}
              <div className="sleep__stages">
                <SleepStage label="Deep" pct={todaySleep.deep_sleep_pct || 20} color="var(--accent-secondary)" />
                <SleepStage label="REM" pct={todaySleep.rem_sleep_pct || 25} color="var(--accent-primary)" />
                <SleepStage label="Light" pct={100 - (todaySleep.deep_sleep_pct || 20) - (todaySleep.rem_sleep_pct || 25)} color="var(--bg-elevated)" />
              </div>

              <button className="btn btn-ghost" style={{ width: '100%', marginTop: 12, fontSize: 12 }} onClick={() => setShowModal(true)}>
                Edit Today's Sleep
              </button>
            </div>
          ) : (
            <div className="card sleep__empty-card">
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <Moon size={48} color="var(--accent-secondary)" style={{ opacity: 0.4, marginBottom: 12 }} />
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, marginBottom: 6 }}>No sleep logged today</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Track your sleep for better insights</div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Moon size={15} /> Log Sleep</button>
              </div>
            </div>
          )}
        </div>

        {/* 7-day chart */}
        <div className="section">
          <div className="section-title">7-DAY SLEEP</div>
          <div className="card" style={{ padding: '16px 8px 8px' }}>
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={weekData}>
                <defs>
                  <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent-secondary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--accent-secondary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 12]} />
                <ReferenceLine y={goal} stroke="rgba(245,158,11,0.4)" strokeDasharray="4 3" label={{ value: `Goal ${goal}h`, fill: 'var(--accent-tertiary)', fontSize: 9, fontFamily: 'var(--font-mono)' }} />
                <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                  <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: 8, padding: '6px 10px' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-secondary)' }}>{label}: {payload[0].value?.toFixed(1)}h</div>
                  </div>
                ) : null} />
                <Area type="monotone" dataKey="hours" stroke="var(--accent-secondary)" strokeWidth={2} fill="url(#sleepGrad)" dot={{ fill: 'var(--accent-secondary)', r: 3, strokeWidth: 0 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Averages */}
        <div className="section">
          <div className="section-title">30-DAY AVERAGES</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="card" style={{ textAlign: 'center', padding: '16px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: 'var(--accent-secondary)' }}>{avgSleep}h</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Avg Duration</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 2, marginBottom: 4 }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} size={14} fill={i <= Math.round(avgQuality) ? QUALITY_COLORS[Math.round(avgQuality) - 1] : 'transparent'} color={i <= Math.round(avgQuality) ? QUALITY_COLORS[Math.round(avgQuality) - 1] : 'var(--text-muted)'} />
                ))}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: QUALITY_COLORS[Math.round(avgQuality) - 1] || 'var(--text-muted)' }}>{avgQuality}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Avg Quality</div>
            </div>
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="section">
            <div className="section-title">HISTORY</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.slice(0, 7).map(entry => (
                <div key={entry.id} className="card sleep__history-row">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', width: 60 }}>{format(new Date(entry.date + 'T00:00:00'), 'MMM d')}</div>
                  <div style={{ flex: 1 }}>
                    <div className="progress-track" style={{ height: 5 }}>
                      <div className="progress-fill" style={{ width: `${Math.min((entry.duration_hours / goal) * 100, 100)}%`, background: entry.duration_hours >= goal ? 'var(--accent-success)' : 'var(--accent-secondary)' }} />
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: entry.duration_hours >= goal ? 'var(--accent-success)' : 'var(--text-secondary)', width: 40, textAlign: 'right' }}>{(entry.duration_hours || 0).toFixed(1)}h</div>
                  <div style={{ marginLeft: 8 }}>
                    {[1, 2, 3, 4, 5].map(i => <Star key={i} size={10} fill={i <= (entry.quality || 0) ? QUALITY_COLORS[(entry.quality || 1) - 1] : 'transparent'} color={i <= (entry.quality || 0) ? QUALITY_COLORS[(entry.quality || 1) - 1] : 'var(--border-panel)'} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showModal && <SleepModal existing={todaySleep} onClose={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function SleepStage({ label, pct, color }) {
  return (
    <div style={{ flex: 1, textAlign: 'center' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color }}>{pct}%</div>
      <div style={{ height: 4, background: color, borderRadius: 2, margin: '4px 4px 4px', opacity: color === 'var(--bg-elevated)' ? 0.5 : 1 }} />
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
    </div>
  );
}

function SleepModal({ existing, onClose }) {
  const [bedtime, setBedtime] = useState(existing?.bedtime || '22:30');
  const [wakeTime, setWakeTime] = useState(existing?.wake_time || '06:30');
  const [quality, setQuality] = useState(existing?.quality || 3);
  const [deepSleep, setDeepSleep] = useState(existing?.deep_sleep_pct || 20);
  const [remSleep, setRemSleep] = useState(existing?.rem_sleep_pct || 25);
  const [notes, setNotes] = useState(existing?.notes || '');
  const [saving, setSaving] = useState(false);

  const duration = (() => {
    try {
      const [bh, bm] = bedtime.split(':').map(Number);
      const [wh, wm] = wakeTime.split(':').map(Number);
      let mins = (wh * 60 + wm) - (bh * 60 + bm);
      if (mins < 0) mins += 24 * 60;
      return (mins / 60).toFixed(1);
    } catch { return '0'; }
  })();

  const save = async () => {
    setSaving(true);
    await sleepDB.save({ bedtime, wake_time: wakeTime, duration_hours: parseFloat(duration), quality, deep_sleep_pct: deepSleep, rem_sleep_pct: remSleep, notes });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>LOG SLEEP</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {/* Duration preview */}
        <div style={{ textAlign: 'center', padding: '16px', background: 'var(--bg-elevated)', borderRadius: 12, marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 700, color: 'var(--accent-secondary)' }}>{duration}h</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-display)', letterSpacing: 1.5, textTransform: 'uppercase' }}>Total Sleep</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <div className="section-title"><Moon size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />BEDTIME</div>
            <input className="input" type="time" value={bedtime} onChange={e => setBedtime(e.target.value)} />
          </div>
          <div>
            <div className="section-title"><Sun size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />WAKE UP</div>
            <input className="input" type="time" value={wakeTime} onChange={e => setWakeTime(e.target.value)} />
          </div>
        </div>

        <div className="section-title">SLEEP QUALITY</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <button key={i} onClick={() => setQuality(i)} style={{
              flex: 1, padding: '10px 0', fontSize: 10, fontFamily: 'var(--font-display)', fontWeight: 600,
              background: quality >= i ? `${QUALITY_COLORS[quality - 1]}22` : 'var(--bg-elevated)',
              border: quality >= i ? `1px solid ${QUALITY_COLORS[quality - 1]}` : '1px solid transparent',
              borderRadius: 8, cursor: 'pointer', color: quality >= i ? QUALITY_COLORS[quality - 1] : 'var(--text-muted)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            }}>
              <Star size={16} fill={quality >= i ? QUALITY_COLORS[quality - 1] : 'transparent'} color={quality >= i ? QUALITY_COLORS[quality - 1] : 'var(--text-muted)'} />
              <span style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{i}</span>
            </button>
          ))}
        </div>
        {quality > 0 && <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: QUALITY_COLORS[quality - 1], marginBottom: 14, textAlign: 'center', letterSpacing: 1, textTransform: 'uppercase' }}>{QUALITY_LABELS[quality - 1]}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <div className="section-title">DEEP SLEEP %</div>
            <input className="input" type="number" min="0" max="50" value={deepSleep} onChange={e => setDeepSleep(Number(e.target.value))} />
          </div>
          <div>
            <div className="section-title">REM SLEEP %</div>
            <input className="input" type="number" min="0" max="50" value={remSleep} onChange={e => setRemSleep(Number(e.target.value))} />
          </div>
        </div>

        <div className="section-title">NOTES (optional)</div>
        <textarea className="input" placeholder="Any dreams? Disturbances?" value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ resize: 'none', marginBottom: 16 }} />

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save Sleep'}
        </button>
      </div>
    </div>
  );
}
