import React, { useState, useRef } from 'react';
import { Sparkles, Download, RefreshCw, Play, Loader2, Wand2 } from 'lucide-react';
import DropZone from '../components/DropZone';
import UpscaleControls from '../components/UpscaleControls';
import EnhancementControls from '../components/EnhancementControls';
import BeforeAfterSlider from '../components/BeforeAfterSlider';
import ProgressBar from '../components/ProgressBar';
import FormatPicker from '../components/FormatPicker';
import FpsPicker from '../components/FpsPicker';
import { useUpscaler } from '../hooks/useUpscaler';
import { DEFAULT_ENHANCEMENT_PARAMS } from '../utils/imageEnhancer';

export default function UpscalerPage({ setToast }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('image'); // 'image' | 'video'

  // Upscale settings
  const [scaleFactor, setScaleFactor] = useState(2);
  const [algorithm, setAlgorithm] = useState('lanczos3');
  const [sizeMode, setSizeMode] = useState('smart_optimized');
  const [targetCapMB, setTargetCapMB] = useState(25);
  const [format, setFormat] = useState('mp4');
  const [fps, setFps] = useState(30);

  // Enhancement params
  const [enhancementParams, setEnhancementParams] = useState({ ...DEFAULT_ENHANCEMENT_PARAMS });

  const {
    status,
    progress,
    beforeAfterUrls,
    outputVideoUrl,
    processedBlobs,
    errorMsg,
    upscaleSingleImage,
    upscaleVideoFile,
    reset,
  } = useUpscaler();

  const handleFileSelect = (file) => {
    const isVideo = file.type.startsWith('video/');
    setSelectedFile(file);
    setFileType(isVideo ? 'video' : 'image');
    reset();
  };

  const handleStartProcessing = () => {
    if (!selectedFile) return;

    if (fileType === 'image') {
      upscaleSingleImage(
        selectedFile,
        scaleFactor,
        algorithm,
        sizeMode,
        targetCapMB,
        enhancementParams
      );
    } else {
      upscaleVideoFile(
        selectedFile,
        fps,
        scaleFactor,
        algorithm,
        format,
        sizeMode,
        enhancementParams
      );
    }
  };

  const handleDownload = () => {
    if (!processedBlobs || processedBlobs.length === 0) return;
    const blob = processedBlobs[0];
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = fileType === 'video' ? format : (sizeMode === 'smart_optimized' ? 'webp' : 'png');
    a.download = `enhanced_${scaleFactor}x_${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: `Downloaded enhanced ${fileType === 'video' ? 'video' : 'image'}!` });
  };

  const hasEnhancement = Object.values(enhancementParams).some((v) => v !== 0);
  const hasSomethingToDo = scaleFactor > 1 || hasEnhancement;

  return (
    <div>
      <div className="page-intro">
        <h1>✨ Image & Video Quality Enhancer</h1>
        <p>
          Denoise, correct colors, restore details, and upscale — all in-browser with zero uploads.
          Supports images and full video files.
        </p>
      </div>

      {/* File Drop */}
      <DropZone
        mode="video"
        selectedFiles={selectedFile}
        onFileSelect={handleFileSelect}
        onClear={() => {
          setSelectedFile(null);
          reset();
        }}
      />

      {selectedFile && (
        <>
          {/* Enhancement Controls */}
          <div style={{ marginTop: '1.5rem' }}>
            <EnhancementControls params={enhancementParams} setParams={setEnhancementParams} />
          </div>

          {/* Upscale Controls */}
          <UpscaleControls
            scaleFactor={scaleFactor}
            setScaleFactor={setScaleFactor}
            algorithm={algorithm}
            setAlgorithm={setAlgorithm}
            sizeMode={sizeMode}
            setSizeMode={setSizeMode}
            targetCapMB={targetCapMB}
            setTargetCapMB={setTargetCapMB}
          />

          {/* Video-only: FPS + Format */}
          {fileType === 'video' && (
            <div className="controls-grid">
              <FpsPicker fps={fps} setFps={setFps} />
              <FormatPicker format={format} setFormat={setFormat} />
            </div>
          )}

          {/* Action Button */}
          {status === 'idle' && (
            <button
              className="btn-primary"
              onClick={handleStartProcessing}
              disabled={!hasSomethingToDo}
              style={{ marginTop: '0.5rem' }}
            >
              <Wand2 size={20} />
              <span>
                {hasSomethingToDo
                  ? `Enhance${scaleFactor > 1 ? ` & Upscale ${scaleFactor}×` : ''} ${fileType === 'video' ? 'Video' : 'Image'}`
                  : 'Select an enhancement or upscale option above'}
              </span>
            </button>
          )}

          {status === 'processing' && (
            <ProgressBar
              title={`Enhancing & Upscaling ${fileType === 'video' ? 'video frames' : 'image'}...`}
              progress={progress}
            />
          )}

          {status === 'done' && (
            <>
              {/* Image: Before/After slider */}
              {fileType === 'image' && beforeAfterUrls && (
                <BeforeAfterSlider beforeAfter={beforeAfterUrls} />
              )}

              {/* Video: Preview player */}
              {fileType === 'video' && outputVideoUrl && (
                <div className="panel-card" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ marginBottom: '1rem' }}>Enhanced Video Ready</h3>
                  <div className="video-preview-container">
                    <video src={outputVideoUrl} controls autoPlay loop />
                  </div>
                </div>
              )}

              {/* Download + Reset */}
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
                <button className="btn-primary" style={{ width: 'auto' }} onClick={handleDownload}>
                  <Download size={18} />
                  <span>Download Enhanced {fileType === 'video' ? 'Video' : 'Image'}</span>
                </button>
                <button className="btn-secondary" onClick={() => { setSelectedFile(null); reset(); }}>
                  <RefreshCw size={16} />
                  <span>Process Another</span>
                </button>
              </div>
            </>
          )}

          {status === 'error' && (
            <div className="panel-card" style={{ marginTop: '1.5rem', borderColor: 'var(--accent-rose)' }}>
              <p style={{ color: 'var(--accent-rose)' }}>{errorMsg || 'Processing failed.'}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
