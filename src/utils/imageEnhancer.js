/**
 * Image Quality Enhancement Engine
 * Applies pixel-level quality improvements to an HTML5 Canvas:
 *  - Noise Reduction (Gaussian smoothing)
 *  - Brightness / Exposure
 *  - Contrast (S-curve)
 *  - Saturation / Vibrance
 *  - Color Temperature (Warm/Cool shift)
 *  - Clarity / Micro-contrast (local contrast enhancement)
 *  - Shadows Lift / Highlights Recovery
 *  - Sharpness (Unsharp Mask)
 *  - Dehaze (global contrast + saturation lift for hazy frames)
 */

/* ── Helpers ──────────────────────────────────────────────── */
function clamp(v) { return Math.min(255, Math.max(0, Math.round(v))); }

/** Convert sRGB [0-255] ↔ linear for accurate luminance maths */
function toLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** RGB → HSL */
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h, s, l];
}

/** HSL → RGB */
function hslToRgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  function hue2rgb(p, q, t) {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1/3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1/3) * 255),
  ];
}

/* ── Individual filter functions ─────────────────────────── */

/** Brightness: amount in [-100, 100] */
function applyBrightness(data, amount) {
  const t = (amount / 100) * 255;
  for (let i = 0; i < data.length; i += 4) {
    data[i]     = clamp(data[i]     + t);
    data[i + 1] = clamp(data[i + 1] + t);
    data[i + 2] = clamp(data[i + 2] + t);
  }
}

/** Contrast: amount in [-100, 100] via S-curve */
function applyContrast(data, amount) {
  const factor = (259 * (amount + 255)) / (255 * (259 - amount));
  for (let i = 0; i < data.length; i += 4) {
    data[i]     = clamp(factor * (data[i]     - 128) + 128);
    data[i + 1] = clamp(factor * (data[i + 1] - 128) + 128);
    data[i + 2] = clamp(factor * (data[i + 2] - 128) + 128);
  }
}

/** Saturation: amount in [-100, 100]. 0 = unchanged. */
function applySaturation(data, amount) {
  const s = amount / 100;
  for (let i = 0; i < data.length; i += 4) {
    const [h, sat, l] = rgbToHsl(data[i], data[i+1], data[i+2]);
    const newSat = Math.min(1, Math.max(0, sat + s));
    const [r, g, b] = hslToRgb(h, newSat, l);
    data[i] = r; data[i+1] = g; data[i+2] = b;
  }
}

/**
 * Vibrance: boosts saturation of low-saturation pixels more aggressively
 * while protecting already-saturated (skin-tone) pixels.
 * amount in [-100, 100]
 */
function applyVibrance(data, amount) {
  const v = amount / 100;
  for (let i = 0; i < data.length; i += 4) {
    const [h, sat, l] = rgbToHsl(data[i], data[i+1], data[i+2]);
    // Pixels with low existing saturation receive a bigger boost
    const boost = v * (1 - sat) * 0.8;
    const newSat = Math.min(1, Math.max(0, sat + boost));
    const [r, g, b] = hslToRgb(h, newSat, l);
    data[i] = r; data[i+1] = g; data[i+2] = b;
  }
}

/**
 * Color Temperature:
 * positive = warmer (add red, reduce blue), negative = cooler
 * amount in [-100, 100]
 */
function applyTemperature(data, amount) {
  const t = (amount / 100) * 30; // max shift of 30 per channel
  for (let i = 0; i < data.length; i += 4) {
    data[i]     = clamp(data[i]     + t);       // Red: warm↑ / cool↓
    data[i + 2] = clamp(data[i + 2] - t);       // Blue: warm↓ / cool↑
  }
}

/**
 * Shadows Lift: brighten only the dark tones.
 * amount in [0, 100]
 */
function applyShadowsLift(data, amount) {
  const lift = (amount / 100) * 80;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
    // Shadow mask: pixels below 128 luminance
    const shadowMask = Math.max(0, 1 - lum / 128);
    data[i]     = clamp(data[i]     + lift * shadowMask);
    data[i + 1] = clamp(data[i + 1] + lift * shadowMask);
    data[i + 2] = clamp(data[i + 2] + lift * shadowMask);
  }
}

