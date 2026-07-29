/**
 * Algorithmic High-Quality Canvas Rescaling & Sharpening Engine
 * Includes Lanczos3 windowed sinc resampling, Bicubic interpolation,
 * and Unsharp Mask post-process filter.
 */

/**
 * Lanczos kernel function
 */
function lanczos(x, a = 3) {
  if (x === 0) return 1;
  if (Math.abs(x) >= a) return 0;
  const px = Math.PI * x;
  return (a * Math.sin(px) * Math.sin(px / a)) / (px * px);
}

/**
 * Applies Lanczos3 resampling to a source canvas/image into a target canvas.
 */
export function resampleLanczos3(sourceCanvas, targetWidth, targetHeight) {
  const srcCtx = sourceCanvas.getContext('2d');
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  const srcImgData = srcCtx.getImageData(0, 0, srcW, srcH);
  const srcData = srcImgData.data;

  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = targetWidth;
  targetCanvas.height = targetHeight;
  const targetCtx = targetCanvas.getContext('2d');
  const targetImgData = targetCtx.createImageData(targetWidth, targetHeight);
  const dstData = targetImgData.data;

  const filterSize = 3;
  const scaleX = targetWidth / srcW;
  const scaleY = targetHeight / srcH;

  for (let y = 0; y < targetHeight; y++) {
    const srcY = (y + 0.5) / scaleY - 0.5;
    const minY = Math.floor(srcY - filterSize);
    const maxY = Math.ceil(srcY + filterSize);

    for (let x = 0; x < targetWidth; x++) {
      const srcX = (x + 0.5) / scaleX - 0.5;
      const minX = Math.floor(srcX - filterSize);
      const maxX = Math.ceil(srcX + filterSize);

      let r = 0, g = 0, b = 0, a = 0;
      let totalWeight = 0;

      for (let sy = minY; sy <= maxY; sy++) {
        if (sy < 0 || sy >= srcH) continue;
        const wy = lanczos(srcY - sy, filterSize);

        for (let sx = minX; sx <= maxX; sx++) {
          if (sx < 0 || sx >= srcW) continue;
          const wx = lanczos(srcX - sx, filterSize);
          const weight = wx * wy;

          const idx = (sy * srcW + sx) * 4;
          r += srcData[idx] * weight;
          g += srcData[idx + 1] * weight;
          b += srcData[idx + 2] * weight;
          a += srcData[idx + 3] * weight;
          totalWeight += weight;
        }
      }

      const dstIdx = (y * targetWidth + x) * 4;
      if (totalWeight > 0) {
        dstData[dstIdx] = Math.min(255, Math.max(0, r / totalWeight));
        dstData[dstIdx + 1] = Math.min(255, Math.max(0, g / totalWeight));
        dstData[dstIdx + 2] = Math.min(255, Math.max(0, b / totalWeight));
        dstData[dstIdx + 3] = Math.min(255, Math.max(0, a / totalWeight));
      }
    }
  }

  targetCtx.putImageData(targetImgData, 0, 0);
  return targetCanvas;
}

/**
 * Fast multi-pass Bicubic / Smooth upscaling pass using HTML5 Canvas rendering context
 */
export function resampleBicubicFast(sourceCanvas, targetWidth, targetHeight) {
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = targetWidth;
  targetCanvas.height = targetHeight;
  const ctx = targetCanvas.getContext('2d');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

  return targetCanvas;
}

/**
 * Applies an Unsharp Mask filter to enhance edges and micro-details post-upscale.
 */
export function applyUnsharpMask(canvas, amount = 0.35, radius = 1) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Simple 3x3 Sharpening Convolution Matrix
  // [  0, -1,  0 ]
  // [ -1,  5, -1 ]
  // [  0, -1,  0 ]
  const copy = new Uint8ClampedArray(data);
  const k = amount;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      for (let c = 0; c < 3; c++) { // R, G, B
        const center = copy[idx + c];
        const top = copy[((y - 1) * w + x) * 4 + c];
        const bottom = copy[((y + 1) * w + x) * 4 + c];
        const left = copy[(y * w + (x - 1)) * 4 + c];
        const right = copy[(y * w + (x + 1)) * 4 + c];

        const sharp = center * (1 + 4 * k) - (top + bottom + left + right) * k;
        data[idx + c] = Math.min(255, Math.max(0, sharp));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Master frame upscaler function.
 */
export function upscaleCanvasFrame(
  sourceCanvas,
  scaleFactor = 2,
  algorithm = 'lanczos3',
  sharpness = 0.35
) {
  const targetW = Math.round(sourceCanvas.width * scaleFactor);
  const targetH = Math.round(sourceCanvas.height * scaleFactor);

  let upscaledCanvas;

  if (algorithm === 'lanczos3' && targetW * targetH <= 4000000) {
    // Lanczos3 for standard resolutions
    upscaledCanvas = resampleLanczos3(sourceCanvas, targetW, targetH);
  } else {
    // Fast High-Quality Bicubic for large images / high performance
    upscaledCanvas = resampleBicubicFast(sourceCanvas, targetW, targetH);
  }

  if (sharpness > 0) {
    applyUnsharpMask(upscaledCanvas, sharpness);
  }

  return upscaledCanvas;
}
