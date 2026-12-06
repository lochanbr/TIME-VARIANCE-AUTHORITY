"use client";

import type { UnwrittenTimelineItem } from "../../../data/timelines";

interface DialRailProps {
  items: UnwrittenTimelineItem[];
  visible: boolean;
  activeId: string | null;
  onHoverItem: (id: string | null) => void;
  onSummon: (item: UnwrittenTimelineItem) => void;
}

export function DialRail({
  items,
  visible,
  activeId,
  onHoverItem,
  onSummon,
}: DialRailProps) {
  if (!visible) return null;

  return (
    <>
      {/* Desktop & Tablet Vertical Right-Edge Dial Rail */}
      <nav
        aria-label="Timeline Branch Dial Rail"
        className="pointer-events-auto fixed right-[2.2vw] top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1.5 sm:flex"
      >
        <div className="mb-1 font-mono text-[11px] tracking-[0.14em] text-[#C48A3E] uppercase">
          DIAL // 12
        </div>
        {items.map((item) => {
          const active = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => onHoverItem(item.id)}
              onMouseLeave={() => onHoverItem(null)}
              onFocus={() => onHoverItem(item.id)}
              onBlur={() => onHoverItem(null)}
              onClick={() => onSummon(item)}
              aria-label={`Summon Timeline ${item.code}: ${item.title}`}
              className="group relative flex min-h-[28px] cursor-pointer items-center gap-2.5 rounded px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              <span
                className={`pointer-events-none whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[11px] tracking-[0.12em] uppercase transition-all duration-150 ${
                  active
                    ? "translate-x-0 border-[#B7F536]/60 bg-[#050403]/92 text-[#B7F536] opacity-100"
                    : "translate-x-1 border-[#8A5A2B]/50 bg-[#050403]/90 text-[#F2E6CF] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                }`}
              >
                {item.code} {"//"} {item.title}
              </span>

              <span
                className={`block h-[2px] transition-all duration-200 ${
                  active
                    ? "w-7 bg-[#B7F536] shadow-[0_0_8px_#B7F536]"
                    : "w-4 bg-[#8A5A2B] group-hover:w-6 group-hover:bg-[#FFB52E]"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Mobile Compact Bottom Branch Strip (>=44px touch targets, stacked cleanly above CTA) */}
      <nav
        aria-label="Mobile Timeline Branch Strip"
        className="pointer-events-auto fixed inset-x-0 bottom-[138px] z-30 flex items-center gap-1.5 overflow-x-auto px-3 py-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:hidden"
      >
        {items.map((item) => {
          const active = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSummon(item)}
              aria-label={`Select ${item.code} ${item.title}`}
              className={`min-h-[44px] min-w-[44px] shrink-0 cursor-pointer rounded border px-2.5 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] ${
                active
                  ? "border-[#B7F536] bg-[#B7F536]/20 text-[#B7F536]"
                  : "border-[#8A5A2B]/60 bg-[#0E0C09]/88 text-[#F5C45E]"
              }`}
            >
              {String(item.n).padStart(2, "0")}
            </button>
          );
        })}
      </nav>
    </>
  );
}
