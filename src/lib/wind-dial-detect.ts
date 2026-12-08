/** Detect Pangya wind-dial arrow heading (0° = up, clockwise) from ImageData. */

export type WindDialDetectResult = {
  compassDeg: number;
  /** 0–1 confidence from tip support. */
  confidence: number;
  bluePixels: number;
};

/**
 * Bright cyan arrow body only.
 * The dark recessed dial face and chrome rim reflections also look "blue"
 * and will flip the angle ~180° if included.
 */
function isArrowBlue(r: number, g: number, b: number, a: number) {
  if (a < 200) return false;
  const lum = 0.3 * r + 0.59 * g + 0.11 * b;
  if (lum < 120) return false;
  if (r > 90) return false;
  if (g < 140 || b < 190) return false;
  if (b - r < 85 || g - r < 70) return false;
  return true;
}

function isTipRed(r: number, g: number, b: number, a: number) {
  if (a < 160) return false;
  return r > 150 && r > g + 45 && r > b + 45 && g < 140;
}

function headingFromVector(vx: number, vy: number) {
  let deg = (Math.atan2(vx, -vy) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return Math.round(deg);
}

type Pt = { x: number; y: number };

/**
 * Tip = farthest blue pixel along the centroid→from-center ray.
 * Using PCA endpoints + "farther from center" flips when rim noise sits
 * opposite the arrow and is farther out than the true tip.
 */
export function detectWindDialDeg(image: ImageData): WindDialDetectResult | null {
  const { data, width, height } = image;
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.min(cx, cy);

  const blues: Pt[] = [];
  const reds: Pt[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      const a = data[i + 3]!;
      const d = Math.hypot(x - cx, y - cy);

      // Red tip can sit near the rim; keep a wider ring.
      if (d >= maxR * 0.15 && d <= maxR * 0.92 && isTipRed(r, g, b, a)) {
        reds.push({ x, y });
        continue;
      }

      // Arrow body lives inside the dark face — cut hub + chrome rim.
      if (d < maxR * 0.22 || d > maxR * 0.7) continue;
      if (isArrowBlue(r, g, b, a)) blues.push({ x, y });
    }
  }

  if (reds.length >= 4) {
    let best = reds[0]!;
    let bestD = -1;
    for (const p of reds) {
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d > bestD) {
        bestD = d;
        best = p;
      }
    }
    return {
      compassDeg: headingFromVector(best.x - cx, best.y - cy),
      confidence: Math.min(1, reds.length / 20),
      bluePixels: blues.length,
    };
  }

  if (blues.length < 20) return null;

  let mx = 0;
  let my = 0;
  for (const p of blues) {
    mx += p.x;
    my += p.y;
  }
  mx /= blues.length;
  my /= blues.length;

  const dxm = mx - cx;
  const dym = my - cy;
  const mlen = Math.hypot(dxm, dym);
  if (mlen < maxR * 0.04) return null;

  let tip = blues[0]!;
  let bestP = -Infinity;
  for (const p of blues) {
    const proj = ((p.x - cx) * dxm + (p.y - cy) * dym) / mlen;
    if (proj > bestP) {
      bestP = proj;
      tip = p;
    }
  }

  const deg = headingFromVector(tip.x - cx, tip.y - cy);
  const tipR = Math.hypot(tip.x - cx, tip.y - cy);
  const confidence = Math.max(
    0,
    Math.min(1, (blues.length / 120) * (tipR / maxR) * (mlen / (maxR * 0.2))),
  );

  return { compassDeg: deg, confidence, bluePixels: blues.length };
}

/** Crop ImageData to a rectangle (clamped). */
export function cropImageData(
  src: ImageData,
  x0: number,
  y0: number,
  w: number,
  h: number,
): ImageData {
  const sx = Math.max(0, Math.floor(x0));
  const sy = Math.max(0, Math.floor(y0));
  const sw = Math.max(1, Math.min(Math.floor(w), src.width - sx));
  const sh = Math.max(1, Math.min(Math.floor(h), src.height - sy));
  const out = new ImageData(sw, sh);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const si = ((sy + y) * src.width + (sx + x)) * 4;
      const di = (y * sw + x) * 4;
      out.data[di] = src.data[si]!;
      out.data[di + 1] = src.data[si + 1]!;
      out.data[di + 2] = src.data[si + 2]!;
      out.data[di + 3] = src.data[si + 3]!;
    }
  }
  return out;
}

/** Default Pangya HUD wind dial sits bottom-right. */
export function bottomRightCrop(src: ImageData, frac = 0.22): ImageData {
  const side = Math.floor(Math.min(src.width, src.height) * frac);
  const x0 = src.width - side - Math.floor(src.width * 0.02);
  const y0 = src.height - side - Math.floor(src.height * 0.02);
  return cropImageData(src, x0, y0, side, side);
}

export function imageDataFromBitmap(
  bitmap: ImageBitmap | HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  maxSide = 480,
): ImageData {
  const w0 =
    "videoWidth" in bitmap && bitmap.videoWidth
      ? bitmap.videoWidth
      : "naturalWidth" in bitmap && bitmap.naturalWidth
        ? bitmap.naturalWidth
        : bitmap.width;
  const h0 =
    "videoHeight" in bitmap && bitmap.videoHeight
      ? bitmap.videoHeight
      : "naturalHeight" in bitmap && bitmap.naturalHeight
        ? bitmap.naturalHeight
        : bitmap.height;
  const scale = Math.min(1, maxSide / Math.max(w0, h0, 1));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}
