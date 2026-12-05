"use client";

import { useEffect, useRef } from "react";
import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface TimelineDossierProps {
  item: UnwrittenTimelineItem;
  visible: boolean;
  reducedMotion: boolean;
  onRelease: () => void;
}

export function TimelineDossier({
  item,
  visible,
  reducedMotion,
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
          transitionDelay: visible ? `${idx * 55}ms` : "0ms",
        };

  const nn = String(item.n).padStart(2, "0");

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="loom-dossier-heading"
      className={`pointer-events-auto fixed z-40 overflow-y-auto border border-[#C48A3E]/40 bg-[#080604]/80 p-5 text-[#F2E6CF] shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-[14px] transition-all duration-300 inset-x-3 bottom-24 max-h-[54vh] rounded-lg sm:inset-x-6 sm:bottom-24 sm:max-h-[46vh] lg:inset-x-auto lg:bottom-auto lg:right-[3vw] lg:top-[18vh] lg:max-h-[68vh] lg:w-[min(30vw,440px)] lg:p-6 ${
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

      {/* Row 0: Concept Header + Mini 12-Tick Dial + Single Close Button */}
      <div
        style={staggerStyle(0)}
        className="flex items-start justify-between gap-3 border-b border-[#C48A3E]/25 pb-3.5"
      >
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#FFB52E] uppercase">
            ARCHIVE {nn} {"//"} BRANCH {item.code}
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

        <div className="flex shrink-0 items-center gap-2">
          {/* Mini 12-Tick TVA Clock Dial highlighting current branch */}
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12 shrink-0"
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

          <button
            type="button"
            onClick={onRelease}
            aria-label={`Close ${item.title} information`}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded border border-[#C48A3E]/45 bg-[#0E0C09]/85 font-mono text-xs font-semibold text-[#F5C45E] transition-colors hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Row 1: Concise Concept Overview */}
      <div style={staggerStyle(1)} className="mt-4">
        <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#C48A3E] uppercase">
          POSSIBILITY BRIEF
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#F2E6CF]/92">
          {item.note}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded border border-[#8A5A2B]/45 bg-[#0E0C09]/90 px-2.5 py-0.5 font-mono text-[11px] tracking-[0.12em] text-[#F5C45E] uppercase"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Row 2: Compact Telemetry Metrics */}
      <dl
        style={staggerStyle(2)}
        className="mt-4 grid grid-cols-3 gap-2 border-t border-[#C48A3E]/25 pt-3.5"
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
            SESSION
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-bold text-[#F2E6CF] tabular-nums">
            60:00 MIN
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] tracking-[0.1em] text-[#C48A3E] uppercase">
            STATUS
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-bold text-[#B7F536]">
            ACTIVE
          </dd>
        </div>
      </dl>
    </aside>
  );
}
