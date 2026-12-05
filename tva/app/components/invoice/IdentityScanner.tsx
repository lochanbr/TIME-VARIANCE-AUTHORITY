"use client";

import Image from "next/image";

export type IdentityScannerMode = "idle" | "scanning" | "locked";

interface IdentityScannerProps {
  mode: IdentityScannerMode;
  reducedMotion?: boolean;
  children?: React.ReactNode;
}

export function IdentityScanner({
  mode,
  reducedMotion = false,
  children,
}: IdentityScannerProps) {
  const isScanning = mode === "scanning";
  const isLocked = mode === "locked";
  const isAnimated = !reducedMotion && isScanning;

  return (
    <div className="relative flex w-full items-center justify-center py-4 sm:py-6">
      {/* Concentric Circular Temporal Identity Scanner Ring Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 sm:h-[430px] sm:w-[430px]"
      >
        {/* Radial Atmospheric Glow Behind Badge */}
        <div
          className="absolute inset-4 rounded-full transition-all duration-700"
          style={{
            background: isLocked
              ? "radial-gradient(circle, rgba(183,245,54,0.2) 0%, rgba(213,138,56,0.12) 48%, transparent 72%)"
              : isScanning
                ? "radial-gradient(circle, rgba(232,180,92,0.24) 0%, rgba(213,138,56,0.1) 50%, transparent 74%)"
                : "radial-gradient(circle, rgba(213,138,56,0.1) 0%, transparent 68%)",
          }}
        />

        {/* Outward Pulse Wave on Lock */}
        {isLocked && !reducedMotion && (
          <div
            className="absolute inset-6 rounded-full border border-[#B7F536]/65"
            style={{
              animation: "tvaPulseOut 900ms cubic-bezier(0.22,1,0.36,1) forwards",
            }}
          />
        )}

        {/* Outer Rotating Mechanical Clock Ring */}
        <svg
          viewBox="0 0 360 360"
          className="absolute inset-0 h-full w-full transition-transform duration-700"
          style={
            isAnimated
              ? { animation: "tvaRingCw 14s linear infinite" }
              : undefined
          }
        >
          <circle
            cx="180"
            cy="180"
            r="168"
            fill="none"
            stroke={isLocked ? "#B7F536" : "#C28E3E"}
            strokeWidth="1.6"
            opacity={isLocked ? 0.72 : 0.45}
          />
          <circle
            cx="180"
            cy="180"
            r="160"
            fill="none"
            stroke="#8E622A"
            strokeWidth="0.9"
            strokeDasharray="4 6"
            opacity="0.55"
          />

          {/* Fine Clock Markings */}
          {Array.from({ length: 36 }, (_, idx) => {
            const angle = (idx * 360) / 36;
            const major = idx % 3 === 0;
            return (
              <line
                key={idx}
                x1="180"
                y1="10"
                x2="180"
                y2={major ? "20" : "15"}
                stroke={
                  major ? (isLocked ? "#B7F536" : "#F1C977") : "#8E622A"
                }
                strokeWidth={major ? "1.6" : "0.9"}
                transform={`rotate(${angle} 180 180)`}
              />
            );
          })}

          {/* Orbiting Amber / Lime Calibration Nodes */}
          <circle
            cx="180"
            cy="12"
            r="4"
            fill={isLocked ? "#B7F536" : "#FFB347"}
          />
          <circle
            cx="348"
            cy="180"
            r="3.2"
            fill={isLocked ? "#B7F536" : "#E8B45C"}
          />
          <circle
            cx="180"
            cy="348"
            r="4"
            fill={isLocked ? "#B7F536" : "#FFB347"}
          />
          <circle
            cx="12"
            cy="180"
            r="3.2"
            fill={isLocked ? "#B7F536" : "#E8B45C"}
          />
        </svg>

        {/* Inner Counter-Rotating Chronal Ring */}
        <svg
          viewBox="0 0 360 360"
          className="absolute inset-0 h-full w-full transition-transform duration-700"
          style={
            isAnimated
              ? { animation: "tvaRingCcw 9.5s linear infinite" }
              : undefined
          }
        >
          <circle
            cx="180"
            cy="180"
            r="134"
            fill="none"
            stroke={isLocked ? "#B7F536" : "#D58A38"}
            strokeWidth="1.2"
            strokeDasharray="16 8"
            opacity={isLocked ? 0.55 : 0.42}
          />
          <circle
            cx="180"
            cy="180"
            r="116"
            fill="none"
            stroke="#9E6E2F"
            strokeWidth="0.9"
            opacity="0.35"
          />
        </svg>

        {/* Faint Central TVA Emblem Watermark Behind Card */}
        <div className="absolute inset-0 flex items-center justify-center opacity-15">
          <Image
            src="/images/tva-logo.png"
            alt=""
            width={140}
            height={82}
            unoptimized
            className="h-auto w-28 object-contain"
          />
        </div>
      </div>

      {/* Foreground Physical Badge + Sweeping Amber/Lime Scan Laser */}
      <div className="relative z-10 w-full max-w-[388px]">
        {children}

        {isScanning && !reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-20 h-10 rounded-full"
            style={{
              background:
                "linear-gradient(180deg, transparent 0%, rgba(255,179,71,0.34) 45%, rgba(183,245,54,0.42) 52%, transparent 100%)",
              animation: "scanLineSweep 1.35s ease-in-out infinite",
            }}
          />
        )}
      </div>
    </div>
  );
}
