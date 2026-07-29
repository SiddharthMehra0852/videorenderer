import React from 'react';
import { Loader2, XCircle } from 'lucide-react';
import { formatBytes } from '../utils/canvasUtils';

export default function ProgressBar({
  title = 'Processing...',
  progress = 0,
  currentCount = 0,
  totalEstimate = 0,
  totalBytes = 0,
  onCancel,
}) {
  return (
    <div className="progress-card">
      <div className="progress-header">
        <span className="progress-title">
          <Loader2 size={18} className="spin" style={{ color: 'var(--accent-bright)' }} />
          <span>{title}</span>
        </span>
        {onCancel && (
          <button className="btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }} onClick={onCancel}>
            <XCircle size={14} />
            <span>Cancel</span>
          </button>
        )}
      </div>

      <div className="progress-bar-bg">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="progress-stats">
        <span>
          {totalEstimate > 0 ? `${currentCount} / ${totalEstimate} Frames (${progress}%)` : `${progress}% Complete`}
        </span>
        {totalBytes > 0 && <span>{formatBytes(totalBytes)} Lossless PNGs</span>}
      </div>
    </div>
  );
}
