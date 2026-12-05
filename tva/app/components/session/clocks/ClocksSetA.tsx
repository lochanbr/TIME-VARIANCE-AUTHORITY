"use client";

import type { CSSProperties } from "react";

export interface ClockMechanismProps {
  progressRatio: number;
  elapsedMinutes: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  reducedMotion: boolean;
}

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
   001 — THE CONNECTION CHRONOMETER
   Tilted 3D gyroscopic gimbal planes + 7 golden constellation nodes & chords
   ============================================================================ */
export function ConnectionChronometer(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const litTicks = Math.floor(progress * 60);

  const nodes = [
    { deg: 12, r: 128 },
    { deg: 64, r: 112 },
    { deg: 122, r: 132 },
    { deg: 175, r: 108 },
    { deg: 228, r: 126 },
    { deg: 284, r: 114 },
    { deg: 332, r: 124 },
  ].map((n) => {
    const [x, y] = polar(180, 180, n.r, n.deg);
    return { ...n, x, y };
  });

  const activeEdges = Math.max(1, Math.ceil(progress * nodes.length));

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ perspective: "900px" }}
    >
      {/* 3D Tilted Gimbal Ring 1 */}
      <div
        className="pointer-events-none absolute inset-[6%] rounded-full border border-[#F2B863]/45 shadow-[0_0_24px_rgba(242,184,99,0.2)]"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateX(58deg) rotateY(-18deg)",
        }}
      >
        <div
          className="h-full w-full rounded-full border border-dashed border-[#E88B4D]/55"
          style={{
            animation: "tvaRingCw 28s linear infinite",
            animationPlayState: playState,
          }}
        />
      </div>

      {/* 3D Tilted Gimbal Ring 2 */}
      <div
        className="pointer-events-none absolute inset-[8%] rounded-full border border-[#F2B863]/35"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateX(-52deg) rotateY(28deg)",
        }}
      >
        <div
          className="h-full w-full rounded-full border border-[#E8B45C]/45"
          style={{
            animation: "tvaRingCcw 36s linear infinite",
            animationPlayState: playState,
          }}
        />
      </div>

      {/* Main Constellation Plate */}
      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="connGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(242,184,99,0.24)" />
            <stop offset="68%" stopColor="rgba(213,138,56,0.06)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>

        <circle cx="180" cy="180" r="158" fill="url(#connGlow)" />
        <circle
          cx="180"
          cy="180"
          r="156"
          fill="none"
          stroke="rgba(242,184,99,0.34)"
          strokeWidth="1.5"
        />
        <circle
          cx="180"
          cy="180"
          r="142"
          fill="none"
          stroke="rgba(232,139,77,0.24)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* 60-minute rim nodes */}
        {Array.from({ length: 60 }).map((_, idx) => {
          const deg = idx * 6;
          const [x1, y1] = polar(180, 180, 150, deg);
          const [x2, y2] = polar(180, 180, idx % 5 === 0 ? 160 : 155, deg);
          const lit = idx < litTicks || props.isCompleted;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={lit ? "#F6C87A" : "rgba(213,138,56,0.24)"}
              strokeWidth={idx % 5 === 0 ? 2 : 1.1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Constellation Chords connecting orbital stars & heart core */}
        {nodes.map((node, idx) => {
          const next = nodes[(idx + 1) % nodes.length];
          const lit = idx < activeEdges || props.isCompleted;
          return (
            <g key={node.deg}>
              <line
                x1={180}
                y1={180}
                x2={node.x}
                y2={node.y}
                stroke={lit ? "rgba(242,184,99,0.68)" : "rgba(213,138,56,0.16)"}
                strokeWidth={lit ? 1.4 : 0.8}
              />
              <line
                x1={node.x}
                y1={node.y}
                x2={next.x}
                y2={next.y}
                stroke={lit ? "rgba(232,139,77,0.72)" : "rgba(213,138,56,0.14)"}
                strokeWidth={lit ? 1.25 : 0.75}
                strokeDasharray={lit ? undefined : "3 4"}
              />
            </g>
          );
        })}

        {/* Orbital Star Nodes */}
        {nodes.map((node, idx) => {
          const lit = idx < activeEdges || props.isCompleted;
          return (
            <g key={`star-${node.deg}`}>
              <circle
                cx={node.x}
                cy={node.y}
                r={lit ? 8 : 5}
                fill={lit ? "rgba(242,184,99,0.25)" : "rgba(40,26,12,0.7)"}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={3.2}
                fill={lit ? "#FFE3AA" : "#7F5B2E"}
                stroke="#2C1D0C"
                strokeWidth="1"
              />
            </g>
          );
        })}

        {/* Rotating Sweeper Star */}
        {(() => {
          const [sx, sy] = polar(180, 180, 150, progress * 360);
          return (
            <circle
              cx={sx}
              cy={sy}
              r="5"
              fill="#B7F536"
              stroke="#120E08"
              strokeWidth="1.5"
            />
          );
        })()}
      </svg>
    </div>
  );
}

/* ============================================================================
   002 — THE DREAMFORGE CHRONOMETER
   Monumental bronze gateway portal silhouette + shutter turbine + golden beam
   ============================================================================ */
export function DreamforgeChronometer(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const irisRotation = round(progress * 28);
  const portalLength = 520;
  const dashOffset = round(portalLength * (1 - progress));

  return (
    <div className="relative h-full w-full select-none">
      {/* Rotating outer brass horizon ring behind arched monument */}
      <div
        className="pointer-events-none absolute inset-[4%] rounded-full border border-[#F6C25E]/30"
        style={{
          animation: "tvaRingCw 48s linear infinite",
          animationPlayState: playState,
        }}
      >
        <div className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border border-[#F6C25E] bg-[#161009]" />
        <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border border-[#F6C25E] bg-[#161009]" />
      </div>

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="portalStone" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3C2916" />
            <stop offset="50%" stopColor="#21160B" />
            <stop offset="100%" stopColor="#140D06" />
          </linearGradient>
          <radialGradient id="dreamBeam" cx="50%" cy="62%" r="55%">
            <stop offset="0%" stopColor="rgba(255,220,145,0.45)" />
            <stop offset="60%" stopColor="rgba(246,194,94,0.12)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>

        {/* Architectural Arched Portal Monument Silhouette */}
        <path
          d="M 80 318 L 80 154 A 100 100 0 0 1 280 154 L 280 318 Z"
          fill="url(#portalStone)"
          stroke="#D58A38"
          strokeWidth="2.5"
        />
        <path
          d="M 96 306 L 96 156 A 84 84 0 0 1 264 156 L 264 306 Z"
          fill="url(#dreamBeam)"
          stroke="rgba(246,194,94,0.38)"
          strokeWidth="1.2"
        />

        {/* Animated Gateway Portal Progress Track */}
        <path
          d="M 88 312 L 88 154 A 92 92 0 0 1 272 154 L 272 312"
          fill="none"
          stroke="#FFE29E"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={portalLength}
          strokeDashoffset={dashOffset}
        />

        {/* Stepped Portal Pedestal Threshold */}
        <rect
          x="56"
          y="314"
          width="248"
          height="14"
          rx="3"
          fill="#26190C"
          stroke="#D58A38"
          strokeWidth="1.5"
        />
        <rect
          x="38"
          y="328"
          width="284"
          height="12"
          rx="3"
          fill="#1B1208"
          stroke="#9B6224"
          strokeWidth="1.2"
        />

        {/* Shutter Turbine Iris Blades */}
        <g transform={`translate(180 170) rotate(${irisRotation})`}>
          {Array.from({ length: 12 }).map((_, i) => (
            <g key={i} transform={`rotate(${i * 30})`}>
              <path
                d="M 0 -116 L 24 -94 L 10 -66 L -12 -86 Z"
                fill="rgba(46,30,15,0.88)"
                stroke="rgba(246,194,94,0.52)"
                strokeWidth="1"
              />
            </g>
          ))}
        </g>

        {/* Keystone Seal at Apex of Arch */}
        <polygon
          points="180,44 192,66 180,82 168,66"
          fill="#E8B45C"
          stroke="#1B1208"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

/* ============================================================================
   003 — THE KNOWLEDGE ORRERY
   Eccentric brass library orbits + textured globe lattice + 4 orbiting books
   ============================================================================ */
export function KnowledgeOrrery(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const arcRadius = 152;
  const circum = round(2 * Math.PI * arcRadius);
  const dashOffset = round(circum * (1 - progress));

  return (
    <div className="relative h-full w-full select-none">
      {/* Eccentric Orbit Track 1 + Book Satellites */}
      <div
        className="pointer-events-none absolute inset-[6%]"
        style={{
          animation: "tvaRingCw 34s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 360 360" className="h-full w-full" aria-hidden="true">
          <ellipse
            cx="180"
            cy="180"
            rx="162"
            ry="118"
            transform="rotate(-24 180 180)"
            fill="none"
            stroke="rgba(232,180,92,0.45)"
            strokeWidth="1.4"
          />
          <g transform="translate(36, 128) rotate(-18)">
            <rect
              x="-12"
              y="-9"
              width="24"
              height="18"
              rx="2"
              fill="#2B1C0E"
              stroke="#F2C06B"
              strokeWidth="1.4"
            />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="#F2C06B" strokeWidth="1.2" />
            <line x1="-8" y1="-3" x2="-3" y2="-3" stroke="#E8B45C" strokeWidth="1" />
            <line x1="3" y1="-3" x2="8" y2="-3" stroke="#E8B45C" strokeWidth="1" />
          </g>
          <g transform="translate(324, 232) rotate(16)">
            <rect
              x="-12"
              y="-9"
              width="24"
              height="18"
              rx="2"
              fill="#2B1C0E"
              stroke="#F2C06B"
              strokeWidth="1.4"
            />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="#F2C06B" strokeWidth="1.2" />
          </g>
        </svg>
      </div>

      {/* Counter-Rotating Orbit Track 2 */}
      <div
        className="pointer-events-none absolute inset-[10%]"
        style={{
          animation: "tvaRingCcw 44s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 360 360" className="h-full w-full" aria-hidden="true">
          <ellipse
            cx="180"
            cy="180"
            rx="156"
            ry="104"
            transform="rotate(36 180 180)"
            fill="none"
            stroke="rgba(184,132,70,0.42)"
            strokeWidth="1.2"
            strokeDasharray="6 5"
          />
          <g transform="translate(274, 58) rotate(28)">
            <rect
              x="-11"
              y="-8"
              width="22"
              height="16"
              rx="2"
              fill="#22160B"
              stroke="#D58A38"
              strokeWidth="1.3"
            />
            <line x1="0" y1="-8" x2="0" y2="8" stroke="#D58A38" strokeWidth="1.1" />
          </g>
          <g transform="translate(86, 302) rotate(-28)">
            <rect
              x="-11"
              y="-8"
              width="22"
              height="16"
              rx="2"
              fill="#22160B"
              stroke="#D58A38"
              strokeWidth="1.3"
            />
            <line x1="0" y1="-8" x2="0" y2="8" stroke="#D58A38" strokeWidth="1.1" />
          </g>
        </svg>
      </div>

      {/* Chapter Dial & Globe Meridian Lattice */}
      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r={arcRadius}
          fill="rgba(22,15,8,0.45)"
          stroke="rgba(232,180,92,0.22)"
          strokeWidth="4"
        />
        <circle
          cx="180"
          cy="180"
          r={arcRadius}
          fill="none"
          stroke="#E8B45C"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circum}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 180 180)"
        />
        <ellipse
          cx="180"
          cy="180"
          rx="118"
          ry="44"
          fill="none"
          stroke="rgba(232,180,92,0.22)"
          strokeWidth="1"
        />
        <ellipse
          cx="180"
          cy="180"
          rx="44"
          ry="118"
          fill="none"
          stroke="rgba(232,180,92,0.22)"
          strokeWidth="1"
        />

        {[
          { label: "XII", x: 180, y: 46 },
          { label: "III", x: 316, y: 184 },
          { label: "VI", x: 180, y: 322 },
          { label: "IX", x: 44, y: 184 },
        ].map((q) => (
          <text
            key={q.label}
            x={q.x}
            y={q.y}
            textAnchor="middle"
            fill="#E8B45C"
            fontSize="11"
            fontFamily="monospace"
            fontWeight="700"
            letterSpacing="0.16em"
          >
            {q.label}
          </text>
        ))}

        {(() => {
          const [px, py] = polar(180, 180, 146, progress * 360);
          return (
            <g>
              <line
                x1="180"
                y1="180"
                x2={px}
                y2={py}
                stroke="#F7CA79"
                strokeWidth="2"
              />
              <circle cx={px} cy={py} r="4.5" fill="#B7F536" />
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

/* ============================================================================
   004 — THE PRECISION ENGINE
   Octagonal bolted chassis + 5 interlocking toothed mechanical gears + 60 ticks
   ============================================================================ */
function GearWheel({
  cx,
  cy,
  outerR,
  innerR,
  teeth,
  stroke,
  fill,
  spinDuration,
  reverse,
  playState,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  teeth: number;
  stroke: string;
  fill: string;
  spinDuration: string;
  reverse?: boolean;
  playState: CSSProperties["animationPlayState"];
}) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i += 1) {
    const deg = (i * 180) / teeth;
    const r = i % 2 === 0 ? outerR : innerR;
    const [x, y] = polar(0, 0, r, deg);
    pts.push(`${x},${y}`);
  }
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <g
        style={{
          animation: `${reverse ? "tvaRingCcw" : "tvaRingCw"} ${spinDuration} linear infinite`,
          animationPlayState: playState,
        }}
      >
        <polygon points={pts.join(" ")} fill={fill} stroke={stroke} strokeWidth="1.4" />
        <circle cx="0" cy="0" r={round(innerR * 0.56)} fill="#150F08" stroke={stroke} strokeWidth="1.2" />
        <line x1={-innerR * 0.56} y1="0" x2={innerR * 0.56} y2="0" stroke={stroke} strokeWidth="1.2" />
        <line x1="0" y1={-innerR * 0.56} x2="0" y2={innerR * 0.56} stroke={stroke} strokeWidth="1.2" />
      </g>
    </g>
  );
}

export function PrecisionEngine(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const litTicks = Math.floor(progress * 60);

  return (
    <div className="relative h-full w-full select-none">
      <svg
        viewBox="0 0 360 360"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points="112,18 248,18 342,112 342,248 248,342 112,342 18,248 18,112"
          fill="rgba(22,16,10,0.86)"
          stroke="#D58A38"
          strokeWidth="2.5"
        />
        <polygon
          points="118,28 242,28 332,118 332,242 242,332 118,332 28,242 28,118"
          fill="none"
          stroke="rgba(230,172,78,0.34)"
          strokeWidth="1"
        />

        {[
          [116, 26],
          [244, 26],
          [334, 116],
          [334, 244],
          [244, 334],
          [116, 334],
          [26, 244],
          [26, 116],
        ].map(([bx, by], i) => (
          <circle
            key={i}
            cx={bx}
            cy={by}
            r="4"
            fill="#8D581F"
            stroke="#F2C26D"
            strokeWidth="1"
          />
        ))}

        <GearWheel
          cx={180}
          cy={180}
          outerR={122}
          innerR={112}
          teeth={28}
          stroke="rgba(230,172,78,0.65)"
          fill="rgba(44,30,15,0.6)"
          spinDuration="42s"
          playState={playState}
        />
        <GearWheel
          cx={88}
          cy={94}
          outerR={40}
          innerR={33}
          teeth={12}
          stroke="#E8B45C"
          fill="rgba(62,40,18,0.88)"
          spinDuration="18s"
          reverse
          playState={playState}
        />
        <GearWheel
          cx={272}
          cy={98}
          outerR={34}
          innerR={27}
          teeth={10}
          stroke="#B7F536"
          fill="rgba(34,42,16,0.82)"
          spinDuration="15s"
          playState={playState}
        />
        <GearWheel
          cx={88}
          cy={266}
          outerR={36}
          innerR={29}
          teeth={11}
          stroke="#D58A38"
          fill="rgba(54,35,16,0.86)"
          spinDuration="16.5s"
          playState={playState}
        />
        <GearWheel
          cx={270}
          cy={264}
          outerR={42}
          innerR={34}
          teeth={13}
          stroke="#E8B45C"
          fill="rgba(58,38,16,0.88)"
          spinDuration="19.5s"
          reverse
          playState={playState}
        />

        {Array.from({ length: 60 }).map((_, idx) => {
          const deg = idx * 6;
          const [x1, y1] = polar(180, 180, 134, deg);
          const [x2, y2] = polar(180, 180, idx % 5 === 0 ? 148 : 142, deg);
          const lit = idx < litTicks || props.isCompleted;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={lit ? "#B7F536" : "rgba(230,172,78,0.28)"}
              strokeWidth={idx % 5 === 0 ? 2.4 : 1.3}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ============================================================================
   005 — THE CHROMATIC TEMPORAL ENGINE
   Overlapping rotating translucent pigment/glass discs + painterly arc sweep
   ============================================================================ */
export function ChromaticTemporalEngine(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const arcR = 148;
  const circum = round(2 * Math.PI * arcR);
  const dashOffset = round(circum * (1 - progress));

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[8%]"
        style={{
          animation: "tvaRingCw 26s linear infinite",
          animationPlayState: playState,
        }}
      >
        <div
          className="absolute left-[6%] top-[14%] h-[68%] w-[68%] rounded-full border border-[#EFA958]/60"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, rgba(239,169,88,0.34), rgba(239,169,88,0.06) 72%)",
          }}
        />
        <div
          className="absolute right-[6%] bottom-[12%] h-[66%] w-[66%] rounded-full border border-[#7FC4B5]/55"
          style={{
            background:
              "radial-gradient(circle at 65% 65%, rgba(127,196,181,0.3), rgba(127,196,181,0.05) 72%)",
          }}
        />
      </div>

      <div
        className="pointer-events-none absolute inset-[12%]"
        style={{
          animation: "tvaRingCcw 34s linear infinite",
          animationPlayState: playState,
        }}
      >
        <div
          className="absolute right-[10%] top-[8%] h-[62%] w-[62%] rounded-full border border-[#D66B47]/55"
          style={{
            background:
              "radial-gradient(circle at 50% 40%, rgba(214,107,71,0.28), rgba(214,107,71,0.05) 72%)",
          }}
        />
      </div>

      <svg
        viewBox="0 0 360 360"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="180"
          r="164"
          fill="none"
          stroke="rgba(239,169,88,0.38)"
          strokeWidth="1.5"
        />
        <circle
          cx="180"
          cy="180"
          r={arcR}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="7"
        />
        <circle
          cx="180"
          cy="180"
          r={arcR}
          fill="none"
          stroke="#EFA958"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circum}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 180 180)"
        />
        <circle
          cx="180"
          cy="180"
          r="134"
          fill="none"
          stroke="#7FC4B5"
          strokeWidth="2"
          strokeDasharray={`${round(progress * 420)} 900`}
          transform="rotate(-90 180 180)"
        />

        {[0, 90, 180, 270].map((deg) => {
          const [x1, y1] = polar(180, 180, 156, deg);
          const [x2, y2] = polar(180, 180, 172, deg);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#FFE0A6"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ============================================================================
   006 — THE EXPLORER'S ASTROLABE
   Top suspension throne shackle + pierced stereographic rete + sweeping alidade
   ============================================================================ */
export function ExplorersAstrolabe(props: ClockMechanismProps) {
  const playState = getPlayState(props);
  const progress = Math.max(0, Math.min(1, props.progressRatio));
  const alidadeDeg = round(progress * 360);
  const arcR = 148;
  const circum = round(2 * Math.PI * arcR);
  const dashOffset = round(circum * (1 - progress));

  return (
    <div className="relative h-full w-full select-none">
      <div
        className="pointer-events-none absolute inset-[10%]"
        style={{
          animation: "tvaRingCw 52s linear infinite",
          animationPlayState: playState,
        }}
      >
        <svg viewBox="0 0 320 320" className="h-full w-full" aria-hidden="true">
          <circle
            cx="160"
            cy="160"
            r="128"
            fill="none"
            stroke="rgba(232,188,107,0.45)"
            strokeWidth="1.5"
          />
          <circle
            cx="160"
            cy="118"
            r="74"
            fill="none"
            stroke="rgba(123,174,194,0.48)"
            strokeWidth="1.4"
          />
          {[32, 118, 210, 294].map((deg) => {
            const [sx, sy] = polar(160, 160, 108, deg);
            return (
              <polygon
                key={deg}
                points={`${sx},${sy - 6} ${sx + 5},${sy} ${sx},${sy + 6} ${sx - 5},${sy}`}
                fill="#E8BC6B"
              />
            );
          })}
        </svg>
      </div>

      <svg
        viewBox="0 0 360 380"
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M 152 38 L 166 16 L 194 16 L 208 38 Z"
          fill="#2D1E0F"
          stroke="#E8BC6B"
          strokeWidth="2"
        />
        <circle
          cx="180"
          cy="10"
          r="11"
          fill="none"
          stroke="#E8BC6B"
          strokeWidth="2.8"
        />

        <circle
          cx="180"
          cy="196"
          r="158"
          fill="rgba(18,14,10,0.6)"
          stroke="#D59B49"
          strokeWidth="3"
        />
        <circle
          cx="180"
          cy="196"
          r={arcR}
          fill="none"
          stroke="rgba(232,188,107,0.22)"
          strokeWidth="3"
        />
        <circle
          cx="180"
          cy="196"
          r={arcR}
          fill="none"
          stroke="#E8BC6B"
          strokeWidth="3.5"
          strokeDasharray={circum}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 180 196)"
        />

        {[
          { l: "N", deg: 0 },
          { l: "E", deg: 90 },
          { l: "S", deg: 180 },
          { l: "W", deg: 270 },
        ].map((c) => {
          const [x, y] = polar(180, 196, 134, c.deg);
          return (
            <text
              key={c.l}
              x={x}
              y={y + 4}
              textAnchor="middle"
              fill={c.l === "N" ? "#B7F536" : "#E8BC6B"}
              fontSize="12"
              fontFamily="monospace"
              fontWeight="700"
            >
              {c.l}
            </text>
          );
        })}

        <g transform={`translate(180 196) rotate(${alidadeDeg})`}>
          <line
            x1="0"
            y1="-148"
            x2="0"
            y2="148"
            stroke="#7BAEC2"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <polygon points="0,-152 5,-132 -5,-132" fill="#B7F536" />
          <polygon points="0,152 4,134 -4,134" fill="#D58A38" />
        </g>
      </svg>
    </div>
  );
}
