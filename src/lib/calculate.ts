import type { CalcInput, CalcResult, ShotType } from "./types";

/**
 * Pangya calc — each shot type has its own power profile (no shared dunk↔toma fudge).
 *
 * Power:
 *   windY = cos(θ) × wind × HWI_pin(shot)
 *   elevY = elev × downhillPerM|uphillFactor
 *   effective = pin ± elevY ± windY + terrain + shotAdj + powerBias(shot)
 *
 * Aim:
 *   HWI_final = HWI(effective)×shotHwiMult − elev×k
 *   aimPB = sin(θ) × wind × HWI_final + slope/curve
 *
 * Angle 0° = ตาม/ทวน, 90° = ขวาง.
 */

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

type ShotProfile = {
  shotAdjYards: number;
  shotLabel: string;
  /** Multiplier on club HWI for wind yards + aim. */
  shotHwiMult: number;
  elevHwiK: number;
  /** Yards per meter when elevation < 0. */
  downhillPerM: number;
};

/** Independent profiles — tuning one shot must not change another. */
function shotProfile(shotType: ShotType, spin: number): ShotProfile {
  if (shotType === "bs") {
    return {
      shotAdjYards: 17 + (spin - 9) * 0.35,
      shotLabel: "Backspin",
      shotHwiMult: 1.04,
      elevHwiK: 0.015,
      downhillPerM: 0.67,
    };
  }
  if (shotType === "toma") {
    return {
      shotAdjYards: 0,
      shotLabel: "Tomahawk",
      // Live: aimed 2.3y left, ball still left of pin 1.76y → true ~0.54y (×0.235).
      shotHwiMult: 0.28,
      elevHwiK: 0.01,
      // Toma: Otaku downhill 0.67; low bias default (+3) — carries farther than dunk.
      downhillPerM: 0.67,
    };
  }
  if (shotType === "cobra") {
    return {
      shotAdjYards: 0,
      shotLabel: "Cobra",
      shotHwiMult: 0.62,
      elevHwiK: 0.01,
      downhillPerM: 0.5,
    };
  }
  if (shotType === "spike") {
    return {
      shotAdjYards: 0,
      shotLabel: "Spike",
      shotHwiMult: 0.85,
      elevHwiK: 0.01,
      downhillPerM: 0.55,
    };
  }
  // Dunk: soft downhill 0.4; hard bias default (+17) — less carry than toma.
  return {
    shotAdjYards: 0,
    shotLabel: "Normal",
    shotHwiMult: 1.0,
    elevHwiK: 0.01,
    downhillPerM: 0.4,
  };
}

function hwiAtYards(clubHwi: number, clubDist: number, yards: number, mult: number) {
  const ratio = clamp(yards / Math.max(1, clubDist), 0.35, 1.15);
  return clubHwi * mult * ratio;
}

function elevYards(
  elevation: number,
  elevFactor: number,
  elevMult: number,
  downhillPerM: number,
) {
  if (elevation === 0) return 0;
  const perMeter = elevation < 0 ? downhillPerM : elevFactor;
  return elevation * perMeter * elevMult;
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
    powerBiasYards = 0,
  } = input;

  const dist = Math.max(0, distance);
  const terrain = Math.max(50, Math.min(100, terrainPct));
  const wind = Math.max(0, windSpeed);
  const spinVal = Math.max(0, spin);
  const angle = clamp(windAngle90, 0, 90);

  const rad = (angle * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const { shotAdjYards, shotLabel, shotHwiMult, elevHwiK, downhillPerM } = shotProfile(
    shotType,
    spinVal,
  );

  // Wind yards use this shot's HWI mult (dunk≠toma).
  const pinHwi = hwiAtYards(club.hwi, club.dist, dist, hwiMult * shotHwiMult);
  const windYBase = wind * cosA * pinHwi;
  const windAdjYards = windVertical === "tail" ? -windYBase : windYBase;

  const elevAdjYards = elevYards(elevation, club.elevFactor, elevMult, downhillPerM);
  const terrainAdjYards = ((100 - terrain) / 5) * 4;

  const effectiveYards = Math.max(
    0,
    dist + elevAdjYards + windAdjYards + terrainAdjYards + shotAdjYards + powerBiasYards,
  );
  const powerPct = (effectiveYards / club.dist) * 100;
  const clampedBarPct = clamp(powerPct, 0, 100);

  const hwiInit = hwiAtYards(club.hwi, club.dist, effectiveYards, hwiMult * shotHwiMult);
  const effectiveHwi = Math.max(0.05, hwiInit - elevation * elevHwiK);

  const windSideForce = wind * sinA * effectiveHwi;
  const windAimPb = windHorizontal === "right" ? -windSideForce : windSideForce;

  const slopeAimPb = -slope * slopeMult * effectiveHwi;
  const curveAimPb = -curve * 0.08;

  const totalAimPb = windAimPb + slopeAimPb + curveAimPb;
  const absAimPb = Math.abs(totalAimPb);
  const absAimGrids = absAimPb * 2.5;
  const absAimYards = absAimGrids;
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
