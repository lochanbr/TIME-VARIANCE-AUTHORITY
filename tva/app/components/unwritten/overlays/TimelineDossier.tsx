"use client";

import { useEffect, useRef } from "react";
import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface TimelineDossierProps {
  item: UnwrittenTimelineItem;
  visible: boolean;
  reducedMotion: boolean;
  onOpenIndex: (item: UnwrittenTimelineItem) => void;
  onPrev: () => void;
  onNext: () => void;
  onRelease: () => void;
}

export function TimelineDossier({
  item,
  visible,
  reducedMotion,
  onOpenIndex,
  onPrev,
  onNext,
  onRelease,
}: TimelineDossierProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => {
      headingRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, [visible, item.id]);

  const staggerStyle = (idx: number) =>
    reducedMotion
      ? undefined
      : {
          transitionDelay: visible ? `${idx * 60}ms` : "0ms",
        };

  const nn = String(item.n).padStart(2, "0");

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="loom-dossier-heading"
      className={`pointer-events-auto fixed z-40 overflow-y-auto border border-[#C48A3E]/35 bg-[#080604]/72 p-5 text-[#F2E6CF] shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-[14px] transition-all duration-300 inset-x-3 bottom-3 max-h-[62vh] rounded-t-lg sm:inset-x-6 sm:bottom-4 sm:max-h-[48vh] lg:inset-x-auto lg:bottom-auto lg:right-[3vw] lg:top-[12vh] lg:max-h-[78vh] lg:w-[min(30vw,460px)] lg:rounded-md lg:p-6 ${
        visible
          ? "translate-y-0 opacity-100 lg:translate-x-0"
          : "pointer-events-none translate-y-6 opacity-0 lg:translate-x-6 lg:translate-y-0"
      }`}
    >
      {/* Lime Corner Reticle Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#B7F536]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#B7F536]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#B7F536]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#B7F536]"
      />

      {/* Row 0: Archive Classification Header + Mini 12-Tick Dial */}
      <div
        style={staggerStyle(0)}
        className="flex items-start justify-between gap-3 border-b border-[#C48A3E]/25 pb-3.5"
      >
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#FFB52E] uppercase">
            ARCHIVE {nn} {"//"} TIMELINE {item.code}
          </p>
          <h2
            id="loom-dossier-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-1.5 font-display text-2xl font-bold tracking-[0.02em] text-[#F2E6CF] uppercase focus:outline-none sm:text-[28px]"
          >
            {item.title}
          </h2>
          <p className="mt-1 text-sm font-medium text-[#F5C45E]">
            {item.activity}
          </p>
        </div>

        {/* Mini 12-Tick TVA Clock Dial highlighting current n */}
        <svg
          viewBox="0 0 64 64"
          className="h-14 w-14 shrink-0"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="rgba(14,12,9,0.8)"
            stroke="#8A5A2B"
            strokeWidth="1.2"
          />
          {Array.from({ length: 12 }, (_, idx) => {
            const num = idx + 1;
            const ang = ((num % 12) / 12) * Math.PI * 2;
            const x1 = 32 + Math.sin(ang) * 19;
            const y1 = 32 - Math.cos(ang) * 19;
            const x2 = 32 + Math.sin(ang) * 25;
            const y2 = 32 - Math.cos(ang) * 25;
            const isActive = num === item.n;
            return (
              <line
                key={num}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isActive ? "#B7F536" : "#8A5A2B"}
                strokeWidth={isActive ? "2.6" : "1.2"}
                strokeLinecap="round"
              />
            );
          })}
          <text
            x="32"
            y="35"
            textAnchor="middle"
            fill="#F2E6CF"
            fontSize="11"
            fontFamily="monospace"
            fontWeight="700"
          >
            {nn}
          </text>
        </svg>
      </div>

      {/* Row 1: Divergence Note */}
      <div style={staggerStyle(1)} className="mt-4">
        <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#C48A3E] uppercase">
          DIVERGENCE NOTE
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#F2E6CF]/90">
          {item.note}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded border border-[#8A5A2B]/45 bg-[#0E0C09]/90 px-2 py-0.5 font-mono text-[11px] tracking-[0.12em] text-[#F5C45E] uppercase"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Row 2: Technical Readout Grid */}
      <dl
        style={staggerStyle(2)}
        className="mt-4 grid grid-cols-3 gap-2 border-t border-b border-[#C48A3E]/25 py-3"
      >
        <div>
          <dt className="font-mono text-[11px] tracking-[0.1em] text-[#C48A3E] uppercase">
            DIVERGENCE
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-bold text-[#F2E6CF] tabular-nums">
            {item.variance}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] tracking-[0.1em] text-[#C48A3E] uppercase">
            DURATION
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-bold text-[#F2E6CF] tabular-nums">
            60:00
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] tracking-[0.1em] text-[#C48A3E] uppercase">
            BRANCH STATUS
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-bold text-[#B7F536]">
            OPEN
          </dd>
        </div>
      </dl>

      {/* Row 3: Primary CTA — OPEN IN THE INDEX → */}
      <div style={staggerStyle(3)} className="mt-4 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => onOpenIndex(item)}
          className="group inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#B7F536] px-5 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase shadow-[0_0_24px_rgba(183,245,54,0.3)] transition-all hover:bg-[#C7FA58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
        >
          <span>OPEN IN THE INDEX</span>
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </button>

        {/* Secondary Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded border border-[#8A5A2B]/60 bg-[#0E0C09]/90 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#F5C45E] uppercase transition-colors hover:border-[#FFB52E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              ◂ PREV
            </button>
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded border border-[#8A5A2B]/60 bg-[#0E0C09]/90 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#F5C45E] uppercase transition-colors hover:border-[#FFB52E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              NEXT ▸
            </button>
          </div>

          <button
            type="button"
            onClick={onRelease}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded border border-[#C48A3E]/45 bg-transparent px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#F2E6CF] uppercase transition-colors hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            ◂ RETURN TO THE LOOM
          </button>
        </div>
      </div>
    </aside>
  );
}
