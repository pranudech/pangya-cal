import {
  GUIDE_SPAN_GRIDS,
  caliperPipWindowSize,
  clampCaliperBarPx,
  clampPxPerGrid,
  gridToLeftPx,
  pipWindowSize,
  trackWidthPx,
} from "./guide-cal";
import type { CalcResult } from "./types";

type SyncFn = (field: "dist" | "elev" | "wind" | "angle", value: string) => void;

declare global {
  interface Window {
    documentPictureInPicture?: {
      requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
    };
  }
}

export async function openPipHud(
  syncFromHud: SyncFn,
): Promise<{ win: Window | null; usedFallback: boolean }> {
  if (!("documentPictureInPicture" in window) || !window.documentPictureInPicture) {
    return { win: null, usedFallback: true };
  }

  try {
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: 420,
      height: 375,
    });

    pipWin.document.head.innerHTML = `
      <meta charset="UTF-8">
      <title>Pangya HUD Overlay</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
        body { background: linear-gradient(180deg, #ffffff, #eef7fb); color: #1a3348; padding: 10px; user-select: none; overflow: hidden; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding: 6px 8px; border-radius: 10px; background: linear-gradient(90deg, #1490c8, #4eb6e0 40%, #2e9e3a 75%, #e0a820); }
        .title { font-size: 11px; font-weight: 800; color: #fff; letter-spacing: 0.5px; }
        .badge { font-size: 10px; background: #fff; color: #1f7a2c; padding: 2px 8px; border-radius: 999px; font-weight: 700; border: 1px solid rgba(46,158,58,0.35); }
        .inputs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; background: #fff; padding: 7px; border-radius: 10px; border: 1.5px solid rgba(20,144,200,0.28); margin-bottom: 8px; }
        .inputs label { display: block; font-size: 9px; color: #6b8799; margin-bottom: 2px; }
        .inputs input { width: 100%; background: #f3f9fc; border: 1px solid rgba(20,144,200,0.28); color: #1a3348; font-family: monospace; font-weight: 700; font-size: 12px; padding: 3px 5px; border-radius: 6px; }
        .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
        .card { background: linear-gradient(180deg, #fff, #f3f9fc); border: 1.5px solid rgba(20,144,200,0.28); border-radius: 10px; padding: 8px 10px; }
        .card-lbl { font-size: 9px; color: #6b8799; }
        .card-val { font-family: monospace; font-size: 22px; font-weight: 800; margin-top: 2px; }
        .green { color: #1f7a2c; }
        .sky { color: #0d74a8; }
        .sub { font-size: 11px; color: #3d5a70; font-weight: 600; }
        .ruler-box { background: #fff; border: 1.5px solid rgba(20,144,200,0.28); border-radius: 10px; padding: 8px; margin-bottom: 8px; }
        .ruler-top { display: flex; justify-content: space-between; font-size: 10px; color: #a67808; margin-bottom: 5px; font-weight: 700; }
        .track { position: relative; height: 26px; background: #eef6fa; border: 1px solid rgba(20,144,200,0.28); border-radius: 6px; overflow: hidden; }
        .fill { height: 100%; background: linear-gradient(90deg, #1a3d8f 0%, #2f8fff 16%, #2fd17a 36%, #a8e63a 52%, #ffd400 68%, #ff8a00 82%, #ff3b3b 94%, #ff6b8a 100%); }
        .needle { position: absolute; top: 0; bottom: 0; width: 3px; background: #e04545; box-shadow: 0 0 8px #e04545; }
        .scale { display: flex; justify-content: space-between; font-family: monospace; font-size: 9px; color: #6b8799; margin-top: 3px; }
        .aim-track { position: relative; height: 22px; background: linear-gradient(90deg, #eef7fb, #fff, #eef8ef); border: 1px solid rgba(20,144,200,0.28); border-radius: 6px; display: flex; align-items: center; justify-content: space-between; padding: 0 10px; font-family: monospace; font-size: 9px; color: #6b8799; }
        .center-line { position: absolute; left: 50%; top: 0; bottom: 0; width: 1.5px; background: #1490c8; }
        .aim-dot { position: absolute; top: 50%; transform: translate(-50%, -50%); width: 12px; height: 12px; border-radius: 50%; background: #1490c8; border: 2px solid #fff; box-shadow: 0 0 8px rgba(20,144,200,0.45); }
      </style>
    `;

    pipWin.document.body.innerHTML = `
      <div class="header">
        <span class="title">PANGYA FLOATING HUD (ALWAYS ON TOP)</span>
        <span id="pip-club" class="badge">1W • Normal</span>
      </div>
      <div class="inputs">
        <div><label>ระยะ (y)</label><input id="pip-dist" type="number" step="0.1"></div>
        <div><label>สูง/ต่ำ (m)</label><input id="pip-elev" type="number" step="0.1"></div>
        <div><label>ลม (m)</label><input id="pip-wind" type="number" step="1"></div>
        <div><label>องศา (°)</label><input id="pip-angle" type="number" step="1" min="0" max="90"></div>
      </div>
      <div class="cards">
        <div class="card">
          <div class="card-lbl">ระยะตี</div>
          <div class="card-val green"><span id="pip-yds">247.5y</span> <span class="sub" id="pip-pct">88.4%</span></div>
        </div>
        <div class="card">
          <div class="card-lbl">จุดเล็ง (<span id="pip-grids">3.63 กรีน</span>)</div>
          <div class="card-val sky"><span id="pip-aim">← 1.45</span> <span class="sub">PB</span></div>
        </div>
      </div>
      <div class="ruler-box">
        <div class="ruler-top">
          <span>📏 ไม้บรรทัดเกจพลัง (Power Ruler)</span>
          <span id="pip-caliper-txt">247.5y</span>
        </div>
        <div class="track">
          <div id="pip-fill" class="fill" style="width:88.4%"></div>
          <div id="pip-ticks"></div>
          <div id="pip-needle" class="needle" style="left:88.4%"></div>
        </div>
        <div class="scale"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50</span><span>60</span><span>70</span><span>80</span><span>90</span><span>100%</span></div>
      </div>
      <div class="ruler-box" style="margin-bottom:0">
        <div class="ruler-top" style="color:#38bdf8">
          <span>🎯 ไม้บรรทัดเล็ง PB</span>
          <span id="pip-dir-txt">เล็งซ้าย 1.45 PB</span>
        </div>
        <div class="aim-track">
          <div class="center-line"></div>
          <span>-2PB</span><span>-1PB</span><span style="color:#1a3348;font-weight:700">PIN</span><span>+1PB</span><span>+2PB</span>
          <div id="pip-aim-dot" class="aim-dot" style="left:32%"></div>
        </div>
      </div>
    `;

    const pipTicks = pipWin.document.getElementById("pip-ticks");
    if (pipTicks) {
      let ticksHtml = "";
      for (let p = 5; p < 100; p += 5) {
        const major = p % 10 === 0;
        ticksHtml += `<div style="position:absolute;left:${p}%;top:0;height:${major ? "100%" : "50%"};width:1px;background:rgba(255,255,255,${major ? "0.45" : "0.2"})"></div>`;
      }
      pipTicks.innerHTML = ticksHtml;
    }

    pipWin.document.getElementById("pip-dist")?.addEventListener("input", (e) =>
      syncFromHud("dist", (e.target as HTMLInputElement).value),
    );
    pipWin.document.getElementById("pip-elev")?.addEventListener("input", (e) =>
      syncFromHud("elev", (e.target as HTMLInputElement).value),
    );
    pipWin.document.getElementById("pip-wind")?.addEventListener("input", (e) =>
      syncFromHud("wind", (e.target as HTMLInputElement).value),
    );
    pipWin.document.getElementById("pip-angle")?.addEventListener("input", (e) =>
      syncFromHud("angle", (e.target as HTMLInputElement).value),
    );

    return { win: pipWin, usedFallback: false };
  } catch {
    return { win: null, usedFallback: true };
  }
}

