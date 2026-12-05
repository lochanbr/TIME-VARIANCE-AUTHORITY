"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface FoldOverlayProps {
  active: boolean;
  item?: UnwrittenTimelineItem | null;
  originXPercent: number;
  originYPercent: number;
  reducedMotion: boolean;
}

export function FoldOverlay({
  active,
  item = null,
  originXPercent,
  originYPercent,
  reducedMotion,
}: FoldOverlayProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!active) return;
    const raf = requestAnimationFrame(() => setExpanded(true));
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [active]);

  if (!active) return null;

  if (reducedMotion) {
    return (
      <div
        className={`fixed inset-0 z-50 bg-[#090A08] transition-opacity duration-200 ${
          expanded ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {/* Expanding circular iris portal closing cleanly into THE INDEX #090A08 backdrop */}
      <div
        className="absolute inset-0 bg-[#090A08]"
        style={{
          clipPath: expanded
            ? `circle(155% at ${originXPercent}% ${originYPercent}%)`
            : `circle(0% at ${originXPercent}% ${originYPercent}%)`,
          transition: "clip-path 560ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {item ? (
          <Image
            src={item.art}
            alt=""
            fill
            unoptimized
            sizes="100vw"
            className={`object-cover object-center transition-opacity duration-400 ${
              expanded ? "opacity-0" : "opacity-75"
            }`}
            style={{ transitionDelay: "180ms" }}
          />
        ) : (
          <div
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,rgba(255,181,46,0.16),transparent_65%)] transition-opacity duration-350 ${
              expanded ? "opacity-0" : "opacity-100"
            }`}
          />
        )}
      </div>

      {/* Subtle electric-lime & amber iris ring edge */}
      <div
        className="absolute rounded-full border-2 border-[#B7F536] shadow-[0_0_24px_rgba(255,181,46,0.5)]"
        style={{
          left: `${originXPercent}%`,
          top: `${originYPercent}%`,
          width: expanded ? "300vmax" : "0px",
          height: expanded ? "300vmax" : "0px",
          transform: "translate(-50%, -50%)",
          transition:
            "width 560ms cubic-bezier(0.22, 1, 0.36, 1), height 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease",
          opacity: expanded ? 0.25 : 0.95,
        }}
      />
    </div>
  );
}
