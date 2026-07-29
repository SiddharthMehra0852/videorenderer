import React from 'react';
import { Sparkles, Sliders, HardDrive, Cpu } from 'lucide-react';
import { calculateUpscaleMetrics } from '../utils/sizeOptimizer';

export default function UpscaleControls({
  scaleFactor,
  setScaleFactor,
  algorithm,
  setAlgorithm,
  sizeMode,
  setSizeMode,
  targetCapMB,
  setTargetCapMB,
  srcW = 1920,
  srcH = 1080,
}) {
  const metrics = calculateUpscaleMetrics(srcW, srcH, scaleFactor, sizeMode);

  return (
    <div className="controls-grid" style={{ marginTop: '1.5rem' }}>
      {/* 1. Scale Factor Selector */}
      <div className="panel-card" style={{ padding: '1.25rem' }}>
        <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
          <Sparkles size={18} className="panel-title-icon" />
          <span>Upscale Multiplier</span>
        </div>

        <div className="fps-selector">
          {[1.5, 2, 3, 4].map((multiplier) => (
            <button
              key={multiplier}
              className={`fps-pill ${scaleFactor === multiplier ? 'active' : ''}`}
              onClick={() => setScaleFactor(multiplier)}
            >
              {multiplier}× Upscale
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Output Dimensions: <strong>{metrics.dstW} × {metrics.dstH}</strong> ({metrics.totalPixelsRatio}× pixels)
        </div>
      </div>

      {/* 2. Upscale Algorithm Engine */}
      <div className="panel-card" style={{ padding: '1.25rem' }}>
        <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
          <Cpu size={18} className="panel-title-icon" />
          <span>Upscaling Engine</span>
        </div>

        <div className="preset-cards-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div
            className={`preset-card ${algorithm === 'lanczos3' ? 'active' : ''}`}
            onClick={() => setAlgorithm('lanczos3')}
          >
            <span className="preset-name">⚡ Lanczos3 + Sharpen</span>
            <span className="preset-dims">Crisp Edge Enhancement</span>
          </div>

          <div
            className={`preset-card ${algorithm === 'bicubic' ? 'active' : ''}`}
            onClick={() => setAlgorithm('bicubic')}
          >
            <span className="preset-name">🎨 Bicubic Smooth</span>
            <span className="preset-dims">Smooth Gradients</span>
          </div>
        </div>
      </div>

      {/* 3. Size Growth Control Selector */}
      <div className="panel-card" style={{ padding: '1.25rem', gridColumn: '1 / -1' }}>
        <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
          <HardDrive size={18} className="panel-title-icon" />
          <span>Size Growth Control ("Upscale without increasing size too much")</span>
        </div>

        <div className="format-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div
            className={`format-card ${sizeMode === 'smart_optimized' ? 'active' : ''}`}
            onClick={() => setSizeMode('smart_optimized')}
          >
            <div>
              <div className="format-title">🟢 Smart Size-Optimized</div>
              <div className="format-desc">Recommended • 2x/4x resolution with only +20% to +40% file size growth</div>
            </div>
          </div>

          <div
            className={`format-card ${sizeMode === 'lossless' ? 'active' : ''}`}
            onClick={() => setSizeMode('lossless')}
          >
            <div>
              <div className="format-title">💎 Ultra Lossless PNG</div>
              <div className="format-desc">100% Raw Pixel Stream (Larger file size)</div>
            </div>
          </div>

          <div
            className={`format-card ${sizeMode === 'target_cap' ? 'active' : ''}`}
            onClick={() => setSizeMode('target_cap')}
          >
            <div>
              <div className="format-title">🎯 Max Target Size Cap</div>
              <div className="format-desc">Specify strict MB ceiling for output</div>
            </div>
          </div>
        </div>

        {sizeMode === 'target_cap' && (
          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-main)' }}>Target File Size Limit:</span>
            <input
              type="range"
              min="2"
              max="100"
              value={targetCapMB}
              onChange={(e) => setTargetCapMB(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--accent-primary)' }}
            />
            <span style={{ fontWeight: '700', color: 'var(--accent-bright)' }}>{targetCapMB} MB</span>
          </div>
        )}
      </div>
    </div>
  );
}