export function syncPipWindow(
  pipWin: Window,
  data: {
    clubName: string;
    distance: number;
    elevation: number;
    windSpeed: number;
    windAngle90: number;
    result: CalcResult;
  },
) {
  if (pipWin.closed) return;
  const d = pipWin.document;
  const active = d.activeElement as HTMLElement | null;
  const setIfIdle = (id: string, value: number | string) => {
    if (!active || active.id !== id) {
      const el = d.getElementById(id) as HTMLInputElement | null;
      if (el) el.value = String(value);
    }
  };
  setIfIdle("pip-dist", data.distance);
  setIfIdle("pip-elev", data.elevation);
  setIfIdle("pip-wind", data.windSpeed);
  setIfIdle("pip-angle", data.windAngle90);

  const dirThai =
    data.result.absAimPb < 0.01
      ? "เล็งตรงหลุม"
      : data.result.totalAimPb < 0
        ? "เล็งซ้าย"
        : "เล็งขวา";
  const aimMarkerPct = Math.max(4, Math.min(96, 50 + (data.result.totalAimPb / 2.5) * 50));

  const setText = (id: string, text: string) => {
    const el = d.getElementById(id);
    if (el) el.textContent = text;
  };
  setText("pip-club", `${data.clubName} • ${data.result.shotLabel}`);
  setText("pip-pct", `${data.result.powerPct.toFixed(1)}%`);
  setText("pip-yds", `${data.result.effectiveYards.toFixed(1)}y`);
  setText("pip-aim", `${data.result.aimArrow} ${data.result.absAimPb.toFixed(2)}`);
  setText(
    "pip-grids",
    `${data.result.absAimGrids.toFixed(1)} ช่อง · ${data.result.absAimYards.toFixed(1)}y`,
  );
  setText("pip-caliper-txt", `${data.result.effectiveYards.toFixed(1)}y`);
  setText(
    "pip-dir-txt",
    `${dirThai} ${data.result.absAimPb.toFixed(2)} PB · ${data.result.absAimYards.toFixed(1)}y`,
  );

  const fill = d.getElementById("pip-fill");
  const needle = d.getElementById("pip-needle");
  const aimDot = d.getElementById("pip-aim-dot");
  if (fill) fill.style.width = `${data.result.clampedBarPct}%`;
  if (needle) needle.style.left = `${data.result.clampedBarPct}%`;
  if (aimDot) aimDot.style.left = `${aimMarkerPct}%`;
}

