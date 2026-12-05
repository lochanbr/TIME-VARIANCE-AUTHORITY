"use client";

interface TemporalMomentSealProps {
  isCompleted: boolean;
  reducedMotion: boolean;
}

export function TemporalMomentSeal({
  isCompleted,
  reducedMotion,
}: TemporalMomentSealProps) {
  return (
    <div className="flex flex-col items-center text-center select-none">
      <div className="relative flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
        {/* Outward Aura Wave */}
        {!reducedMotion && (
          <div
            className="pointer-events-none absolute inset-2 rounded-full border"
            style={{
              borderColor: isCompleted
                ? "rgba(183, 245, 54, 0.52)"
                : "rgba(232, 180, 92, 0.45)",
              animation: "tvaPulseOut 3.4s ease-out infinite",
            }}
          />
        )}

        {/* Radial Golden Glow */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background: isCompleted
              ? "radial-gradient(circle, rgba(246,194,94,0.28) 0%, rgba(183,245,54,0.12) 45%, transparent 72%)"
              : "radial-gradient(circle, rgba(232,180,92,0.24) 0%, rgba(213,138,56,0.08) 52%, transparent 74%)",
          }}
        />

        {/* Metallic Outer Bronze Ring with Engraved TVA Legend */}
        <svg
          viewBox="0 0 220 220"
          className="absolute inset-0 h-full w-full"
          style={{
            animation: reducedMotion ? "none" : "tvaRingCw 38s linear infinite",
          }}
          aria-hidden="true"
        >
          <defs>
            <path
              id="tva-moment-seal-path"
              d="M 110,110 m -84,0 a 84,84 0 1,1 168,0 a 84,84 0 1,1 -168,0"
            />
            <linearGradient id="tva-moment-rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE19C" />
              <stop offset="50%" stopColor="#9E6E2F" />
              <stop offset="100%" stopColor="#E8B45C" />
            </linearGradient>
          </defs>

          <circle
            cx="110"
            cy="110"
            r="102"
            fill="none"
            stroke="url(#tva-moment-rim)"
            strokeWidth="2.2"
          />
          <circle
            cx="110"
            cy="110"
            r="95"
            fill="none"
            stroke="#D58A38"
            strokeWidth="0.7"
            strokeDasharray="3 4"
            opacity="0.6"
          />

          {Array.from({ length: 24 }, (_, idx) => (
            <line
              key={idx}
              x1="110"
              y1="9"
              x2="110"
              y2={idx % 6 === 0 ? "17" : "13"}
              stroke={idx % 6 === 0 ? "#FFE19C" : "#9E6E2F"}
              strokeWidth={idx % 6 === 0 ? "1.6" : "0.9"}
              transform={`rotate(${(idx * 360) / 24} 110 110)`}
            />
          ))}

          <text
            fill="#F2C879"
            fontSize="7.4"
            fontFamily="monospace"
            letterSpacing="2.3"
          >
            <textPath href="#tva-moment-seal-path" startOffset="2%">
              TIME VARIANCE AUTHORITY • TEMPORAL RECORD VERIFIED •
            </textPath>
          </text>
        </svg>

        {/* Inner Counter-Rotating Chronal Gear Ring */}
        <svg
          viewBox="0 0 220 220"
          className="absolute inset-0 h-full w-full"
          style={{
            animation: reducedMotion ? "none" : "tvaRingCcw 26s linear infinite",
          }}
          aria-hidden="true"
        >
          <circle
            cx="110"
            cy="110"
            r="68"
            fill="rgba(16, 12, 8, 0.84)"
            stroke="#E8B45C"
            strokeWidth="1.6"
          />
          <circle
            cx="110"
            cy="110"
            r="59"
            fill="none"
            stroke="#D58A38"
            strokeWidth="0.9"
            strokeDasharray="8 5"
            opacity="0.7"
          />
        </svg>

        {/* Central Glowing Temporal Hourglass & Sacred Branch Emblem */}
        <div
          className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border bg-[#140E08]/95 shadow-[0_0_24px_rgba(232,180,92,0.42)]"
          style={{
            borderColor: isCompleted ? "#B7F536" : "#E8B45C",
          }}
        >
          <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
            <path
              d="M14 10 H34 L24 23 Z M14 38 H34 L24 25 Z"
              fill="none"
              stroke="#FFE19C"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line
              x1="8"
              y1="24"
              x2="40"
              y2="24"
              stroke={isCompleted ? "#B7F536" : "#E8B45C"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle
              cx="24"
              cy="24"
              r="3.2"
              fill={isCompleted ? "#B7F536" : "#FFE7A8"}
            />
          </svg>
        </div>
      </div>

      {/* Signature Lines */}
      <div className="mt-3 flex flex-col items-center gap-0.5">
        <span className="font-mono text-[9.5px] font-semibold tracking-[0.26em] text-[#D8B98A] uppercase">
          TIME VARIANCE AUTHORITY
        </span>
        <span
          className="font-mono text-[10px] font-bold tracking-[0.24em] uppercase"
          style={{ color: isCompleted ? "#B7F536" : "#F2C46D" }}
        >
          TEMPORAL RECORD VERIFIED
        </span>
        <p className="mt-1.5 font-display text-sm font-semibold tracking-[0.18em] text-[#FAF3E6] uppercase sm:text-base">
          THE MOMENT THAT REMAINS.
        </p>
      </div>
    </div>
  );
}
