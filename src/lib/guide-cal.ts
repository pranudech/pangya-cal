/** Fixed green-slot guide calibration (px per 1 ช่องกรีน). */

export const GUIDE_SPAN_GRIDS = 8;
export const GUIDE_PX_KEY = "pangya.guide.pxPerGrid";
export const GUIDE_OPACITY_KEY = "pangya.guide.opacity";

export const DEFAULT_PX_PER_GRID = 36;
export const MIN_PX_PER_GRID = 14;
export const MAX_PX_PER_GRID = 72;

export function clampPxPerGrid(n: number) {
  return Math.max(MIN_PX_PER_GRID, Math.min(MAX_PX_PER_GRID, Math.round(n)));
}

export function trackWidthPx(pxPerGrid: number) {
  return clampPxPerGrid(pxPerGrid) * GUIDE_SPAN_GRIDS * 2;
}

/** PiP chrome (header) + track height — keep requestWindow size stable. */
export function pipWindowSize(pxPerGrid: number) {
  const track = trackWidthPx(pxPerGrid);
  return {
    width: Math.max(420, track + 24),
    height: 168,
  };
}

export function loadPxPerGrid(): number {
  if (typeof window === "undefined") return DEFAULT_PX_PER_GRID;
  const raw = window.localStorage.getItem(GUIDE_PX_KEY);
  const n = raw ? Number(raw) : DEFAULT_PX_PER_GRID;
  return Number.isFinite(n) ? clampPxPerGrid(n) : DEFAULT_PX_PER_GRID;
}

export function savePxPerGrid(n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GUIDE_PX_KEY, String(clampPxPerGrid(n)));
}

export function loadGuideOpacity(): number {
  if (typeof window === "undefined") return 78;
  const raw = window.localStorage.getItem(GUIDE_OPACITY_KEY);
  const n = raw ? Number(raw) : 78;
  return Number.isFinite(n) ? Math.max(35, Math.min(100, Math.round(n))) : 78;
}

export function saveGuideOpacity(n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    GUIDE_OPACITY_KEY,
    String(Math.max(35, Math.min(100, Math.round(n)))),
  );
}

/** Pixel offset from track left edge for a signed grid value (0 = PIN center). */
export function gridToLeftPx(signedGrids: number, pxPerGrid: number) {
  const px = clampPxPerGrid(pxPerGrid);
  return GUIDE_SPAN_GRIDS * px + signedGrids * px;
}

/** Fixed caliper bar width (0%→100% / 0y→clubDist) in CSS pixels. */
export const CALIPER_BAR_KEY = "pangya.caliper.barPx";
export const CALIPER_OPACITY_KEY = "pangya.caliper.opacity";
export const DEFAULT_CALIPER_BAR_PX = 560;
export const MIN_CALIPER_BAR_PX = 280;
export const MAX_CALIPER_BAR_PX = 1200;

export function clampCaliperBarPx(n: number) {
  return Math.max(MIN_CALIPER_BAR_PX, Math.min(MAX_CALIPER_BAR_PX, Math.round(n)));
}

export function loadCaliperBarPx(): number {
  if (typeof window === "undefined") return DEFAULT_CALIPER_BAR_PX;
  const raw = window.localStorage.getItem(CALIPER_BAR_KEY);
  const n = raw ? Number(raw) : DEFAULT_CALIPER_BAR_PX;
  return Number.isFinite(n) ? clampCaliperBarPx(n) : DEFAULT_CALIPER_BAR_PX;
}

export function saveCaliperBarPx(n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CALIPER_BAR_KEY, String(clampCaliperBarPx(n)));
}

export function loadCaliperOpacity(): number {
  if (typeof window === "undefined") return 92;
  const raw = window.localStorage.getItem(CALIPER_OPACITY_KEY);
  const n = raw ? Number(raw) : 92;
  return Number.isFinite(n) ? Math.max(45, Math.min(100, Math.round(n))) : 92;
}

export function saveCaliperOpacity(n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    CALIPER_OPACITY_KEY,
    String(Math.max(45, Math.min(100, Math.round(n)))),
  );
}

export function caliperPipWindowSize(barPx: number) {
  const w = clampCaliperBarPx(barPx);
  return { width: Math.max(420, w + 24), height: 168 };
}

/** Per-shot power bias — dunk/toma/etc. never share one fudge value. */
export const MIN_POWER_BIAS = -8;
export const MAX_POWER_BIAS = 20;

const DEFAULT_BIAS_BY_SHOT: Record<string, number> = {
  // Swapped live tune: dunk needs the harder bar; toma the softer one.
  normal: 17,
  toma: 3,
  bs: 3,
  cobra: 3,
  spike: 3,
};

export function defaultPowerBias(shotType: string) {
  return DEFAULT_BIAS_BY_SHOT[shotType] ?? 3;
}

function powerBiasKey(shotType: string) {
  return `pangya.power.bias.${shotType}.v2`;
}

export function clampPowerBias(n: number) {
  return Math.max(MIN_POWER_BIAS, Math.min(MAX_POWER_BIAS, Math.round(n * 10) / 10));
}

export function loadPowerBias(shotType: string): number {
  const fallback = defaultPowerBias(shotType);
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(powerBiasKey(shotType));
  if (raw == null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? clampPowerBias(n) : fallback;
}

export function savePowerBias(shotType: string, n: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(powerBiasKey(shotType), String(clampPowerBias(n)));
}
