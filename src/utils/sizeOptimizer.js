/**
 * Size Optimizer Utility for Image & Video Upscaling
 * Enables upscaling to 2x/4x resolution without blowing up file size.
 */

/**
 * Converts a Canvas into a Blob with size-optimized format/quality encoding based on user preferences.
 */
export async function canvasToOptimizedBlob(
  canvas,
  sizeMode = 'smart_optimized',
  targetCapMB = null
) {
  if (sizeMode === 'lossless') {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  if (sizeMode === 'smart_optimized') {
    // WebP at 0.90 quality produces 2x/4x resolution at ~25% the file size of PNG
    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else canvas.toBlob(resolve, 'image/jpeg', 0.90);
        },
        'image/webp',
        0.90
      );
    });
  }

  if (sizeMode === 'target_cap' && targetCapMB) {
    const targetSizeBytes = targetCapMB * 1024 * 1024;
    let quality = 0.92;
    let blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));

    // Iteratively tune quality to stay within budget
    while (blob && blob.size > targetSizeBytes && quality > 0.40) {
      quality -= 0.10;
      blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
    }

    return blob;
  }

  // Fallback
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/**
 * Calculates estimated output resolution and size comparison
 */
export function calculateUpscaleMetrics(srcW, srcH, scaleFactor, sizeMode) {
  const dstW = Math.round(srcW * scaleFactor);
  const dstH = Math.round(srcH * scaleFactor);
  const totalPixelsRatio = (scaleFactor * scaleFactor).toFixed(1);

  let estSizeRatio;
  if (sizeMode === 'lossless') {
    estSizeRatio = `~${(scaleFactor * 1.8).toFixed(1)}x larger`;
  } else if (sizeMode === 'smart_optimized') {
    estSizeRatio = `~1.2x – 1.5x of original size (Smart Compressed)`;
  } else {
    estSizeRatio = `Capped by size budget`;
  }

  return {
    dstW,
    dstH,
    totalPixelsRatio,
    estSizeRatio,
  };
}
