"use client";

import { useEffect, useMemo, useRef } from "react";
import { clampCaliperBarPx } from "@/lib/guide-cal";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenPip: () => void;
  clubName: string;
  clubDist: number;
  powerPct: number;
  effectiveYards: number;
  /** Locked CSS px for full 0–100% bar — same every session. */
  barPx: number;
  onBarPx: (px: number) => void;
  opacity: number;
  onOpacity: (pct: number) => void;
};

export function DistanceRuler({
  open,
  onClose,
  onOpenPip,
  clubName,
  clubDist,
  powerPct,
  effectiveYards,
  barPx,
  onBarPx,
  opacity,
  onOpacity,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const widthPx = clampCaliperBarPx(barPx);
  const needlePct = Math.max(0, Math.min(100, powerPct));
  const needleLeft = (needlePct / 100) * widthPx;

  const ticks = useMemo(() => {
    const majorEvery = clubDist >= 280 ? 40 : clubDist >= 200 ? 30 : 20;
    const out: { y: number; major: boolean }[] = [];
    for (let y = 0; y <= clubDist; y += 10) {
      out.push({ y, major: y % majorEvery === 0 || y === clubDist });
    }
    if (out[out.length - 1]?.y !== clubDist) out.push({ y: clubDist, major: true });
    return out;
  }, [clubDist]);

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

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !open) return;

    let mode: "left" | "right" | null = null;
    let startX = 0;
    let startW = widthPx;

    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      const side = t.getAttribute("data-resize") as "left" | "right" | null;
      if (!side) return;
      mode = side;
      startX = e.clientX;
      startW = widthPx;
      t.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!mode) return;
      const dx = e.clientX - startX;
      onBarPx(mode === "right" ? startW + dx : startW - dx);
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
  }, [open, widthPx, onBarPx]);

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      className="fixed bottom-6 left-1/2 z-[55] max-w-[96vw] -translate-x-1/2 select-none"
      style={{ opacity: opacity / 100, width: widthPx + 32 }}
    >
      <div className="overflow-hidden rounded-t-2xl border-2 border-b-0 border-py-cyan/40 bg-white/95 shadow-[0_16px_40px_rgba(26,80,120,0.18)] backdrop-blur-md">
        <div
          ref={dragRef}
          className="cursor-move space-y-1.5 border-b border-py-cyan/25 bg-gradient-to-r from-[#eef7fb] to-white px-3 py-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-py-cyan">
                ไม้บรรทัดวัดระยะ (Caliper) • {clubName} = {clubDist}y
              </p>
              <p className="truncate text-[10px] font-bold text-py-mint-deep">
                ล็อกขนาดแถบ {widthPx}px (จำค่าแล้ว) · ไม่ยืดตามหน้าต่าง
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono text-sm font-extrabold text-py-mint">
                {effectiveYards.toFixed(1)}y · {powerPct.toFixed(1)}%
              </span>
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
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5 py-muted">
              <span>ความกว้างแถบ</span>
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => onBarPx(widthPx - 10)}
              >
                −
              </button>
              <input
                type="number"
                min={280}
                max={1200}
                step={10}
                value={widthPx}
                onChange={(e) => onBarPx(Number(e.target.value) || widthPx)}
                className="w-16 rounded border border-py-cyan/30 bg-white px-1.5 py-0.5 text-center font-mono text-py-cyan"
              />
              <span className="font-mono text-py-cyan">px</span>
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => onBarPx(widthPx + 10)}
              >
                +
              </button>
            </div>
            <label className="flex items-center gap-2 py-muted">
              ความโปร่งใส
              <input
                type="range"
                min={45}
                max={100}
                value={opacity}
                onChange={(e) => onOpacity(Number(e.target.value))}
                className="w-24"
              />
              <span className="font-mono text-py-cyan">{opacity}%</span>
            </label>
            <span className="ml-auto font-mono text-[10px] py-muted">
              คาลิเบรตครั้งเดียวให้ตรงเกจในเกม
            </span>
          </div>
        </div>

        <div className="overflow-x-auto px-2 pb-1 pt-1">
          <div
            ref={trackRef}
            className="relative mx-auto h-14"
            style={{ width: widthPx, minWidth: widthPx }}
          >
            <button
              type="button"
              data-resize="left"
              aria-label="คาลิเบรตขอบซ้าย"
              className="absolute top-0 bottom-0 left-0 z-20 w-3 -translate-x-1/2 cursor-ew-resize rounded-sm bg-py-cyan/35 hover:bg-py-cyan/55"
            />
            <button
              type="button"
              data-resize="right"
              aria-label="คาลิเบรตขอบขวา"
              className="absolute top-0 bottom-0 right-0 z-20 w-3 translate-x-1/2 cursor-ew-resize rounded-sm bg-py-cyan/35 hover:bg-py-cyan/55"
            />

            <div className="relative h-full overflow-hidden border border-py-cyan/30 bg-[#eef6fa]">
              <div
                className="pangya-bar-gradient absolute inset-y-0 left-0 opacity-85"
                style={{ width: needleLeft }}
              />

              {ticks.map(({ y, major }) => {
                const left = (y / clubDist) * widthPx;
                return (
                  <div
                    key={y}
                    className="absolute top-0 bottom-0"
                    style={{ left, transform: "translateX(-0.5px)" }}
                  >
                    <div className={`w-px ${major ? "h-full bg-black/25" : "h-1/2 bg-black/12"}`} />
                    {major ? (
                      <span className="absolute top-1 left-0.5 font-mono text-[9px] font-bold text-py-ink drop-shadow-[0_0_2px_#fff]">
                        {y}
                      </span>
                    ) : null}
                  </div>
                );
              })}

              <div
                className="absolute top-0 bottom-0 z-10 w-[3px] -translate-x-1/2 bg-py-danger shadow-[0_0_10px_#e04545]"
                style={{ left: needleLeft }}
              >
                <div className="absolute -top-0.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-py-danger" />
                <div className="absolute top-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-py-mint-deep shadow">
                  {effectiveYards.toFixed(1)}y
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
