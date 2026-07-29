import React, { useState } from 'react';
import Header from './components/Header';
import VideoToFramesPage from './pages/VideoToFramesPage';
import FramesToVideoPage from './pages/FramesToVideoPage';
import UpscalerPage from './pages/UpscalerPage';
import ToastNotification from './components/ToastNotification';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('v2f'); // 'v2f' | 'f2v' | 'upscaler'
  const [toast, setToast] = useState(null);

  const showToast = (toastData) => {
    setToast(toastData);
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  return (
    <div className="app">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="app-container">
        {activeTab === 'v2f' && <VideoToFramesPage setToast={showToast} />}
        {activeTab === 'f2v' && <FramesToVideoPage setToast={showToast} />}
        {activeTab === 'upscaler' && <UpscalerPage setToast={showToast} />}
      </main>

      <ToastNotification toast={toast} />
    </div>
  );
}
