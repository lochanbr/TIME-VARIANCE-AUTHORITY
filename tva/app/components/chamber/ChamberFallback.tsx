"use client";

import Image from "next/image";
import type { IndexBook } from "../../data/indexBooks";
import { ArchiveBookArtwork } from "../ArchiveBookArtwork";
import type { ArchiveInteractionState } from "./FloatingBook3D";

interface ChamberFallbackProps {
  books: IndexBook[];
  activeFrontIndex: number;
  selectedBook: IndexBook | null;
  archiveState: ArchiveInteractionState;
  onSelectBook: (book: IndexBook) => void;
  onStep: (delta: -1 | 1) => void;
}

/**
 * High-craft CSS 3D fallback used strictly if WebGL is unavailable or context is lost.
 */
export function ChamberFallback({
  books,
  activeFrontIndex,
  selectedBook,
  archiveState,
  onSelectBook,
  onStep,
}: ChamberFallbackProps) {
  const displayBook = selectedBook ?? books[activeFrontIndex] ?? books[0];
  const isOpen =
    Boolean(selectedBook) &&
    (archiveState === "BOOK_OPENING" || archiveState === "ACTIVITY_REVEALED");

  return (
    <div className="absolute inset-0 z-10 overflow-hidden bg-[#090A08]">
      <Image
        src="/images/tva-archival-library.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center opacity-45"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(48,34,22,0.45) 0%, rgba(9,10,8,0.92) 74%)",
        }}
      />

      {/* Concentric glowing portal rings */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className={`relative flex items-center justify-center transition-all duration-700 ${
            selectedBook ? "h-[360px] w-[360px] sm:h-[440px] sm:w-[440px]" : "h-[300px] w-[300px] opacity-65"
          }`}
        >
          <div className="absolute inset-0 rounded-full border border-[#D58A38]/45 animate-[spin_36s_linear_infinite]" />
          <div className="absolute inset-5 rounded-full border border-dashed border-[#E8B45C]/55 animate-[spin_24s_linear_infinite_reverse]" />
          <div className="absolute inset-12 rounded-full border border-[#B7F536]/35 animate-[spin_18s_linear_infinite]" />
        </div>
      </div>

      {/* Centered book stage when in archive browsing mode */}
      {!isOpen && (
        <div className="relative z-20 flex h-full items-center justify-center px-4">
          <div className="flex items-center gap-6 sm:gap-10">
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label="Previous possibility"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D58A38]/55 bg-[#120E0A]/85 text-xl text-[#F3EBDD] transition-colors hover:border-[#B7F536] hover:text-[#B7F536]"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={() => onSelectBook(displayBook)}
              className="group relative h-[268px] w-[190px] cursor-pointer overflow-hidden rounded-r-md border border-[#E8B45C]/75 bg-[#16100A] shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_32px_rgba(213,138,56,0.28)] transition-transform duration-300 hover:scale-[1.04] sm:h-[304px] sm:w-[216px]"
            >
              <div className="flex items-center justify-between border-b border-[#D58A38]/30 bg-black/40 px-3 py-2 font-mono text-[10px] tracking-[0.2em] text-[#E8B45C]">
                <span>TVA {"//"} {displayBook.archiveNumber}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536]" />
              </div>
              <div className="h-[55%] px-2 pt-1">
                <ArchiveBookArtwork book={displayBook} />
              </div>
              <div className="px-3 py-2 text-left">
                <span className="block font-mono text-[9px] tracking-[0.2em] text-[#D58A38] uppercase">
                  {displayBook.category}
                </span>
                <span className="mt-0.5 block font-display text-sm font-bold tracking-wide text-[#F3EBDD] uppercase">
                  {displayBook.title}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label="Next possibility"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D58A38]/55 bg-[#120E0A]/85 text-xl text-[#F3EBDD] transition-colors hover:border-[#B7F536] hover:text-[#B7F536]"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
