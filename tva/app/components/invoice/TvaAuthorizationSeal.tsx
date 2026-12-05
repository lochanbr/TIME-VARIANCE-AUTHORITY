"use client";

import Image from "next/image";

export type SealMode = "scanning" | "locking" | "locked" | "badge";

interface TvaAuthorizationSealProps {
  mode: SealMode;
  sizeClass?: string;
  reducedMotion?: boolean;
}

export function TvaAuthorizationSeal({
  mode,
  sizeClass = "h-48 w-48 sm:h-56 sm:w-56",
  reducedMotion = false,
}: TvaAuthorizationSealProps) {
  const isLocked = mode === "locked" || mode === "badge";
  const isLocking = mode === "locking";
  const isAnimated = !reducedMotion && mode !== "badge" && mode !== "locked";

  const outerAnimStyle = isAnimated
    ? {
        animation: `tvaRingCw ${isLocking ? "6s" : "18s"} linear infinite`,
      }
    : undefined;

  const innerAnimStyle = isAnimated
    ? {
        animation: `tvaRingCcw ${isLocking ? "4.5s" : "13s"} linear infinite`,
      }
    : undefined;

  return (
    <div
      className={`relative flex items-center justify-center select-none ${sizeClass}`}
      aria-hidden="true"
    >
      {/* Subtle outward energy wave when seal locks */}
      {isLocked && !reducedMotion && mode === "locked" && (
        <div
          className="pointer-events-none absolute inset-3 rounded-full border border-[#E8B45C]/70"
          style={{
            animation: "tvaPulseOut 950ms cubic-bezier(0.22,1,0.36,1) forwards",
          }}
        />
      )}

      {/* Ambient radial bronze glow */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-700"
        style={{
          background: isLocked
            ? "radial-gradient(circle, rgba(232,180,92,0.28) 0%, rgba(213,138,56,0.1) 52%, transparent 74%)"
            : "radial-gradient(circle, rgba(213,138,56,0.18) 0%, rgba(213,138,56,0.06) 52%, transparent 72%)",
        }}
      />

      {/* Outer Concentric Metallic Ring + Engraved Markings + Orbiting Nodes */}
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-0 h-full w-full transition-transform duration-700"
        style={outerAnimStyle}
      >
        <defs>
          <path
            id="tva-seal-text-path"
            d="M 120,120 m -92,0 a 92,92 0 1,1 184,0 a 92,92 0 1,1 -184,0"
          />
          <linearGradient id="tva-bronze-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1C977" />
            <stop offset="50%" stopColor="#9E6E2F" />
            <stop offset="100%" stopColor="#E8B45C" />
          </linearGradient>
        </defs>

        {/* Outer metallic bevel */}
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="none"
          stroke="url(#tva-bronze-rim)"
          strokeWidth="2.2"
          opacity={isLocked ? 0.95 : 0.72}
        />
        <circle
          cx="120"
          cy="120"
          r="105"
          fill="none"
          stroke="#D58A38"
          strokeWidth="0.7"
          strokeDasharray="3 4"
          opacity="0.6"
        />

        {/* Degree tick marks */}
        {Array.from({ length: 24 }, (_, idx) => {
          const angle = (idx * 360) / 24;
          return (
            <line
              key={idx}
              x1="120"
              y1="8"
              x2="120"
              y2={idx % 6 === 0 ? "17" : "13"}
              stroke={idx % 6 === 0 ? "#F4D284" : "#9E6E2F"}
              strokeWidth={idx % 6 === 0 ? "1.6" : "0.9"}
              transform={`rotate(${angle} 120 120)`}
            />
          );
        })}

        {/* Engraved circular TVA text */}
        <text
          fill="#E8B45C"
          fontSize="7.4"
          fontFamily="monospace"
          letterSpacing="2.4"
          opacity={isLocked ? "0.95" : "0.75"}
        >
          <textPath href="#tva-seal-text-path" startOffset="2%">
            TIME VARIANCE AUTHORITY • TEMPORAL SERVICE DIVISION •
          </textPath>
        </text>

        {/* Orbiting amber indicator lights */}
        <circle cx="120" cy="14" r="3" fill="#B7F536" />
        <circle cx="226" cy="120" r="2.6" fill="#FFB347" />
        <circle cx="120" cy="226" r="3" fill="#B7F536" />
        <circle cx="14" cy="120" r="2.6" fill="#FFB347" />
      </svg>

      {/* Inner Counter-Rotating Chronal Gear Ring */}
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-0 h-full w-full transition-transform duration-700"
        style={innerAnimStyle}
      >
        <circle
          cx="120"
          cy="120"
          r="76"
          fill="rgba(16, 12, 8, 0.72)"
          stroke={isLocked ? "#E8B45C" : "#9E6E2F"}
          strokeWidth="1.8"
        />
        <circle
          cx="120"
          cy="120"
          r="66"
          fill="none"
          stroke="#D58A38"
          strokeWidth="1"
          strokeDasharray="10 6"
          opacity="0.7"
        />
        {Array.from({ length: 12 }, (_, idx) => {
          const angle = (idx * 360) / 12;
          return (
            <line
              key={idx}
              x1="120"
              y1="44"
              x2="120"
              y2="52"
              stroke="#E8B45C"
              strokeWidth="1.2"
              transform={`rotate(${angle} 120 120)`}
            />
          );
        })}
      </svg>

      {/* Central Illuminated TVA Emblem Medallion */}
      <div
        className={`relative z-10 flex h-[44%] w-[44%] flex-col items-center justify-center rounded-full border transition-all duration-500 ${
          isLocked
            ? "border-[#E8B45C] bg-[#FAF6EC] shadow-[0_0_24px_rgba(232,180,92,0.5)]"
            : "border-[#D58A38]/75 bg-[#1B140D] shadow-[inset_0_0_16px_rgba(213,138,56,0.28)]"
        }`}
      >
        <div
          className={`flex items-center justify-center rounded-[3px] px-2 py-1 ${
            isLocked ? "" : "bg-[#FAF6EC]/95"
          }`}
        >
          <Image
            src="/images/tva-logo.png"
            alt="TVA Seal Emblem"
            width={56}
            height={34}
            unoptimized
            className="h-5 w-auto object-contain sm:h-6"
          />
        </div>
        <span
          className={`mt-1 font-mono text-[7px] font-bold tracking-[0.18em] uppercase ${
            isLocked ? "text-[#7A4E22]" : "text-[#E8B45C]"
          }`}
        >
          {isLocked ? "LOCKED" : isLocking ? "SYNCING" : "SCANNING"}
        </span>
      </div>
    </div>
  );
}
