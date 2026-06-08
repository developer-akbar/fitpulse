import React, { useEffect, useState } from 'react';

export default function SplashScreen() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setProgress(p => Math.min(p + 12, 90)), 100);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-void)',
      gap: 32,
    }}>
      {/* Logo */}
      <div style={{ position: 'relative', width: 80, height: 80 }}>
        <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 80, height: 80 }}>
          <circle cx="40" cy="40" r="38" stroke="rgba(0,212,255,0.2)" strokeWidth="1" />
          <circle cx="40" cy="40" r="32" stroke="rgba(0,212,255,0.4)" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M20 40 L30 28 L40 46 L50 32 L60 40" stroke="var(--accent-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="46" r="3" fill="var(--accent-primary)" />
          <circle cx="40" cy="40" r="38" stroke="var(--accent-primary)" strokeWidth="1" strokeDasharray={`${progress * 2.39} 239`} strokeLinecap="round" style={{ transformOrigin: 'center', transform: 'rotate(-90deg)', transition: 'stroke-dasharray 0.15s ease' }} />
        </svg>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, letterSpacing: 4, color: 'var(--text-primary)', textTransform: 'uppercase' }}>
          FIT<span style={{ color: 'var(--accent-primary)' }}>PULSE</span>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 3, marginTop: 4, textTransform: 'uppercase' }}>
          Initializing systems...
        </div>
      </div>

      <div style={{ width: 160, height: 2, background: 'var(--bg-elevated)', borderRadius: 1, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent-primary)', borderRadius: 1, transition: 'width 0.15s ease', boxShadow: 'var(--glow-primary)' }} />
      </div>
    </div>
  );
}
