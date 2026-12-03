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
          <div class="card-lbl">แรงตี (POWER)</div>
          <div class="card-val green"><span id="pip-pct">88.4%</span> <span class="sub" id="pip-yds">247.5y</span></div>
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

/** Slim always-on-top caliper ruler for overlaying the in-game hit bar. */
export async function openPipCaliper(): Promise<{ win: Window | null; usedFallback: boolean }> {
  if (!("documentPictureInPicture" in window) || !window.documentPictureInPicture) {
    return { win: null, usedFallback: true };
  }

  try {
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: 720,
      height: 168,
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
        .hint { margin-top: 2px; font-size: 10px; color: #6b8799; display: flex; justify-content: space-between; font-family: monospace; }
        .track { position: relative; flex: 1; min-height: 52px; background: #eef6fa; border-top: 1px solid rgba(20,144,200,0.35); overflow: hidden; }
        .fill { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #1a3d8f 0%, #2f8fff 16%, #2fd17a 36%, #a8e63a 52%, #ffd400 68%, #ff8a00 82%, #ff3b3b 94%, #ff6b8a 100%); opacity: 0.9; }
        .needle { position: absolute; top: 0; bottom: 0; width: 3px; background: #e04545; box-shadow: 0 0 8px #e04545; }
        .needle-lbl { position: absolute; top: 4px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.95); color: #1f7a2c; font-family: monospace; font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 4px; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.12); }
        .tick { position: absolute; top: 0; width: 1px; background: rgba(0,0,0,0.12); }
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
        <div class="hint"><span>0y</span><span id="cal-hint">ทาบให้ตรงเกจ 0–100% ในเกม</span><span id="cal-max">280y</span></div>
      </div>
      <div class="track" id="cal-track">
        <div class="fill" id="cal-fill" style="width:88%"></div>
        <div id="cal-ticks"></div>
        <div class="needle" id="cal-needle" style="left:88%">
          <div class="needle-lbl" id="cal-needle-lbl">247.5y</div>
        </div>
      </div>
    `;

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
  },
) {
  if (pipWin.closed) return;
  const d = pipWin.document;
  const setText = (id: string, text: string) => {
    const el = d.getElementById(id);
    if (el) el.textContent = text;
  };

  const pct = Math.max(0, Math.min(100, data.powerPct));
  setText("cal-title", `Caliper • ${data.clubName} = ${data.clubDist}y`);
  setText("cal-meta", `${data.effectiveYards.toFixed(1)}y · ${data.powerPct.toFixed(1)}%`);
  setText("cal-needle-lbl", `${data.effectiveYards.toFixed(1)}y`);
  setText("cal-max", `${data.clubDist}y`);
  setText("cal-hint", `ทาบให้ 0–${data.clubDist}y ตรงเกจ 0–100%`);

  const fill = d.getElementById("cal-fill");
  const needle = d.getElementById("cal-needle");
  if (fill) fill.style.width = `${pct}%`;
  if (needle) needle.style.left = `${pct}%`;

  const ticks = d.getElementById("cal-ticks");
  if (!ticks) return;
  const majorEvery = data.clubDist >= 280 ? 40 : data.clubDist >= 200 ? 30 : 20;
  let html = "";
  for (let y = 0; y <= data.clubDist; y += 10) {
    const left = (y / data.clubDist) * 100;
    const major = y % majorEvery === 0 || y === data.clubDist;
    html += `<div class="tick ${major ? "major" : "minor"}" style="left:${left}%">${major ? `<span>${y}</span>` : ""}</div>`;
  }
  if (data.clubDist % 10 !== 0) {
    html += `<div class="tick major" style="left:100%"><span>${data.clubDist}</span></div>`;
  }
  ticks.innerHTML = html;
}

/** Half-span in green-grid squares (round integer ticks; 1 ช่อง = 0.4 PB). */
const AIM_SPAN_GRIDS = 8;

/** Slim always-on-top green-grid aim ruler — resize so 1 tick = 1 in-game square. */
export async function openPipAimPb(): Promise<{ win: Window | null; usedFallback: boolean }> {
  if (!("documentPictureInPicture" in window) || !window.documentPictureInPicture) {
    return { win: null, usedFallback: true };
  }

  try {
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: 640,
      height: 148,
    });

    pipWin.document.head.innerHTML = `
      <meta charset="UTF-8">
      <title>Pangya Aim Grids</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, sans-serif; }
        html, body { height: 100%; }
        body { background: #eef8ef; color: #1a3348; user-select: none; overflow: hidden; display: flex; flex-direction: column; padding: 0; }
        .top { flex-shrink: 0; padding: 6px 10px 4px; background: linear-gradient(180deg, #fff, #eef8ef); border-bottom: 1px solid rgba(20,144,200,0.25); }
        .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .title { font-size: 11px; font-weight: 800; color: #0d74a8; }
        .meta { font-size: 11px; font-family: monospace; font-weight: 800; color: #0d74a8; }
        .hint { margin-top: 2px; font-size: 10px; color: #6b8799; display: flex; justify-content: space-between; font-family: monospace; }
        .track { position: relative; flex: 1; min-height: 48px; background: linear-gradient(90deg, #e8f4fb, #fff, #eef8ef); border-top: 1px solid rgba(20,144,200,0.4); overflow: hidden; }
        .ref1 { position: absolute; top: 0; bottom: 0; left: 50%; width: ${(1 / (AIM_SPAN_GRIDS * 2)) * 100}%; background: rgba(20,144,200,0.1); border-left: 1px dashed rgba(20,144,200,0.55); border-right: 1px dashed rgba(20,144,200,0.55); }
        .center { position: absolute; inset: 0 auto 0 50%; width: 2px; transform: translateX(-50%); background: #1490c8; z-index: 1; }
        .needle { position: absolute; top: 0; bottom: 0; width: 3px; background: #1490c8; box-shadow: 0 0 8px rgba(20,144,200,0.55); z-index: 2; }
        .needle-lbl { position: absolute; top: 4px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.95); color: #0d74a8; font-family: monospace; font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 4px; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.12); }
        .tick { position: absolute; top: 0; width: 1px; background: rgba(0,0,0,0.14); height: 50%; }
        .tick.major { background: rgba(0,0,0,0.3); height: 100%; }
        .tick span { position: absolute; top: 2px; left: 2px; font-family: monospace; font-size: 9px; font-weight: 700; color: #1a3348; white-space: nowrap; }
      </style>
    `;

    pipWin.document.body.innerHTML = `
      <div class="top">
        <div class="row">
          <span class="title">Aim · ยืดให้ 1 ขีด = 1 ช่องกรีน</span>
          <span class="meta" id="aim-meta">← 6 ช่อง</span>
        </div>
        <div class="hint">
          <span>−${AIM_SPAN_GRIDS} ช่อง</span>
          <span id="aim-hint">ทาบ PIN ที่หลุม · เข็ม = จุดวางตี</span>
          <span>+${AIM_SPAN_GRIDS} ช่อง</span>
        </div>
      </div>
      <div class="track" id="aim-track">
        <div class="ref1" title="ช่องอ้างอิง 1 ช่องกรีน"></div>
        <div class="center"></div>
        <div id="aim-ticks"></div>
        <div class="needle" id="aim-needle" style="left:50%">
          <div class="needle-lbl" id="aim-needle-lbl">PIN</div>
        </div>
      </div>
    `;

    return { win: pipWin, usedFallback: false };
  } catch {
    return { win: null, usedFallback: true };
  }
}

export function syncPipAimPb(
  pipWin: Window,
  data: {
    totalAimPb: number;
    absAimPb: number;
    absAimGrids: number;
    absAimYards: number;
    aimAngleDeg: number;
    aimArrow: string;
    aimDirText: string;
  },
) {
  if (pipWin.closed) return;
  const d = pipWin.document;
  const setText = (id: string, text: string) => {
    const el = d.getElementById(id);
    if (el) el.textContent = text;
  };

  const signedGrids = data.totalAimPb * 2.5;
  const yardsLabel = Math.round(data.absAimYards * 10) / 10;
  const degLabel = Math.round(data.aimAngleDeg * 100) / 100;
  const sideLabel = data.aimArrow === "←" ? "ซ้าย" : data.aimArrow === "→" ? "ขวา" : "";
  const needlePct = Math.max(2, Math.min(98, 50 + (signedGrids / AIM_SPAN_GRIDS) * 50));

  setText("aim-meta", `${degLabel}° ${sideLabel} · ห่างพินด้านข้าง ${yardsLabel}y`);
  setText("aim-needle-lbl", `ห่างพิน ${yardsLabel}y`);
  setText("aim-hint", `${data.aimDirText} · ทาบให้ตรงค่าห่างพินในเกม`);

  const needle = d.getElementById("aim-needle");
  if (needle) needle.style.left = `${needlePct}%`;

  const ticks = d.getElementById("aim-ticks");
  if (!ticks) return;
  let html = "";
  for (let g = -AIM_SPAN_GRIDS; g <= AIM_SPAN_GRIDS; g += 1) {
    const left = ((g + AIM_SPAN_GRIDS) / (AIM_SPAN_GRIDS * 2)) * 100;
    const major = g % 2 === 0;
    const label = g === 0 ? "PIN" : g > 0 ? `+${g}` : `${g}`;
    html += `<div class="tick ${major ? "major" : ""}" style="left:${left}%">${major ? `<span>${label}</span>` : ""}</div>`;
  }
  ticks.innerHTML = html;
}