/** Slim always-on-top caliper — fixed bar width in px (does not stretch with PiP chrome). */
export async function openPipCaliper(opts: {
  barPx: number;
  onBarPxChange?: (px: number) => void;
}): Promise<{ win: Window | null; usedFallback: boolean }> {
  if (!("documentPictureInPicture" in window) || !window.documentPictureInPicture) {
    return { win: null, usedFallback: true };
  }

  const bar0 = clampCaliperBarPx(opts.barPx);
  const size = caliperPipWindowSize(bar0);

  try {
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: size.width,
      height: size.height,
    });

    pipWin.document.head.innerHTML = `
      <meta charset="UTF-8">
      <title>Pangya Caliper</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, sans-serif; }
        html, body { height: 100%; }
        body { background: #eef7fb; color: #1a3348; user-select: none; overflow: hidden; display: flex; flex-direction: column; padding: 0; }
        .top { flex-shrink: 0; padding: 6px 10px 4px; background: linear-gradient(180deg, #fff, #eef7fb); border-bottom: 1px solid rgba(20,144,200,0.25); }
        .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .title { font-size: 11px; font-weight: 800; color: #0d74a8; }
        .meta { font-size: 11px; font-family: monospace; font-weight: 800; color: #1f7a2c; }
        .hint { margin-top: 2px; font-size: 10px; color: #6b8799; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-family: monospace; }
        .cal-row { display: flex; align-items: center; gap: 4px; }
        .cal-row button {
          font-family: monospace; font-weight: 800; font-size: 12px; min-width: 28px; height: 24px;
          border: 1px solid rgba(20,144,200,0.35); border-radius: 6px; background: #fff; color: #0d74a8; cursor: pointer;
        }
        .host {
          flex: 1; min-height: 52px; display: flex; justify-content: center; align-items: stretch;
          overflow: auto; border-top: 1px solid rgba(20,144,200,0.35); background: rgba(255,255,255,0.25);
        }
        .track { position: relative; flex: none; height: 100%; min-height: 52px; background: #eef6fa; }
        .fill { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #1a3d8f 0%, #2f8fff 16%, #2fd17a 36%, #a8e63a 52%, #ffd400 68%, #ff8a00 82%, #ff3b3b 94%, #ff6b8a 100%); opacity: 0.9; }
        .needle { position: absolute; top: 0; bottom: 0; width: 3px; transform: translateX(-50%); background: #e04545; box-shadow: 0 0 8px #e04545; }
        .needle-lbl { position: absolute; top: 4px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.95); color: #1f7a2c; font-family: monospace; font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 4px; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.12); }
        .tick { position: absolute; top: 0; width: 1px; background: rgba(0,0,0,0.12); transform: translateX(-0.5px); }
        .tick.major { background: rgba(0,0,0,0.28); height: 100%; }
        .tick.minor { height: 50%; }
        .tick span { position: absolute; top: 2px; left: 2px; font-family: monospace; font-size: 9px; font-weight: 700; color: #1a3348; }
      </style>
    `;

    pipWin.document.body.innerHTML = `
      <div class="top">
        <div class="row">
          <span class="title" id="cal-title">Caliper • 1W = 280y</span>
          <span class="meta" id="cal-meta">247.5y · 88.4%</span>
        </div>
        <div class="hint">
          <span>0y</span>
          <span class="cal-row">
            <button type="button" id="cal-px-minus">−</button>
            <span id="cal-px">${bar0}px</span>
            <button type="button" id="cal-px-plus">+</button>
          </span>
          <span id="cal-hint">ล็อกขนาด · ไม่ยืดตามหน้าต่าง</span>
          <span id="cal-max">280y</span>
        </div>
      </div>
      <div class="host">
        <div class="track" id="cal-track" style="width:${bar0}px">
          <div class="fill" id="cal-fill"></div>
          <div id="cal-ticks"></div>
          <div class="needle" id="cal-needle">
            <div class="needle-lbl" id="cal-needle-lbl">247.5y</div>
          </div>
        </div>
      </div>
    `;

    const bump = (delta: number) => {
      const cur = Number(pipWin.document.getElementById("cal-px")?.dataset.px || bar0);
      opts.onBarPxChange?.(clampCaliperBarPx(cur + delta));
    };
    pipWin.document.getElementById("cal-px-minus")?.addEventListener("click", () => bump(-10));
    pipWin.document.getElementById("cal-px-plus")?.addEventListener("click", () => bump(10));

    return { win: pipWin, usedFallback: false };
  } catch {
    return { win: null, usedFallback: true };
  }
}

