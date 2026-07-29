import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function ToastNotification({ toast }) {
  if (!toast) return null;

  const { type, message } = toast;

  return (
    <div className="toast-container">
      <div className={`toast ${type || 'info'}`}>
        {type === 'success' && <CheckCircle2 size={18} style={{ color: '#34d399' }} />}
        {type === 'error' && <AlertCircle size={18} style={{ color: '#f43f5e' }} />}
        {type === 'info' && <Info size={18} style={{ color: '#38bdf8' }} />}
        <span>{message}</span>
      </div>
    </div>
  );
}
