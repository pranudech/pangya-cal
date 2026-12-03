"use client";

import { BallSlopePreview } from "./BallSlopePreview";

type Props = {
  slope: number;
  spin: number;
  curve: number;
  slopeAimPb: number;
  onSlope: (n: number) => void;
  onSpin: (n: number) => void;
  onCurve: (n: number) => void;
};

function Stepper({
  value,
  onChange,
  step = 1,
  min,
  max,
  monoCls,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  monoCls: string;
}) {
  function bump(d: number) {
    let n = Number((value + d).toFixed(2));
    if (min != null) n = Math.max(min, n);
    if (max != null) n = Math.min(max, n);
    onChange(n);
  }
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => bump(-step)} className="py-chip h-10 w-10 shrink-0 text-lg font-bold">
        −
      </button>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (Number.isNaN(n)) return;
          let v = n;
          if (min != null) v = Math.max(min, v);
          if (max != null) v = Math.min(max, v);
          onChange(v);
        }}
        className={`w-full bg-transparent text-center font-mono text-3xl font-black leading-none focus:outline-none ${monoCls}`}
      />
      <button type="button" onClick={() => bump(step)} className="py-chip h-10 w-10 shrink-0 text-lg font-bold">
        +
      </button>
    </div>
  );
}

export function StancePanel({ slope, spin, curve, slopeAimPb, onSlope, onSpin, onCurve }: Props) {
  const spinPct = Math.max(0, Math.min(100, (spin / 30) * 100));
  const curvePct = ((Math.max(-20, Math.min(20, curve)) + 20) / 40) * 100;

  return (
    <div className="py-panel overflow-hidden">
      <div className="border-b border-py-cyan/25 px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-py-ink uppercase">
          <span className="h-2 w-2 rounded-full bg-py-fairway" />
          4. Ball Slope · Spin · Curve
        </h2>
        <p className="mt-1 text-[11px] py-muted">
          นับขีดหักใต้ลูกในเกม · สปินตามท่าตี · เคิร์ฟ/กรีนเอียงถ้ามี
        </p>
      </div>

      {/* Slope hero */}
      <div className="grid grid-cols-1 gap-0 lg:grid-cols-[1.15fr_1fr]">
        <BallSlopePreview slope={slope} aimPb={slopeAimPb} className="min-h-[200px] lg:min-h-[240px] rounded-none" />

        <div className="flex flex-col justify-center gap-4 bg-py-panel-2/80 p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-end justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-py-ink-soft uppercase">Ball Slope</p>
                <p className="text-[10px] py-muted">ticks under the ball (− left / + right)</p>
              </div>
              <span className="rounded-md bg-white/80 px-2 py-0.5 font-mono text-xs font-bold text-py-ink">
                {slope === 0 ? "flat" : slope < 0 ? "← left" : "right →"}
              </span>
            </div>
            <Stepper value={slope} onChange={onSlope} step={0.5} monoCls="text-py-mint-deep" />
          </div>

          <div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={slope}
              onChange={(e) => onSlope(parseFloat(e.target.value))}
              className="w-full"
              aria-label="Ball slope"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] py-muted">
              <span>← −12</span>
              <span>0</span>
              <span>+12 →</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[-4, -2, -1, 0, 1, 2, 4].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onSlope(v)}
                className={`min-w-10 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                  slope === v ? "bg-py-mint text-white" : "py-chip"
                }`}
              >
                {v > 0 ? `+${v}` : v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Spin + Curve */}
      <div className="grid grid-cols-1 border-t border-py-cyan/25 sm:grid-cols-2">
        <div className="space-y-3 border-b border-py-cyan/20 p-4 sm:border-r sm:border-b-0 sm:p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-py-ink-soft uppercase">Spin</p>
              <p className="text-[10px] py-muted">BS 7–9 · Tomahawk 30</p>
            </div>
          </div>
          <Stepper value={spin} onChange={onSpin} step={1} min={0} max={30} monoCls="text-py-cyan-deep" />
          <div className="relative h-2 overflow-hidden rounded-full bg-sky-100">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-py-cyan-soft to-py-cyan-deep"
              style={{ width: `${spinPct}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { v: 0, label: "0" },
              { v: 9, label: "9 BS" },
              { v: 15, label: "15" },
              { v: 30, label: "30 Toma" },
            ].map(({ v, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => onSpin(v)}
                className={`rounded-lg py-2 text-[11px] font-bold transition ${
                  spin === v ? "bg-py-cyan text-white" : "py-chip"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-py-ink-soft uppercase">Curve / Green</p>
              <p className="text-[10px] py-muted">− left · + right</p>
            </div>
            <span className="font-mono text-xs font-bold text-py-ink-soft">
              {curve === 0 ? "center" : curve < 0 ? "← left" : "right →"}
            </span>
          </div>
          <Stepper value={curve} onChange={onCurve} step={1} monoCls="text-py-ink" />
          <div className="relative h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="absolute inset-y-0 left-1/2 w-px bg-slate-400" />
            <div
              className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-white bg-py-gold-deep shadow"
              style={{ left: `calc(${curvePct}% - 6px)` }}
            />
          </div>
          <input
            type="range"
            min={-20}
            max={20}
            step={1}
            value={curve}
            onChange={(e) => onCurve(parseFloat(e.target.value))}
            className="w-full"
            aria-label="Curve"
          />
          <div className="grid grid-cols-5 gap-1.5">
            {[-10, -5, 0, 5, 10].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onCurve(v)}
                className={`rounded-lg py-2 font-mono text-[11px] font-bold transition ${
                  curve === v ? "bg-py-gold text-white" : "py-chip"
                }`}
              >
                {v > 0 ? `+${v}` : v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
