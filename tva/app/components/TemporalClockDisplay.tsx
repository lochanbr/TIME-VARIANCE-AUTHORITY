"use client";

import type { TemporalStage } from "../data/temporalPlans";

interface TemporalClockDisplayProps {
  remainingFormatted: string;
  progressRatio: number; // 0 to 1 elapsed
  phase: "ready" | "running" | "paused" | "completed";
  activeStage: TemporalStage | null;
  reducedMotion: boolean;
}

const DIAL_SIZE = 320;
const CENTER = DIAL_SIZE / 2;
const RADIUS = 128;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Precompute 60 dial tick marks for deterministic SVG rendering
const DIAL_TICKS = Array.from({ length: 60 }, (_, index) => {
  const angleDeg = index * 6 - 90;
  const angleRad = (angleDeg * Math.PI) / 180;
  const isMajor = index % 5 === 0;
  const outerR = 146;
  const innerR = isMajor ? 136 : 141;
  return {
    index,
    isMajor,
    x1: CENTER + innerR * Math.cos(angleRad),
    y1: CENTER + innerR * Math.sin(angleRad),
    x2: CENTER + outerR * Math.cos(angleRad),
    y2: CENTER + outerR * Math.sin(angleRad),
  };
});

export function TemporalClockDisplay({
  remainingFormatted,
  progressRatio,
  phase,
  activeStage,
  reducedMotion,
}: TemporalClockDisplayProps) {
  const clampedProgress = Math.max(0, Math.min(1, progressRatio));
  const strokeDashoffset = CIRCUMFERENCE * (1 - clampedProgress);

  // Angle for the glowing lime progress marker dot (starts at 12 o'clock = -90 deg)
  const markerAngleRad = (clampedProgress * 360 - 90) * (Math.PI / 180);
  const markerX = CENTER + RADIUS * Math.cos(markerAngleRad);
  const markerY = CENTER + RADIUS * Math.sin(markerAngleRad);

  const isRunning = phase === "running";
  const isPaused = phase === "paused";
  const isCompleted = phase === "completed";

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Ambient aura behind clock */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-700"
        style={{
          background: isRunning
            ? "radial-gradient(circle, rgba(213,138,56,0.22) 0%, rgba(183,245,54,0.06) 45%, transparent 72%)"
            : isPaused
              ? "radial-gradient(circle, rgba(213,138,56,0.12) 0%, transparent 68%)"
              : "radial-gradient(circle, rgba(232,180,92,0.14) 0%, transparent 70%)",
          filter: "blur(18px)",
        }}
      />

      {/* Clock frame */}
      <div className="relative h-[268px] w-[268px] sm:h-[320px] sm:w-[320px]">
        {/* Subtle rotating outer mechanical reticle ring */}
        <svg
          viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            isRunning && !reducedMotion ? "animate-[spin_48s_linear_infinite]" : ""
          }`}
          style={{
            opacity: isPaused ? 0.42 : 0.72,
          }}
        >
          <circle
            cx={CENTER}
            cy={CENTER}
            r={154}
            fill="none"
            stroke="rgba(213,138,56,0.24)"
            strokeWidth="1"
            strokeDasharray="6 10 2 10"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={110}
            fill="none"
            stroke="rgba(232,180,92,0.16)"
            strokeWidth="1"
            strokeDasharray="2 8"
          />
        </svg>

        {/* Main SVG dial & progress ring */}
        <svg
          viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
          className="relative h-full w-full"
          role="img"
          aria-label={`Temporal clock showing ${remainingFormatted} remaining`}
        >
          <defs>
            <linearGradient id="tvaClockAmberArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E8B45C" />
              <stop offset="65%" stopColor="#D58A38" />
              <stop offset="100%" stopColor="#B7F536" />
            </linearGradient>
            <radialGradient id="tvaClockInnerFace" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="rgba(48,34,22,0.55)" />
              <stop offset="70%" stopColor="rgba(16,13,10,0.9)" />
              <stop offset="100%" stopColor="rgba(9,10,8,0.98)" />
            </radialGradient>
            <filter id="tvaClockGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer bronze bezel */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={150}
            fill="url(#tvaClockInnerFace)"
            stroke="rgba(213,138,56,0.34)"
            strokeWidth="1.5"
          />

          {/* 60 minute ticks */}
          {DIAL_TICKS.map((tick) => (
            <line
              key={tick.index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={
                tick.isMajor ? "rgba(232,180,92,0.72)" : "rgba(213,138,56,0.28)"
              }
              strokeWidth={tick.isMajor ? 1.8 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Base progress track */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="rgba(213,138,56,0.14)"
            strokeWidth="6"
          />

          {/* Active progress arc */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="url(#tvaClockAmberArc)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
            filter="url(#tvaClockGlow)"
            style={{
              transition: reducedMotion ? "none" : "stroke-dashoffset 250ms linear",
            }}
          />

          {/* Inner hairline ring */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={98}
            fill="none"
            stroke="rgba(243,235,221,0.08)"
            strokeWidth="1"
          />

          {/* Electric lime leading marker dot */}
          {(clampedProgress > 0 || isRunning) && !isCompleted && (
            <g filter="url(#tvaClockGlow)">
              <circle
                cx={markerX}
                cy={markerY}
                r={5.5}
                fill="#B7F536"
                stroke="#090A08"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>

        {/* Center digital readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="font-mono text-[10px] tracking-[0.26em] text-[#E8B45C]/80 uppercase">
            {isPaused
              ? "SESSION PAUSED"
              : isCompleted
                ? "WINDOW COMPLETE"
                : isRunning
                  ? "TEMPORAL WINDOW"
                  : "STANDBY WINDOW"}
          </span>

          <div
            className={`mt-1.5 font-mono text-4xl font-semibold tracking-[0.12em] tabular-nums sm:text-5xl ${
              isPaused
                ? "text-[#E8B45C]"
                : isCompleted
                  ? "text-[#B7F536]"
                  : "text-[#F3EBDD]"
            }`}
            style={{
              textShadow: isRunning
                ? "0 0 24px rgba(213,138,56,0.45)"
                : isCompleted
                  ? "0 0 22px rgba(183,245,54,0.4)"
                  : "none",
            }}
          >
            {remainingFormatted}
          </div>

          {/* Status & active stage pill */}
          <div className="mt-3 flex flex-col items-center gap-1.5">
            {isPaused ? (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8B45C]/45 bg-[#302216]/85 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.2em] text-[#E8B45C] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8B45C]" />
                PAUSED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#B7F536]/35 bg-[#090A08]/85 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.2em] text-[#B7F536] uppercase">
                <span
                  className={`h-1.5 w-1.5 rounded-full bg-[#B7F536] ${
                    isRunning && !reducedMotion ? "animate-pulse" : ""
                  }`}
                />
                {activeStage ? `STAGE ${activeStage.stageNumber}` : "60 MIN ALLOCATION"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
