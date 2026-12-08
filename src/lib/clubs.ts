import type { Club, PresetKey } from "./types";

export const PRESET_KEYS: PresetKey[] = [260, 280, 300, 316];

export const CLUB_PROFILES: Record<PresetKey, Club[]> = {
  260: [
    { id: "1W", name: "1W", dist: 260, hwi: 0.78, elevFactor: 0.85, loft: 1.0 },
    { id: "2W", name: "2W", dist: 240, hwi: 0.74, elevFactor: 0.88, loft: 1.03 },
    { id: "3W", name: "3W", dist: 220, hwi: 0.7, elevFactor: 0.9, loft: 1.06 },
    { id: "2I", name: "2I", dist: 200, hwi: 0.65, elevFactor: 0.93, loft: 1.08 },
    { id: "3I", name: "3I", dist: 190, hwi: 0.63, elevFactor: 0.95, loft: 1.1 },
    { id: "4I", name: "4I", dist: 180, hwi: 0.61, elevFactor: 0.97, loft: 1.12 },
    { id: "5I", name: "5I", dist: 170, hwi: 0.59, elevFactor: 0.99, loft: 1.14 },
    { id: "6I", name: "6I", dist: 160, hwi: 0.57, elevFactor: 1.01, loft: 1.16 },
    { id: "7I", name: "7I", dist: 150, hwi: 0.55, elevFactor: 1.03, loft: 1.18 },
    { id: "8I", name: "8I", dist: 140, hwi: 0.53, elevFactor: 1.05, loft: 1.2 },
    { id: "9I", name: "9I", dist: 130, hwi: 0.51, elevFactor: 1.08, loft: 1.23 },
    { id: "PW", name: "PW", dist: 115, hwi: 0.48, elevFactor: 1.12, loft: 1.28 },
    { id: "SW", name: "SW", dist: 95, hwi: 0.44, elevFactor: 1.18, loft: 1.35 },
  ],
  280: [
    { id: "1W", name: "1W", dist: 280, hwi: 0.82, elevFactor: 0.84, loft: 1.0 },
    { id: "2W", name: "2W", dist: 256, hwi: 0.77, elevFactor: 0.87, loft: 1.03 },
    { id: "3W", name: "3W", dist: 236, hwi: 0.73, elevFactor: 0.89, loft: 1.06 },
    { id: "2I", name: "2I", dist: 214, hwi: 0.68, elevFactor: 0.92, loft: 1.08 },
    { id: "3I", name: "3I", dist: 204, hwi: 0.66, elevFactor: 0.94, loft: 1.1 },
    { id: "4I", name: "4I", dist: 194, hwi: 0.64, elevFactor: 0.96, loft: 1.12 },
    { id: "5I", name: "5I", dist: 184, hwi: 0.62, elevFactor: 0.98, loft: 1.14 },
    { id: "6I", name: "6I", dist: 174, hwi: 0.6, elevFactor: 1.0, loft: 1.16 },
    { id: "7I", name: "7I", dist: 164, hwi: 0.58, elevFactor: 1.02, loft: 1.18 },
    { id: "8I", name: "8I", dist: 152, hwi: 0.55, elevFactor: 1.05, loft: 1.2 },
    { id: "9I", name: "9I", dist: 140, hwi: 0.52, elevFactor: 1.08, loft: 1.23 },
    { id: "PW", name: "PW", dist: 124, hwi: 0.49, elevFactor: 1.12, loft: 1.28 },
    { id: "SW", name: "SW", dist: 102, hwi: 0.45, elevFactor: 1.18, loft: 1.35 },
  ],
  300: [
    { id: "1W", name: "1W", dist: 300, hwi: 0.87, elevFactor: 0.82, loft: 1.0 },
    { id: "2W", name: "2W", dist: 274, hwi: 0.81, elevFactor: 0.85, loft: 1.03 },
    { id: "3W", name: "3W", dist: 252, hwi: 0.76, elevFactor: 0.88, loft: 1.06 },
    { id: "2I", name: "2I", dist: 228, hwi: 0.71, elevFactor: 0.91, loft: 1.08 },
    { id: "3I", name: "3I", dist: 216, hwi: 0.68, elevFactor: 0.93, loft: 1.1 },
    { id: "4I", name: "4I", dist: 204, hwi: 0.66, elevFactor: 0.95, loft: 1.12 },
    { id: "5I", name: "5I", dist: 192, hwi: 0.63, elevFactor: 0.97, loft: 1.14 },
    { id: "6I", name: "6I", dist: 180, hwi: 0.61, elevFactor: 1.0, loft: 1.16 },
    { id: "7I", name: "7I", dist: 168, hwi: 0.58, elevFactor: 1.02, loft: 1.18 },
    { id: "8I", name: "8I", dist: 156, hwi: 0.56, elevFactor: 1.05, loft: 1.2 },
    { id: "9I", name: "9I", dist: 144, hwi: 0.53, elevFactor: 1.08, loft: 1.23 },
    { id: "PW", name: "PW", dist: 128, hwi: 0.5, elevFactor: 1.12, loft: 1.28 },
    { id: "SW", name: "SW", dist: 106, hwi: 0.46, elevFactor: 1.18, loft: 1.35 },
  ],
  316: [
    { id: "1W", name: "1W", dist: 316, hwi: 0.91, elevFactor: 0.81, loft: 1.0 },
    { id: "2W", name: "2W", dist: 288, hwi: 0.85, elevFactor: 0.84, loft: 1.03 },
    { id: "3W", name: "3W", dist: 264, hwi: 0.79, elevFactor: 0.87, loft: 1.06 },
    { id: "2I", name: "2I", dist: 238, hwi: 0.73, elevFactor: 0.9, loft: 1.08 },
    { id: "3I", name: "3I", dist: 226, hwi: 0.7, elevFactor: 0.92, loft: 1.1 },
    { id: "4I", name: "4I", dist: 214, hwi: 0.68, elevFactor: 0.94, loft: 1.12 },
    { id: "5I", name: "5I", dist: 202, hwi: 0.65, elevFactor: 0.97, loft: 1.14 },
    { id: "6I", name: "6I", dist: 190, hwi: 0.63, elevFactor: 0.99, loft: 1.16 },
    { id: "7I", name: "7I", dist: 178, hwi: 0.6, elevFactor: 1.02, loft: 1.18 },
    { id: "8I", name: "8I", dist: 164, hwi: 0.57, elevFactor: 1.04, loft: 1.2 },
    { id: "9I", name: "9I", dist: 150, hwi: 0.54, elevFactor: 1.07, loft: 1.23 },
    { id: "PW", name: "PW", dist: 132, hwi: 0.51, elevFactor: 1.11, loft: 1.28 },
    { id: "SW", name: "SW", dist: 110, hwi: 0.47, elevFactor: 1.17, loft: 1.35 },
  ],
};

