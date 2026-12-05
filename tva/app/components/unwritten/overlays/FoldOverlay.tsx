"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface FoldOverlayProps {
  item: UnwrittenTimelineItem | null;
  originXPercent: number;
  originYPercent: number;
  reducedMotion: boolean;
}

export function FoldOverlay({
  item,
  originXPercent,
  originYPercent,
  reducedMotion,
}: FoldOverlayProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!item) return;
    const raf = requestAnimationFrame(() => setExpanded(true));
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [item]);

  if (!item) return null;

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
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {/* Expanding circular iris window revealing the frame artwork then solidifying to #090A08 */}
      <div
        className="absolute inset-0 bg-[#090A08]"
        style={{
          clipPath: expanded
            ? `circle(150% at ${originXPercent}% ${originYPercent}%)`
            : `circle(0% at ${originXPercent}% ${originYPercent}%)`,
          transition: "clip-path 800ms cubic-bezier(0.7, 0, 0.2, 1)",
        }}
      >
        <Image
          src={item.art}
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-500 ${
            expanded ? "opacity-0" : "opacity-85"
          }`}
          style={{ transitionDelay: "280ms" }}
        />
      </div>

      {/* 2px electric-lime iris ring edge */}
      <div
        className="absolute rounded-full border-2 border-[#B7F536]"
        style={{
          left: `${originXPercent}%`,
          top: `${originYPercent}%`,
          width: expanded ? "300vmax" : "0px",
          height: expanded ? "300vmax" : "0px",
          transform: "translate(-50%, -50%)",
          transition:
            "width 800ms cubic-bezier(0.7, 0, 0.2, 1), height 800ms cubic-bezier(0.7, 0, 0.2, 1), opacity 300ms ease",
          opacity: expanded ? 0.35 : 0.95,
        }}
      />
    </div>
  );
}
