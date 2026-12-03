"use client";

import { forwardRef, useState } from "react";
import { pangyaAngleLabel, WindDial } from "./WindArrow3D";

const LOUPE = 132;
const ZOOM = 2.6;

type Props = {
  deg: number;
  windSpeed: number;
  className?: string;
};

function angleAt(x: number, y: number, w: number, h: number) {
  let d = (Math.atan2(x - w / 2, -(y - h / 2)) * 180) / Math.PI;
  if (d < 0) d += 360;
  return Math.round(pangyaAngleLabel(d));
}

/** Wind dial with hover magnifying glass. */
export const WindDialLoupe = forwardRef<HTMLDivElement, Props>(function WindDialLoupe(
  { deg, windSpeed, className = "" },
  ref,
) {
  const [pos, setPos] = useState<{ x: number; y: number; hoverDeg: number } | null>(null);

  return (
    <div
      ref={ref}
      className={`relative h-52 w-52 touch-none select-none overflow-visible ${className}`}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        setPos({ x, y, hoverDeg: angleAt(x, y, r.width, r.height) });
      }}
      onMouseLeave={() => setPos(null)}
    >
      <WindDial
        deg={deg}
        windSpeed={windSpeed}
        className="h-full w-full cursor-crosshair overflow-visible drop-shadow-md"
      />

      {pos ? (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            width: LOUPE,
            left: pos.x + 18,
            top: pos.y - LOUPE - 12,
          }}
        >
          {/* loupe glass */}
          <div
            className="relative overflow-hidden rounded-full border-[3px] border-white bg-[#3a281c] shadow-[0_8px_28px_rgba(0,0,0,0.35),inset_0_0_0_2px_rgba(20,144,200,0.55)]"
            style={{ width: LOUPE, height: LOUPE }}
          >
            <div
              className="absolute"
              style={{
                width: 208,
                height: 208,
                transform: `translate(${LOUPE / 2 - pos.x * ZOOM}px, ${LOUPE / 2 - pos.y * ZOOM}px) scale(${ZOOM})`,
                transformOrigin: "0 0",
              }}
            >
              <WindDial deg={deg} windSpeed={windSpeed} className="h-full w-full" />
            </div>
            {/* glass shine */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.35),transparent_45%)]" />
          </div>
          {/* handle stub */}
          <div
            className="absolute left-1/2 h-3 w-8 -translate-x-1/2 rounded-b-md bg-gradient-to-b from-[#c8ced4] to-[#7a8490]"
            style={{ top: LOUPE - 2 }}
          />
          {/* hover degree readout */}
          <div className="mt-3 flex flex-col items-center">
            <span className="rounded-md bg-[#041018]/90 px-2.5 py-0.5 font-mono text-2xl font-black leading-none tracking-tight text-white shadow-md tabular-nums">
              {pos.hoverDeg}
              <span className="text-base font-bold text-py-cyan">°</span>
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
});
