import React, { useRef, useState } from 'react';
import { UploadCloud, FileVideo, Images, X, CheckCircle } from 'lucide-react';
import { formatBytes } from '../utils/canvasUtils';

export default function DropZone({ mode = 'video', selectedFiles, onFileSelect, onClear }) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if (mode === 'video') {
        onFileSelect(e.dataTransfer.files[0]);
      } else {
        onFileSelect(Array.from(e.dataTransfer.files));
      }
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      if (mode === 'video') {
        onFileSelect(e.target.files[0]);
      } else {
        onFileSelect(Array.from(e.target.files));
      }
    }
  };

  const isVideo = mode === 'video';
  const hasFile = isVideo ? !!selectedFiles : Array.isArray(selectedFiles) && selectedFiles.length > 0;

  return (
    <div className="dropzone-wrapper">
      {!hasFile ? (
        <div
          className={`dropzone ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept={isVideo ? 'video/*' : 'image/png,image/jpeg,image/webp'}
            multiple={!isVideo}
            onChange={handleChange}
            style={{ display: 'none' }}
          />

          <div className="dropzone-icon-wrapper">
            {isVideo ? <UploadCloud size={32} /> : <Images size={32} />}
          </div>

          <h3>{isVideo ? 'Drop your video file here' : 'Drop frame images here'}</h3>
          <p>or click to browse from your computer</p>

          <div className="file-specs">
            <span>{isVideo ? 'MP4, WebM, MOV, AVI' : 'PNG, JPEG, WebP'}</span>
            <span>•</span>
            <span>100% In-Browser & Private</span>
          </div>
        </div>
      ) : (
        <div className="selected-file-banner">
          <div className="file-info">
            <div className="brand-icon" style={{ background: 'rgba(52, 211, 153, 0.15)', color: '#34d399' }}>
              {isVideo ? <FileVideo size={20} /> : <Images size={20} />}
            </div>
            <div className="file-meta">
              <span className="file-name">
                {isVideo ? selectedFiles.name : `${selectedFiles.length} Frames Selected`}
              </span>
              <span className="file-detail">
                {isVideo
                  ? `${formatBytes(selectedFiles.size)} • Ready for frame extraction`
                  : `${formatBytes(selectedFiles.reduce((acc, f) => acc + f.size, 0))} Total size`}
              </span>
            </div>
          </div>

          <button className="btn-secondary" onClick={onClear} title="Remove file">
            <X size={16} />
            <span>Change</span>
          </button>
        </div>
      )}
    </div>
  );
}