export function syncPipCaliper(
  pipWin: Window,
  data: {
    clubName: string;
    clubDist: number;
    powerPct: number;
    effectiveYards: number;
    barPx: number;
  },
) {
  if (pipWin.closed) return;
  const d = pipWin.document;
  const setText = (id: string, text: string) => {
    const el = d.getElementById(id);
    if (el) el.textContent = text;
  };

  const bar = clampCaliperBarPx(data.barPx);
  const pct = Math.max(0, Math.min(100, data.powerPct));
  const needleLeft = (pct / 100) * bar;

  setText("cal-title", `Caliper • ${data.clubName} = ${data.clubDist}y`);
  setText("cal-meta", `${data.effectiveYards.toFixed(1)}y · ${data.powerPct.toFixed(1)}%`);
  setText("cal-needle-lbl", `${data.effectiveYards.toFixed(1)}y`);
  setText("cal-max", `${data.clubDist}y`);
  setText("cal-hint", `ล็อก ${bar}px · ทาบ 0–${data.clubDist}y ตรงเกจ`);

  const pxEl = d.getElementById("cal-px");
  if (pxEl) {
    pxEl.textContent = `${bar}px`;
    pxEl.dataset.px = String(bar);
  }

  const track = d.getElementById("cal-track");
  if (track) track.style.width = `${bar}px`;

  const fill = d.getElementById("cal-fill");
  const needle = d.getElementById("cal-needle");
  if (fill) fill.style.width = `${needleLeft}px`;
  if (needle) needle.style.left = `${needleLeft}px`;

  const ticks = d.getElementById("cal-ticks");
  if (!ticks) return;
  const majorEvery = data.clubDist >= 280 ? 40 : data.clubDist >= 200 ? 30 : 20;
  let html = "";
  for (let y = 0; y <= data.clubDist; y += 10) {
    const left = (y / data.clubDist) * bar;
    const major = y % majorEvery === 0 || y === data.clubDist;
    html += `<div class="tick ${major ? "major" : "minor"}" style="left:${left}px">${major ? `<span>${y}</span>` : ""}</div>`;
  }
  if (data.clubDist % 10 !== 0) {
    html += `<div class="tick major" style="left:${bar}px"><span>${data.clubDist}</span></div>`;
  }
  ticks.innerHTML = html;
}