/**
 * Highlights Recovery: pull back blown highlights.
 * amount in [0, 100]
 */
function applyHighlightRecovery(data, amount) {
  const pull = (amount / 100) * 80;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
    // Highlight mask: pixels above 180 luminance
    const hlMask = Math.max(0, (lum - 180) / 75);
    data[i]     = clamp(data[i]     - pull * hlMask);
    data[i + 1] = clamp(data[i + 1] - pull * hlMask);
    data[i + 2] = clamp(data[i + 2] - pull * hlMask);
  }
}

/**
 * Clarity / Micro-Contrast:
 * Increases local contrast via a high-frequency luminance boost.
 * amount in [0, 100]
 */
function applyClarity(data, width, height, amount) {
  const k = (amount / 100) * 0.5;
  if (k === 0) return;

  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;

      for (let c = 0; c < 3; c++) {
        // 3x3 average neighborhood blur
        const neighbors = [
          copy[((y-1)*width + (x-1))*4 + c], copy[((y-1)*width + x)*4 + c], copy[((y-1)*width + (x+1))*4 + c],
          copy[(y*width + (x-1))*4 + c],                                      copy[(y*width + (x+1))*4 + c],
          copy[((y+1)*width + (x-1))*4 + c], copy[((y+1)*width + x)*4 + c], copy[((y+1)*width + (x+1))*4 + c],
        ];
        const blurred = neighbors.reduce((a, b) => a + b, 0) / 8;
        const highFreq = copy[i + c] - blurred;
        data[i + c] = clamp(copy[i + c] + highFreq * k * 2);
      }
    }
  }
}

/**
 * Sharpness — Unsharp Mask convolution.
 * amount in [0, 100]
 */
function applySharpness(data, width, height, amount) {
  const k = (amount / 100) * 0.6;
  if (k === 0) return;

  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[i + c];
        const t = copy[((y-1)*width + x)*4 + c];
        const bt = copy[((y+1)*width + x)*4 + c];
        const l = copy[(y*width + (x-1))*4 + c];
        const r = copy[(y*width + (x+1))*4 + c];
        data[i + c] = clamp(center * (1 + 4*k) - (t + bt + l + r) * k);
      }
    }
  }
}

/**
 * Noise Reduction — Simple Gaussian blur pass (3x3 kernel).
 * amount in [0, 100]
 */
function applyNoiseReduction(data, width, height, amount) {
  const strength = amount / 100;
  if (strength === 0) return;

  const copy = new Uint8ClampedArray(data);
  // 3×3 Gaussian kernel weights
  const kernel = [1/16, 2/16, 1/16, 2/16, 4/16, 2/16, 1/16, 2/16, 1/16];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;

      for (let c = 0; c < 3; c++) {
        let blurred = 0;
        let ki = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            blurred += copy[((y+dy)*width + (x+dx))*4 + c] * kernel[ki++];
          }
        }
        // Blend original with blurred based on strength
        data[i + c] = clamp(copy[i + c] * (1 - strength) + blurred * strength);
      }
    }
  }
}

/**
 * Dehaze — lifts contrast and saturation to reduce atmospheric haze.
 * amount in [0, 100]
 */
function applyDehaze(data, amount) {
  // Step 1: increase contrast
  applyContrast(data, amount * 0.5);
  // Step 2: boost saturation
  applySaturation(data, amount * 0.3);
  // Step 3: lift shadows slightly
  applyShadowsLift(data, amount * 0.2);
}


/* ── Master enhancement function ─────────────────────────── */

/**
 * Applies the full suite of quality enhancement filters to a canvas in-place.
 * Returns the modified canvas.
 *
 * @param {HTMLCanvasElement} canvas - Source canvas (will be modified in-place)
 * @param {Object} params - Enhancement settings
 */
