import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculate } from "./calculate";
import {
  CLUB_PROFILES,
  clubsFromAnchors,
  compassDegFromWind,
  windFromCompassDeg,
} from "./clubs";

const base280 = () => ({
  club: CLUB_PROFILES[280][0],
  shotType: "normal" as const,
  distance: 245.5,
  elevation: 0,
  terrainPct: 100,
  windSpeed: 5,
  windAngle90: 45,
  windVertical: "tail" as const,
  windHorizontal: "right" as const,
  slope: 0,
  spin: 9,
  curve: 0,
  hwiMult: 1,
  elevMult: 1,
  slopeMult: 0.25,
});

describe("calculate (community HWI)", () => {
  it("default 280y 1W: tail-right 45° aims left, power under 100%", () => {
    const r = calculate(base280());
    assert.equal(r.shotLabel, "Normal");
    assert.equal(r.aimArrow, "←");
    assert.ok(r.powerPct > 80 && r.powerPct < 95);
    assert.ok(r.windAdjYards < 0, "tailwind reduces yards");
    assert.ok(r.windAimPb < 0, "right wind → aim left");
    assert.equal(r.absAimYards, r.absAimGrids, "ห่างพินด้านข้าง: 1 green square ≈ 1y");
    const expectDeg = (Math.atan(r.absAimYards / 245.5) * 180) / Math.PI;
    assert.ok(Math.abs(r.aimAngleDeg - expectDeg) < 1e-9);
    // VWI ≈ cos45 * 5 * pinHwi
    const cos = Math.cos((45 * Math.PI) / 180);
    assert.ok(Math.abs(r.windAdjYards + cos * 5 * r.pinHwi) < 0.05);
  });

  it("pure crosswind 90°: no yard wind, full side aim", () => {
    const r = calculate({ ...base280(), windAngle90: 90, windHorizontal: "left" });
    assert.ok(Math.abs(r.windAdjYards) < 1e-9);
    assert.ok(r.windAimPb > 0, "left wind → aim right");
    assert.ok(Math.abs(r.windAimPb - 5 * r.effectiveHwi) < 0.05);
  });

  it("pure headwind 0°: adds yards, no side aim", () => {
    const r = calculate({
      ...base280(),
      windAngle90: 0,
      windVertical: "head",
      windHorizontal: "right",
    });
    assert.ok(r.windAdjYards > 0);
    assert.ok(Math.abs(r.windAimPb) < 1e-9);
  });

  it("terrain 95% adds +4y", () => {
    const r = calculate({ ...base280(), terrainPct: 95, windSpeed: 0 });
    assert.equal(r.terrainAdjYards, 4);
    assert.ok(Math.abs(r.effectiveYards - (245.5 + 4)) < 0.01);
  });

  it("uphill reduces HWI, downhill increases HWI", () => {
    const up = calculate({ ...base280(), elevation: 10, windSpeed: 0 });
    const down = calculate({ ...base280(), elevation: -10, windSpeed: 0 });
    assert.ok(up.effectiveHwi < down.effectiveHwi);
    assert.ok(up.elevAdjYards > 0);
    assert.ok(down.elevAdjYards < 0);
    assert.ok(Math.abs(down.elevAdjYards) < Math.abs(up.elevAdjYards));
    assert.ok(Math.abs(down.elevAdjYards - -4) < 0.01); // dunk −10m × 0.4
  });

  it("dunk and toma downhill profiles stay independent", () => {
    const dunk = calculate({ ...base280(), elevation: -10, windSpeed: 0 });
    const toma = calculate({
      ...base280(),
      shotType: "toma",
      elevation: -10,
      windSpeed: 0,
    });
    assert.ok(Math.abs(dunk.elevAdjYards - -4) < 0.01);
    assert.ok(Math.abs(toma.elevAdjYards - -6.7) < 0.01);
  });

  it("ball slope left (−) aims right (+PB)", () => {
    const r = calculate({ ...base280(), windSpeed: 0, slope: -4 });
    assert.ok(r.slopeAimPb > 0);
    assert.equal(r.aimArrow, "→");
    // breaks × slopeMod × HWI
    assert.ok(Math.abs(r.slopeAimPb - 4 * 0.25 * r.effectiveHwi) < 0.05);
  });

  it("backspin adds ~17y club modifier at spin 9", () => {
    const r = calculate({ ...base280(), shotType: "bs", windSpeed: 0 });
    assert.equal(r.shotLabel, "Backspin");
    assert.ok(Math.abs(r.shotAdjYards - 17) < 0.01);
  });

  it("tomahawk aim HWI lower than dunk; power bias is external per shot", () => {
    const dunk = calculate({ ...base280(), shotType: "normal", windSpeed: 0 });
    const toma = calculate({ ...base280(), shotType: "toma", windSpeed: 0 });
    assert.equal(dunk.shotAdjYards, 0);
    assert.equal(toma.shotAdjYards, 0);
    assert.ok(toma.effectiveHwi < dunk.effectiveHwi);
    const dunkBiased = calculate({
      ...base280(),
      shotType: "normal",
      windSpeed: 0,
      powerBiasYards: 17,
    });
    const tomaBiased = calculate({
      ...base280(),
      shotType: "toma",
      windSpeed: 0,
      powerBiasYards: 3,
    });
    assert.ok(Math.abs(dunkBiased.effectiveYards - dunk.effectiveYards - 17) < 0.01);
    assert.ok(Math.abs(tomaBiased.effectiveYards - toma.effectiveYards - 3) < 0.01);
  });
});

describe("compassDegFromWind", () => {
  it("maps quadrants", () => {
    assert.equal(compassDegFromWind(45, "tail", "right"), 45);
    assert.equal(compassDegFromWind(45, "head", "right"), 135);
    assert.equal(compassDegFromWind(45, "head", "left"), 225);
    assert.equal(compassDegFromWind(45, "tail", "left"), 315);
  });

  it("windFromCompassDeg round-trips", () => {
    for (const deg of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const w = windFromCompassDeg(deg);
      assert.equal(compassDegFromWind(w.windAngle90, w.windVertical, w.windHorizontal), deg);
    }
  });
});

describe("clubsFromAnchors", () => {
  it("sets 1W/2I and adds lolo yards", () => {
    const bag = clubsFromAnchors(280, 260, 180, 8);
    assert.equal(bag.find((c) => c.id === "1W")!.dist, 268);
    assert.equal(bag.find((c) => c.id === "2I")!.dist, 188);
  });
});
