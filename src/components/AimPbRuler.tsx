"use client";

import { useEffect, useMemo, useRef } from "react";

/** Half-span of the ruler in PB units (full width = 2 × SPAN). */
const SPAN_PB = 3;

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenPip: () => void;
  totalAimPb: number;
  absAimPb: number;
  absAimGrids: number;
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
  aimArrow,
  aimDirText,
  scale,
  onScale,
  opacity,
  onOpacity,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const ticks = useMemo(() => {
    const out: { pb: number; major: boolean }[] = [];
    for (let pb = -SPAN_PB; pb <= SPAN_PB; pb += 0.5) {
      const rounded = Math.round(pb * 10) / 10;
      out.push({ pb: rounded, major: Number.isInteger(rounded) });
    }
    return out;
  }, []);

  const needlePct = Math.max(2, Math.min(98, 50 + (totalAimPb / SPAN_PB) * 50));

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
      className="fixed bottom-44 left-1/2 z-[56] w-[min(720px,96vw)] -translate-x-1/2 select-none"
      style={{ opacity: opacity / 100 }}
    >
      <div className="overflow-hidden rounded-2xl border-2 border-py-sky/45 bg-white/95 shadow-[0_16px_40px_rgba(26,80,120,0.18)] backdrop-blur-md">
        <div
          ref={dragRef}
          className="flex cursor-move items-center justify-between gap-2 border-b border-py-sky/25 bg-gradient-to-r from-[#eef8ef] to-white px-3 py-2"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-py-sky">ไม้บรรทัดเล็ง PB (Aim Caliper)</p>
            <p className="truncate text-[10px] py-muted">
              ยืดให้ช่อง 1 PB = 0%–10% เกจในเกม · ทาบเส้นกลางที่หลุม · เข็ม = จุดวางตี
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
            <span className="ml-auto font-mono text-sm font-extrabold text-py-sky">
              {aimArrow} {absAimPb.toFixed(2)} PB · {absAimGrids.toFixed(2)} ช่อง
            </span>
          </div>

          <div className="mx-auto transition-all duration-150" style={{ width: `${scale}%` }}>
            <div className="relative h-14 overflow-hidden rounded-xl border-2 border-py-sky/35 bg-gradient-to-r from-[#e8f4fb] via-white to-[#eef8ef]">
              {/* 1 PB reference bracket (PIN → +1) so user can match game width */}
              <div
                className="absolute top-0 bottom-0 bg-py-sky/10 border-x border-dashed border-py-sky/50"
                style={{ left: "50%", width: `${(1 / (SPAN_PB * 2)) * 100}%` }}
                title="ช่องอ้างอิง 1 PB"
              />

              <div className="absolute inset-y-0 left-1/2 z-[1] w-[2px] -translate-x-1/2 bg-py-cyan" />

              {ticks.map(({ pb, major }) => {
                const left = ((pb + SPAN_PB) / (SPAN_PB * 2)) * 100;
                return (
                  <div key={pb} className="absolute top-0 bottom-0" style={{ left: `${left}%` }}>
                    <div className={`w-px ${major ? "h-full bg-black/30" : "h-1/2 bg-black/12"}`} />
                    {major ? (
                      <span className="absolute top-1 left-0.5 whitespace-nowrap font-mono text-[9px] font-bold text-py-ink drop-shadow-[0_0_2px_#fff]">
                        {pb === 0 ? "PIN" : pb > 0 ? `+${pb}` : pb}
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
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-py-sky shadow">
                  {aimArrow} {absAimPb.toFixed(2)}
                </div>
              </div>
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] py-muted">
              <span>−{SPAN_PB} PB</span>
              <span>
                {aimDirText} · ยืดให้แถบประ (1 PB) เท่าเกม
              </span>
              <span>+{SPAN_PB} PB</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
