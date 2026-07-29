export const PRESETS = {
  original: [
    { label: "Original Resolution", w: null, h: null, desc: "Keep input video dimensions" }
  ],
  desktop: [
    { label: "4K Ultra HD", w: 3840, h: 2160, desc: "3840 × 2160 (16:9)" },
    { label: "2K QHD",      w: 2560, h: 1440, desc: "2560 × 1440 (16:9)" },
    { label: "Full HD 1080p", w: 1920, h: 1080, desc: "1920 × 1080 (16:9)" },
    { label: "HD 720p",     w: 1280, h: 720,  desc: "1280 × 720 (16:9)" },
  ],
  tablet: [
    { label: "iPad Pro 12.9\"", w: 2048, h: 2732, desc: "2048 × 2732 (3:4)" },
    { label: "iPad Air",       w: 1640, h: 2360, desc: "1640 × 2360 (Mobile)" },
    { label: "Surface Pro 9",  w: 2880, h: 1920, desc: "2880 × 1920 (3:2)" },
    { label: "Galaxy Tab S9",  w: 1752, h: 2800, desc: "1752 × 2800 (16:10)" },
  ],
  mobile: [
    { label: "iPhone 15 Pro Max", w: 1290, h: 2796, desc: "1290 × 2796 (Vertical)" },
    { label: "iPhone 15 / 14",    w: 1179, h: 2556, desc: "1179 × 2556 (Vertical)" },
    { label: "Galaxy S24 Ultra",  w: 1440, h: 3120, desc: "1440 × 3120 (Vertical)" },
    { label: "Pixel 8 Pro",       w: 1344, h: 2992, desc: "1344 × 2992 (Vertical)" },
  ],
};

/**
 * Calculates target width & height preserving source aspect ratio
 */
export function getTargetDimensions(srcW, srcH, presetW, presetH) {
  if (!presetW || !presetH) {
    return { width: srcW, height: srcH };
  }

  // Calculate scaling factor to fit within preset box or scale exact
  const srcRatio = srcW / srcH;
  const targetRatio = presetW / presetH;

  let finalW, finalH;

  if (srcRatio > targetRatio) {
    // Width constrained
    finalW = presetW;
    finalH = Math.round(presetW / srcRatio);
  } else {
    // Height constrained
    finalH = presetH;
    finalW = Math.round(presetH * srcRatio);
  }

  // Ensure dimensions are even numbers for video encoding compatibility
  if (finalW % 2 !== 0) finalW += 1;
  if (finalH % 2 !== 0) finalH += 1;

  return { width: finalW, height: finalH };
}

/**
 * Returns the largest crop rect (in video pixel coordinates) that fits
 * the target aspect ratio, centered in the video frame.
 */
export function computeDefaultCropRect(videoW, videoH, targetW, targetH) {
  if (!targetW || !targetH || !videoW || !videoH) {
    return null;
  }

  const targetRatio = targetW / targetH;
  const videoRatio = videoW / videoH;

  let cropW, cropH;

  if (videoRatio > targetRatio) {
    // Video is wider than target — crop horizontally
    cropH = videoH;
    cropW = Math.round(videoH * targetRatio);
  } else {
    // Video is taller than target — crop vertically
    cropW = videoW;
    cropH = Math.round(videoW / targetRatio);
  }

  // Center the crop rectangle
  const cropX = Math.round((videoW - cropW) / 2);
  const cropY = Math.round((videoH - cropH) / 2);

  return { x: cropX, y: cropY, w: cropW, h: cropH };
}
