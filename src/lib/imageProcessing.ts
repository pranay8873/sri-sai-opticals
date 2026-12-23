export interface ProcessedImage {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

export interface BackgroundRemovalResult {
  ok: boolean;
  blob?: Blob;
  dataUrl?: string;
  width?: number;
  height?: number;
  error?: string;
}

function loadImage(source: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image.'));
    if (typeof source === 'string') {
      img.src = source;
    } else {
      img.src = URL.createObjectURL(source);
    }
  });
}

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

function sampleBackgroundColor(data: Uint8ClampedArray, width: number, height: number): { r: number; g: number; b: number } {
  // Sample from corners and edges to estimate background color
  const samples: Array<{ r: number; g: number; b: number }> = [];
  const positions = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
    [Math.floor(width / 2), 0],
    [Math.floor(width / 2), height - 1],
    [0, Math.floor(height / 2)],
    [width - 1, Math.floor(height / 2)],
  ];
  for (const [x, y] of positions) {
    const i = (y * width + x) * 4;
    samples.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
  }
  const avg = samples.reduce(
    (acc, s) => ({ r: acc.r + s.r, g: acc.g + s.g, b: acc.b + s.b }),
    { r: 0, g: 0, b: 0 }
  );
  return { r: Math.round(avg.r / samples.length), g: Math.round(avg.g / samples.length), b: Math.round(avg.b / samples.length) };
}

function findNonTransparentBounds(data: Uint8ClampedArray, width: number, height: number): { x: number; y: number; width: number; height: number } | null {
  let minX = width, minY = height, maxX = 0, maxY = 0;
  let found = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] > 0) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

export async function removeBackground(source: File | Blob | string): Promise<BackgroundRemovalResult> {
  try {
    const img = await loadImage(source);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported.');
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    const bg = sampleBackgroundColor(data, width, height);

    // Determine if background is "uniform" (simple). Compute variance of corner samples.
    const cornerColors = [
      { r: data[0], g: data[1], b: data[2] },
      { r: data[(width - 1) * 4], g: data[(width - 1) * 4 + 1], b: data[(width - 1) * 4 + 2] },
      { r: data[(height - 1) * width * 4], g: data[(height - 1) * width * 4 + 1], b: data[(height - 1) * width * 4 + 2] },
      { r: data[(height * width - 1) * 4], g: data[(height * width - 1) * 4 + 1], b: data[(height * width - 1) * 4 + 2] },
    ];
    const cornerVariance = cornerColors.reduce((acc, c) => {
      return acc + colorDistance(c.r, c.g, c.b, bg.r, bg.g, bg.b);
    }, 0) / cornerColors.length;

    // If corners are very different, background is complex -> bail out
    if (cornerVariance > 60) {
      return {
        ok: false,
        error: 'Complex background detected. Please upload a front-facing frame image on a plain, contrasting background.',
      };
    }

    // Threshold for background removal. Higher threshold = more aggressive.
    const threshold = 45;

    // First pass: mark background pixels transparent
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a === 0) continue;
      const dist = colorDistance(r, g, b, bg.r, bg.g, bg.b);
      if (dist < threshold) {
        data[i + 3] = 0;
      }
    }

    // Edge-aware smoothing: soften fringe pixels near the boundary
    // (simple alpha feathering based on distance to background)
    const featherThreshold = threshold + 20;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a === 0) continue;
      const dist = colorDistance(r, g, b, bg.r, bg.g, bg.b);
      if (dist < featherThreshold && dist >= threshold) {
        const alpha = Math.round(((dist - threshold) / (featherThreshold - threshold)) * 255);
        data[i + 3] = Math.min(data[i + 3], alpha);
      }
    }

    ctx.putImageData(imageData, 0, 0);

    const bounds = findNonTransparentBounds(data, width, height);
    if (!bounds) {
      return {
        ok: false,
        error: 'No frame detected in the image. Please upload a clearer photograph.',
      };
    }

    // Add a small padding around the frame
    const pad = Math.round(Math.min(bounds.width, bounds.height) * 0.04);
    const x = Math.max(0, bounds.x - pad);
    const y = Math.max(0, bounds.y - pad);
    const w = Math.min(width - x, bounds.width + pad * 2);
    const h = Math.min(height - y, bounds.height + pad * 2);

    const cropped = document.createElement('canvas');
    cropped.width = w;
    cropped.height = h;
    const cctx = cropped.getContext('2d');
    if (!cctx) throw new Error('Canvas not supported.');
    cctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);

    const blob = await new Promise<Blob>((resolve, reject) => {
      cropped.toBlob(b => (b ? resolve(b) : reject(new Error('Failed to encode PNG.'))), 'image/png');
    });

    const dataUrl = cropped.toDataURL('image/png');

    if (typeof source !== 'string' && source instanceof Blob) {
      // revoke object url if created
    }

    return { ok: true, blob, dataUrl, width: w, height: h };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Failed to process image.' };
  }
}

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}