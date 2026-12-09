"use client";

import { useEffect, useRef, useState } from "react";
import type { CalcResult } from "@/lib/types";
import { WindAngleReader } from "./WindAngleReader";

type Props = {
  open: boolean;
  showFallbackNotice: boolean;
  onClose: () => void;
  onOpenPip: () => void;
  onOpenCaliper: () => void;
  onOpenAimGuide: () => void;
  onApplyWind: (compassDeg: number) => void;
  onReset: () => void;
  distance: number;
  elevation: number;
  windSpeed: number;
  windAngle90: number;
  clubName: string;
  result: CalcResult;
  onSync: (field: "dist" | "elev" | "wind" | "angle", value: string) => void;
};

export function FloatingHud({
  open,
  showFallbackNotice,
  onClose,
  onOpenPip,
  onOpenCaliper,
  onOpenAimGuide,
  onApplyWind,
  onReset,
  distance,
  elevation,
  windSpeed,
  windAngle90,
  clubName,
  result,
  onSync,
}: Props) {
  const hudRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [windOpen, setWindOpen] = useState(false);

  useEffect(() => {
    if (!open) setWindOpen(false);
  }, [open]);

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

  return (
    <div
      ref={hudRef}
      className="py-hud fixed bottom-5 right-5 z-50 w-[400px] max-w-[95vw] overflow-hidden rounded-2xl select-none"
    >
      <div
        ref={headerRef}
        className="py-hud-bar flex cursor-move items-center justify-between px-3.5 py-2 text-[#041018]"
      >
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#041018]/70" />
          <span className="text-xs font-bold tracking-wide">โหมดตี • ลากย้ายได้</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenPip}
            className="rounded-full border border-[#041018]/30 bg-black/15 px-2 py-0.5 text-[10px] font-bold text-[#041018] transition hover:bg-black/25"
          >
            ลอยเหนือเกม ↗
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

      <div className="max-h-[min(78vh,640px)] space-y-2.5 overflow-y-auto p-3 text-xs">
        {showFallbackNotice && (
          <div className="rounded-xl border border-py-gold/50 bg-amber-500/15 px-2.5 py-1.5 text-[11px] leading-snug text-py-gold">
            เบราว์เซอร์ไม่รองรับหน้าต่างแยก — ใช้โหมดลอยในหน้านี้แทน
          </div>
        )}

        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={onOpenCaliper}
            className="py-btn-gold rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition active:scale-95"
          >
            ไม้บรรทัด
          </button>
          <button
            type="button"
            onClick={onOpenAimGuide}
            className="py-btn-sky rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition active:scale-95"
          >
            ไกด์เล็ง
          </button>
          <button
            type="button"
            onClick={() => setWindOpen((v) => !v)}
            className={`rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition active:scale-95 ${
              windOpen ? "py-btn-sky" : "py-chip"
            }`}
          >
            อ่านลม
          </button>
          <button
            type="button"
            onClick={onReset}
            className="py-btn-rose rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition active:scale-95"
          >
            รีเซ็ต
          </button>
        </div>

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

        {windOpen && (
          <WindAngleReader
            open
            variant="panel"
            windSpeed={windSpeed}
            onClose={() => setWindOpen(false)}
            onApply={onApplyWind}
          />
        )}

        <div className="grid grid-cols-2 gap-2">
          <div className="py-card border-py-mint p-2.5">
            <div className="flex items-center justify-between text-[10px] py-label">
              <span>ระยะตี</span>
              <span className="font-mono font-bold text-py-mint-deep">
                {clubName} • {result.shotLabel}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-extrabold text-py-mint-deep">
                {result.effectiveYards.toFixed(1)}y
              </span>
              <span className="font-mono text-xs text-py-ink-soft">
                ({result.powerPct.toFixed(1)}%)
              </span>
            </div>
          </div>
          <div className="py-card border-py-sky p-2.5">
            <div className="flex items-center justify-between text-[10px] py-label">
              <span>จุดเล็ง</span>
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
              {result.aimArrow === "←" ? "ซ้าย" : result.aimArrow === "→" ? "ขวา" : ""} · ห่างพิน{" "}
              {result.absAimYards.toFixed(1)}y
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
