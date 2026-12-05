"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import type { PersistedTemporalSession } from "../data/temporalPlans";
import { prewarmBookTextures } from "./chamber/bookCoverTextures";
import {
  TemporalSession,
  loadPersistedTemporalSession,
} from "./TemporalSession";
import { TheIndexSection } from "./TheIndexSection";
import { TimeDimensionBackdrop } from "./TimeDimensionBackdrop";
import { TimeDimensionClock } from "./TimeDimensionClock";
import { TimeKeepersSection } from "./TimeKeepersSection";

export function HomepageHero() {
  const [showTimeKeepers, setShowTimeKeepers] = useState(false);
  const [indexMounted, setIndexMounted] = useState(false);
  const [showTheIndex, setShowTheIndex] = useState(false);

  const [activeSessionBook, setActiveSessionBook] = useState<IndexBook | null>(
    null,
  );
  const [restoredSession, setRestoredSession] =
    useState<PersistedTemporalSession | null>(null);
  const [lastIndexBookId, setLastIndexBookId] = useState<string | null>(null);

  const keepersBtnRef = useRef<HTMLButtonElement>(null);
  const indexBtnRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const persisted = loadPersistedTemporalSession();
    if (persisted) {
      const foundBook = INDEX_BOOKS.find((b) => b.id === persisted.bookId);
      if (foundBook) {
        Promise.resolve().then(() => {
          setRestoredSession(persisted);
          setActiveSessionBook(foundBook);
          setLastIndexBookId(foundBook.id);
        });
      }
    }

    // Preload THE INDEX 3D chunk, prewarm cover textures, & warm-mount hidden WebGL scene immediately after first paint
    void import("./chamber/ChamberCanvas3D");
    const stopPrewarm = prewarmBookTextures(INDEX_BOOKS);
    const warmId = requestAnimationFrame(() => {
      setIndexMounted(true);
    });

    return () => {
      stopPrewarm();
      cancelAnimationFrame(warmId);
    };
  }, []);

  const handleWarmIndex = useCallback(() => {
    void import("./chamber/ChamberCanvas3D");
    setIndexMounted(true);
  }, []);

  const handleOpenIndex = useCallback(() => {
    setIndexMounted(true);
    setShowTheIndex(true);
  }, []);

  const handleCloseIndex = useCallback(() => {
    setShowTheIndex(false);
    requestAnimationFrame(() => {
      indexBtnRef.current?.focus();
    });
  }, []);

  const handleChooseBookFromIndex = useCallback((book: IndexBook) => {
    setShowTheIndex(false);
    setRestoredSession(null);
    setLastIndexBookId(book.id);
    setActiveSessionBook(book);
  }, []);

  const handleExploreAnotherFromSession = useCallback((bookId: string) => {
    setActiveSessionBook(null);
    setRestoredSession(null);
    setLastIndexBookId(bookId);
    setIndexMounted(true);
    setShowTheIndex(true);
  }, []);

  const handleReturnHomeFromSession = useCallback(() => {
    setActiveSessionBook(null);
    setRestoredSession(null);
    setShowTheIndex(false);
    requestAnimationFrame(() => {
      indexBtnRef.current?.focus();
    });
  }, []);

  const handleCloseTimeKeepers = useCallback(() => {
    setShowTimeKeepers(false);
    requestAnimationFrame(() => {
      keepersBtnRef.current?.focus();
    });
  }, []);

  const isHeroCovered =
    showTheIndex || showTimeKeepers || Boolean(activeSessionBook);

  return (
    <section
      id="homepage-stage"
      aria-label="THE 25TH HOUR — The Time Dimension Hero"
      className="relative min-h-screen lg:h-screen w-full bg-[#08090B] text-white overflow-x-hidden lg:overflow-hidden flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-6"
    >
      {/* =========================================================
          THE TIME DIMENSION — FULL-SCREEN CANVAS BACKDROP
         ========================================================= */}
      <TimeDimensionBackdrop paused={isHeroCovered} />

      {/* =========================================================
          NAVIGATION / HEADER + TOP-RIGHT MEET TIME KEEPERS BUTTON
         ========================================================= */}
      <header className="relative z-20 w-full max-w-7xl mx-auto flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full bg-[#B7F536] inline-block shadow-[0_0_10px_rgba(183,245,54,0.8)]"
            aria-hidden="true"
          />
          <span className="font-display text-lg sm:text-xl font-medium text-white tracking-tight">
            THE 25TH HOUR
          </span>
        </div>

        <button
          ref={keepersBtnRef}
          type="button"
          onClick={() => setShowTimeKeepers(true)}
          className="group inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-[#151719]/90 border border-[#FFB347]/55 text-[#FFE5BE] font-label text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase cursor-pointer backdrop-blur-md shadow-[0_0_18px_rgba(255,179,71,0.16)] hover:border-[#B7F536] hover:text-[#B7F536] hover:scale-[1.03] hover:shadow-[0_0_28px_rgba(183,245,54,0.28)] active:scale-[0.98] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
        >
          <span>MEET TIME KEEPERS</span>
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-1"
          >
            →
          </span>
        </button>
      </header>

      {/* =========================================================
          SINGLE-PAGE HERO GRID: LEFT CONTENT + CENTER-RIGHT 3D CLOCK
         ========================================================= */}
      <main className="relative z-10 w-full max-w-7xl mx-auto my-auto py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
        {/* LEFT: TVA + EXPLORE CTA */}
        <div className="lg:col-span-6 flex flex-col items-start text-left gap-6 max-w-xl">
          <div className="flex items-center gap-2.5 opacity-0 animate-[staggerLine_480ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
            <span
              className="w-2 h-2 rounded-full bg-[#FF8A35] shadow-[0_0_10px_rgba(255,138,53,0.7)]"
              aria-hidden="true"
            />
            <h1 className="font-display text-3xl sm:text-5xl xl:text-[54px] font-bold tracking-[0.06em] uppercase text-white leading-tight">
              TVA
            </h1>
          </div>

          <p
            style={{ animationDelay: "140ms" }}
            className="font-body text-base sm:text-lg text-zinc-200 leading-[1.75] opacity-0 animate-[staggerLine_540ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
          >
            Your gateway to everything the TVA has to offer. Explore our
            collection of time-management tools and discover new ways to make
            every minute count.
          </p>

          <div
            style={{ animationDelay: "280ms" }}
            className="pt-1 opacity-0 animate-[staggerLine_580ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
          >
            <a
              ref={indexBtnRef}
              href="#tva-index"
              data-navigation-target="tva-index"
              onMouseEnter={handleWarmIndex}
              onFocus={handleWarmIndex}
              onClick={(e) => {
                e.preventDefault();
                handleOpenIndex();
              }}
              className="group inline-flex items-center justify-center gap-2.5 px-7 sm:px-8 py-4 rounded-xl bg-[#B7F536] text-[#151719] border border-[#D9FF84]/75 font-label text-sm sm:text-base font-bold tracking-wider uppercase cursor-pointer shadow-[0_0_24px_rgba(183,245,54,0.32)] hover:bg-[#C6FA58] hover:scale-[1.03] hover:shadow-[0_0_38px_rgba(183,245,54,0.58)] active:scale-[0.98] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              <span>EXPLORE THE INDEX</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-1.5"
              >
                →
              </span>
            </a>
          </div>
        </div>

        {/* CENTER-RIGHT: Massive Continuously Animated 3D Clock */}
        <div className="lg:col-span-6 relative flex items-center justify-center">
          <div className="relative w-full max-w-[360px] sm:max-w-[440px] lg:max-w-[540px] h-[310px] sm:h-[390px] lg:h-[490px] xl:h-[540px]">
            <TimeDimensionClock paused={isHeroCovered} />
          </div>
        </div>
      </main>

      {/* =========================================================
          MINIMAL SINGLE-SCREEN FOOTER
         ========================================================= */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 border-t border-white/10 shrink-0">
        <span className="font-mono text-[11px] tracking-[0.18em] text-zinc-400 uppercase">
          25:00:00 — OUTSIDE STANDARD TIMELINE
        </span>
        <span className="font-mono text-[11px] tracking-[0.18em] text-[#FFB347]/80 uppercase">
          THE TIME DIMENSION
        </span>
      </footer>

      {/* =========================================================
          TVA // THE INDEX — PRE-WARMED CHAMBER OF POSSIBILITIES
         ========================================================= */}
      {indexMounted && (
        <TheIndexSection
          active={showTheIndex}
          onClose={handleCloseIndex}
          onChooseBook={handleChooseBookFromIndex}
          initialBookId={lastIndexBookId}
        />
      )}

      {/* =========================================================
          TVA // TEMPORAL SESSION — 60-MINUTE EXPERIENCE
         ========================================================= */}
      {activeSessionBook && (
        <TemporalSession
          book={activeSessionBook}
          initialSession={restoredSession}
          onExploreAnother={handleExploreAnotherFromSession}
          onReturnHome={handleReturnHomeFromSession}
        />
      )}

      {/* =========================================================
          TVA PERSONNEL REGISTRY (MEET THE TIME KEEPERS)
         ========================================================= */}
      {showTimeKeepers && (
        <TimeKeepersSection onClose={handleCloseTimeKeepers} />
      )}
    </section>
  );
}
