"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  GUIDE_SPAN_GRIDS,
  gridToLeftPx,
  trackWidthPx,
} from "@/lib/guide-cal";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenPip: () => void;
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
  /** Locked pixels per 1 green square — same every session. */
  pxPerGrid: number;
  onPxPerGrid: (px: number) => void;
  opacity: number;
  onOpacity: (pct: number) => void;
};

export function AimPbRuler({
  open,
  onClose,
  onOpenPip,
  totalAimPb,
  absAimPb,
  absAimGrids,
  absAimYards,
  aimAngleDeg,
  aimArrow,
  aimDirText,
  windSpeed,
  windAngle90,
  compassDeg,
  windLabel,
  pxPerGrid,
  onPxPerGrid,
  opacity,
  onOpacity,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const signedGrids = totalAimPb * 2.5;
  const gridsLabel = Math.round(absAimGrids * 10) / 10;
  const yardsLabel = Math.round(absAimYards * 10) / 10;
  const degLabel = Math.round(aimAngleDeg * 100) / 100;
  const pbLabel = Math.round(absAimPb * 100) / 100;
  const sideLabel = aimArrow === "←" ? "ซ้าย" : aimArrow === "→" ? "ขวา" : "ตรง";
  const bigLabel =
    absAimGrids < 0.05 ? "↑ ตรงหลุม" : `${aimArrow} ${gridsLabel} ช่อง`;

  const widthPx = trackWidthPx(pxPerGrid);
  const needleLeft = gridToLeftPx(signedGrids, pxPerGrid);

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let g = -GUIDE_SPAN_GRIDS; g <= GUIDE_SPAN_GRIDS; g += 1) out.push(g);
    return out;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const handle = dragRef.current;
    if (!root || !handle) return;

    let dragging = false;
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;

    const start = (e: MouseEvent | TouchEvent) => {
      if ((e.target as HTMLElement).closest("button,input,[data-resize]")) return;
      dragging = true;
      const rect = root.getBoundingClientRect();
      root.style.right = "auto";
      root.style.bottom = "auto";
      root.style.left = `${rect.left}px`;
      root.style.top = `${rect.top}px`;
      root.style.transform = "none";
      ox = rect.left;
      oy = rect.top;
      const p = "touches" in e ? e.touches[0] : e;
      sx = p.clientX;
      sy = p.clientY;
    };
    const move = (e: MouseEvent | TouchEvent) => {
      if (!dragging) return;
      const p = "touches" in e ? e.touches[0] : e;
      if (!p) return;
      root.style.left = `${Math.max(4, Math.min(window.innerWidth - root.offsetWidth - 4, ox + p.clientX - sx))}px`;
      root.style.top = `${Math.max(4, Math.min(window.innerHeight - root.offsetHeight - 4, oy + p.clientY - sy))}px`;
    };
    const end = () => {
      dragging = false;
    };

    handle.addEventListener("mousedown", start);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    handle.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    return () => {
      handle.removeEventListener("mousedown", start);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", end);
      handle.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
    };
  }, []);

  // Edge-drag recalibrates locked px/ช่อง (saved by parent).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !open) return;

    let mode: "left" | "right" | null = null;
    let startX = 0;
    let startPx = pxPerGrid;

    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      const side = t.getAttribute("data-resize") as "left" | "right" | null;
      if (!side) return;
      mode = side;
      startX = e.clientX;
      startPx = pxPerGrid;
      t.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!mode) return;
      const dx = e.clientX - startX;
      // Full track = 16 squares; dragging one edge changes total width by ~2*dx visually.
      const next = startPx + (mode === "right" ? dx : -dx) / GUIDE_SPAN_GRIDS;
      onPxPerGrid(next);
    };
    const onUp = () => {
      mode = null;
    };

    track.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      track.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [open, pxPerGrid, onPxPerGrid]);

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      className="fixed bottom-6 left-1/2 z-[56] max-w-[96vw] -translate-x-1/2 select-none"
      style={{ opacity: opacity / 100, width: widthPx + 32 }}
    >
      <div className="overflow-hidden rounded-t-2xl border-2 border-b-0 border-py-sky/45 bg-white/80 shadow-[0_16px_40px_rgba(26,80,120,0.18)] backdrop-blur-md">
        <div
          ref={dragRef}
          className="cursor-move space-y-1.5 border-b border-py-sky/25 bg-gradient-to-r from-[#eef8ef]/90 to-white/90 px-3 py-2"
        >
          <div className="flex items-center gap-3">
            <div className="flex shrink-0 items-center gap-2">
              <svg className="h-11 w-11" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="47" fill="#eef2f5" stroke="#9aa3ad" strokeWidth="2" />
                <circle cx="50" cy="50" r="38" fill="#f7f8fa" stroke="#c8ced4" strokeWidth="1" />
                <text x="50" y="14" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1a1c1e">
                  0
                </text>
                <text x="88" y="53" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1a1c1e">
                  90
                </text>
                <text x="50" y="92" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1a1c1e">
                  0
                </text>
                <text x="12" y="53" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1a1c1e">
                  90
                </text>
                <g transform={`rotate(${compassDeg} 50 50)`}>
                  <polygon
                    points="50,12 58,48 50,42 42,48"
                    fill="#2f9adf"
                    stroke="#0a3a6a"
                    strokeWidth="0.8"
                  />
                  <circle cx="50" cy="50" r="4" fill="#2a3238" />
                </g>
              </svg>
              <div className="leading-tight">
                <p className="font-mono text-sm font-extrabold text-py-sky">
                  {windSpeed} m · {windAngle90}°
                </p>
                <p className="max-w-[9rem] text-[10px] py-muted">{windLabel}</p>
              </div>
            </div>

            <div className="min-w-0 flex-1 text-center">
              <p className="font-mono text-2xl font-extrabold tracking-tight text-py-sky">{bigLabel}</p>
              <p className="truncate text-[11px] font-semibold text-py-ink/80">
                {sideLabel} · ห่างพิน {yardsLabel}y · {pbLabel} PB · {degLabel}°
              </p>
              <p className="truncate text-[10px] font-bold text-py-mint-deep">
                ล็อกขนาด: 1 ช่อง = {pxPerGrid}px (จำค่าแล้ว)
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={onOpenPip} className="py-btn-sky px-2.5 py-1 text-[10px]">
                  ลอยเหนือเกม (PiP)
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-py-danger text-xs font-bold text-white"
                >
                  ✕
                </button>
              </div>
              <p className="max-w-[12rem] text-right text-[10px] leading-snug py-muted">
                คาลิเบรตครั้งเดียวให้ตรงช่องกรีน แล้วขนาดจะคงที่ทุกครั้ง
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5 py-muted">
              <span>ขนาด 1 ช่อง</span>
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => onPxPerGrid(pxPerGrid - 1)}
              >
                −
              </button>
              <input
                type="number"
                min={14}
                max={72}
                value={pxPerGrid}
                onChange={(e) => onPxPerGrid(Number(e.target.value) || pxPerGrid)}
                className="w-14 rounded border border-py-sky/30 bg-white px-1.5 py-0.5 text-center font-mono text-py-sky"
              />
              <span className="font-mono text-py-sky">px</span>
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => onPxPerGrid(pxPerGrid + 1)}
              >
                +
              </button>
            </div>
            <label className="flex items-center gap-2 py-muted">
              ความโปร่งใส
              <input
                type="range"
                min={35}
                max={100}
                value={opacity}
                onChange={(e) => onOpacity(Number(e.target.value))}
                className="w-24"
              />
              <span className="font-mono text-py-sky">{opacity}%</span>
            </label>
            <span className="ml-auto font-mono text-[10px] py-muted">
              ความกว้างแถบ {widthPx}px คงที่
            </span>
          </div>
        </div>

        <div className="overflow-x-auto px-2 pb-1 pt-1">
          <div
            ref={trackRef}
            className="relative mx-auto h-16"
            style={{ width: widthPx, minWidth: widthPx }}
          >
            <button
              type="button"
              data-resize="left"
              aria-label="คาลิเบรตขอบซ้าย"
              className="absolute top-0 bottom-0 left-0 z-20 w-3 -translate-x-1/2 cursor-ew-resize rounded-sm bg-py-sky/35 hover:bg-py-sky/55"
            />
            <button
              type="button"
              data-resize="right"
              aria-label="คาลิเบรตขอบขวา"
              className="absolute top-0 bottom-0 right-0 z-20 w-3 translate-x-1/2 cursor-ew-resize rounded-sm bg-py-sky/35 hover:bg-py-sky/55"
            />

            <div className="relative h-full overflow-hidden border border-py-sky/35 bg-white/40">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, rgba(20,144,200,0.08) 0, rgba(20,144,200,0.08) ${pxPerGrid}px, rgba(46,158,58,0.06) ${pxPerGrid}px, rgba(46,158,58,0.06) ${pxPerGrid * 2}px)`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 border-x border-dashed border-py-sky/55 bg-py-sky/15"
                style={{ left: GUIDE_SPAN_GRIDS * pxPerGrid, width: pxPerGrid }}
                title="ช่องอ้างอิง 1 ช่องกรีน"
              />

              <div
                className="absolute inset-y-0 z-[1] w-[2px] -translate-x-1/2 bg-py-danger"
                style={{ left: GUIDE_SPAN_GRIDS * pxPerGrid }}
              />
              <span
                className="absolute top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 px-1.5 text-[9px] font-extrabold tracking-wide text-py-danger"
                style={{ left: GUIDE_SPAN_GRIDS * pxPerGrid }}
              >
                PIN
              </span>

              {ticks.map((g) => {
                const left = gridToLeftPx(g, pxPerGrid);
                const major = g % 2 === 0;
                return (
                  <div
                    key={g}
                    className="absolute top-0 bottom-0"
                    style={{ left, transform: "translateX(-0.5px)" }}
                  >
                    <div className={`w-px ${major ? "h-full bg-black/35" : "h-1/2 bg-black/16"}`} />
                    {major && g !== 0 ? (
                      <span className="absolute top-1 left-0.5 whitespace-nowrap font-mono text-[9px] font-bold text-py-ink drop-shadow-[0_0_2px_#fff]">
                        {g > 0 ? `+${g}` : g}
                      </span>
                    ) : null}
                  </div>
                );
              })}

              <div
                className="absolute top-0 bottom-0 z-10 w-[3px] -translate-x-1/2 bg-py-sky shadow-[0_0_10px_rgba(20,144,200,0.55)]"
                style={{ left: needleLeft }}
              >
                <div className="absolute -top-0.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-py-sky" />
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-py-sky shadow">
                  {absAimGrids < 0.05 ? "PIN" : `เล็ง ${gridsLabel} ช่อง`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
