import React, { useState, useRef } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { formatBytes } from '../utils/canvasUtils';

export default function BeforeAfterSlider({ beforeAfter }) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef(null);

  if (!beforeAfter) return null;

  const { original, upscaled, origW, origH, upW, upH, blobSize } = beforeAfter;

  const handleMove = (clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleTouchMove = (e) => {
    handleMove(e.touches[0].clientX);
  };

  const handleMouseMove = (e) => {
    if (e.buttons === 1) { // Left mouse down
      handleMove(e.clientX);
    }
  };

  return (
    <div className="panel-card" style={{ marginTop: '1.5rem' }}>
      <div className="panel-title" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <SlidersHorizontal size={18} className="panel-title-icon" />
          <span>Interactive Before / After Upscale Inspection</span>
        </div>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Original ({origW}×{origH}) ➔ <strong>Upscaled ({upW}×{upH}) • {formatBytes(blobSize)}</strong>
        </span>
      </div>

      <div
        ref={containerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '420px',
          overflow: 'hidden',
          borderRadius: 'var(--r-md)',
          cursor: 'ew-resize',
          userSelect: 'none',
          background: '#000',
        }}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onClick={(e) => handleMove(e.clientX)}
      >
        {/* Upscaled (Full Width Layer) */}
        <img
          src={upscaled}
          alt="Upscaled"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />

        {/* Original (Clipped Left Layer) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${sliderPosition}%`,
            height: '100%',
            overflow: 'hidden',
            borderRight: '2px solid var(--accent-bright)',
            boxShadow: '0 0 15px rgba(0,0,0,0.8)',
          }}
        >
          <img
            src={original}
            alt="Original"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: containerRef.current?.clientWidth || '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
          <span
            style={{
              position: 'absolute',
              top: '1rem',
              left: '1rem',
              background: 'rgba(0,0,0,0.75)',
              padding: '0.2rem 0.6rem',
              borderRadius: '4px',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            Original ({origW}×{origH})
          </span>
        </div>

        {/* Label for Upscaled Side */}
        <span
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'rgba(139, 92, 246, 0.85)',
            padding: '0.2rem 0.6rem',
            borderRadius: '4px',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#fff',
          }}
        >
          ✨ Upscaled ({upW}×{upH})
        </span>

        {/* Drag handle pill */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: `${sliderPosition}%`,
            transform: 'translate(-50%, -50%)',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'var(--accent-bright)',
            color: '#000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(0,0,0,0.6)',
            pointerEvents: 'none',
          }}
        >
          <SlidersHorizontal size={18} />
        </div>
      </div>
    </div>
  );
}
