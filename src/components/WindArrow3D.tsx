"use client";

import { useId } from "react";

/**
 * Pangya wind gauge — matches in-game dial:
 * silver bezel + 8 rivets, white face, 0° N/S · 90° E/W labels, blue 3D arrow, "m" badge.
 */

type ArrowProps = {
  size?: number;
};

/** Chunky 3D blue arrow; tip points to -Y (up). */
export function WindArrow3D({ size = 1 }: ArrowProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <g transform={`scale(${size})`}>
      <defs>
        <linearGradient id={`${uid}-face`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#1e6fb8" />
          <stop offset="40%" stopColor="#2f9adf" />
          <stop offset="78%" stopColor="#6ed0ff" />
          <stop offset="100%" stopColor="#b8ecff" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0a3a6a" />
          <stop offset="100%" stopColor="#1a6aaa" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.4" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>

      <g filter={`url(#${uid}-soft)`}>
        <path
          fill={`url(#${uid}-side)`}
          d="M 10 -8 L 18 -2 L 18 22 L 10 28 L 10 -8 Z
             M 10 -28 L 0 -42 L 10 -8 Z"
          opacity="0.95"
        />
        <path
          fill="#0a2f55"
          d="M -10 -8 L -18 -2 L -18 22 L -10 28 L -10 -8 Z
             M -10 -28 L 0 -42 L -10 -8 Z"
          opacity="0.9"
        />
        <path
          fill={`url(#${uid}-face)`}
          stroke="#d7f4ff"
          strokeWidth="1.1"
          strokeLinejoin="round"
          d="
            M 0 -48
            L 22 -14
            L 11 -14
            L 11 30
            L -11 30
            L -11 -14
            L -22 -14
            Z
          "
        />
        <path fill="#ffffff" opacity="0.28" d="M 0 -44 L 8 -22 L 0 -18 L -8 -22 Z" />
        <path fill="#ffffff" opacity="0.18" d="M -5 -10 L 5 -10 L 5 26 L -5 26 Z" />
      </g>
    </g>
  );
}

/** Fold compass bearing → Pangya 0–90 wind angle label. */
export function pangyaAngleLabel(compassDeg: number) {
  const d = ((compassDeg % 360) + 360) % 360;
  if (d <= 90) return d;
  if (d <= 180) return 180 - d;
  if (d <= 270) return d - 180;
  return 360 - d;
}

/** Stable SVG coords — avoids SSR/client float hydration mismatch. */
function pt(deg: number, r: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: Math.round((100 + Math.cos(rad) * r) * 1000) / 1000,
    y: Math.round((100 + Math.sin(rad) * r) * 1000) / 1000,
  };
}

type DialProps = {
  deg: number;
  windSpeed: number;
  badgeValue?: number | string;
  className?: string;
};

