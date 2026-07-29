import { useState } from 'react';
import { useFFmpeg } from './useFFmpeg';

export function useFramesToVideo() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'encoding' | 'done' | 'error'
  const [progress, setProgress] = useState(0);
  const [videoBlob, setVideoBlob] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const { loaded, transcodeFramesToVideo } = useFFmpeg();

  const reset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setStatus('idle');
    setProgress(0);
    setVideoBlob(null);
    setVideoUrl(null);
    setErrorMsg(null);
  };

  const encodeVideo = async (imageFiles, fps = 30, format = 'mp4') => {
    if (!imageFiles || imageFiles.length === 0) return;

    reset();
    setStatus('encoding');
    setProgress(0);

    try {
      // Sort images naturally by filename
      const sortedFiles = [...imageFiles].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
      );

      const resultBlob = await transcodeFramesToVideo(
        sortedFiles,
        fps,
        format,
        (p) => setProgress(p)
      );

      const url = URL.createObjectURL(resultBlob);
      setVideoBlob(resultBlob);
      setVideoUrl(url);
      setStatus('done');
    } catch (err) {
      console.error('Video encoding failed:', err);
      setErrorMsg(err.message || 'Failed to encode frames into video.');
      setStatus('error');
    }
  };

  return {
    status,
    progress,
    videoBlob,
    videoUrl,
    errorMsg,
    loaded,
    encodeVideo,
    reset,
  };
}
