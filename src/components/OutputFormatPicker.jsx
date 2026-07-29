import React from 'react';
import { Image as ImageIcon, Zap, FileCode } from 'lucide-react';

export default function OutputFormatPicker({
  outputFormat,
  setOutputFormat,
  webpQuality,
  setWebpQuality,
}) {
  const isWebP = outputFormat === 'webp';

  const presets = [
    { label: 'Lossless (100%)', quality: 1.0, desc: 'Zero quality loss (~30% smaller vs PNG)' },
    { label: 'High (90%)', quality: 0.90, desc: 'Imperceptible loss (~65% smaller vs PNG)' },
    { label: 'Balanced (80%)', quality: 0.80, desc: 'Slight compression (~75% smaller vs PNG)' },
  ];

  return (
    <div className="panel-card" style={{ padding: '1.25rem' }}>
      <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
        <FileCode size={18} className="panel-title-icon" />
        <span>Output Frame Format & Quality Selector</span>
      </div>

      <div className="format-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: isWebP ? '1rem' : 0 }}>
        <div
          className={`format-card ${outputFormat === 'png' ? 'active' : ''}`}
          onClick={() => setOutputFormat('png')}
        >
          <div className="brand-icon" style={{ background: 'rgba(139, 92, 246, 0.2)', color: 'var(--accent-bright)' }}>
            <ImageIcon size={20} />
          </div>
          <div>
            <div className="format-title">PNG Format</div>
            <div className="format-desc">100% Raw Lossless • Maximum Compatibility</div>
          </div>
        </div>

        <div
          className={`format-card ${outputFormat === 'webp' ? 'active' : ''}`}
          onClick={() => setOutputFormat('webp')}
        >
          <div className="brand-icon" style={{ background: 'rgba(56, 189, 248, 0.2)', color: 'var(--accent-cyan)' }}>
            <Zap size={20} />
          </div>
          <div>
            <div className="format-title">WebP Format</div>
            <div className="format-desc">Modern Standard • Up to 75% Smaller Files</div>
          </div>
        </div>
      </div>

      {isWebP && (
        <div style={{ background: 'var(--bg-surface)', padding: '1rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
              WebP Quality Preset:
            </span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-bright)' }}>
              {Math.round(webpQuality * 100)}% {webpQuality === 1.0 ? '(Lossless)' : ''}
            </span>
          </div>

          <div className="fps-selector" style={{ marginBottom: '1rem' }}>
            {presets.map((preset) => (
              <button
                key={preset.label}
                className={`fps-pill ${webpQuality === preset.quality ? 'active' : ''}`}
                onClick={() => setWebpQuality(preset.quality)}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Custom Quality:</span>
            <input
              type="range"
              min="0.50"
              max="1.0"
              step="0.05"
              value={webpQuality}
              onChange={(e) => setWebpQuality(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--accent-primary)' }}
            />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {Math.round(webpQuality * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
