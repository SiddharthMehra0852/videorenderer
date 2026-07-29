import React from 'react';
import { Download, Archive, CheckCircle2 } from 'lucide-react';
import { formatBytes } from '../utils/canvasUtils';

export default function FrameGrid({ previews, frames, totalBytes, onDownloadZip, isZipping, zipProgress }) {
  if (!previews || previews.length === 0) return null;

  return (
    <div className="frame-grid-section panel-card">
      <div className="frame-grid-header">
        <div>
          <h3 style={{ fontSize: '1.15rem' }}>Extracted Lossless Frames ({frames.length})</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Total Size: {formatBytes(totalBytes)} • Format: Lossless PNG
          </p>
        </div>

        <button
          className="btn-primary"
          style={{ width: 'auto', padding: '0.65rem 1.25rem', fontSize: '0.9rem' }}
          onClick={onDownloadZip}
          disabled={isZipping}
        >
          <Archive size={18} />
          <span>{isZipping ? `Zipping (${zipProgress}%)...` : 'Download All as ZIP'}</span>
        </button>
      </div>

      <div className="frame-grid">
        {previews.map((src, i) => (
          <div key={i} className="frame-card">
            <img src={src} alt={`Frame ${i + 1}`} loading="lazy" />
            <span className="frame-card-badge">#{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
