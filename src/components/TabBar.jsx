import React from 'react';
import { Film, Images, Sparkles } from 'lucide-react';

export default function TabBar({ activeTab, setActiveTab }) {
  return (
    <nav className="tab-bar">
      <button
        className={`tab-btn ${activeTab === 'v2f' ? 'active' : ''}`}
        onClick={() => setActiveTab('v2f')}
      >
        <Film size={16} />
        <span>Video → Frames</span>
      </button>

      <button
        className={`tab-btn ${activeTab === 'f2v' ? 'active' : ''}`}
        onClick={() => setActiveTab('f2v')}
      >
        <Images size={16} />
        <span>Frames → Video</span>
      </button>

      <button
        className={`tab-btn ${activeTab === 'upscaler' ? 'active' : ''}`}
        onClick={() => setActiveTab('upscaler')}
      >
        <Sparkles size={16} />
        <span>Upscaler</span>
      </button>
    </nav>
  );
}
