import { useState, useEffect, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

// Singleton: shared across all hook instances so FFmpeg loads only once
let ffmpegInstance = null;
let ffmpegLoadPromise = null;

export function useFFmpeg() {
  const [loaded, setLoaded] = useState(() => ffmpegInstance?.loaded ?? false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadFFmpeg = async () => {
    // Already loaded
    if (ffmpegInstance && ffmpegInstance.loaded) {
      setLoaded(true);
      return ffmpegInstance;
    }

    // Already loading — wait for it
    if (ffmpegLoadPromise) {
      await ffmpegLoadPromise;
      setLoaded(true);
      return ffmpegInstance;
    }

    setLoading(true);
    setError(null);

    ffmpegLoadPromise = (async () => {
      try {
        ffmpegInstance = new FFmpeg();

        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
        await ffmpegInstance.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });

        setLoaded(true);
        setLoading(false);
      } catch (err) {
        console.error('FFmpeg load error:', err);
        setError('Failed to load FFmpeg engine: ' + err.message);
        setLoading(false);
        ffmpegLoadPromise = null;
        ffmpegInstance = null;
        throw err;
      }
    })();

    await ffmpegLoadPromise;
    return ffmpegInstance;
  };

  useEffect(() => {
    if (!loaded) loadFFmpeg();
  }, []);

  /**
   * Encodes a sequence of PNG image Blobs or Files into a playable MP4 or WebM video.
   *
   * FIX NOTES:
   *  - MP4: yuv420p (not yuv444p) — required for browser/HTML5 player compatibility
   *  - WebM: -crf 0 -b:v 0 (not -lossless 1) — lossless flag broken in ffmpeg-core 0.12.6
   *  - readFile returns Uint8Array; wrap as [data], NOT [data.buffer] to avoid buffer padding
   *  - Single progress listener via on/off per call, no duplicate from loadFFmpeg
   */
  const transcodeFramesToVideo = async (blobs, fps = 30, format = 'mp4', onProgressCallback) => {
    let ffmpeg = ffmpegInstance;

    if (!ffmpeg || !ffmpeg.loaded) {
      ffmpeg = await loadFFmpeg();
      if (!ffmpeg) throw new Error('FFmpeg failed to initialize.');
    }

    // Per-call progress listener (not a permanent one — no leaks)
    const onProgressHandler = ({ progress }) => {
      const p = Math.round(progress * 100);
      if (onProgressCallback) onProgressCallback(p);
    };
    ffmpeg.on('progress', onProgressHandler);

    try {
      // 1. Write each frame to FFmpeg's virtual in-memory filesystem
      for (let i = 0; i < blobs.length; i++) {
        const filename = `frame_${String(i + 1).padStart(5, '0')}.png`;
        const data = await fetchFile(blobs[i]);
        await ffmpeg.writeFile(filename, data);
      }

      const outputFilename = `output.${format}`;

      let args;
      if (format === 'mp4') {
        /**
         * H.264 High-Quality MP4
         * ✅ -pix_fmt yuv420p — REQUIRED for browser HTML5 video playback
         *    yuv444p is not supported by browsers — videos appear corrupt/won't play
         * ✅ -crf 18 — visually lossless, widely compatible (crf 0 lossless breaks some players)
         * ✅ -preset fast — good quality/speed balance
         * ✅ -movflags +faststart — places moov atom at start for instant streaming playback
         */
        args = [
          '-r', String(fps),           // input frame rate
          '-i', 'frame_%05d.png',
          '-c:v', 'libx264',
          '-crf', '18',
          '-preset', 'fast',
          '-pix_fmt', 'yuv420p',       // ← mandatory for browser compatibility
          '-movflags', '+faststart',   // ← enables in-browser streaming
          outputFilename,
        ];
      } else {
        /**
         * VP9 High-Quality WebM
         * ✅ -crf 18 -b:v 0 — VP9 CRF mode (visually lossless)
         *    -lossless 1 is broken in ffmpeg-core 0.12.6 and produces corrupt output
         * ✅ -row-mt 1 — enables row-based multi-threading for speed
         */
        args = [
          '-r', String(fps),
          '-i', 'frame_%05d.png',
          '-c:v', 'libvpx-vp9',
          '-crf', '18',
          '-b:v', '0',                 // ← CRF mode requires b:v 0
          '-row-mt', '1',
          outputFilename,
        ];
      }

      await ffmpeg.exec(args);

      // 2. Read output — ffmpeg.readFile returns Uint8Array
      //    Use [data] NOT [data.buffer] — .buffer may include extra padding bytes
      const data = await ffmpeg.readFile(outputFilename);

      if (!data || data.length === 0) {
        throw new Error('FFmpeg produced an empty output file. Check frame images and encoding parameters.');
      }

      const mimeType = format === 'mp4' ? 'video/mp4; codecs="avc1.42E01E"' : 'video/webm; codecs="vp9"';
      const videoBlob = new Blob([data], { type: mimeType });

      // 3. Cleanup virtual FS
      for (let i = 0; i < blobs.length; i++) {
        await ffmpeg.deleteFile(`frame_${String(i + 1).padStart(5, '0')}.png`).catch(() => {});
      }
      await ffmpeg.deleteFile(outputFilename).catch(() => {});

      ffmpeg.off('progress', onProgressHandler);
      return videoBlob;

    } catch (err) {
      ffmpeg.off('progress', onProgressHandler);
      console.error('FFmpeg encoding error:', err);
      throw err;
    }
  };

  return {
    loaded,
    loading,
    error,
    loadFFmpeg,
    transcodeFramesToVideo,
  };
}
