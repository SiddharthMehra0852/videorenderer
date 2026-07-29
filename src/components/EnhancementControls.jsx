import React from 'react';
import { Sliders, Palette, Sun, Droplets, Wind, Moon } from 'lucide-react';
import { ENHANCEMENT_PRESETS, DEFAULT_ENHANCEMENT_PARAMS } from '../utils/imageEnhancer';

function EnhancementSlider({ label, paramKey, params, setParams, min = 0, max = 100, unit = '' }) {
  const value = params[paramKey] ?? 0;
  const isDefault = value === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: isDefault ? 'var(--text-muted)' : 'var(--accent-bright)',
            minWidth: '2.5rem',
            textAlign: 'right',
          }}>
            {value > 0 && min < 0 ? `+${value}` : value}{unit}
          </span>
          {!isDefault && (
            <button
              title="Reset to default"
              onClick={() => setParams(p => ({ ...p, [paramKey]: 0 }))}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', fontSize: '0.7rem', padding: '0.1rem 0.25rem',
                borderRadius: '3px',
                transition: 'color 0.15s',
              }}
            >✕</button>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setParams(p => ({ ...p, [paramKey]: Number(e.target.value) }))}
        style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
      />
    </div>
  );
}

export default function EnhancementControls({ params, setParams }) {
  const hasChanges = Object.entries(params).some(([, v]) => v !== 0);

  const applyPreset = (key) => {
    const { label, ...presetParams } = ENHANCEMENT_PRESETS[key];
    setParams(presetParams);
  };

  const resetAll = () => setParams({ ...DEFAULT_ENHANCEMENT_PARAMS });

  return (
    <div className="panel-card" style={{ padding: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div className="panel-title" style={{ marginBottom: 0 }}>
          <Sliders size={18} className="panel-title-icon" />
          <span>Image Quality Enhancement</span>
        </div>
        {hasChanges && (
          <button className="btn-secondary" onClick={resetAll} style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
            Reset All
          </button>
        )}
      </div>

      {/* Preset Quick-Pick */}
      <div style={{ marginBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
          Quick Presets
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {Object.entries(ENHANCEMENT_PRESETS).map(([key, { label }]) => (
            <button
              key={key}
              className="fps-pill"
              onClick={() => applyPreset(key)}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders grouped by category */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>

        {/* Repair */}
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--accent-bright)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Wind size={12} /> Repair & Cleanup
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <EnhancementSlider label="Noise Reduction"    paramKey="noiseReduction"    params={params} setParams={setParams} min={0} max={100} />
            <EnhancementSlider label="Dehaze"             paramKey="dehaze"             params={params} setParams={setParams} min={0} max={100} />
          </div>
        </div>

        {/* Tone */}
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--accent-bright)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Sun size={12} /> Tone & Light
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <EnhancementSlider label="Brightness"         paramKey="brightness"         params={params} setParams={setParams} min={-100} max={100} />
            <EnhancementSlider label="Contrast"           paramKey="contrast"           params={params} setParams={setParams} min={-100} max={100} />
            <EnhancementSlider label="Shadows Lift"       paramKey="shadowsLift"        params={params} setParams={setParams} min={0}    max={100} />
            <EnhancementSlider label="Highlight Recovery" paramKey="highlightRecovery"  params={params} setParams={setParams} min={0}    max={100} />
          </div>
        </div>

        {/* Color */}
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--accent-bright)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Palette size={12} /> Color & Temperature
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <EnhancementSlider label="Saturation"         paramKey="saturation"         params={params} setParams={setParams} min={-100} max={100} />
            <EnhancementSlider label="Vibrance"           paramKey="vibrance"           params={params} setParams={setParams} min={-100} max={100} />
            <EnhancementSlider label="Temperature (Warm/Cool)" paramKey="temperature"   params={params} setParams={setParams} min={-100} max={100} />
          </div>
        </div>

        {/* Detail */}
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--accent-bright)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Droplets size={12} /> Detail & Sharpness
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <EnhancementSlider label="Clarity (Micro-Contrast)" paramKey="clarity"      params={params} setParams={setParams} min={0} max={100} />
            <EnhancementSlider label="Sharpness (Unsharp Mask)" paramKey="sharpness"    params={params} setParams={setParams} min={0} max={100} />
          </div>
        </div>
      </div>
    </div>
  );
}
