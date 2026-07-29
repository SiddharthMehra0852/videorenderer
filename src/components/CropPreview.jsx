import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Crop, RotateCw, AlignCenter, Move } from 'lucide-react';
import { computeDefaultCropRect } from '../utils/resolutionPresets';

export default function CropPreview({ videoFile, selectedPreset, onCropChange }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [videoMeta, setVideoMeta] = useState(null); // { width, height, duration }
  const [cropPos, setCropPos] = useState({ x: 0, y: 0 }); // top-left corner in video pixels
  const [cropSize, setCropSize] = useState({ w: 0, h: 0 }); // crop width/height in video pixels
  const [isRotating, setIsRotating] = useState(false); // swapped aspect ratio
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ mouseX: 0, mouseY: 0, cropX: 0, cropY: 0 });
  const videoFrameRef = useRef(null); // stored Image/Video frame bitmap

  // Target aspect ratio from selectedPreset
  const targetW = isRotating ? (selectedPreset?.h || selectedPreset?.w) : selectedPreset?.w;
  const targetH = isRotating ? (selectedPreset?.w || selectedPreset?.h) : selectedPreset?.h;

  // 1. Load video first frame & metadata
  useEffect(() => {
    if (!videoFile) return;

    const video = document.createElement('video');
    video.src = URL.createObjectURL(videoFile);
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      video.currentTime = 0.5; // seek 0.5s to capture a non-black frame
    };

    video.onseeked = () => {
      const vW = video.videoWidth;
      const vH = video.videoHeight;
      setVideoMeta({ width: vW, height: vH, duration: video.duration });

      // Cache frame
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = vW;
      frameCanvas.height = vH;
      const fCtx = frameCanvas.getContext('2d');
      fCtx.drawImage(video, 0, 0);
      videoFrameRef.current = frameCanvas;

      URL.revokeObjectURL(video.src);
    };
  }, [videoFile]);

  // 2. Recompute default crop size & position whenever preset or orientation changes
  const resetCrop = useCallback(() => {
    if (!videoMeta || !targetW || !targetH) return;

    const defaultRect = computeDefaultCropRect(
      videoMeta.width,
      videoMeta.height,
      targetW,
      targetH
    );

    if (defaultRect) {
      setCropSize({ w: defaultRect.w, h: defaultRect.h });
      setCropPos({ x: defaultRect.x, y: defaultRect.y });
      onCropChange(defaultRect);
    }
  }, [videoMeta, targetW, targetH, onCropChange]);

  useEffect(() => {
    resetCrop();
  }, [resetCrop]);

  // 3. Render Canvas (Video Frame + Darkened Mask + Glowing Crop Box)
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !videoMeta || !videoFrameRef.current) return;

    const vW = videoMeta.width;
    const vH = videoMeta.height;

    // Display scale factor to fit video into container (max 380px height)
    const containerWidth = container.clientWidth;
    const maxDisplayH = 360;
    const scale = Math.min(containerWidth / vW, maxDisplayH / vH);

    const displayW = Math.round(vW * scale);
    const displayH = Math.round(vH * scale);

    canvas.width = displayW;
    canvas.height = displayH;

    const ctx = canvas.getContext('2d');

    // Draw video background frame
    ctx.drawImage(videoFrameRef.current, 0, 0, displayW, displayH);

    // Darkened overlay for excluded region
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, displayW, displayH);

    // Display coordinates for crop box
    const cX = Math.round(cropPos.x * scale);
    const cY = Math.round(cropPos.y * scale);
    const cW = Math.round(cropSize.w * scale);
    const cH = Math.round(cropSize.h * scale);

    // Clear (brighten) the cropped region
    ctx.save();
    ctx.beginPath();
    ctx.rect(cX, cY, cW, cH);
    ctx.clip();
    ctx.drawImage(videoFrameRef.current, 0, 0, displayW, displayH);
    ctx.restore();

    // Draw glowing border around crop box
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cX, cY, cW, cH);

    // Draw rule-of-thirds grid inside crop box
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Vertical grid lines
    ctx.moveTo(cX + cW / 3, cY); ctx.lineTo(cX + cW / 3, cY + cH);
    ctx.moveTo(cX + (cW * 2) / 3, cY); ctx.lineTo(cX + (cW * 2) / 3, cY + cH);
    // Horizontal grid lines
    ctx.moveTo(cX, cY + cH / 3); ctx.lineTo(cX + cW, cY + cH / 3);
    ctx.moveTo(cX, cY + (cH * 2) / 3); ctx.lineTo(cX + cW, cY + (cH * 2) / 3);
    ctx.stroke();
  }, [videoMeta, cropPos, cropSize]);

  useEffect(() => {
    draw();
  }, [draw]);

  // 4. Drag Handling (Mouse & Touch)
  const handleMouseDown = (e) => {
    if (!videoMeta || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scale = canvasRef.current.width / videoMeta.width;

    const mouseX = (e.clientX - rect.left) / scale;
    const mouseY = (e.clientY - rect.top) / scale;

    // Check if click is inside crop box
    if (
      mouseX >= cropPos.x &&
      mouseX <= cropPos.x + cropSize.w &&
      mouseY >= cropPos.y &&
      mouseY <= cropPos.y + cropSize.h
    ) {
      setIsDragging(true);
      dragStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        cropX: cropPos.x,
        cropY: cropPos.y,
      };
    }
  };

  const handleMouseMove = useCallback((e) => {
    if (!isDragging || !videoMeta || !canvasRef.current) return;

    const scale = canvasRef.current.width / videoMeta.width;
    const deltaX = (e.clientX - dragStartRef.current.mouseX) / scale;
    const deltaY = (e.clientY - dragStartRef.current.mouseY) / scale;

    let newX = Math.round(dragStartRef.current.cropX + deltaX);
    let newY = Math.round(dragStartRef.current.cropY + deltaY);

    // Clamp inside video dimensions
    newX = Math.max(0, Math.min(videoMeta.width - cropSize.w, newX));
    newY = Math.max(0, Math.min(videoMeta.height - cropSize.h, newY));

    setCropPos({ x: newX, y: newY });
    onCropChange({ x: newX, y: newY, w: cropSize.w, h: cropSize.h });
  }, [isDragging, videoMeta, cropSize, onCropChange]);

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove]);

  if (!videoMeta || !targetW || !targetH) return null;

  return (
    <div className="panel-card" style={{ padding: '1.25rem' }}>
      <div className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.75rem', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', itemsCenter: 'center', gap: '0.5rem' }}>
          <Crop size={18} className="panel-title-icon" />
          <span>Interactive Crop Region ({selectedPreset.label})</span>
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          <Move size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} />
          Drag box to position
        </span>
      </div>

      <div ref={containerRef} className="crop-preview-container">
        <canvas
          ref={canvasRef}
          className="crop-preview-canvas"
          onMouseDown={handleMouseDown}
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        />

        <div className="crop-badge">
          Crop: {cropSize.w} × {cropSize.h} px ➔ Target: {targetW} × {targetH} px
        </div>
      </div>

      <div className="crop-controls-bar">
        <button className="btn-secondary" onClick={resetCrop}>
          <AlignCenter size={14} />
          <span>Center Crop</span>
        </button>

        <button
          className={`btn-secondary ${isRotating ? 'active' : ''}`}
          onClick={() => setIsRotating(!isRotating)}
        >
          <RotateCw size={14} />
          <span>Rotate 90° ({isRotating ? 'Landscape' : 'Portrait'})</span>
        </button>
      </div>
    </div>
  );
}