export function cloneClubs(preset: PresetKey): Club[] {
  return CLUB_PROFILES[preset].map((c) => ({ ...c }));
}

/** Rebuild bag from 1W / 2I anchors (+ optional Lolo yards), keep HWI/loft from preset. */
export function clubsFromAnchors(
  preset: PresetKey,
  dist1W: number,
  dist2I: number,
  lolo = 0,
): Club[] {
  const base = cloneClubs(preset);
  const t1 = base.find((c) => c.id === "1W")!.dist;
  const t2 = base.find((c) => c.id === "2I")!.dist;
  const w1 = dist1W + lolo;
  const i2 = dist2I + lolo;
  const span = t2 - t1 || 1;
  return base.map((c) => {
    if (c.id === "1W") return { ...c, dist: w1 };
    if (c.id === "2I") return { ...c, dist: i2 };
    const t = (c.dist - t1) / span;
    return { ...c, dist: Math.round(w1 + t * (i2 - w1)) };
  });
}

export function compassDegFromWind(
  windAngle90: number,
  windVertical: "tail" | "head",
  windHorizontal: "left" | "right",
): number {
  if (windVertical === "tail" && windHorizontal === "right") return windAngle90;
  if (windVertical === "head" && windHorizontal === "right") return 180 - windAngle90;
  if (windVertical === "head" && windHorizontal === "left") return 180 + windAngle90;
  return 360 - windAngle90;
}

/** Inverse of compassDegFromWind — used when locking the wind-match overlay. */
export function windFromCompassDeg(deg360: number): {
  windAngle90: number;
  windVertical: "tail" | "head";
  windHorizontal: "left" | "right";
} {
  let d = ((Math.round(deg360) % 360) + 360) % 360;
  if (d <= 90) return { windVertical: "tail", windHorizontal: "right", windAngle90: d };
  if (d <= 180) return { windVertical: "head", windHorizontal: "right", windAngle90: 180 - d };
  if (d <= 270) return { windVertical: "head", windHorizontal: "left", windAngle90: d - 180 };
  return { windVertical: "tail", windHorizontal: "left", windAngle90: 360 - d };
}
