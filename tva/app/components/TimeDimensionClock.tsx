"use client";

import dynamic from "next/dynamic";
import { memo, useCallback, useEffect, useState } from "react";

const LazyClock3D = dynamic(
  () => import("./TimeDimensionClock3D").then((m) => m.TimeDimensionClock3D),
  { ssr: false }
);

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * Lightweight animated SVG fallback for devices without WebGL or reduced motion.
 */
function ClockFallback({
  hovered60,
  onHoverChange,
}: {
  hovered60: boolean;
  onHoverChange: (hovered: boolean) => void;
}) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible select-none" role="img" aria-label="25th Hour Futuristic Time Clock">
      <defs>
        <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFB347" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#FF8A35" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#08090B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outermost clockwise ring */}
      <g className="origin-[200px_200px] animate-[minuteSweep_52s_linear_infinite]">
        <circle cx="200" cy="200" r="172" fill="none" stroke="#151719" strokeWidth="14" />
        <circle cx="200" cy="200" r="179" fill="none" stroke="#FF8A35" strokeOpacity="0.65" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="165" fill="none" stroke="#FFB347" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="4 10" />
      </g>

      {/* Counter-rotating second ring */}
      <g className="origin-[200px_200px] animate-[minuteSweep_34s_linear_infinite_reverse]">
        <circle cx="200" cy="200" r="138" fill="none" stroke="#2B2118" strokeWidth="9" />
        <circle cx="200" cy="200" r="133" fill="none" stroke="#FFB347" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="18 12" />
      </g>

      {/* Innermost ring */}
      <g className="origin-[200px_200px] animate-[minuteSweep_24s_linear_infinite]">
        <circle cx="200" cy="200" r="102" fill="none" stroke="#151719" strokeWidth="8" />
        <circle cx="200" cy="200" r="97" fill="none" stroke="#FF8A35" strokeOpacity="0.5" strokeWidth="1.2" />
      </g>

      {/* Special Extra 60-Minute Segment */}
      <path
        d="M 200 44 A 156 156 0 0 1 278 65"
        fill="none"
        stroke="#B7F536"
        strokeWidth={hovered60 ? 18 : 13}
        strokeLinecap="round"
        className="cursor-pointer transition-all duration-300"
        style={{
          filter: hovered60
            ? "drop-shadow(0 0 22px rgba(183,245,54,0.95))"
            : "drop-shadow(0 0 10px rgba(183,245,54,0.65))",
        }}
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
      />

      {/* Continuous sweeping hands */}
      <g className="origin-[200px_200px] animate-[minuteSweep_60s_linear_infinite]">
        <line x1="200" y1="200" x2="200" y2="122" stroke="#FFB347" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="origin-[200px_200px] animate-[minuteSweep_22s_linear_infinite]">
        <line x1="200" y1="200" x2="275" y2="145" stroke="#FF8A35" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g className="origin-[200px_200px] animate-[minuteSweep_10s_linear_infinite]">
        <line x1="200" y1="200" x2="200" y2="70" stroke="#B7F536" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      <circle cx="200" cy="200" r="36" fill="url(#coreGlow)" />
      <circle cx="200" cy="200" r="12" fill="#FFB347" />
    </svg>
  );
}

/**
 * Memoized central futuristic 3D clock.
 * Isolated from parent re-renders so continuous animation never restarts on scroll or hover.
 */
interface TimeDimensionClockProps {
  paused?: boolean;
}

export const TimeDimensionClock = memo(function TimeDimensionClock({
  paused = false,
}: TimeDimensionClockProps) {
  const [use3D, setUse3D] = useState(false);
  const [hovered60, setHovered60] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && supportsWebGL()) {
      Promise.resolve().then(() => setUse3D(true));
    }
  }, []);

  const handleHoverChange = useCallback((hovered: boolean) => {
    setHovered60(hovered);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {use3D ? (
        <LazyClock3D
          paused={paused}
          onHoverChange={handleHoverChange}
          onFallback={() => setUse3D(false)}
        />
      ) : (
        <ClockFallback hovered60={hovered60} onHoverChange={handleHoverChange} />
      )}

      {/* Interactive Floating Label on Hover over the Extra 60-Minute Segment */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute top-[11%] right-[8%] sm:right-[10%] z-20 px-3.5 py-1.5 rounded-lg bg-[#08090B]/92 border border-[#B7F536]/65 shadow-[0_0_24px_rgba(183,245,54,0.35)] backdrop-blur-md transition-all duration-300 ${
          hovered60 ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-2 scale-95"
        }`}
      >
        <span className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-[#B7F536] whitespace-nowrap">
          YOUR EXTRA 60 MINUTES
        </span>
      </div>
    </div>
  );
});
