import React, { useState, useCallback } from 'react';
import { Film, Play, Archive, RefreshCw } from 'lucide-react';
import DropZone from '../components/DropZone';
import FpsPicker from '../components/FpsPicker';
import ResolutionPicker from '../components/ResolutionPicker';
import OutputFormatPicker from '../components/OutputFormatPicker';
import CropPreview from '../components/CropPreview';
import ProgressBar from '../components/ProgressBar';
import FrameGrid from '../components/FrameGrid';
import { useVideoToFrames } from '../hooks/useVideoToFrames';
import { packFramesToZip } from '../utils/zipUtils';

export default function VideoToFramesPage({ setToast }) {
  const [videoFile, setVideoFile] = useState(null);
  const [fps, setFps] = useState(30);
  const [selectedPreset, setSelectedPreset] = useState({ label: 'Original Resolution', w: null, h: null });
  const [cropRect, setCropRect] = useState(null);
  const [outputFormat, setOutputFormat] = useState('png'); // 'png' | 'webp'
  const [webpQuality, setWebpQuality] = useState(0.90);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  const {
    status,
    progress,
    currentFrameCount,
    totalFrameEstimate,
    frames,
    previews,
    totalSizeBytes,
    extractFrames,
    cancel,
    reset,
  } = useVideoToFrames();

  const handleCropChange = useCallback((newCrop) => {
    setCropRect(newCrop);
  }, []);

  const handleStartExtraction = () => {
    if (!videoFile) return;
    const activeCrop = selectedPreset.w ? cropRect : null;
    extractFrames(
      videoFile,
      Number(fps),
      selectedPreset,
      activeCrop,
      outputFormat,
      webpQuality
    );
  };

  const handleDownloadZip = async () => {
    if (!frames || frames.length === 0) return;
    setIsZipping(true);
    setZipProgress(0);

    try {
      await packFramesToZip(frames, (percent) => setZipProgress(percent), 'frames', outputFormat);
      setToast({ type: 'success', message: `${outputFormat.toUpperCase()} ZIP archive generated & downloaded!` });
    } catch (err) {
      console.error('ZIP generation failed:', err);
      setToast({ type: 'error', message: 'Failed to create ZIP archive.' });
    } finally {
      setIsZipping(false);
    }
  };

  const hasCrop = selectedPreset.w !== null && selectedPreset.h !== null;

  return (
    <div>
      <div className="page-intro">
        <h1>Convert Video to Lossless PNG & WebP Frames</h1>
        <p>
          Extract frames in PNG or optimized WebP format at multiple FPS options and device resolution presets with interactive cropping.
        </p>
      </div>

      <DropZone
        mode="video"
        selectedFiles={videoFile}
        onFileSelect={(file) => {
          setVideoFile(file);
          reset();
        }}
        onClear={() => {
          setVideoFile(null);
          setCropRect(null);
          reset();
        }}
      />

      {videoFile && (
        <>
          <div className="controls-grid" style={{ marginTop: '1.5rem' }}>
            <FpsPicker fps={fps} setFps={setFps} />
            <ResolutionPicker selectedPreset={selectedPreset} setSelectedPreset={setSelectedPreset} />
          </div>

          <OutputFormatPicker
            outputFormat={outputFormat}
            setOutputFormat={setOutputFormat}
            webpQuality={webpQuality}
            setWebpQuality={setWebpQuality}
          />

          {/* Interactive Crop Preview (only when non-Original preset selected) */}
          {hasCrop && (
            <CropPreview
              videoFile={videoFile}
              selectedPreset={selectedPreset}
              onCropChange={handleCropChange}
            />
          )}

          {status === 'idle' && (
            <button className="btn-primary" onClick={handleStartExtraction} style={{ marginTop: '1rem' }}>
              <Play size={20} />
              <span>
                Extract {hasCrop ? 'Cropped' : ''} {outputFormat.toUpperCase()}{' '}
                {outputFormat === 'webp' && webpQuality === 1.0 ? 'Lossless' : ''} Frames ({fps} FPS)
              </span>
            </button>
          )}

          {status === 'extracting' && (
            <ProgressBar
              title={`Extracting ${outputFormat.toUpperCase()} frames...`}
              progress={progress}
              currentCount={currentFrameCount}
              totalEstimate={totalFrameEstimate}
              totalBytes={totalSizeBytes}
              onCancel={cancel}
            />
          )}

          {(status === 'done' || frames.length > 0) && (
            <>
              <FrameGrid
                previews={previews}
                frames={frames}
                totalBytes={totalSizeBytes}
                onDownloadZip={handleDownloadZip}
                isZipping={isZipping}
                zipProgress={zipProgress}
              />

              <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setVideoFile(null);
                    setCropRect(null);
                    reset();
                  }}
                >
                  <RefreshCw size={16} />
                  <span>Start New Extraction</span>
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
