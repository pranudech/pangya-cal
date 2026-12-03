import type { CalcInput, CalcResult, ShotType } from "./types";

/**
 * Pangya calc — community HWI method (Abacus / pangyacalc / Thai guides):
 *   VWI (yards)  = cos(θ) × wind × HWI_pin
 *   Aim (PB)     = sin(θ) × wind × HWI_final
 *   HWI_final    = HWI_init − elev×k   (k=0.01 dunk/toma, 0.015 BS)
 *   Ball slope   = breaks × slopeMod × HWI_final
 *   Terrain      = +4y per 5% under 100
 * Angle 0° = ตาม/ทวน, 90° = ขวาง (Thai convention).
 */

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function shotMods(shotType: ShotType, spin: number) {
  if (shotType === "bs") {
    // Abacus ~+17y club mod for 1W BS; spin 9 baseline
    return {
      shotAdjYards: 17 + (spin - 9) * 0.35,
      shotLabel: "Backspin",
      shotHwiMult: 1.04,
      elevHwiK: 0.015,
    };
  }
  if (shotType === "toma") {
    return { shotAdjYards: -1.5, shotLabel: "Tomahawk", shotHwiMult: 1.18, elevHwiK: 0.01 };
  }
  if (shotType === "cobra") {
    return { shotAdjYards: -4.0, shotLabel: "Cobra", shotHwiMult: 0.62, elevHwiK: 0.01 };
  }
  if (shotType === "spike") {
    return { shotAdjYards: 1.5, shotLabel: "Spike", shotHwiMult: 0.85, elevHwiK: 0.01 };
  }
  return { shotAdjYards: 0, shotLabel: "Normal", shotHwiMult: 1.0, elevHwiK: 0.01 };
}

/** Approximate table HWI at a pin distance from club's max-drive HWI. */
function hwiAtYards(clubHwi: number, clubDist: number, yards: number, mult: number) {
  const ratio = clamp(yards / Math.max(1, clubDist), 0.35, 1.15);
  return clubHwi * mult * ratio;
}

export function calculate(input: CalcInput): CalcResult {
  const {
    club,
    shotType,
    distance,
    elevation,
    terrainPct,
    windSpeed,
    windAngle90,
    windVertical,
    windHorizontal,
    slope,
    spin,
    curve,
    hwiMult,
    elevMult,
    slopeMult,
  } = input;

  const dist = Math.max(0, distance);
  const terrain = Math.max(50, Math.min(100, terrainPct));
  const wind = Math.max(0, windSpeed);
  const spinVal = Math.max(0, spin);
  const angle = clamp(windAngle90, 0, 90);

  const rad = (angle * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const { shotAdjYards, shotLabel, shotHwiMult, elevHwiK } = shotMods(shotType, spinVal);
  const hwiScale = hwiMult * shotHwiMult;

  // --- Power / caliper yards ---
  // HWI at pin (ignore elev) for vertical wind force — pangyacalc step 1
  const pinHwi = hwiAtYards(club.hwi, club.dist, dist, hwiScale);
  const windYBase = wind * cosA * pinHwi;
  // ตามลม (tail/N) ลดแรง, ทวนลม (head/S) เพิ่มแรง
  const windAdjYards = windVertical === "tail" ? -windYBase : windYBase;

  const elevAdjYards = elevation * club.elevFactor * elevMult;
  // ทุก 5% ที่หายไป +4y (Thai / Abacus)
  const terrainAdjYards = ((100 - terrain) / 5) * 4;

  const effectiveYards = Math.max(
    0,
    dist + elevAdjYards + windAdjYards + terrainAdjYards + shotAdjYards,
  );
  const powerPct = (effectiveYards / club.dist) * 100;
  const clampedBarPct = clamp(powerPct, 0, 100);

  // --- Aim HWI ---
  // HWI init from adjusted pin (dist + terrain ± elev ± wind ± shot)
  const hwiInit = hwiAtYards(club.hwi, club.dist, effectiveYards, hwiScale);
  // หลุมสูง → HWI น้อยลง, หลุมต่ำ → HWI มากขึ้น
  const effectiveHwi = Math.max(0.05, hwiInit - elevation * elevHwiK);

  const windSideForce = wind * sinA * effectiveHwi;
  // ลมขวา → เล็งซ้าย (−PB)
  const windAimPb = windHorizontal === "right" ? -windSideForce : windSideForce;

  // Ball slope: breaks × slopeMod × HWI — ลูกไหลซ้าย (−) → เล็งขวา (+)
  const slopeAimPb = -slope * slopeMult * effectiveHwi;
  const curveAimPb = -curve * 0.08;

  const totalAimPb = windAimPb + slopeAimPb + curveAimPb;
  const absAimPb = Math.abs(totalAimPb);
  const absAimGrids = absAimPb * 2.5; // 1 PB ≈ 2.5 ช่องกรีน (1 ช่อง = 0.4 PB)
  // Matches in-game "ห่างพินด้านข้าง": 1 ช่องกรีน ≈ 1y
  const absAimYards = absAimGrids;
  // Same relation as game aim °: sideYards = pinDist * tan(°); ° = atan(y / pinDist)
  const aimAngleDeg =
    dist > 0 ? (Math.atan(absAimYards / dist) * 180) / Math.PI : 0;

  let aimArrow = "↑";
  let aimDirText = "เล็งตรงหลุม (Center)";
  if (absAimPb >= 0.01) {
    if (totalAimPb < 0) {
      aimArrow = "←";
      aimDirText = "เล็งซ้าย (Left)";
    } else {
      aimArrow = "→";
      aimDirText = "เล็งขวา (Right)";
    }
  }

  return {
    shotLabel,
    elevAdjYards,
    windAdjYards,
    shotAdjYards,
    terrainAdjYards,
    effectiveYards,
    powerPct,
    clampedBarPct,
    effectiveHwi,
    pinHwi,
    windAimPb,
    slopeAimPb,
    curveAimPb,
    totalAimPb,
    absAimPb,
    absAimGrids,
    absAimYards,
    aimAngleDeg,
    aimArrow,
    aimDirText,
    overClub: powerPct > 100.5,
  };
}
