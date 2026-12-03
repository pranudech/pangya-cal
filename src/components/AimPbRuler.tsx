"use client";

import { useEffect, useMemo, useRef } from "react";

/** Half-span in green-grid squares (1 ช่อง = 0.4 PB). Round integer ticks. */
const SPAN_GRIDS = 8;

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
  scale: number;
  onScale: (pct: number) => void;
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
  scale,
  onScale,
  opacity,
  onOpacity,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const signedGrids = totalAimPb * 2.5;
  const gridsLabel = Math.round(absAimGrids * 10) / 10;
  const yardsLabel = Math.round(absAimYards * 10) / 10;
  const degLabel = Math.round(aimAngleDeg * 100) / 100;
  const pbLabel = Math.round(absAimPb * 10) / 10;
  const sideLabel = aimArrow === "←" ? "ซ้าย" : aimArrow === "→" ? "ขวา" : "";

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let g = -SPAN_GRIDS; g <= SPAN_GRIDS; g += 1) out.push(g);
    return out;
  }, []);

  const needlePct = Math.max(2, Math.min(98, 50 + (signedGrids / SPAN_GRIDS) * 50));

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
      className="fixed bottom-6 left-1/2 z-[56] w-[min(720px,96vw)] -translate-x-1/2 select-none"
      style={{ opacity: opacity / 100 }}
    >
      <div className="overflow-hidden rounded-t-2xl border-2 border-b-0 border-py-sky/45 bg-white/95 shadow-[0_16px_40px_rgba(26,80,120,0.18)] backdrop-blur-md">
        <div
          ref={dragRef}
          className="cursor-move space-y-1.5 border-b border-py-sky/25 bg-gradient-to-r from-[#eef8ef] to-white px-3 py-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-py-sky">ไม้บรรทัดช่องกรีน (Aim)</p>
              <p className="truncate text-[10px] py-muted">
                {aimDirText} · ยืดให้ 1 ขีด = 1 ช่องกรีน · ทาบ PIN ที่หลุม
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono text-sm font-extrabold text-py-sky">
                {degLabel}° {sideLabel} · ห่างพินด้านข้าง {yardsLabel}y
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
            <label className="flex items-center gap-2 py-muted">
              ความกว้าง
              <input
                type="range"
                min={40}
                max={100}
                value={scale}
                onChange={(e) => onScale(Number(e.target.value))}
                className="w-28"
              />
              <span className="font-mono text-py-sky">{scale}%</span>
            </label>
            <label className="flex items-center gap-2 py-muted">
              ความโปร่งใส
              <input
                type="range"
                min={40}
                max={100}
                value={opacity}
                onChange={(e) => onOpacity(Number(e.target.value))}
                className="w-24"
              />
              <span className="font-mono text-py-sky">{opacity}%</span>
            </label>
            <span className="ml-auto font-mono text-[10px] py-muted">
              −{SPAN_GRIDS} · PIN · +{SPAN_GRIDS} ช่อง
            </span>
          </div>
        </div>

        <div className="mx-auto transition-all duration-150" style={{ width: `${scale}%` }}>
          <div className="relative h-14 overflow-hidden border-t border-py-sky/35 bg-gradient-to-r from-[#e8f4fb] via-white to-[#eef8ef]">
            <div
              className="absolute top-0 bottom-0 border-x border-dashed border-py-sky/50 bg-py-sky/10"
              style={{ left: "50%", width: `${(1 / (SPAN_GRIDS * 2)) * 100}%` }}
              title="ช่องอ้างอิง 1 ช่องกรีน"
            />

            <div className="absolute inset-y-0 left-1/2 z-[1] w-[2px] -translate-x-1/2 bg-py-cyan" />

            {ticks.map((g) => {
              const left = ((g + SPAN_GRIDS) / (SPAN_GRIDS * 2)) * 100;
              const major = g % 2 === 0;
              return (
                <div key={g} className="absolute top-0 bottom-0" style={{ left: `${left}%` }}>
                  <div className={`w-px ${major ? "h-full bg-black/30" : "h-1/2 bg-black/14"}`} />
                  {major ? (
                    <span className="absolute top-1 left-0.5 whitespace-nowrap font-mono text-[9px] font-bold text-py-ink drop-shadow-[0_0_2px_#fff]">
                      {g === 0 ? "PIN" : g > 0 ? `+${g}` : g}
                    </span>
                  ) : null}
                </div>
              );
            })}

            <div
              className="absolute top-0 bottom-0 z-10 w-[3px] bg-py-sky shadow-[0_0_10px_rgba(20,144,200,0.55)]"
              style={{ left: `${needlePct}%` }}
            >
              <div className="absolute -top-0.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-py-sky" />
              <div className="absolute top-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-py-sky shadow">
                  ห่างพิน {yardsLabel}y
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