export function WindDial({ deg, windSpeed, badgeValue, className }: DialProps) {
  const uid = useId().replace(/:/g, "");
  // Authentic dial badge is "m"; optional override still allowed
  const badge = badgeValue ?? "m";

  return (
    <svg viewBox="-24 -24 248 248" className={className} overflow="visible">
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f5f6" />
          <stop offset="40%" stopColor="#c5ccd3" />
          <stop offset="100%" stopColor="#7a8490" />
        </linearGradient>
        <linearGradient id={`${uid}-rimHi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#b8c0c8" />
        </linearGradient>
        <radialGradient id={`${uid}-face`} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#f7f8fa" />
          <stop offset="70%" stopColor="#e8ebef" />
          <stop offset="100%" stopColor="#d0d5db" />
        </radialGradient>
        <filter id={`${uid}-inset`}>
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#000" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Metal bezel */}
      <circle cx="100" cy="100" r="96" fill={`url(#${uid}-rim)`} />
      <circle cx="100" cy="100" r="90" fill={`url(#${uid}-rimHi)`} />

      {/* Black number ring (authentic) */}
      <circle cx="100" cy="100" r="84" fill="#1a1c1e" />
      <circle cx="100" cy="100" r="72" fill={`url(#${uid}-face)`} filter={`url(#${uid}-inset)`} />
      <circle cx="100" cy="100" r="72" fill="none" stroke="#9aa3ad" strokeWidth="1.2" />
      <circle cx="100" cy="100" r="28" fill="none" stroke="#c8ced4" strokeWidth="1" opacity="0.8" />
      <circle cx="100" cy="100" r="8" fill="#2a3238" />

      {/* 8 rivets around bezel */}
      {Array.from({ length: 8 }, (_, i) => i * 45).map((a) => {
        const { x, y } = pt(a, 93);
        return (
          <g key={a}>
            <circle cx={x} cy={y} r="3.4" fill="#5a6570" stroke="#2a3238" strokeWidth="0.7" />
            <circle cx={x - 0.8} cy={y - 0.8} r="1" fill="#d0d6dc" opacity="0.75" />
          </g>
        );
      })}

      {/* Radial ticks every 5°; longer every 10° */}
      {Array.from({ length: 72 }, (_, i) => i * 5).map((a) => {
        const major = a % 10 === 0;
        const card = a % 90 === 0;
        const inner = card ? 30 : major ? 34 : 48;
        const a0 = pt(a, inner);
        const a1 = pt(a, 70);
        return (
          <line
            key={`t-${a}`}
            x1={a0.x}
            y1={a0.y}
            x2={a1.x}
            y2={a1.y}
            stroke={card ? "#1a1c1e" : major ? "#3a4248" : "#8a9298"}
            strokeWidth={card ? 1.8 : major ? 1.2 : 0.7}
            opacity={card ? 0.9 : major ? 0.75 : 0.45}
          />
        );
      })}

      {/* Pangya labels: 0 at N/S, 90 at E/W, 10…80 each quadrant */}
      {Array.from({ length: 36 }, (_, i) => i * 10).map((compass) => {
        const label = Math.round(pangyaAngleLabel(compass));
        if (label % 10 !== 0) return null;
        const { x, y } = pt(compass, 78);
        const big = label === 0 || label === 90;
        return (
          <text
            key={`n-${compass}`}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontSize={big ? "11" : "9"}
            fontWeight="800"
            fill="#ffffff"
          >
            {label}
          </text>
        );
      })}

      {/* Wind arrow + red tip guide */}
      <g transform={`rotate(${deg} 100 100) translate(100 100)`}>
        <line
          x1="0"
          y1="10"
          x2="0"
          y2="-108"
          stroke="#ff2a2a"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.95"
        />
        <line
          x1="0"
          y1="10"
          x2="0"
          y2="-108"
          stroke="#ff8a8a"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.85"
        />
        <WindArrow3D size={1.05} />
      </g>

      {/* "m" badge — bottom-right like game asset */}
      <g transform="translate(152 152)">
        <circle cx="0" cy="0" r="16" fill={`url(#${uid}-rim)`} />
        <circle cx="0" cy="0" r="13" fill="#0a0a0a" stroke="#e8e8e8" strokeWidth="1.5" />
        <text
          x="0"
          y="1"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontSize="14"
          fontWeight="800"
          fill="#ffffff"
        >
          {badge}
        </text>
      </g>

      {/* Wind speed callout (like in-game "5m") */}
      <text
        x="168"
        y="188"
        textAnchor="middle"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontSize="16"
        fontWeight="900"
        fill="#ffffff"
        stroke="#0a0a0a"
        strokeWidth="3.5"
        paintOrder="stroke"
      >
        {windSpeed}m
      </text>
    </svg>
  );
}

export function WindDialMini({ deg }: { deg: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2f4f6" />
          <stop offset="100%" stopColor="#7a8490" />
        </linearGradient>
        <radialGradient id={`${uid}-well`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#f0f2f4" />
          <stop offset="100%" stopColor="#c8ced4" />
        </radialGradient>
      </defs>
      <circle cx="0" cy="0" r="20" fill={`url(#${uid}-rim)`} />
      <circle cx="0" cy="0" r="16" fill={`url(#${uid}-well)`} />
      <g transform={`rotate(${deg})`}>
        <WindArrow3D size={0.28} />
      </g>
    </g>
  );
}
