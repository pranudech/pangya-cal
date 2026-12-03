"use client";

import { useEffect, useMemo, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenPip: () => void;
  clubName: string;
  clubDist: number;
  powerPct: number;
  effectiveYards: number;
  scale: number;
  onScale: (pct: number) => void;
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
  scale,
  onScale,
  opacity,
  onOpacity,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const ticks = useMemo(() => {
    const majorEvery = clubDist >= 280 ? 40 : clubDist >= 200 ? 30 : 20;
    const out: { y: number; major: boolean }[] = [];
    for (let y = 0; y <= clubDist; y += 10) {
      out.push({ y, major: y % majorEvery === 0 || y === clubDist });
    }
    if (out[out.length - 1]?.y !== clubDist) out.push({ y: clubDist, major: true });
    return out;
  }, [clubDist]);

  const needlePct = Math.max(0, Math.min(100, powerPct));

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
      if ((e.target as HTMLElement).closest("button,input")) return;
      dragging = true;
      const rect = root.getBoundingClientRect();
      root.style.right = "auto";
      root.style.bottom = "auto";
      root.style.left = `${rect.left}px`;
      root.style.top = `${rect.top}px`;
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

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      className="fixed bottom-24 left-1/2 z-[55] w-[min(920px,96vw)] -translate-x-1/2 select-none"
      style={{ opacity: opacity / 100 }}
    >
      <div className="overflow-hidden rounded-2xl border-2 border-py-cyan/40 bg-white/95 shadow-[0_16px_40px_rgba(26,80,120,0.18)] backdrop-blur-md">
        <div
          ref={dragRef}
          className="flex cursor-move items-center justify-between gap-2 border-b border-py-cyan/25 bg-gradient-to-r from-[#eef7fb] to-white px-3 py-2"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-py-cyan">
              ไม้บรรทัดวัดระยะ (Caliper) • {clubName} = {clubDist}y
            </p>
            <p className="truncate text-[10px] py-muted">
              ลากย้ายได้ · ปรับความกว้างให้ตรงเกจในเกม · เข็มแดง = ระยะที่คำนวณได้
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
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

        <div className="space-y-2 p-3">
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <label className="flex items-center gap-2 py-muted">
              ความกว้าง
              <input
                type="range"
                min={50}
                max={100}
                value={scale}
                onChange={(e) => onScale(Number(e.target.value))}
                className="w-28"
              />
              <span className="font-mono text-py-cyan">{scale}%</span>
            </label>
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
            <span className="ml-auto font-mono text-sm font-extrabold text-py-mint">
              {effectiveYards.toFixed(1)}y · {powerPct.toFixed(1)}%
            </span>
          </div>

          <div className="mx-auto transition-all duration-150" style={{ width: `${scale}%` }}>
            <div className="relative h-14 overflow-hidden rounded-xl border-2 border-py-cyan/30 bg-[#eef6fa]">
              <div className="pangya-bar-gradient absolute inset-y-0 left-0 opacity-85" style={{ width: `${needlePct}%` }} />

              {ticks.map(({ y, major }) => {
                const left = (y / clubDist) * 100;
                return (
                  <div key={y} className="absolute top-0 bottom-0" style={{ left: `${left}%` }}>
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
                className="absolute top-0 bottom-0 z-10 w-[3px] bg-py-danger shadow-[0_0_10px_#e04545]"
                style={{ left: `${needlePct}%` }}
              >
                <div className="absolute -top-0.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-py-danger" />
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-py-mint-deep shadow">
                  {effectiveYards.toFixed(1)}y
                </div>
              </div>
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] py-muted">
              <span>0y</span>
              <span>ทาบให้ 0–{clubDist}y ตรงกับเกจ 0–100% ในเกม</span>
              <span>{clubDist}y</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
