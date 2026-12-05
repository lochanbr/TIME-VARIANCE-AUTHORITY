"use client";

import {
  formatTemporalServiceFee,
  getBookServiceFee,
  type IndexBook,
} from "../../data/indexBooks";
import { TEMPORAL_PLANS } from "../../data/temporalPlans";
import { TemporalMemoryProjection } from "./TemporalMemoryProjection";

interface TemporalRecordSpreadProps {
  book: IndexBook;
  visible: boolean;
  reducedMotion: boolean;
  onChooseHour: (book: IndexBook) => void;
  onReturnToArchive: () => void;
}

/**
 * TVA // TEMPORAL RECORD
 * Desktop: Physical two-page horizontal spread (~68-72% viewport) with central spine crease.
 * Mobile / Small screens: Dedicated vertical two-page book reading mode with a physical horizontal
 * spine hinge, responsive fluid typography, zero horizontal overflow, and smooth vertical scroll.
 */
export function TemporalRecordSpread({
  book,
  visible,
  reducedMotion,
  onChooseHour,
  onReturnToArchive,
}: TemporalRecordSpreadProps) {
  const missionPlan = TEMPORAL_PLANS[book.id];
  const temporalObjective = missionPlan?.missionTagline ?? book.description;
  const serviceFeeUsd = book.serviceFeeUsd ?? getBookServiceFee(book.id);
  const formattedFee = formatTemporalServiceFee(serviceFeeUsd);

  const d = (ms: number) => (reducedMotion ? "0ms" : visible ? `${ms}ms` : "0ms");

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-2.5 pt-14 pb-14 sm:px-6 sm:pt-16 sm:pb-16 md:px-8 transition-opacity ${
        reducedMotion ? "duration-150" : "duration-300"
      } ${visible ? "opacity-100" : "opacity-0"}`}
      style={{ perspective: "1800px" }}
    >
      {/* PHYSICAL LEATHER-BOUND BOOK CONTAINER (Scrolls cleanly inside mobile viewport) */}
      <article
        aria-label={`TVA Temporal Record ${book.archiveNumber} — ${book.activity}`}
        className={`relative block w-full max-w-[540px] md:max-w-[940px] md:w-[min(88vw,940px)] lg:w-[min(72vw,940px)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto overflow-x-hidden md:overflow-visible overscroll-contain touch-pan-y rounded-[8px] border border-[#C69249]/55 p-[5px] sm:p-[9px] shadow-[0_32px_90px_rgba(0,0,0,0.88),0_0_55px_rgba(213,138,56,0.2)] transition-all ${
          reducedMotion ? "duration-150" : "duration-500 ease-out"
        } ${
          visible
            ? "pointer-events-auto translate-y-0 scale-100"
            : "pointer-events-none translate-y-3 scale-[0.95]"
        }`}
        style={{
          background: `linear-gradient(145deg, ${book.spineTint} 0%, #24180F 48%, #140D08 100%)`,
        }}
      >
        {/* Brass hardcover outer corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 left-0.5 z-30 h-3.5 w-3.5 rounded-tl-[6px] border-t-2 border-l-2 border-[#E8B45C]/80 sm:h-4 sm:w-4"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 right-0.5 z-30 h-3.5 w-3.5 rounded-tr-[6px] border-t-2 border-r-2 border-[#E8B45C]/80 sm:h-4 sm:w-4"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0.5 left-0.5 z-30 h-3.5 w-3.5 rounded-bl-[6px] border-b-2 border-l-2 border-[#E8B45C]/80 sm:h-4 sm:w-4"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0.5 right-0.5 z-30 h-3.5 w-3.5 rounded-br-[6px] border-b-2 border-r-2 border-[#E8B45C]/80 sm:h-4 sm:w-4"
        />

        {/* Visible stacked page-edge thickness framing inner pages */}
        <div
          className="relative flex w-full flex-col rounded-[4px] border border-[#8E622A]/70 shadow-[inset_0_0_18px_rgba(40,26,12,0.28)] md:grid md:grid-cols-2 md:overflow-hidden"
          style={{
            background:
              "repeating-linear-gradient(90deg, #EDE0C6 0px, #EDE0C6 2px, #D7C4A0 2px, #D7C4A0 4px)",
            padding: "0 4px 4px 4px",
          }}
        >
          {/* CENTER VERTICAL SPINE CREASE & BINDING SHADOW (DESKTOP / TABLET SPREAD) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-9 -translate-x-1/2 md:block"
            style={{
              background:
                "linear-gradient(90deg, rgba(46,30,14,0) 0%, rgba(46,30,14,0.16) 34%, rgba(22,14,7,0.42) 50%, rgba(46,30,14,0.16) 66%, rgba(46,30,14,0) 100%)",
            }}
          />

          {/* =========================================================
              PAGE 1 (TOP ON MOBILE / LEFT ON DESKTOP) — CLASSIFIED ARCHIVE RECORD
             ========================================================= */}
          <section
            aria-label="Classified Archive Record"
            className="relative min-w-0 flex flex-col justify-between gap-3.5 px-3.5 py-4 text-[#19140E] min-[376px]:px-5 min-[376px]:py-5 md:border-r md:border-[#A77B3E]/45 md:px-7 md:py-6"
            style={{
              background:
                "linear-gradient(105deg, #EFE3C7 0%, #F7EEDB 55%, #E7D5B3 100%)",
              boxShadow: "inset -10px 0 22px rgba(64,42,18,0.1)",
            }}
          >
            {/* Fine antique gold double border frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 border border-[#9E6E2F]/35 sm:inset-2.5"
            />

            {/* Faint TVA circular insignia watermark */}
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="pointer-events-none absolute right-4 bottom-10 h-20 w-20 opacity-[0.06] sm:right-5 sm:bottom-12 sm:h-24 sm:w-24"
            >
              <circle cx="60" cy="60" r="52" fill="none" stroke="#19140E" strokeWidth="2.5" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#19140E" strokeWidth="1" strokeDasharray="4 4" />
              <text
                x="60"
                y="65"
                textAnchor="middle"
                fontSize="20"
                fontWeight="700"
                fontFamily="monospace"
                fill="#19140E"
              >
                TVA
              </text>
            </svg>

            {/* Phase 3 Reveal: Archive Identity + Bespoke Illustration */}
            <div
              className={`relative z-10 min-w-0 flex flex-col gap-2.5 sm:gap-3 transition-all duration-500 ${
                visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
              style={{ transitionDelay: d(40) }}
            >
              {/* Top Classification Header */}
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-2 border-b border-[#8E622A]/40 pb-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-[9px] font-semibold tracking-[0.16em] text-[#7A4E22] uppercase min-[376px]:text-[10px] min-[376px]:tracking-[0.22em]">
                    TVA {"//"} CLASSIFIED ARCHIVE
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] font-bold tracking-[0.14em] text-[#19140E] uppercase min-[376px]:text-xs sm:text-sm sm:tracking-[0.18em]">
                    ARCHIVE RECORD {"//"} {book.archiveNumber}
                  </p>
                </div>

                <span className="max-w-full rounded-sm border border-[#7A4E22]/55 bg-[#E6D3AF]/80 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.12em] text-[#4C3012] uppercase min-[376px]:tracking-[0.16em]">
                  CLASSIFICATION: {book.category}
                </span>
              </div>

              {/* Book Volume Reference */}
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[9px] tracking-[0.12em] text-[#5E3B16] uppercase min-[376px]:text-[10px] min-[376px]:tracking-[0.16em]">
                <span className="min-w-0 break-words">VOLUME: {book.title}</span>
                <span className="shrink-0">PAGE 01 {"//"} 02</span>
              </div>

              {/* Holographic 3D Temporal Memory Projection */}
              <div className="my-0.5 sm:my-1">
                <TemporalMemoryProjection
                  book={book}
                  visible={visible}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            {/* Bottom Classified Dossier Stamps & Registration Marks */}
            <div
              className={`relative z-10 mt-auto flex min-w-0 flex-col gap-1.5 border-t border-[#8E622A]/35 pt-2.5 sm:gap-2 sm:pt-3 transition-all duration-500 ${
                visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
              style={{ transitionDelay: d(120) }}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[9px] tracking-[0.12em] text-[#4E351A] uppercase min-[376px]:tracking-[0.16em] sm:text-[10px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#19140E]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#689916]" />
                  RECORD STATUS {"//"} VERIFIED
                </span>
                <span>AUTHORITY {"//"} TVA ARCHIVE DIVISION</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[9px] tracking-[0.1em] text-[#7A4E22]/90 uppercase min-[376px]:tracking-[0.15em]">
                <span>TEMPORAL CLASSIFICATION {"//"} {book.category}</span>
                <span className="shrink-0">REG-25H-{book.archiveNumber}</span>
              </div>
            </div>
          </section>

          {/* PHYSICAL HORIZONTAL SPINE HINGE CONNECTING PAGE 1 & PAGE 2 ON MOBILE */}
          <div
            aria-hidden="true"
            className="relative z-20 flex h-5 w-full shrink-0 items-center justify-center border-y border-[#5E3B16]/60 md:hidden"
            style={{
              background:
                "linear-gradient(180deg, rgba(64,42,18,0.34) 0%, #24180F 36%, #140D08 50%, #24180F 64%, rgba(64,42,18,0.34) 100%)",
              boxShadow:
                "0 -4px 10px rgba(46,30,14,0.18), 0 4px 10px rgba(46,30,14,0.18)",
            }}
          >
            <div className="h-px w-[88%] bg-gradient-to-r from-transparent via-[#E8B45C]/55 to-transparent" />
          </div>

          {/* =========================================================
              PAGE 2 (BOTTOM ON MOBILE / RIGHT ON DESKTOP) — ACTIVITY REVEAL & ACTIONS
             ========================================================= */}
          <section
            aria-label="Activity Reveal and Directive"
            className="relative min-w-0 flex flex-col justify-between gap-3 px-3.5 py-3.5 text-[#19140E] min-[376px]:px-5 min-[376px]:py-4.5 md:px-7 md:py-5"
            style={{
              background:
                "linear-gradient(255deg, #EFE3C7 0%, #F7EEDB 55%, #E7D5B3 100%)",
              boxShadow: "inset 10px 0 22px rgba(64,42,18,0.1)",
            }}
          >
            {/* Fine antique gold double border frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 border border-[#9E6E2F]/35 sm:inset-2.5"
            />

            {/* Phase 4 Reveal: Header, Fluid Serif Title, Description, Metadata, Objective & Service Fee */}
            <div
              className={`relative z-10 min-w-0 flex flex-col gap-2.5 sm:gap-3 transition-all duration-500 ${
                visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
              style={{ transitionDelay: d(160) }}
            >
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[#8E622A]/40 pb-2">
                <span className="inline-flex items-center gap-2 rounded-sm border border-[#19140E]/20 bg-[#19140E] px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.16em] text-[#B7F536] uppercase min-[376px]:text-[10px] min-[376px]:tracking-[0.2em]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B7F536]" />
                  YOUR NEXT 60 MINUTES
                </span>
                <span className="font-mono text-[9px] tracking-[0.14em] text-[#5E3B16] uppercase min-[376px]:text-[10px] min-[376px]:tracking-[0.18em]">
                  PAGE 02 {"//"} 02
                </span>
              </div>

              {/* Fluid Editorial Serif Headline (wraps cleanly across 320px - desktop) */}
              <h2 className="font-serif text-[clamp(1.32rem,5.2vw,1.7rem)] leading-[1.16] font-bold tracking-[0.02em] text-[#15110B] uppercase break-words">
                {book.activity}
              </h2>

              {/* Readable Sans-Serif Description */}
              <p className="font-body text-[13.5px] leading-[1.58] text-[#2A221A] min-[376px]:text-[14.5px] sm:leading-relaxed">
                {book.description}
              </p>

              {/* Separated Metadata Elements (stacks below 360px, 2 columns 360px+) */}
              <div className="grid grid-cols-1 gap-2 border-y border-[#8E622A]/30 py-2.5 min-[360px]:grid-cols-2 min-[360px]:gap-3">
                <div className="min-w-0">
                  <span className="block font-mono text-[9px] tracking-[0.18em] text-[#7A4E22] uppercase min-[376px]:tracking-[0.22em]">
                    CATEGORY
                  </span>
                  <span className="mt-0.5 block font-mono text-[12px] font-bold tracking-[0.08em] text-[#19140E] uppercase break-words min-[376px]:text-[13px] min-[376px]:tracking-[0.12em]">
                    {book.category}
                  </span>
                </div>
                <div className="min-w-0 min-[360px]:border-l min-[360px]:border-[#8E622A]/25 min-[360px]:pl-3">
                  <span className="block font-mono text-[9px] tracking-[0.18em] text-[#7A4E22] uppercase min-[376px]:tracking-[0.22em]">
                    DURATION
                  </span>
                  <span className="mt-0.5 block font-mono text-[12px] font-bold tracking-[0.08em] text-[#19140E] uppercase min-[376px]:text-[13px] min-[376px]:tracking-[0.12em]">
                    {book.duration}
                  </span>
                </div>
              </div>

              {/* Mission Classification / Temporal Objective */}
              <div className="rounded-sm border border-[#8E622A]/30 bg-[#EBDCB9]/60 px-3 py-2 sm:px-3.5">
                <span className="block font-mono text-[9px] font-semibold tracking-[0.18em] text-[#6B441C] uppercase min-[376px]:tracking-[0.22em]">
                  TEMPORAL OBJECTIVE
                </span>
                <p className="mt-0.5 font-body text-[12.5px] leading-relaxed text-[#261E16] sm:text-[13px]">
                  {temporalObjective}
                </p>
              </div>

              {/* Classified TVA Temporal Service Fee */}
              <div className="border-t border-[#8E622A]/35 pt-2.5">
                <span className="block font-mono text-[9px] font-semibold tracking-[0.18em] text-[#6B441C] uppercase min-[376px]:tracking-[0.22em]">
                  TVA {"//"} TEMPORAL SERVICE FEE
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-serif text-[clamp(1.4rem,4.6vw,1.8rem)] leading-none font-bold tracking-[0.015em] text-[#15110B] tabular-nums">
                    {formattedFee}
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#6B441C] uppercase sm:text-[11px]">
                    USD
                  </span>
                </div>
              </div>
            </div>

            {/* Phase 5 Reveal: Touch-Friendly Integrated Dossier Primary & Secondary Actions */}
            <div
              className={`relative z-10 mt-auto flex flex-col gap-2 border-t border-[#8E622A]/35 pt-3 transition-all duration-500 ${
                visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
              style={{ transitionDelay: d(260) }}
            >
              <button
                type="button"
                onClick={() => onChooseHour(book)}
                className="group flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#19140E]/45 bg-[#B7F536] px-3.5 py-2.5 text-center font-label text-[12px] font-bold tracking-[0.11em] text-[#090A08] uppercase shadow-[0_4px_18px_rgba(183,245,54,0.35)] transition-all duration-200 hover:bg-[#C6FA58] hover:shadow-[0_6px_26px_rgba(183,245,54,0.58)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19140E] min-[376px]:px-4 min-[376px]:text-[13px] min-[376px]:tracking-[0.15em] sm:px-5 sm:text-[14px] sm:tracking-[0.17em]"
              >
                <span>AUTHORIZE THIS MOMENT</span>
                <span
                  aria-hidden="true"
                  className="inline-block shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>

              <button
                type="button"
                onClick={onReturnToArchive}
                className="group inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#7A4E22]/45 bg-transparent px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#3E2813] uppercase transition-colors hover:border-[#19140E] hover:bg-[#19140E]/5 hover:text-[#19140E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A4E22] sm:text-[11px] sm:tracking-[0.2em]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:-translate-x-0.5"
                >
                  ←
                </span>
                <span>RETURN TO THE ARCHIVE</span>
              </button>
            </div>
          </section>
        </div>
      </article>

      {/* Restrained editorial whisper below the physical book spread */}
      <p
        className={`mt-2.5 hidden text-center font-mono text-[10px] tracking-[0.22em] text-[#E8B45C]/75 uppercase transition-opacity duration-500 md:block ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        style={{ transitionDelay: d(340) }}
      >
        EVERY BOOK HOLDS A POSSIBILITY. EVERY PAGE REVEALS A NEW WAY TO SPEND YOUR TIME.
      </p>
    </div>
  );
}