/** Close a Document PiP / overlay window if still open. Chrome allows only one Document PiP. */
export function closePipWindow(win: Window | null | undefined) {
  if (!win || win.closed) return;
  try {
    win.close();
  } catch {
    /* ignore */
  }
}

export type AimGuideSync = {
  totalAimPb: number;
  absAimPb: number;
  absAimGrids: number;
  absAimYards: number;
  aimAngleDeg: number;
  aimArrow: string;
  aimDirText: string;
  windSpeed: number;
  windAngle90: number;
  compassDeg: number;
  windLabel: string;
  /** Locked px per 1 green square — track does not stretch with the PiP window. */
  pxPerGrid: number;
};

/**
 * Always-on-top guide with fixed px/ช่อง (does not scale when the PiP chrome is resized).
 */
export async function openPipAimPb(opts: {
  pxPerGrid: number;
  onPxChange?: (px: number) => void;
}): Promise<{ win: Window | null; usedFallback: boolean }> {
  if (!("documentPictureInPicture" in window) || !window.documentPictureInPicture) {
    return { win: null, usedFallback: true };
  }

  const px0 = clampPxPerGrid(opts.pxPerGrid);
  const size = pipWindowSize(px0);

  try {
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: size.width,
      height: size.height,
    });

    pipWin.document.head.innerHTML = `
      <meta charset="UTF-8">
      <title>Pangya Guide · ช่อง + ลม</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, sans-serif; }
        html, body { height: 100%; }
        body {
          color: #1a3348; user-select: none; overflow: hidden; display: flex; flex-direction: column;
          background: rgba(238, 247, 251, 0.72);
        }
        .top {
          flex-shrink: 0; display: flex; align-items: center; gap: 10px;
          padding: 6px 10px; background: rgba(255,255,255,0.82);
          border-bottom: 1px solid rgba(20,144,200,0.28);
        }
        .wind-box { display: flex; align-items: center; gap: 8px; min-width: 120px; }
        .dial { width: 48px; height: 48px; flex-shrink: 0; }
        .wind-txt { display: flex; flex-direction: column; gap: 1px; }
        .wind-m { font-family: monospace; font-size: 15px; font-weight: 800; color: #0d74a8; line-height: 1.1; }
        .wind-lbl { font-size: 10px; color: #6b8799; font-weight: 600; max-width: 130px; line-height: 1.2; }
        .aim-box { flex: 1; min-width: 0; text-align: center; }
        .aim-big { font-family: monospace; font-size: 26px; font-weight: 800; color: #0d74a8; letter-spacing: -0.02em; line-height: 1; }
        .aim-sub { margin-top: 2px; font-size: 11px; color: #3d5a70; font-weight: 700; }
        .lock { margin-top: 2px; font-size: 10px; font-weight: 800; color: #1f7a2c; }
        .cal { flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
        .cal-row { display: flex; align-items: center; gap: 4px; }
        .cal button {
          font-family: monospace; font-weight: 800; font-size: 12px; min-width: 28px; height: 26px;
          border: 1px solid rgba(20,144,200,0.35); border-radius: 6px; background: #fff; color: #0d74a8; cursor: pointer;
        }
        .cal #aim-px { font-family: monospace; font-weight: 800; font-size: 12px; color: #0d74a8; min-width: 52px; text-align: center; }
        .cal-hint { font-size: 9px; color: #6b8799; max-width: 150px; text-align: right; line-height: 1.3; }
        .host {
          flex: 1; min-height: 56px; display: flex; justify-content: center; align-items: stretch;
          overflow: auto; background: rgba(255,255,255,0.2);
          border-top: 1px solid rgba(20,144,200,0.35);
        }
        .track {
          position: relative; flex: none; height: 100%; min-height: 56px;
          background: rgba(255,255,255,0.4);
        }
        .grid-band { position: absolute; inset: 0; }
        .ref1 {
          position: absolute; top: 0; bottom: 0;
          background: rgba(20,144,200,0.16);
          border-left: 1px dashed rgba(20,144,200,0.7);
          border-right: 1px dashed rgba(20,144,200,0.7);
          box-sizing: border-box;
        }
        .center { position: absolute; top: 0; bottom: 0; width: 2px; transform: translateX(-50%); background: #e04545; z-index: 1; }
        .needle {
          position: absolute; top: 0; bottom: 0; width: 3px; transform: translateX(-50%);
          background: #0d74a8; box-shadow: 0 0 10px rgba(20,144,200,0.65); z-index: 2;
        }
        .needle::before {
          content: ""; position: absolute; top: 0; left: 50%; transform: translateX(-50%);
          border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid #0d74a8;
        }
        .needle-lbl {
          position: absolute; bottom: 4px; left: 50%; transform: translateX(-50%);
          background: rgba(255,255,255,0.95); color: #0d74a8; font-family: monospace;
          font-size: 11px; font-weight: 800; padding: 2px 6px; border-radius: 4px; white-space: nowrap;
          box-shadow: 0 1px 4px rgba(0,0,0,0.14);
        }
        .tick { position: absolute; top: 0; width: 1px; background: rgba(0,0,0,0.18); height: 45%; transform: translateX(-0.5px); }
        .tick.major { background: rgba(0,0,0,0.38); height: 100%; }
        .tick span {
          position: absolute; top: 3px; left: 3px; font-family: monospace; font-size: 10px;
          font-weight: 800; color: #1a3348; white-space: nowrap;
          text-shadow: 0 0 3px #fff, 0 0 3px #fff;
        }
        .pin-tag {
          position: absolute; top: 50%; transform: translate(-50%, -50%);
          font-size: 9px; font-weight: 800; color: #e04545; letter-spacing: 0.04em; z-index: 1;
          background: rgba(255,255,255,0.85); padding: 1px 5px; border-radius: 999px;
        }
      </style>
    `;

    pipWin.document.body.innerHTML = `
      <div class="top">
        <div class="wind-box">
          <svg class="dial" id="aim-dial" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="47" fill="#eef2f5" stroke="#9aa3ad" stroke-width="2"/>
            <circle cx="50" cy="50" r="38" fill="#f7f8fa" stroke="#c8ced4" stroke-width="1"/>
            <text x="50" y="14" text-anchor="middle" font-size="8" font-weight="800" fill="#1a1c1e">0</text>
            <text x="88" y="53" text-anchor="middle" font-size="8" font-weight="800" fill="#1a1c1e">90</text>
            <text x="50" y="92" text-anchor="middle" font-size="8" font-weight="800" fill="#1a1c1e">0</text>
            <text x="12" y="53" text-anchor="middle" font-size="8" font-weight="800" fill="#1a1c1e">90</text>
            <g id="aim-arrow" transform="rotate(0 50 50)">
              <polygon points="50,12 58,48 50,42 42,48" fill="#2f9adf" stroke="#0a3a6a" stroke-width="0.8"/>
              <circle cx="50" cy="50" r="4" fill="#2a3238"/>
            </g>
          </svg>
          <div class="wind-txt">
            <span class="wind-m" id="aim-wind-m">5 m</span>
            <span class="wind-lbl" id="aim-wind-lbl">ตามลมเฉียงขวา (45°)</span>
          </div>
        </div>
        <div class="aim-box">
          <div class="aim-big" id="aim-big">← 3.6 ช่อง</div>
          <div class="aim-sub" id="aim-sub">ห่างพินด้านข้าง 3.6y · 1.4 PB</div>
          <div class="lock" id="aim-lock">ล็อก: 1 ช่อง = ${px0}px</div>
        </div>
        <div class="cal">
          <div class="cal-row">
            <button type="button" id="aim-px-minus" title="แคบลง">−</button>
            <span id="aim-px">${px0}px</span>
            <button type="button" id="aim-px-plus" title="กว้างขึ้น">+</button>
          </div>
          <div class="cal-hint">ขนาดแถบคงที่ ไม่ยืดตามหน้าต่าง · ทาบ PIN แล้ววางตีตรงเข็ม</div>
        </div>
      </div>
      <div class="host">
        <div class="track" id="aim-track" style="width:${trackWidthPx(px0)}px">
          <div class="grid-band" id="aim-band"></div>
          <div class="ref1" id="aim-ref1" title="1 ช่อง"></div>
          <div class="center" id="aim-center"></div>
          <div class="pin-tag" id="aim-pin-tag">PIN</div>
          <div id="aim-ticks"></div>
          <div class="needle" id="aim-needle">
            <div class="needle-lbl" id="aim-needle-lbl">เล็งที่นี่</div>
          </div>
        </div>
      </div>
    `;

    const bump = (delta: number) => {
      const cur = Number(pipWin.document.getElementById("aim-px")?.dataset.px || px0);
      opts.onPxChange?.(clampPxPerGrid(cur + delta));
    };
    pipWin.document.getElementById("aim-px-minus")?.addEventListener("click", () => bump(-1));
    pipWin.document.getElementById("aim-px-plus")?.addEventListener("click", () => bump(1));

    return { win: pipWin, usedFallback: false };
  } catch {
    return { win: null, usedFallback: true };
  }
}

