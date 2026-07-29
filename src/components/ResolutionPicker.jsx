import React, { useState } from 'react';
import { Monitor, Tablet, Smartphone, Maximize2, Sparkles } from 'lucide-react';
import { PRESETS } from '../utils/resolutionPresets';

export default function ResolutionPicker({ selectedPreset, setSelectedPreset }) {
  const [activeCategory, setActiveCategory] = useState('original');

  const categories = [
    { id: 'original', label: 'Original', icon: Sparkles },
    { id: 'desktop', label: 'Desktop', icon: Monitor },
    { id: 'tablet', label: 'Tablet', icon: Tablet },
    { id: 'mobile', label: 'Mobile Phone', icon: Smartphone },
  ];

  return (
    <div className="panel-card" style={{ padding: '1.25rem' }}>
      <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
        <Maximize2 size={18} className="panel-title-icon" />
        <span>Frame Size / Resolution Selector</span>
      </div>

      <div className="res-categories">
        {categories.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`res-cat-btn ${activeCategory === id ? 'active' : ''}`}
            onClick={() => setActiveCategory(id)}
          >
            <Icon size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            {label}
          </button>
        ))}
      </div>

      <div className="preset-cards-grid">
        {PRESETS[activeCategory]?.map((preset) => {
          const isActive =
            selectedPreset?.w === preset.w && selectedPreset?.h === preset.h;

          return (
            <div
              key={preset.label}
              className={`preset-card ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedPreset(preset)}
            >
              <span className="preset-name">{preset.label}</span>
              <span className="preset-dims">{preset.desc}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
