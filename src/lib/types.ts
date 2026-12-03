export type ShotType = "normal" | "bs" | "toma" | "cobra" | "spike";
export type WindVertical = "tail" | "head";
export type WindHorizontal = "left" | "right";
export type PresetKey = 260 | 280 | 300 | 316;

export type Club = {
  id: string;
  name: string;
  dist: number;
  hwi: number;
  elevFactor: number;
  loft: number;
};

export type CalcInput = {
  club: Club;
  shotType: ShotType;
  distance: number;
  elevation: number;
  terrainPct: number;
  windSpeed: number;
  windAngle90: number;
  windVertical: WindVertical;
  windHorizontal: WindHorizontal;
  slope: number;
  spin: number;
  curve: number;
  hwiMult: number;
  elevMult: number;
  slopeMult: number;
};

export type CalcResult = {
  shotLabel: string;
  elevAdjYards: number;
  windAdjYards: number;
  shotAdjYards: number;
  terrainAdjYards: number;
  effectiveYards: number;
  powerPct: number;
  clampedBarPct: number;
  effectiveHwi: number;
  pinHwi: number;
  windAimPb: number;
  slopeAimPb: number;
  curveAimPb: number;
  totalAimPb: number;
  absAimPb: number;
  absAimGrids: number;
  aimArrow: string;
  aimDirText: string;
  overClub: boolean;
};
