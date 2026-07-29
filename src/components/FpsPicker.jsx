import React from 'react';
import { Gauge } from 'lucide-react';

const COMMON_FPS = [1, 5, 10, 15, 24, 30, 60];

export default function FpsPicker({ fps, setFps }) {
  const isCustom = !COMMON_FPS.includes(Number(fps));

  return (
    <div className="panel-card" style={{ padding: '1.25rem' }}>
      <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
        <Gauge size={18} className="panel-title-icon" />
        <span>Frame Rate (FPS Selector)</span>
      </div>

      <div className="fps-selector">
        {COMMON_FPS.map((value) => (
          <button
            key={value}
            className={`fps-pill ${Number(fps) === value ? 'active' : ''}`}
            onClick={() => setFps(value)}
          >
            {value} FPS
          </button>
        ))}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <input
            type="number"
            min="1"
            max="120"
            className={`custom-fps-input ${isCustom ? 'active' : ''}`}
            placeholder="Custom"
            value={fps}
            onChange={(e) => {
              const val = Math.max(1, Math.min(120, Number(e.target.value) || 1));
              setFps(val);
            }}
          />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>FPS</span>
        </div>
      </div>
    </div>
  );
}