export function syncPipAimPb(pipWin: Window, data: AimGuideSync) {
  if (pipWin.closed) return;
  const d = pipWin.document;
  const setText = (id: string, text: string) => {
    const el = d.getElementById(id);
    if (el) el.textContent = text;
  };

  const px = clampPxPerGrid(data.pxPerGrid);
  const width = trackWidthPx(px);
  const signedGrids = data.totalAimPb * 2.5;
  const gridsLabel = Math.round(data.absAimGrids * 10) / 10;
  const yardsLabel = Math.round(data.absAimYards * 10) / 10;
  const pbLabel = Math.round(data.absAimPb * 100) / 100;
  const sideLabel = data.aimArrow === "←" ? "ซ้าย" : data.aimArrow === "→" ? "ขวา" : "ตรง";
  const pinX = GUIDE_SPAN_GRIDS * px;
  const needleX = gridToLeftPx(signedGrids, px);

  const big =
    data.absAimGrids < 0.05
      ? "↑ ตรงหลุม"
      : `${data.aimArrow} ${gridsLabel} ช่อง`;

  setText("aim-big", big);
  setText(
    "aim-sub",
    `${sideLabel} · ห่างพิน ${yardsLabel}y · ${pbLabel} PB · ${Math.round(data.aimAngleDeg * 100) / 100}°`,
  );
  setText("aim-lock", `ล็อก: 1 ช่อง = ${px}px`);
  setText("aim-wind-m", `${data.windSpeed} m · ${data.windAngle90}°`);
  setText("aim-wind-lbl", data.windLabel);
  setText(
    "aim-needle-lbl",
    data.absAimGrids < 0.05 ? "PIN" : `เล็ง ${gridsLabel} ช่อง`,
  );

  const pxEl = d.getElementById("aim-px");
  if (pxEl) {
    pxEl.textContent = `${px}px`;
    pxEl.dataset.px = String(px);
  }

  const arrow = d.getElementById("aim-arrow");
  if (arrow) arrow.setAttribute("transform", `rotate(${data.compassDeg} 50 50)`);

  const track = d.getElementById("aim-track");
  if (track) track.style.width = `${width}px`;

  const band = d.getElementById("aim-band");
  if (band) {
    band.style.backgroundImage = `repeating-linear-gradient(90deg, rgba(20,144,200,0.07) 0, rgba(20,144,200,0.07) ${px}px, rgba(46,158,58,0.05) ${px}px, rgba(46,158,58,0.05) ${px * 2}px)`;
  }

  const ref1 = d.getElementById("aim-ref1");
  if (ref1) {
    ref1.style.left = `${pinX}px`;
    ref1.style.width = `${px}px`;
  }
  const center = d.getElementById("aim-center");
  if (center) center.style.left = `${pinX}px`;
  const pinTag = d.getElementById("aim-pin-tag");
  if (pinTag) pinTag.style.left = `${pinX}px`;

  const needle = d.getElementById("aim-needle");
  if (needle) needle.style.left = `${needleX}px`;

  const ticks = d.getElementById("aim-ticks");
  if (!ticks) return;
  let html = "";
  for (let g = -GUIDE_SPAN_GRIDS; g <= GUIDE_SPAN_GRIDS; g += 1) {
    const left = gridToLeftPx(g, px);
    const major = g % 2 === 0;
    const label = g === 0 ? "" : g > 0 ? `+${g}` : `${g}`;
    html += `<div class="tick ${major ? "major" : ""}" style="left:${left}px">${major && label ? `<span>${label}</span>` : ""}</div>`;
  }
  ticks.innerHTML = html;
}
