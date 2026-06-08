import React from 'react';

export default function SparkBar({ data = [], color = 'var(--accent-primary)', height = 40, highlight = -1 }) {
  if (!data.length) return null;
  const max = Math.max(...data, 1);

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height }}>
      {data.map((v, i) => {
        const pct = v / max;
        const isHighlight = i === highlight || (highlight === -1 && i === data.length - 1);
        return (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${Math.max(pct * 100, 4)}%`,
              borderRadius: '3px 3px 0 0',
              background: isHighlight ? color : 'var(--bg-elevated)',
              boxShadow: isHighlight ? `0 0 8px ${color}60` : 'none',
              transition: 'height 0.5s ease',
            }}
          />
        );
      })}
    </div>
  );
}
