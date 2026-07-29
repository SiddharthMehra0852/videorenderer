import React, { useState } from 'react';
import { Video, Download, RefreshCw, Play, Loader2 } from 'lucide-react';
import DropZone from '../components/DropZone';
import FpsPicker from '../components/FpsPicker';
import FormatPicker from '../components/FormatPicker';
import ProgressBar from '../components/ProgressBar';
import { useFramesToVideo } from '../hooks/useFramesToVideo';

export default function FramesToVideoPage({ setToast }) {
  const [imageFiles, setImageFiles] = useState([]);
  const [fps, setFps] = useState(30);
  const [format, setFormat] = useState('mp4');

  const { status, progress, videoUrl, errorMsg, loaded, encodeVideo, reset } = useFramesToVideo();

  const handleStartEncoding = () => {
    if (!imageFiles || imageFiles.length === 0) return;
    encodeVideo(imageFiles, Number(fps), format);
  };

  const handleDownloadVideo = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `rendered_video_${Date.now()}.${format}`;
    a.click();
    setToast({ type: 'success', message: `Downloaded rendered ${format.toUpperCase()} video!` });
  };

  return (
    <div>
      <div className="page-intro">
        <h1>Convert Frames to Lossless Video</h1>
        <p>
          Assemble frame sequences into smooth MP4 or WebM videos using full in-browser FFmpeg rendering.
        </p>
      </div>

      <DropZone
        mode="frames"
        selectedFiles={imageFiles}
        onFileSelect={(files) => {
          setImageFiles(files);
          reset();
        }}
        onClear={() => {
          setImageFiles([]);
          reset();
        }}
      />

      {imageFiles && imageFiles.length > 0 && (
        <>
          <div className="controls-grid" style={{ marginTop: '1.5rem' }}>
            <FpsPicker fps={fps} setFps={setFps} />
            <FormatPicker format={format} setFormat={setFormat} />
          </div>

          {status === 'idle' && (
            <button
              className="btn-primary"
              onClick={handleStartEncoding}
              disabled={!loaded}
            >
              {!loaded ? (
                <>
                  <Loader2 size={20} className="spin" />
                  <span>Loading FFmpeg Engine...</span>
                </>
              ) : (
                <>
                  <Play size={20} />
                  <span>Render {format.toUpperCase()} Video ({imageFiles.length} Frames at {fps} FPS)</span>
                </>
              )}
            </button>
          )}

          {status === 'encoding' && (
            <ProgressBar
              title={`Encoding ${format.toUpperCase()} video via FFmpeg...`}
              progress={progress}
              totalEstimate={imageFiles.length}
            />
          )}

          {status === 'done' && videoUrl && (
            <div className="panel-card" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              <h3 style={{ marginBottom: '1rem' }}>Render Completed Successfully!</h3>

              <div className="video-preview-container">
                <video src={videoUrl} controls autoPlay loop />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
                <button className="btn-primary" style={{ width: 'auto' }} onClick={handleDownloadVideo}>
                  <Download size={18} />
                  <span>Download {format.toUpperCase()} Video</span>
                </button>

                <button
                  className="btn-secondary"
                  onClick={() => {
                    setImageFiles([]);
                    reset();
                  }}
                >
                  <RefreshCw size={16} />
                  <span>Render Another Sequence</span>
                </button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="panel-card" style={{ marginTop: '1.5rem', borderColor: 'var(--accent-rose)' }}>
              <p style={{ color: 'var(--accent-rose)' }}>{errorMsg || 'Encoding failed.'}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
