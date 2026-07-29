import { useState, useRef } from 'react';
import { extractFrameAsBlobWithCrop, createThumbnailPreview, seekVideo } from '../utils/canvasUtils';
import { getTargetDimensions } from '../utils/resolutionPresets';

export function useVideoToFrames() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'extracting' | 'zipping' | 'done' | 'error'
  const [progress, setProgress] = useState(0);
  const [currentFrameCount, setCurrentFrameCount] = useState(0);
  const [totalFrameEstimate, setTotalFrameEstimate] = useState(0);
  const [frames, setFrames] = useState([]); // Blob[]
  const [previews, setPreviews] = useState([]); // DataURL[]
  const [totalSizeBytes, setTotalSizeBytes] = useState(0);
  const [errorMsg, setErrorMsg] = useState(null);

  const abortRef = useRef(false);

  const cancel = () => {
    abortRef.current = true;
    setStatus('idle');
    setProgress(0);
  };

  const reset = () => {
    abortRef.current = false;
    setStatus('idle');
    setProgress(0);
    setCurrentFrameCount(0);
    setTotalFrameEstimate(0);
    setFrames([]);
    setPreviews([]);
    setTotalSizeBytes(0);
    setErrorMsg(null);
  };

  const extractFrames = async (
    videoFile,
    fps,
    targetPreset,
    cropRect = null,
    outputFormat = 'png',
    webpQuality = 0.90
  ) => {
    if (!videoFile) return;

    reset();
    setStatus('extracting');
    abortRef.current = false;

    const video = document.createElement('video');
    video.src = URL.createObjectURL(videoFile);
    video.muted = true;
    video.playsInline = true;

    try {
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Failed to load video file metadata.'));
      });

      const duration = video.duration;
      const srcW = video.videoWidth;
      const srcH = video.videoHeight;

      const targetW = targetPreset?.w || srcW;
      const targetH = targetPreset?.h || srcH;

      const frameInterval = 1 / fps;
      const totalFrames = Math.floor(duration * fps);
      setTotalFrameEstimate(totalFrames);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      const mimeType = outputFormat === 'webp' ? 'image/webp' : 'image/png';
      const qualityParam = outputFormat === 'webp' ? webpQuality : null;

      const extractedBlobs = [];
      const extractedPreviews = [];
      let accumulatedSize = 0;

      for (let i = 0; i < totalFrames; i++) {
        if (abortRef.current) {
          console.log('Extraction aborted by user.');
          return;
        }

        const timestamp = i * frameInterval;
        if (timestamp > duration) break;

        await seekVideo(video, timestamp);

        // Extract frame as PNG or WebP blob
        const blob = await extractFrameAsBlobWithCrop(
          video,
          canvas,
          ctx,
          targetW,
          targetH,
          cropRect,
          mimeType,
          qualityParam
        );
        extractedBlobs.push(blob);
        accumulatedSize += blob.size;

        // Generate preview thumbnail
        const thumbUrl = createThumbnailPreview(canvas, ctx, video, 200);
        extractedPreviews.push(thumbUrl);

        // Update progress state
        const currentCount = i + 1;
        setCurrentFrameCount(currentCount);
        setProgress(Math.round((currentCount / totalFrames) * 100));
        setTotalSizeBytes(accumulatedSize);

        // Update state in chunks for UI responsiveness
        if (i % 5 === 0 || i === totalFrames - 1) {
          setFrames([...extractedBlobs]);
          setPreviews([...extractedPreviews]);
        }
      }

      setFrames(extractedBlobs);
      setPreviews(extractedPreviews);
      setStatus('done');
      URL.revokeObjectURL(video.src);
    } catch (err) {
      console.error('Extraction error:', err);
      setErrorMsg(err.message || 'An error occurred during frame extraction.');
      setStatus('error');
    }
  };

  return {
    status,
    setStatus,
    progress,
    currentFrameCount,
    totalFrameEstimate,
    frames,
    previews,
    totalSizeBytes,
    errorMsg,
    extractFrames,
    cancel,
    reset,
  };
}
