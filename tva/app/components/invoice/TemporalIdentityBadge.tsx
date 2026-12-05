"use client";

import Image from "next/image";

export type BadgeBuildPhase =
  | "outline"
  | "framing"
  | "populating"
  | "emerged"
  | "verified";

interface TemporalIdentityBadgeProps {
  customerName: string;
  archiveNumber: string;
  phase: BadgeBuildPhase;
  typedChars?: number;
  reducedMotion?: boolean;
}

export function TemporalIdentityBadge({
  customerName,
  archiveNumber,
  phase,
  typedChars,
  reducedMotion = false,
}: TemporalIdentityBadgeProps) {
  const isOutlineOnly = phase === "outline";
  const hasFrame = phase !== "outline";
  const hasContent =
    phase === "populating" || phase === "emerged" || phase === "verified";
  const isVerified = phase === "verified";

  const displayCount =
    typeof typedChars === "number"
      ? Math.max(0, Math.min(customerName.length, typedChars))
      : customerName.length;
  const visibleName = customerName.slice(0, displayCount);

  return (
    <article
      aria-label={`TVA Visitor Identification Badge for ${customerName}`}
      className={`relative w-full max-w-[388px] overflow-hidden rounded-[8px] border-2 transition-all ${
        reducedMotion ? "duration-150" : "duration-500 ease-out"
      } ${
        isOutlineOnly
          ? "border-dashed border-[#D58A38]/65 bg-[#120D08]/55 shadow-none"
          : isVerified
            ? "border-[#B7F536]/80 bg-gradient-to-b from-[#2A1E13] via-[#1C140C] to-[#110C07] shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_32px_rgba(183,245,54,0.22)]"
            : "border-[#C28E3E]/80 bg-gradient-to-b from-[#2A1E13] via-[#1C140C] to-[#110C07] shadow-[0_22px_58px_rgba(0,0,0,0.88),0_0_24px_rgba(213,138,56,0.18)]"
      }`}
    >
      {/* Brushed Metallic Corner Rivets */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 left-2 h-2 w-2 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] transition-opacity duration-300 ${
          hasFrame ? "opacity-100" : "opacity-25"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 right-2 h-2 w-2 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] transition-opacity duration-300 ${
          hasFrame ? "opacity-100" : "opacity-25"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] transition-opacity duration-300 ${
          hasFrame ? "opacity-100" : "opacity-25"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] transition-opacity duration-300 ${
          hasFrame ? "opacity-100" : "opacity-25"
        }`}
      />

      {/* Lanyard Credential Slot at Top Center */}
      <div className="flex justify-center pt-2 pb-1">
        <div className="h-1.5 w-14 rounded-full border border-[#8E622A]/70 bg-[#080604] shadow-inner" />
      </div>

      {/* Outer Dark-Bronze Header Strip */}
      <div
        className={`mx-3 mb-2 flex items-center justify-between gap-2 rounded-t-[4px] border-b border-[#C28E3E]/40 px-2.5 py-2 transition-opacity duration-300 ${
          hasFrame ? "opacity-100" : "opacity-20"
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="rounded-[2px] border border-[#C28E3E]/55 bg-[#FAF6EC] px-1.5 py-0.5">
            <Image
              src="/images/tva-logo.png"
              alt="Time Variance Authority Logo"
              width={44}
              height={26}
              unoptimized
              className="h-4 w-auto object-contain"
            />
          </div>
          <div>
            <p className="font-serif text-[11px] font-bold tracking-[0.08em] text-[#F1C977] uppercase leading-none">
              TIME VARIANCE AUTHORITY
            </p>
            <p className="mt-0.5 font-mono text-[7.5px] font-semibold tracking-[0.18em] text-[#D58A38] uppercase">
              TEMPORAL VISITOR RECORD
            </p>
          </div>
        </div>

        {/* Amber + Green Status Diodes */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span
            className={`h-2 w-2 rounded-full border border-black/70 transition-all duration-300 ${
              hasContent
                ? "bg-[#FFB347] shadow-[0_0_7px_#FFB347]"
                : "bg-[#3A2816]"
            }`}
          />
          <span
            className={`h-2.5 w-2.5 rounded-full border border-black/70 transition-all duration-300 ${
              isVerified
                ? "bg-[#B7F536] shadow-[0_0_10px_#B7F536]"
                : "bg-[#22330D]"
            }`}
          />
        </div>
      </div>

      {/* Warm Ivory Central Credential Surface */}
      <div
        className={`relative mx-3 mb-3 overflow-hidden rounded-[4px] border border-[#C28E3E]/70 px-4 py-3.5 text-[#19140E] transition-all duration-500 ${
          isOutlineOnly
            ? "bg-[#19130C]/50 text-[#F3EBDD]/40"
            : "bg-[#FAF6EC] shadow-[inset_0_0_18px_rgba(194,142,62,0.16)]"
        }`}
      >
        {/* Subtle Holographic Micro-Sheen */}
        {!isOutlineOnly && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              background:
                "linear-gradient(122deg, rgba(255,255,255,0.28) 0%, transparent 38%, rgba(213,138,56,0.08) 72%, transparent 100%)",
            }}
          />
        )}

        <div className="relative z-10 space-y-2.5">
          {/* Customer Name */}
          <div className="border-b border-dashed border-[#8E622A]/45 pb-2">
            <span className="block font-mono text-[8px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
              NAME:
            </span>
            <p className="mt-0.5 min-h-[26px] font-serif text-lg font-bold tracking-[0.02em] text-[#19140E] break-words leading-snug">
              {hasContent ? visibleName : ""}
              {phase === "populating" &&
                displayCount < customerName.length &&
                !reducedMotion && (
                  <span
                    className="ml-0.5 inline-block h-4 w-[2px] bg-[#9E4E12] align-middle animate-pulse"
                    aria-hidden="true"
                  />
                )}
            </p>
          </div>

          {/* Archive & Access Metadata */}
          <div className="grid grid-cols-2 gap-2.5 font-mono text-[10px] leading-tight">
            <div>
              <span className="block text-[7.5px] font-bold tracking-[0.18em] text-[#7A4E22] uppercase">
                ARCHIVE:
              </span>
              <span className="mt-0.5 block font-bold text-[#19140E] tabular-nums">
                {hasContent ? archiveNumber : "---"}
              </span>
            </div>

            <div>
              <span className="block text-[7.5px] font-bold tracking-[0.18em] text-[#7A4E22] uppercase">
                ACCESS:
              </span>
              <span className="mt-0.5 block font-bold text-[#19140E] uppercase">
                {hasContent ? "TEMPORAL SERVICE" : "---"}
              </span>
            </div>
          </div>

          {/* Verification Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#8E622A]/45 pt-2">
            <div className="font-mono text-[9.5px]">
              <span className="text-[#7A4E22]">STATUS: </span>
              <span
                className={`font-bold tracking-[0.1em] uppercase transition-colors duration-300 ${
                  isVerified
                    ? "rounded-[2px] bg-[#162409] px-1.5 py-0.5 text-[#B7F536]"
                    : "text-[#9E4E12]"
                }`}
              >
                {isVerified ? "VERIFIED" : "PENDING VERIFICATION"}
              </span>
            </div>

            <span className="font-mono text-[7.5px] font-bold tracking-[0.16em] text-[#7A4E22] uppercase">
              TVA // TEMPORAL DIVISION
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
