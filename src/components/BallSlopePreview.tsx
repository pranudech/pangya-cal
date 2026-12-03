"use client";

type Props = {
  slope: number;
  aimPb?: number;
  className?: string;
};

/**
 * Pangya-style ball stance preview: ball + green break strip with zig-zag ticks.
 * Negative = breaks left → aim right; positive = breaks right → aim left.
 */
export function BallSlopePreview({ slope, aimPb, className = "" }: Props) {
  const clamped = Math.max(-14, Math.min(14, slope));
  const abs = Math.abs(clamped);
  const ticks = Math.min(14, Math.max(0, Math.round(abs)));
  const breaksLeft = clamped < -0.05;
  const breaksRight = clamped > 0.05;
  const flat = !breaksLeft && !breaksRight;
  const tilt = clamped * 1.8;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{
        background:
          "linear-gradient(165deg, #9fd0e8 0%, #6eb8d8 38%, #5aaa6a 72%, #3d8f4a 100%)",
      }}
    >
      <svg viewBox="0 0 320 168" className="h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="bsBall" cx="38%" cy="32%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f0f0f0" />
            <stop offset="100%" stopColor="#b8b8b8" />
          </radialGradient>
          <linearGradient id="bsStrip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7dff4a" />
            <stop offset="100%" stopColor="#2e9e3a" />
          </linearGradient>
          <filter id="bsShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* soft ground plane */}
        <ellipse cx="160" cy="148" rx="130" ry="14" fill="#1a4030" opacity="0.25" />

        <g transform={`rotate(${tilt} 160 118)`}>
          {/* stance pad */}
          <rect x="70" y="112" width="180" height="22" rx="4" fill="url(#bsStrip)" stroke="#1f7a2c" strokeWidth="1.5" />
          <rect x="74" y="116" width="172" height="6" rx="2" fill="#b8ff7a" opacity="0.35" />

          {/* break zig-zags (like in-game slope ticks) */}
          {Array.from({ length: Math.max(1, ticks) }, (_, i) => {
            if (flat) return null;
            const t = ticks <= 1 ? 0.5 : i / (ticks - 1);
            const x = 95 + t * 130;
            const dir = breaksLeft ? -1 : 1;
            return (
              <path
                key={i}
                d={`M ${x} 128 L ${x + dir * 7} 118 L ${x + dir * 14} 128`}
                fill="none"
                stroke="#0a2010"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
            );
          })}
          {flat && (
            <line x1="90" y1="123" x2="230" y2="123" stroke="#1a4030" strokeWidth="2" opacity="0.35" strokeDasharray="6 5" />
          )}

          {/* golf ball */}
          <g transform="translate(160 88)" filter="url(#bsShadow)">
            <circle r="28" fill="url(#bsBall)" stroke="#8a8a8a" strokeWidth="1.4" />
            <circle cx="-8" cy="-9" r="6" fill="#fff" opacity="0.55" />
            <circle cx="10" cy="4" r="2" fill="#a8a8a8" opacity="0.55" />
            <circle cx="-4" cy="10" r="2" fill="#a8a8a8" opacity="0.5" />
            <circle cx="12" cy="-8" r="1.6" fill="#a8a8a8" opacity="0.45" />
            <circle cx="0" cy="-2" r="1.5" fill="#a8a8a8" opacity="0.4" />
          </g>
        </g>

        {/* roll direction chevron */}
        {!flat && (
          <g>
            <path
              d={
                breaksLeft
                  ? "M 130 36 H 58 l 12 -10 M 58 36 l 12 10"
                  : "M 190 36 H 262 l -12 -10 M 262 36 l -12 10"
              }
              fill="none"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={
                breaksLeft
                  ? "M 130 36 H 58 l 12 -10 M 58 36 l 12 10"
                  : "M 190 36 H 262 l -12 -10 M 262 36 l -12 10"
              }
              fill="none"
              stroke="#0d74a8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent px-3 pb-2.5 pt-8 text-center">
        <p className="text-sm font-bold tracking-wide text-white drop-shadow">
          {flat
            ? "Flat stance"
            : breaksLeft
              ? `Breaks LEFT · ${ticks} ticks → aim RIGHT`
              : `Breaks RIGHT · ${ticks} ticks → aim LEFT`}
        </p>
        {aimPb != null && Math.abs(aimPb) >= 0.01 && (
          <p className="mt-0.5 font-mono text-xs font-semibold text-cyan-100">
            {aimPb < 0 ? "←" : "→"} {Math.abs(aimPb).toFixed(2)} PB from slope
          </p>
        )}
      </div>
    </div>
  );
}
