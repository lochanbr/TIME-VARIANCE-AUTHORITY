"use client";

import type { CSSProperties } from "react";
import type { ClockMechanismProps } from "./ClocksSetA";

function getPlayState(props: ClockMechanismProps): CSSProperties["animationPlayState"] {
  return props.isRunning && !props.isPaused && !props.reducedMotion
    ? "running"
    : "paused";
}

function round(n: number): number {
  return Number(n.toFixed(2));
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [round(cx + r * Math.cos(rad)), round(cy + r * Math.sin(rad))];
}

/* ============================================================================
   007 — THE KINETIC POWER CHRONOMETER
   Hexagonal heavy dynamo + 8 reciprocating pistons + 12 charging power cells
   ============================================================================ */
export function KineticPowerChronometer(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const litCells = Math.floor(progress * 12);

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[14%] rounded-full border-2 border-dashed border-[#B7F536]/45"
        style={{
          animation: "tvaRingCw 18s linear infinite",
          animationPlayState: playState,
        }}
      />

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points="180,12 325,96 325,264 180,348 35,264 35,96"
          fill="rgba(14,19,12,0.88)"
          stroke="#B7F536"
          strokeOpacity="0.65"
          strokeWidth="2.5"
        />
        <polygon
          points="180,26 312,102 312,258 180,334 48,258 48,102"
          fill="none"
          stroke="rgba(240,168,72,0.38)"
          strokeWidth="1.2"
        />

        {Array.from({ length: 8 }).map((_, i) => {
          const deg = i * 45;
          const delay = i % 2 === 0 ? "0s" : "0.7s";
          return (
            <g key={i} transform={`translate(180 180) rotate(${deg})`}>
              <rect
                x="-8"
                y="-150"
                width="16"
                height="26"
                rx="2"
                fill="#22271D"
                stroke="#F0A848"
                strokeWidth="1.2"
              />
              <g
                style={{
                  animation: "tvaPistonStroke 1.4s ease-in-out infinite",
                  animationDelay: delay,
                  animationPlayState: playState,
                }}
              >
                <rect
                  x="-5"
                  y="-126"
                  width="10"
                  height="16"
                  rx="1.5"
                  fill="#B7F536"
                />
                <line
                  x1="0"
                  y1="-110"
                  x2="0"
                  y2="-96"
                  stroke="#E8B45C"
                  strokeWidth="2"
                />
              </g>
            </g>
          );
        })}

        {Array.from({ length: 12 }).map((_, i) => {
          const deg = i * 30 + 15;
          const charged = i < litCells || props.isCompleted;
          const [cx, cy] = polar(180, 180, 146, deg);
          return (
            <g key={i} transform={`translate(${cx} ${cy}) rotate(${deg})`}>
              <rect
                x="-11"
                y="-6"
                width="22"
                height="12"
                rx="2"
                fill={charged ? "#B7F536" : "rgba(42,48,32,0.75)"}
                stroke={charged ? "#E8FFB8" : "rgba(240,168,72,0.4)"}
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ============================================================================
   008 — THE STILLNESS ORBIT
   Ultra-minimal thin copper elliptical halos + calm breathing water ripples
   ============================================================================ */
export function StillnessOrbit(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const [orbX, orbY] = polar(180, 180, 146, progress * 360);
  const arcR = 146;
  const circum = round(2 * Math.PI * arcR);
  const dashOffset = round(circum * (1 - progress));

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[12%] rounded-full border border-[#87B5A9]/28"
        style={{
          animation: "tvaBreathSlow 7s ease-in-out infinite",
          animationPlayState: playState,
        }}
      />

      <div
        className="pointer-events-none absolute inset-[8%]"
        style={{
          animation: "tvaRingCw 64s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 320 320" className="h-full w-full" aria-hidden="true">
          <ellipse
            cx="160"
            cy="160"
            rx="150"
            ry="118"
            fill="none"
            stroke="rgba(216,189,138,0.42)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div
        className="pointer-events-none absolute inset-[11%]"
        style={{
          animation: "tvaRingCcw 78s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 320 320" className="h-full w-full" aria-hidden="true">
          <ellipse
            cx="160"
            cy="160"
            rx="142"
            ry="108"
            transform="rotate(42 160 160)"
            fill="none"
            stroke="rgba(135,181,169,0.38)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r={arcR}
          fill="rgba(14,20,18,0.32)"
          stroke="rgba(216,189,138,0.18)"
          strokeWidth="1.2"
        />
        <circle
          cx="180"
          cy="180"
          r={arcR}
          fill="none"
          stroke="rgba(216,189,138,0.72)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circum}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 180 180)"
        />
        <circle cx={orbX} cy={orbY} r="10" fill="rgba(216,189,138,0.22)" />
        <circle cx={orbX} cy={orbY} r="4.5" fill="#F2E4C8" />
      </svg>
    </div>
  );
}

/* ============================================================================
   009 — THE SOCIAL CONSTELLATION CLOCK
   Scalloped brass lattice lantern bezel + 60 string lantern beads + 6 tables
   ============================================================================ */
export function SocialConstellationClock(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const litBeads = Math.floor(progress * 60);

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[4%]"
        style={{
          animation: "tvaRingCw 46s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 360 360" className="h-full w-full" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => {
            const deg = i * 60;
            const [lx, ly] = polar(180, 180, 134, deg);
            const [nx, ny] = polar(180, 180, 134, ((i + 1) % 6) * 60);
            return (
              <g key={i}>
                <line
                  x1={lx}
                  y1={ly}
                  x2={nx}
                  y2={ny}
                  stroke="rgba(242,176,94,0.34)"
                  strokeWidth="1.1"
                />
                <circle
                  cx={lx}
                  cy={ly}
                  r="11"
                  fill="rgba(44,24,10,0.88)"
                  stroke="#F2B05E"
                  strokeWidth="1.5"
                />
                <circle cx={lx} cy={ly} r="4" fill="#FFE0A3" />
              </g>
            );
          })}
        </svg>
      </div>

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points="180,48 294,114 294,246 180,312 66,246 66,114"
          fill="none"
          stroke="rgba(212,124,59,0.28)"
          strokeWidth="1.2"
        />
        <polygon
          points="180,68 276,124 276,236 180,292 84,236 84,124"
          fill="none"
          stroke="rgba(242,176,94,0.2)"
          strokeWidth="1"
        />

        {Array.from({ length: 60 }).map((_, idx) => {
          const deg = idx * 6;
          const [bx, by] = polar(180, 180, 156, deg);
          const lit = idx < litBeads || props.isCompleted;
          return (
            <circle
              key={idx}
              cx={bx}
              cy={by}
              r={lit ? (idx % 5 === 0 ? 4.4 : 2.9) : 1.9}
              fill={lit ? "#FFD88E" : "rgba(212,124,59,0.25)"}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ============================================================================
   010 — THE STRATEGIST'S CHRONOGRAPH
   Chamfered square tactical frame + crosshairs + dual sub-dials + quadrant sweep
   ============================================================================ */
export function StrategistsChronograph(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const quadrantProgress = (progress * 4) % 1;
  const sweepDeg = round(progress * 360);
  const quadrantDeg = round(quadrantProgress * 360);
  const activeStage = Math.min(4, Math.floor(progress * 4) + 1);

  return (
    <div className="relative h-full w-full select-none">
      <svg
        viewBox="0 0 360 360"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points="56,16 304,16 344,56 344,304 304,344 56,344 16,304 16,56"
          fill="rgba(16,14,11,0.9)"
          stroke="#E8B45C"
          strokeWidth="2.4"
        />
        <polygon
          points="66,28 294,28 332,66 332,294 294,332 66,332 28,294 28,66"
          fill="none"
          stroke="rgba(183,245,54,0.24)"
          strokeWidth="1"
        />

        <line x1="28" y1="180" x2="332" y2="180" stroke="rgba(232,180,92,0.18)" strokeWidth="1" />
        <line x1="180" y1="28" x2="180" y2="332" stroke="rgba(232,180,92,0.18)" strokeWidth="1" />

        <g transform="translate(86 180)">
          <circle cx="0" cy="0" r="34" fill="#18130C" stroke="#D58A38" strokeWidth="1.5" />
          <line
            x1="0"
            y1="0"
            x2={polar(0, 0, 26, quadrantDeg)[0]}
            y2={polar(0, 0, 26, quadrantDeg)[1]}
            stroke="#B7F536"
            strokeWidth="2"
          />
          <text x="0" y="20" textAnchor="middle" fill="#E8B45C" fontSize="8" fontFamily="monospace">
            Q{activeStage}
          </text>
        </g>

        <g transform="translate(274 180)">
          <circle cx="0" cy="0" r="34" fill="#18130C" stroke="#D58A38" strokeWidth="1.5" />
          <g
            style={{
              animation: "tvaRingCw 12s linear infinite",
              animationPlayState: playState,
            }}
          >
            <line x1="0" y1="0" x2="0" y2="-28" stroke="#E8B45C" strokeWidth="1.8" />
          </g>
          <text x="0" y="20" textAnchor="middle" fill="#B7F536" fontSize="8" fontFamily="monospace">
            60M
          </text>
        </g>

        <circle
          cx="180"
          cy="180"
          r="138"
          fill="none"
          stroke="rgba(232,180,92,0.28)"
          strokeWidth="2"
        />
        {[
          { l: "15M", x: 306, y: 58, lit: progress >= 0.25 },
          { l: "30M", x: 306, y: 310, lit: progress >= 0.5 },
          { l: "45M", x: 54, y: 310, lit: progress >= 0.75 },
          { l: "60M", x: 54, y: 58, lit: props.isCompleted },
        ].map((m) => (
          <text
            key={m.l}
            x={m.x}
            y={m.y}
            textAnchor="middle"
            fill={m.lit ? "#B7F536" : "rgba(232,180,92,0.58)"}
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
          >
            {m.l}
          </text>
        ))}

        {(() => {
          const [px, py] = polar(180, 180, 138, sweepDeg);
          return <circle cx={px} cy={py} r="5.5" fill="#B7F536" stroke="#110E09" strokeWidth="1.5" />;
        })()}
      </svg>
    </div>
  );
}

/* ============================================================================
   011 — THE RESONANCE CHRONOMETER
   48 radial harmonic acoustic resonator reeds + vinyl stator grooves
   ============================================================================ */
export function ResonanceChronometer(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const litReeds = Math.floor(progress * 48);

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[22%] rounded-full border border-[#F4AE52]/35"
        style={{
          animation: "tvaRingCw 20s linear infinite",
          animationPlayState: playState,
          background:
            "repeating-radial-gradient(circle, rgba(244,174,82,0.08) 0px, rgba(244,174,82,0.08) 1px, transparent 3px, transparent 7px)",
        }}
      />

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r="158"
          fill="none"
          stroke="rgba(244,174,82,0.22)"
          strokeWidth="1.5"
        />
        <circle
          cx="180"
          cy="180"
          r="116"
          fill="none"
          stroke="rgba(212,120,58,0.34)"
          strokeWidth="1.2"
        />

        {Array.from({ length: 48 }).map((_, idx) => {
          const deg = idx * 7.5;
          const lit = idx < litReeds || props.isCompleted;
          const baseLen = 18 + (idx % 4) * 6;
          return (
            <g key={idx} transform={`translate(180 180) rotate(${deg})`}>
              <g
                style={{
                  transformOrigin: "0px -126px",
                  animation: "tvaReedPulse 1.8s ease-in-out infinite",
                  animationDelay: `${round((idx % 8) * 0.16)}s`,
                  animationPlayState: playState,
                }}
              >
                <rect
                  x="-2"
                  y={-126 - baseLen}
                  width="4"
                  height={baseLen}
                  rx="2"
                  fill={lit ? "#F4AE52" : "rgba(212,120,58,0.24)"}
                />
              </g>
            </g>
          );
        })}

        {(() => {
          const [ax, ay] = polar(180, 180, 126, progress * 360);
          return <circle cx={ax} cy={ay} r="5" fill="#B7F536" />;
        })()}
      </svg>
    </div>
  );
}

/* ============================================================================
   012 — THE MEMORY CAPSULE CHRONOMETER
   Upright glass stasis containment capsule + crystal memory shards + rising fill
   ============================================================================ */
export function MemoryCapsuleChronometer(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const capsuleFillHeight = round(progress * 212);
  const fillTopY = round(296 - capsuleFillHeight);

  return (
    <div className="relative h-full w-full select-none">
      <svg
        viewBox="0 0 360 360"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="capsuleClip">
            <rect x="82" y="54" width="196" height="252" rx="98" />
          </clipPath>
          <linearGradient id="memoryLiquid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,222,148,0.58)" />
            <stop offset="100%" stopColor="rgba(213,138,56,0.34)" />
          </linearGradient>
        </defs>

        <line x1="60" y1="64" x2="60" y2="296" stroke="#9D6628" strokeWidth="4" strokeLinecap="round" />
        <line x1="300" y1="64" x2="300" y2="296" stroke="#9D6628" strokeWidth="4" strokeLinecap="round" />

        {Array.from({ length: 13 }).map((_, i) => {
          const y = round(296 - i * (212 / 12));
          const lit = progress >= i / 12 || props.isCompleted;
          return (
            <g key={i}>
              <line
                x1="50"
                y1={y}
                x2="72"
                y2={y}
                stroke={lit ? "#F5C26B" : "rgba(213,138,56,0.35)"}
                strokeWidth="1.6"
              />
              <line
                x1="288"
                y1={y}
                x2="310"
                y2={y}
                stroke={lit ? "#F5C26B" : "rgba(213,138,56,0.35)"}
                strokeWidth="1.6"
              />
            </g>
          );
        })}

        <rect
          x="82"
          y="54"
          width="196"
          height="252"
          rx="98"
          fill="rgba(18,14,9,0.72)"
          stroke="#F5C26B"
          strokeWidth="2.5"
        />

        <g clipPath="url(#capsuleClip)">
          <rect
            x="82"
            y={fillTopY}
            width="196"
            height={capsuleFillHeight + 24}
            fill="url(#memoryLiquid)"
          />
          <line
            x1="82"
            y1={fillTopY}
            x2="278"
            y2={fillTopY}
            stroke="#FFE6A8"
            strokeWidth="2"
          />

          <g
            style={{
              animation: "tvaBreathSlow 8s ease-in-out infinite",
              animationPlayState: playState,
            }}
          >
            <polygon points="122,102 132,116 122,128 112,116" fill="rgba(255,222,148,0.52)" stroke="#F5C26B" strokeWidth="1" />
            <polygon points="236,98 248,112 238,124 226,110" fill="rgba(245,194,107,0.46)" stroke="#FFE29E" strokeWidth="1" />
            <polygon points="118,244 128,258 116,270 108,256" fill="rgba(255,216,134,0.48)" stroke="#F5C26B" strokeWidth="1" />
            <polygon points="238,248 250,260 238,274 228,260" fill="rgba(213,138,56,0.52)" stroke="#F5C26B" strokeWidth="1" />
          </g>
        </g>

        <rect x="136" y="34" width="88" height="20" rx="5" fill="#2A1C0E" stroke="#F5C26B" strokeWidth="1.6" />
        <rect x="136" y="306" width="88" height="20" rx="5" fill="#2A1C0E" stroke="#F5C26B" strokeWidth="1.6" />
      </svg>
    </div>
  );
}
