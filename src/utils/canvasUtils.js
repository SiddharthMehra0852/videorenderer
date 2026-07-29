/**
 * Zero-compression frame extraction from HTML5 Video element to Canvas.
 * Always exports as lossless PNG.
 */
export function extractFrameAsBlob(video, canvas, ctx, targetW, targetH) {
  canvas.width = targetW;
  canvas.height = targetH;
  ctx.drawImage(video, 0, 0, targetW, targetH);

  return new Promise((resolve) => {
    // ⚠️ ZERO COMPRESSION: 'image/png' is lossless and no quality parameter is passed.
    canvas.toBlob(resolve, 'image/png');
  });
}

/**
 * Unified frame extraction with crop support and format/quality selection.
 *
 * @param {string} format - 'image/png' | 'image/webp'
 * @param {number|null} quality - null for lossless PNG; 0.0–1.0 for WebP
 */
export function extractFrameAsBlobWithCrop(
  video,
  canvas,
  ctx,
  targetW,
  targetH,
  cropRect = null,
  format = 'image/png',
  quality = null
) {
  canvas.width = targetW;
  canvas.height = targetH;

  if (cropRect && cropRect.w > 0 && cropRect.h > 0) {
    // Crop source region → scale to target dimensions (one-pass)
    ctx.drawImage(
      video,
      cropRect.x, cropRect.y, cropRect.w, cropRect.h, // Source crop rectangle
      0, 0, targetW, targetH                           // Destination output canvas
    );
  } else {
    // Full frame
    ctx.drawImage(video, 0, 0, targetW, targetH);
  }

  return new Promise((resolve) => {
    if (format === 'image/webp' && quality !== null) {
      canvas.toBlob(resolve, 'image/webp', quality);
    } else if (format === 'image/webp') {
      canvas.toBlob(resolve, 'image/webp', 1.0); // WebP Lossless
    } else {
      canvas.toBlob(resolve, 'image/png'); // Lossless PNG
    }
  });
}

/**
 * Creates a low-res thumbnail string for preview purposes without mutating the full-res blob.
 */
export function createThumbnailPreview(canvas, ctx, video, thumbW = 240) {
  const thumbH = Math.round((thumbW * canvas.height) / canvas.width);
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const thumbCtx = thumbCanvas.getContext('2d');
  thumbCtx.drawImage(canvas, 0, 0, thumbW, thumbH);
  return thumbCanvas.toDataURL('image/jpeg', 0.85); // Preview thumbnail only
}

/**
 * Wait for video to seek to specific time.
 */
export function seekVideo(video, time) {
  return new Promise((resolve) => {
    const handleSeeked = () => {
      video.removeEventListener('seeked', handleSeeked);
      resolve();
    };
    video.addEventListener('seeked', handleSeeked);
    video.currentTime = time;
  });
}

/**
 * Formats bytes to human-readable string (KB, MB, GB)
 */
export function formatBytes(bytes, decimals = 1) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
