import React from 'react';
import { Video, Film } from 'lucide-react';

export default function FormatPicker({ format, setFormat }) {
  return (
    <div className="panel-card" style={{ padding: '1.25rem' }}>
      <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
        <Film size={18} className="panel-title-icon" />
        <span>Output Video Format Selector</span>
      </div>

      <div className="format-grid">
        <div
          className={`format-card ${format === 'mp4' ? 'active' : ''}`}
          onClick={() => setFormat('mp4')}
        >
          <div className="brand-icon" style={{ background: 'rgba(139, 92, 246, 0.2)', color: 'var(--accent-bright)' }}>
            <Video size={20} />
          </div>
          <div>
            <div className="format-title">MP4 Video</div>
            <div className="format-desc">H.264 Lossless • Maximum Compatibility</div>
          </div>
        </div>

        <div
          className={`format-card ${format === 'webm' ? 'active' : ''}`}
          onClick={() => setFormat('webm')}
        >
          <div className="brand-icon" style={{ background: 'rgba(56, 189, 248, 0.2)', color: 'var(--accent-cyan)' }}>
            <Film size={20} />
          </div>
          <div>
            <div className="format-title">WebM Video</div>
            <div className="format-desc">VP9 Lossless • Modern Web Standard</div>
          </div>
        </div>
      </div>
    </div>
  );
}
