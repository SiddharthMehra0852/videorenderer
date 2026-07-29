import { useState } from 'react';
import { upscaleCanvasFrame } from '../utils/upscalerEngine';
import { applyQualityEnhancements } from '../utils/imageEnhancer';
import { canvasToOptimizedBlob } from '../utils/sizeOptimizer';
import { seekVideo } from '../utils/canvasUtils';
import { useFFmpeg } from './useFFmpeg';

export function useUpscaler() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'processing' | 'done' | 'error'
  const [progress, setProgress] = useState(0);
  const [processedBlobs, setProcessedBlobs] = useState([]);
  const [beforeAfterUrls, setBeforeAfterUrls] = useState(null);
  const [outputVideoUrl, setOutputVideoUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const { transcodeFramesToVideo } = useFFmpeg();

  const reset = () => {
    if (beforeAfterUrls?.upscaled) URL.revokeObjectURL(beforeAfterUrls.upscaled);
    if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
    setStatus('idle');
    setProgress(0);
    setProcessedBlobs([]);
    setBeforeAfterUrls(null);
    setOutputVideoUrl(null);
    setErrorMsg(null);
  };

  /**
   * Process a source canvas through the enhancement + upscale pipeline:
   * 1. Quality Enhancement (all 11 filters)
   * 2. Resolution Upscaling (Lanczos3 / Bicubic)
   */
  function processCanvas(sourceCanvas, scaleFactor, algorithm, enhancementParams) {
    // Step 1: Draw source into a working canvas
    const workCanvas = document.createElement('canvas');
    workCanvas.width = sourceCanvas.width;
    workCanvas.height = sourceCanvas.height;
    const workCtx = workCanvas.getContext('2d');
    workCtx.drawImage(sourceCanvas, 0, 0);

    // Step 2: Apply quality enhancement filters (pixel-level)
    applyQualityEnhancements(workCanvas, enhancementParams);

    // Step 3: Upscale resolution (if scaleFactor > 1)
    if (scaleFactor > 1) {
      return upscaleCanvasFrame(workCanvas, scaleFactor, algorithm, 0);
    }

    return workCanvas;
  }

  /**
   * Upscales and enhances a single Image file
   */
  const upscaleSingleImage = async (
    imageFile,
    scaleFactor = 1,
    algorithm = 'lanczos3',
    sizeMode = 'smart_optimized',
    targetCapMB = null,
    enhancementParams = {}
  ) => {
    reset();
    setStatus('processing');
    setProgress(10);

    try {
      const img = new Image();
      const originalUrl = URL.createObjectURL(imageFile);
      img.src = originalUrl;

      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('Failed to load image.'));
      });

      setProgress(30);

      // Draw original into canvas
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = img.width;
      srcCanvas.height = img.height;
      const srcCtx = srcCanvas.getContext('2d');
      srcCtx.drawImage(img, 0, 0);

      setProgress(50);

      // Run enhancement + upscale pipeline
      const resultCanvas = processCanvas(srcCanvas, scaleFactor, algorithm, enhancementParams);

      setProgress(80);

      // Export with size control
      const optimizedBlob = await canvasToOptimizedBlob(resultCanvas, sizeMode, targetCapMB);
      const upscaledUrl = URL.createObjectURL(optimizedBlob);

      setBeforeAfterUrls({
        original: originalUrl,
        upscaled: upscaledUrl,
        origW: img.width,
        origH: img.height,
        upW: resultCanvas.width,
        upH: resultCanvas.height,
        blobSize: optimizedBlob.size,
      });

      setProcessedBlobs([optimizedBlob]);
      setProgress(100);
      setStatus('done');
    } catch (err) {
      console.error('Image enhancement/upscale error:', err);
      setErrorMsg(err.message || 'Processing failed.');
      setStatus('error');
    }
  };

  /**
   * Upscales and enhances all frames in a video file
   */
  const upscaleVideoFile = async (
    videoFile,
    fps = 30,
    scaleFactor = 2,
    algorithm = 'lanczos3',
    format = 'mp4',
    sizeMode = 'smart_optimized',
    enhancementParams = {}
  ) => {
    reset();
    setStatus('processing');
    setProgress(0);

    const video = document.createElement('video');
    video.src = URL.createObjectURL(videoFile);
    video.muted = true;

    try {
      await new Promise((res, rej) => {
        video.onloadedmetadata = res;
        video.onerror = () => rej(new Error('Failed to load video.'));
      });

      const duration = video.duration;
      const totalFrames = Math.floor(duration * fps);
      const frameInterval = 1 / fps;

      const srcCanvas = document.createElement('canvas');
      const srcCtx = srcCanvas.getContext('2d');
      srcCanvas.width = video.videoWidth;
      srcCanvas.height = video.videoHeight;

      const processedBlobs = [];

      for (let i = 0; i < totalFrames; i++) {
        await seekVideo(video, i * frameInterval);
        srcCtx.drawImage(video, 0, 0);

        const resultCanvas = processCanvas(srcCanvas, scaleFactor, algorithm, enhancementParams);
        const frameBlob = await canvasToOptimizedBlob(resultCanvas, sizeMode);
        processedBlobs.push(frameBlob);

        setProgress(Math.round(((i + 1) / totalFrames) * 70));
      }

      setProgress(75);

      // Encode enhanced frames via FFmpeg
      const videoResultBlob = await transcodeFramesToVideo(
        processedBlobs,
        fps,
        format,
        (p) => setProgress(70 + Math.round((p / 100) * 30))
      );

      const url = URL.createObjectURL(videoResultBlob);
      setOutputVideoUrl(url);
      setProcessedBlobs([videoResultBlob]);
      setProgress(100);
      setStatus('done');
      URL.revokeObjectURL(video.src);
    } catch (err) {
      console.error('Video enhancement/upscale error:', err);
      setErrorMsg(err.message || 'Video processing failed.');
      setStatus('error');
    }
  };

  return {
    status,
    progress,
    processedBlobs,
    beforeAfterUrls,
    outputVideoUrl,
    errorMsg,
    upscaleSingleImage,
    upscaleVideoFile,
    reset,
  };
}
