import React from 'react';
import { Video, Film, Sparkles } from 'lucide-react';
import TabBar from './TabBar';

export default function Header({ activeTab, setActiveTab }) {
  return (
    <header className="header">
      <div className="brand">
        <div className="brand-icon">
          <Film size={22} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="brand-title">VideoFrame Studio</span>
            <span className="badge-lossless">100% Lossless</span>
          </div>
        </div>
      </div>

      <TabBar activeTab={activeTab} setActiveTab={setActiveTab} />
    </header>
  );
}
