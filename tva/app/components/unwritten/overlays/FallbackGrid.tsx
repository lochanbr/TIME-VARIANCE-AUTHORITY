"use client";

import Image from "next/image";
import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface FallbackGridProps {
  items: UnwrittenTimelineItem[];
  selectedId: string | null;
  onSelect: (item: UnwrittenTimelineItem) => void;
}

export function FallbackGrid({
  items,
  selectedId,
  onSelect,
}: FallbackGridProps) {
  return (
    <div
      className="relative z-10 h-full w-full overflow-y-auto px-4 pt-44 pb-36 sm:px-8 sm:pt-52"
      role="region"
      aria-label="Twelve Unwritten Timeline Branches"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`group relative min-h-[44px] cursor-pointer overflow-hidden rounded border bg-[#0E0C09] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] ${
                isSelected
                  ? "border-[#B7F536] ring-1 ring-[#B7F536]/60"
                  : "border-[#8A5A2B]/55 hover:border-[#FFB52E]"
              }`}
            >
              <div className="relative h-44 w-full bg-[#090807]">
                <Image
                  src={item.art}
                  alt={`${item.code} ${item.title} — ${item.activity}`}
                  fill
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090807]/85 via-transparent to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-3.5">
                <div
                  className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: item.tint }}
                >
                  {item.code} {"//"} {item.title}
                </div>
                <div className="mt-1 font-display text-sm font-semibold tracking-[0.02em] text-[#F2E6CF]">
                  {item.activity}
                </div>
                <div className="mt-2 font-mono text-[11px] tracking-[0.12em] text-[#C48A3E] uppercase">
                  VARIANCE {item.variance} · OPEN THREAD ↵
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
