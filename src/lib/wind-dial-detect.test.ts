import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { detectWindDialDeg } from "./wind-dial-detect";

class FakeImageData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  constructor(w: number, h: number) {
    this.width = w;
    this.height = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }
}

function paintArrow(deg: number, size = 120, withRedTip = true) {
  const img = new FakeImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = 230;
    img.data[i + 1] = 235;
    img.data[i + 2] = 240;
    img.data[i + 3] = 255;
  }
  const cx = size / 2;
  const cy = size / 2;
  // Dark face — old detector treated this as arrow blue.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > size * 0.38 || d < size * 0.06) continue;
      const i = (y * size + x) * 4;
      img.data[i] = 20;
      img.data[i + 1] = 70;
      img.data[i + 2] = 120;
      img.data[i + 3] = 255;
    }
  }
  // Rim “blue” reflections opposite the tip (old tip-from-farthest bug).
  const opp = deg + 180;
  const oppRad = (opp * Math.PI) / 180;
  for (let t = size * 0.42; t < size * 0.48; t += 0.5) {
    const x = Math.round(cx + Math.sin(oppRad) * t);
    const y = Math.round(cy - Math.cos(oppRad) * t);
    for (let k = -2; k <= 2; k++) {
      const px = x + k;
      const py = y;
      if (px < 0 || py < 0 || px >= size || py >= size) continue;
      const i = (py * size + px) * 4;
      img.data[i] = 33;
      img.data[i + 1] = 149;
      img.data[i + 2] = 208;
      img.data[i + 3] = 255;
    }
  }
  const rad = (deg * Math.PI) / 180;
  for (let t = 10; t < size * 0.34; t++) {
    const x = Math.round(cx + Math.sin(rad) * t);
    const y = Math.round(cy - Math.cos(rad) * t);
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const px = x + ox;
        const py = y + oy;
        if (px < 0 || py < 0 || px >= size || py >= size) continue;
        const i = (py * size + px) * 4;
        img.data[i] = 55;
        img.data[i + 1] = 170;
        img.data[i + 2] = 235;
        img.data[i + 3] = 255;
      }
    }
  }
  if (withRedTip) {
    for (let t = size * 0.34; t < size * 0.4; t += 0.5) {
      const x = Math.round(cx + Math.sin(rad) * t);
      const y = Math.round(cy - Math.cos(rad) * t);
      for (let k = -1; k <= 1; k++) {
        const px = x + k;
        const py = y;
        if (px < 0 || py < 0 || px >= size || py >= size) continue;
        const i = (py * size + px) * 4;
        img.data[i] = 220;
        img.data[i + 1] = 40;
        img.data[i + 2] = 40;
        img.data[i + 3] = 255;
      }
    }
  }
  return img;
}

describe("detectWindDialDeg", () => {
  it("reads cardinal tips within ±12° (with red tip)", () => {
    for (const deg of [0, 90, 135, 180, 270, 315]) {
      const r = detectWindDialDeg(paintArrow(deg) as unknown as ImageData);
      assert.ok(r, `expected detect at ${deg}`);
      let err = Math.abs(r!.compassDeg - deg);
      if (err > 180) err = 360 - err;
      assert.ok(err <= 12, `${deg} got ${r!.compassDeg}`);
    }
  });

  it("reads SE tip without red using centroid (no rim flip)", () => {
    const r = detectWindDialDeg(paintArrow(120, 120, false) as unknown as ImageData);
    assert.ok(r, "expected blue-only detect");
    let err = Math.abs(r!.compassDeg - 120);
    if (err > 180) err = 360 - err;
    assert.ok(err <= 15, `got ${r!.compassDeg}`);
  });

  it("reads real Pangya dial crop ~120° (ทวนขวา ~60°)", async () => {
    const require = createRequire(import.meta.url);
    let sharp: typeof import("sharp");
    try {
      sharp = require("sharp");
    } catch {
      sharp = require(path.join(process.cwd(), "node_modules/next/node_modules/sharp"));
    }
    const fixture = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "fixtures",
      "wind-dial-se.png",
    );
    const { data, info } = await sharp(fixture)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const img = new FakeImageData(info.width, info.height);
    img.data.set(data);
    const r = detectWindDialDeg(img as unknown as ImageData);
    assert.ok(r, "expected detect on real dial");
    let err = Math.abs(r!.compassDeg - 120);
    if (err > 180) err = 360 - err;
    assert.ok(err <= 12, `real dial got ${r!.compassDeg}`);
  });
});