export function applyQualityEnhancements(canvas, params = {}) {
  const {
    noiseReduction    = 0,   // [0, 100]
    brightness        = 0,   // [-100, 100]
    contrast          = 0,   // [-100, 100]
    saturation        = 0,   // [-100, 100]
    vibrance          = 0,   // [-100, 100]
    temperature       = 0,   // [-100, 100]  warm+ / cool-
    shadowsLift       = 0,   // [0, 100]
    highlightRecovery = 0,   // [0, 100]
    clarity           = 0,   // [0, 100]
    sharpness         = 0,   // [0, 100]
    dehaze            = 0,   // [0, 100]
  } = params;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Apply in logical photographic pipeline order
  if (noiseReduction > 0)    applyNoiseReduction(d, w, h, noiseReduction);
  if (dehaze > 0)            applyDehaze(d, dehaze);
  if (temperature !== 0)     applyTemperature(d, temperature);
  if (shadowsLift > 0)       applyShadowsLift(d, shadowsLift);
  if (highlightRecovery > 0) applyHighlightRecovery(d, highlightRecovery);
  if (brightness !== 0)      applyBrightness(d, brightness);
  if (contrast !== 0)        applyContrast(d, contrast);
  if (saturation !== 0)      applySaturation(d, saturation);
  if (vibrance !== 0)        applyVibrance(d, vibrance);
  if (clarity > 0)           applyClarity(d, w, h, clarity);
  if (sharpness > 0)         applySharpness(d, w, h, sharpness);

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/** Default neutral params (all zeroed) */
export const DEFAULT_ENHANCEMENT_PARAMS = {
  noiseReduction:    0,
  brightness:        0,
  contrast:          0,
  saturation:        0,
  vibrance:          0,
  temperature:       0,
  shadowsLift:       0,
  highlightRecovery: 0,
  clarity:           0,
  sharpness:         0,
  dehaze:            0,
};

/** Preset packs */
export const ENHANCEMENT_PRESETS = {
  none: {
    label: 'None (No Preset)',
    ...DEFAULT_ENHANCEMENT_PARAMS,
  },
  vivid: {
    label: '🌈 Vivid & Pop',
    noiseReduction: 10, brightness: 5, contrast: 20, saturation: 30,
    vibrance: 40, temperature: 5, shadowsLift: 10, highlightRecovery: 15,
    clarity: 25, sharpness: 20, dehaze: 0,
  },
  cinematic: {
    label: '🎬 Cinematic Look',
    noiseReduction: 15, brightness: -5, contrast: 35, saturation: -10,
    vibrance: 20, temperature: 10, shadowsLift: 20, highlightRecovery: 30,
    clarity: 30, sharpness: 15, dehaze: 0,
  },
  sharp_clarity: {
    label: '🔍 Max Clarity & Sharpness',
    noiseReduction: 5, brightness: 3, contrast: 15, saturation: 10,
    vibrance: 15, temperature: 0, shadowsLift: 5, highlightRecovery: 10,
    clarity: 60, sharpness: 55, dehaze: 0,
  },
  restore: {
    label: '🔧 Old Photo Restore',
    noiseReduction: 45, brightness: 10, contrast: 25, saturation: 20,
    vibrance: 30, temperature: 8, shadowsLift: 30, highlightRecovery: 20,
    clarity: 20, sharpness: 25, dehaze: 15,
  },
  dehaze_outdoor: {
    label: '🌤️ Dehaze Outdoor',
    noiseReduction: 10, brightness: 5, contrast: 20, saturation: 25,
    vibrance: 20, temperature: 3, shadowsLift: 15, highlightRecovery: 20,
    clarity: 15, sharpness: 10, dehaze: 55,
  },
  night_enhance: {
    label: '🌙 Night / Low Light',
    noiseReduction: 55, brightness: 25, contrast: 15, saturation: 10,
    vibrance: 25, temperature: -5, shadowsLift: 50, highlightRecovery: 0,
    clarity: 20, sharpness: 15, dehaze: 0,
  },
};
