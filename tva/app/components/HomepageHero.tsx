"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import {
  createConfirmedInvoiceRecord,
  loadLastInvoiceRecord,
  markInvoiceProtocolCompleted,
  setActiveInvoiceRecord,
  type TemporalInvoiceRecord,
} from "../data/temporalInvoice";
import type { PersistedTemporalSession } from "../data/temporalPlans";
import { tvaAudio } from "../utils/tvaAudioEngine";
import { prewarmBookTextures } from "./chamber/bookCoverTextures";
import { AuthorizationProtocol } from "./invoice/AuthorizationProtocol";
import { CustomerIdentification } from "./invoice/CustomerIdentification";
import { TemporalInvoice } from "./invoice/TemporalInvoice";
import {
  TemporalSession,
  loadPersistedTemporalSession,
} from "./TemporalSession";
import { TheIndexSection } from "./TheIndexSection";
import { TimeDimensionBackdrop } from "./TimeDimensionBackdrop";
import { TimeDimensionClock } from "./TimeDimensionClock";
import { TimeKeepersSection } from "./TimeKeepersSection";

interface HomepageHeroProps {
  initialShowIndex?: boolean;
  initialSelectedBookId?: string | null;
}

export function HomepageHero({
  initialShowIndex = false,
  initialSelectedBookId = null,
}: HomepageHeroProps) {
  const [showTimeKeepers, setShowTimeKeepers] = useState(false);
  const [indexMounted, setIndexMounted] = useState(initialShowIndex);
  const [showTheIndex, setShowTheIndex] = useState(initialShowIndex);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [pendingBookingBook, setPendingBookingBook] =
    useState<IndexBook | null>(null);
  const [transitionRecord, setTransitionRecord] =
    useState<TemporalInvoiceRecord | null>(null);
  const [activeInvoiceRecord, setActiveInvoiceState] =
    useState<TemporalInvoiceRecord | null>(null);
  const [savedLastInvoice, setSavedLastInvoice] =
    useState<TemporalInvoiceRecord | null>(null);

  const [activeSessionBook, setActiveSessionBook] = useState<IndexBook | null>(
    null,
  );
  const [restoredSession, setRestoredSession] =
    useState<PersistedTemporalSession | null>(null);
  const [lastIndexBookId, setLastIndexBookId] = useState<string | null>(
    initialSelectedBookId,
  );

  const keepersBtnRef = useRef<HTMLButtonElement>(null);
  const indexBtnRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);

    const lastInv = loadLastInvoiceRecord();
    const persisted = loadPersistedTemporalSession();

    // Ensure fresh page loads do not force-open an old receipt overlay; saved record remains accessible via header pill
    setActiveInvoiceRecord(null);

    Promise.resolve().then(() => {
      syncMotion();
      if (lastInv) {
        setSavedLastInvoice(lastInv);
      }
      if (
        persisted &&
        (persisted.phase === "running" ||
          persisted.phase === "paused" ||
          persisted.phase === "completed" ||
          persisted.phase === "ended_early")
      ) {
        const foundBook = INDEX_BOOKS.find((b) => b.id === persisted.bookId);
        if (foundBook) {
          setRestoredSession(persisted);
          setActiveSessionBook(foundBook);
          setLastIndexBookId(foundBook.id);
        }
      }
    });

    mq.addEventListener("change", syncMotion);

    // Preload THE INDEX 3D chunk, prewarm cover textures, & warm-mount hidden WebGL scene immediately after first paint
    void import("./chamber/ChamberCanvas3D");
    const stopPrewarm = prewarmBookTextures(INDEX_BOOKS);
    const warmId = requestAnimationFrame(() => {
      setIndexMounted(true);
    });

    return () => {
      mq.removeEventListener("change", syncMotion);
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

  // Step 3 -> Step 4: Clicking "AUTHORIZE THIS MOMENT" enters Customer Identification
  const handleChooseBookFromIndex = useCallback((book: IndexBook) => {
    setShowTheIndex(false);
    setLastIndexBookId(book.id);
    setPendingBookingBook(book);
  }, []);

  // Persist unique official invoice record ONCE upon submitting valid visitor name
  const handleRegisterVisitorRecord = useCallback(
    (fullName: string): TemporalInvoiceRecord => {
      if (!pendingBookingBook) {
        throw new Error("No selected archive service for registration.");
      }
      tvaAudio.unlock();
      const createdRecord = createConfirmedInvoiceRecord(
        pendingBookingBook,
        fullName,
      );
      setSavedLastInvoice(createdRecord);
      return createdRecord;
    },
    [pendingBookingBook],
  );

  // Hand off verified badge record cleanly into Authorization Protocol (Reservation Verification)
  const handleRegistrationComplete = useCallback(
    (record: TemporalInvoiceRecord) => {
      setPendingBookingBook(null);
      setTransitionRecord(record);
    },
    [],
  );

  const handleBackFromIdentification = useCallback(() => {
    setPendingBookingBook(null);
    setIndexMounted(true);
    setShowTheIndex(true);
  }, []);

  const handleTransitionComplete = useCallback(() => {
    if (!transitionRecord) return;
    const finalized =
      markInvoiceProtocolCompleted(transitionRecord.invoiceNumber) ?? {
        ...transitionRecord,
        protocolCompleted: true,
      };
    setSavedLastInvoice(finalized);
    setActiveInvoiceState(finalized);
    setTransitionRecord(null);
  }, [transitionRecord]);

  const handleAbortProtocol = useCallback(() => {
    setTransitionRecord(null);
    setIndexMounted(true);
    setShowTheIndex(true);
  }, []);

  // Step 9: Return to TVA preserves saved record cleanly without creating duplicates
  const handleReturnFromInvoice = useCallback(() => {
    setActiveInvoiceRecord(null);
    setActiveInvoiceState(null);
    setShowTheIndex(false);
    requestAnimationFrame(() => {
      indexBtnRef.current?.focus();
    });
  }, []);

  const handleReopenSavedInvoice = useCallback(() => {
    if (!savedLastInvoice) return;
    const restored = setActiveInvoiceRecord(savedLastInvoice.invoiceNumber);
    if (restored) {
      setShowTheIndex(false);
      setActiveInvoiceState(restored);
    }
  }, [savedLastInvoice]);

  const handleStartSessionFromInvoice = useCallback(() => {
    if (!activeInvoiceRecord) return;
    const matchedBook = INDEX_BOOKS.find(
      (b) => b.id === activeInvoiceRecord.bookId,
    );
    if (!matchedBook) return;
    setActiveInvoiceRecord(null);
    setActiveInvoiceState(null);
    setRestoredSession(null);
    setLastIndexBookId(matchedBook.id);
    setActiveSessionBook(matchedBook);
  }, [activeInvoiceRecord]);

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
    showTheIndex ||
    showTimeKeepers ||
    Boolean(activeSessionBook) ||
    Boolean(pendingBookingBook) ||
    Boolean(transitionRecord) ||
    Boolean(activeInvoiceRecord);

  return (
    <section
      id="homepage-stage"
      aria-label="THE 25TH HOUR — The Time Dimension Hero"
      className="relative min-h-screen lg:h-screen w-full bg-[#08090B] text-white overflow-x-hidden lg:overflow-hidden flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-6"
    >
      {/* =========================================================
          THE TIME DIMENSION — FULL-SCREEN CANVAS BACKDROP
         ========================================================= */}
      <div className="print:hidden">
        <TimeDimensionBackdrop paused={isHeroCovered} />
      </div>

      {/* =========================================================
          NAVIGATION / HEADER + TOP-RIGHT MEET TIME KEEPERS BUTTON
         ========================================================= */}
      <header className="print:hidden relative z-20 w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full bg-[#B7F536] inline-block shadow-[0_0_10px_rgba(183,245,54,0.8)]"
            aria-hidden="true"
          />
          <span className="font-display text-lg sm:text-xl font-medium text-white tracking-tight">
            THE 25TH HOUR
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {savedLastInvoice && (
            <button
              type="button"
              onClick={handleReopenSavedInvoice}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg bg-[#15120D]/90 border border-[#D58A38]/45 text-[#E8B45C] font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] sm:tracking-[0.14em] uppercase cursor-pointer backdrop-blur-md hover:border-[#B7F536] hover:text-[#B7F536] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536]" />
              <span className="hidden min-[420px]:inline">INVOICE //</span>
              <span>{savedLastInvoice.invoiceNumber}</span>
            </button>
          )}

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
        </div>
      </header>

      {/* =========================================================
          SINGLE-PAGE HERO GRID: LEFT CONTENT + CENTER-RIGHT 3D CLOCK
         ========================================================= */}
      <main className="print:hidden relative z-10 w-full max-w-7xl mx-auto my-auto py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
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
            className="pt-1 flex flex-wrap items-center gap-3.5 opacity-0 animate-[staggerLine_580ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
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

            <Link
              href="/unwritten-timeline"
              onClick={() => {
                try {
                  window.sessionStorage.setItem("tva_return_to_homepage", "1");
                } catch {
                  // Ignore storage access restrictions
                }
              }}
              className="group inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-4 rounded-xl bg-[#151719]/90 border border-[#FFB347]/55 text-[#FFE5BE] font-label text-sm sm:text-base font-semibold tracking-[0.12em] uppercase cursor-pointer backdrop-blur-md shadow-[0_0_22px_rgba(255,179,71,0.16)] hover:border-[#B7F536] hover:text-[#B7F536] hover:scale-[1.03] hover:shadow-[0_0_32px_rgba(183,245,54,0.28)] active:scale-[0.98] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              <span>THE UNWRITTEN TIMELINE</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-1.5"
              >
                →
              </span>
            </Link>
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
      <footer className="print:hidden relative z-10 w-full max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 border-t border-white/10 shrink-0">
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
        <div className="print:hidden">
          <TheIndexSection
            active={showTheIndex}
            onClose={handleCloseIndex}
            onChooseBook={handleChooseBookFromIndex}
            initialBookId={lastIndexBookId}
            autoSelectInitialBook={Boolean(initialSelectedBookId)}
          />
        </div>
      )}

      {/* =========================================================
          TVA // TEMPORAL IDENTITY REGISTRATION CHAMBER
         ========================================================= */}
      {pendingBookingBook && (
        <div className="print:hidden">
          <CustomerIdentification
            book={pendingBookingBook}
            reducedMotion={reducedMotion}
            onRegisterRecord={handleRegisterVisitorRecord}
            onRegistrationComplete={handleRegistrationComplete}
            onBack={handleBackFromIdentification}
          />
        </div>
      )}

      {/* =========================================================
          TVA // THE AUTHORIZATION PROTOCOL (RESERVATION & SEAL)
         ========================================================= */}
      {transitionRecord && (
        <div className="print:hidden">
          <AuthorizationProtocol
            record={transitionRecord}
            reducedMotion={reducedMotion}
            initialScene={2}
            onComplete={handleTransitionComplete}
            onAbortToIdentification={handleAbortProtocol}
          />
        </div>
      )}

      {/* =========================================================
          TVA // OFFICIAL TEMPORAL AUTHORIZATION & OPTIONAL BILL
         ========================================================= */}
      {activeInvoiceRecord && (
        <TemporalInvoice
          record={activeInvoiceRecord}
          reducedMotion={reducedMotion}
          onReturnToTva={handleReturnFromInvoice}
          onStartTemporalSession={handleStartSessionFromInvoice}
        />
      )}

      {/* =========================================================
          TVA // TEMPORAL SESSION — 60-MINUTE EXPERIENCE
         ========================================================= */}
      {activeSessionBook && (
        <div className="print:hidden">
          <TemporalSession
            book={activeSessionBook}
            initialSession={restoredSession}
            onExploreAnother={handleExploreAnotherFromSession}
            onReturnHome={handleReturnHomeFromSession}
          />
        </div>
      )}

      {/* =========================================================
          TVA PERSONNEL REGISTRY (MEET THE TIME KEEPERS)
         ========================================================= */}
      {showTimeKeepers && (
        <div className="print:hidden">
          <TimeKeepersSection onClose={handleCloseTimeKeepers} />
        </div>
      )}
    </section>
  );
}
