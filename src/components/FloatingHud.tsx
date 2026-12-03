"use client";

import { useEffect, useRef } from "react";
import type { CalcResult } from "@/lib/types";

type Props = {
  open: boolean;
  showFallbackNotice: boolean;
  onClose: () => void;
  onOpenPip: () => void;
  distance: number;
  elevation: number;
  windSpeed: number;
  windAngle90: number;
  clubName: string;
  result: CalcResult;
  rulerScale: number;
  onRulerScale: (pct: number) => void;
  onSync: (field: "dist" | "elev" | "wind" | "angle", value: string) => void;
};

export function FloatingHud({
  open,
  showFallbackNotice,
  onClose,
  onOpenPip,
  distance,
  elevation,
  windSpeed,
  windAngle90,
  clubName,
  result,
  rulerScale,
  onRulerScale,
  onSync,
}: Props) {
  const hudRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hud = hudRef.current;
    const header = headerRef.current;
    if (!hud || !header) return;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    function onStart(e: MouseEvent | TouchEvent) {
      if ((e.target as HTMLElement)?.tagName === "BUTTON") return;
      dragging = true;
      const rect = hud!.getBoundingClientRect();
      hud!.style.right = "auto";
      hud!.style.bottom = "auto";
      hud!.style.left = `${rect.left}px`;
      hud!.style.top = `${rect.top}px`;
      origLeft = rect.left;
      origTop = rect.top;
      const point = "touches" in e ? e.touches[0] : e;
      startX = point.clientX;
      startY = point.clientY;
    }

    function onMove(e: MouseEvent | TouchEvent) {
      if (!dragging) return;
      const point = "touches" in e ? e.touches[0] : e;
      if (!point) return;
      const nextLeft = Math.max(
        4,
        Math.min(window.innerWidth - hud!.offsetWidth - 4, origLeft + (point.clientX - startX)),
      );
      const nextTop = Math.max(
        4,
        Math.min(window.innerHeight - hud!.offsetHeight - 4, origTop + (point.clientY - startY)),
      );
      hud!.style.left = `${nextLeft}px`;
      hud!.style.top = `${nextTop}px`;
    }

    function onEnd() {
      dragging = false;
    }

    header.addEventListener("mousedown", onStart);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    header.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);

    return () => {
      header.removeEventListener("mousedown", onStart);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      header.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, []);

  if (!open) return null;

  const dirThai =
    result.absAimPb < 0.01 ? "เล็งตรงหลุม" : result.totalAimPb < 0 ? "เล็งซ้าย" : "เล็งขวา";
  const aimMarkerPct = Math.max(4, Math.min(96, 50 + (result.totalAimPb / 2.5) * 50));
  const ticks = [];
  for (let p = 5; p < 100; p += 5) {
    const major = p % 10 === 0;
    ticks.push(
      <div
        key={p}
        style={{ left: `${p}%` }}
        className={`absolute top-0 ${major ? "h-full w-px bg-white/70" : "h-1/2 w-px bg-white/35"}`}
      />,
    );
  }

  return (
    <div
      ref={hudRef}
      className="py-hud fixed bottom-5 right-5 z-50 w-[410px] max-w-[95vw] overflow-hidden rounded-2xl select-none"
    >
      <div
        ref={headerRef}
        className="py-hud-bar flex cursor-move items-center justify-between px-3.5 py-2 text-[#041018]"
      >
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#041018]/70" />
          <span className="text-xs font-bold tracking-wide">
            PANGYA HUD • ไกด์ลอยทับหน้าจอ (ลากย้ายได้)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenPip}
            className="rounded-full border border-[#041018]/30 bg-black/15 px-2 py-0.5 text-[10px] font-bold text-[#041018] transition hover:bg-black/25"
          >
            แยกจอ PiP ↗
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-[#041018]/30 bg-py-danger text-xs font-bold text-white transition hover:brightness-110"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="space-y-2.5 p-3 text-xs">
        {showFallbackNotice && (
          <div className="rounded-xl border border-py-gold/50 bg-amber-500/15 px-2.5 py-1.5 text-[11px] leading-snug text-py-gold">
            กรอบพรีวิวนี้จำกัดการเปิดหน้าต่างแยก (PiP) ระบบจึงเปิด{" "}
            <strong>โหมด HUD ลอยในหน้านี้</strong> ให้แทน สามารถลากย้ายตำแหน่งและปรับขนาดไม้บรรทัดได้ทันที
          </div>
        )}

        <div className="py-card grid grid-cols-4 gap-1.5 p-2">
          {(
            [
              ["ระยะ (y)", "dist", distance, 0.1, "text-py-ink"],
              ["สูง/ต่ำ (m)", "elev", elevation, 0.1, "text-py-gold-deep"],
              ["ลม (m)", "wind", windSpeed, 1, "text-py-sky"],
              ["องศา (°)", "angle", windAngle90, 1, "text-py-cyan"],
            ] as const
          ).map(([label, field, value, step, color]) => (
            <div key={field}>
              <label className="mb-0.5 block text-[10px] py-label">{label}</label>
              <input
                type="number"
                step={step}
                value={value}
                onChange={(e) => onSync(field, e.target.value)}
                className={`py-input-box w-full px-1.5 py-1 font-mono text-xs font-bold ${color}`}
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="py-card border-py-mint p-2.5">
            <div className="flex items-center justify-between text-[10px] py-label">
              <span>แรงตี (POWER)</span>
              <span className="font-mono font-bold text-py-mint-deep">
                {clubName} • {result.shotLabel}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-extrabold text-py-mint-deep">
                {result.powerPct.toFixed(1)}%
              </span>
              <span className="font-mono text-xs text-py-ink-soft">
                ({result.effectiveYards.toFixed(1)}y)
              </span>
            </div>
          </div>
          <div className="py-card border-py-sky p-2.5">
            <div className="flex items-center justify-between text-[10px] py-label">
              <span>จุดเล็ง (AIM)</span>
              <span className="font-mono font-bold text-py-gold-deep">
                {result.absAimGrids.toFixed(2)} กรีน
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-extrabold text-py-sky">
                {result.aimArrow} {result.absAimPb.toFixed(2)}
              </span>
              <span className="font-mono text-xs font-bold text-py-sky">PB</span>
            </div>
            <div className="mt-0.5 font-mono text-[10px] font-bold text-py-ink">
              {result.aimAngleDeg.toFixed(2)}°{" "}
              {result.aimArrow === "←" ? "ซ้าย" : result.aimArrow === "→" ? "ขวา" : ""} · ห่างพินด้านข้าง{" "}
              {result.absAimYards.toFixed(1)}y
            </div>
          </div>
        </div>

        <div className="py-card p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
            <span className="font-semibold text-py-gold-deep">📏 ไม้บรรทัดเกจพลัง (0% - 100%)</span>
            <div className="flex items-center gap-1.5">
              <span className="py-muted">ปรับความกว้าง:</span>
              <input
                type="range"
                min={65}
                max={100}
                value={rulerScale}
                onChange={(e) => onRulerScale(Number(e.target.value))}
                className="w-16"
              />
            </div>
          </div>
          <div className="mx-auto transition-all duration-150" style={{ width: `${rulerScale}%` }}>
            <div className="relative h-8 overflow-hidden rounded-lg border-2 border-py-cyan/35 bg-white">
              <div
                className="pangya-bar-gradient h-full opacity-95"
                style={{ width: `${result.clampedBarPct}%` }}
              />
              <div className="pointer-events-none absolute inset-0">{ticks}</div>
              <div
                className="absolute top-0 bottom-0 w-[3px] bg-py-danger shadow-[0_0_12px_#3ec8ff]"
                style={{ left: `${result.clampedBarPct}%` }}
              >
                <div className="absolute -top-0.5 -left-1.5 h-0 w-0 border-t-[6px] border-r-[4px] border-l-[4px] border-t-py-cyan border-r-transparent border-l-transparent" />
              </div>
            </div>
            <div className="mt-0.5 flex justify-between px-0.5 font-mono text-[9px] py-muted">
              <span>0</span>
              <span>10</span>
              <span>20</span>
              <span>30</span>
              <span>40</span>
              <span>50</span>
              <span>60</span>
              <span>70</span>
              <span>80</span>
              <span>90</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        <div className="py-card p-2.5">
          <div className="mb-1 flex items-center justify-between text-[10px]">
            <span className="font-semibold text-py-sky">🎯 ไม้บรรทัดเล็งซ้าย/ขวา (PB Ruler)</span>
            <span className="font-mono text-py-cyan">
              {dirThai} {result.absAimPb.toFixed(2)} PB
            </span>
          </div>
          <div className="relative flex h-7 items-center overflow-hidden rounded-lg border-2 border-py-cyan/30 bg-gradient-to-r from-sky-50 via-white to-emerald-50">
            <div className="absolute top-0 bottom-0 left-1/2 z-10 w-0.5 bg-py-cyan" />
            <div className="flex w-full justify-between px-4 font-mono text-[9px] py-muted">
              <span>-2PB</span>
              <span>-1PB</span>
              <span className="font-bold text-py-ink">PIN</span>
              <span>+1PB</span>
              <span>+2PB</span>
            </div>
            <div
              className="absolute top-1/2 z-20 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-py-cyan shadow-[0_0_10px_#3ec8ff] transition-all duration-150"
              style={{ left: `${aimMarkerPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
