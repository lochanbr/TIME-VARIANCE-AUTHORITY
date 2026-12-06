"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import type { OrbitCommand } from "./chamber/ChamberCanvas3D";
import { ChamberFallback } from "./chamber/ChamberFallback";
import type { ArchiveInteractionState } from "./chamber/FloatingBook3D";
import { TemporalRecordSpread } from "./chamber/TemporalRecordSpread";

const LazyChamberCanvas3D = dynamic(
  () => import("./chamber/ChamberCanvas3D").then((m) => m.ChamberCanvas3D),
  { ssr: false },
);

interface TheIndexSectionProps {
  active?: boolean;
  onClose: () => void;
  onChooseBook: (book: IndexBook) => void;
  initialBookId?: string | null;
  autoSelectInitialBook?: boolean;
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

export function TheIndexSection({
  active = true,
  onClose,
  onChooseBook,
  initialBookId = null,
  autoSelectInitialBook = false,
}: TheIndexSectionProps) {
  const returnBtnRef = useRef<HTMLButtonElement>(null);
  const autoSelectedRef = useRef<boolean>(false);
  const transitionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const orbitVersionRef = useRef<number>(0);
  const pendingNextBookRef = useRef<IndexBook | null>(null);
  const archiveStateRef = useRef<ArchiveInteractionState>("ARCHIVE_IDLE");
  const selectedBookRef = useRef<IndexBook | null>(null);

  const initialIndex = useMemo(() => {
    if (!initialBookId) return 0;
    const found = INDEX_BOOKS.findIndex((b) => b.id === initialBookId);
    return found >= 0 ? found : 0;
  }, [initialBookId]);

  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const [activeFrontIndex, setActiveFrontIndex] = useState<number>(initialIndex);
  const [hoveredBook, setHoveredBook] = useState<IndexBook | null>(null);
  const [selectedBook, setSelectedBook] = useState<IndexBook | null>(null);
  const [archiveState, setArchiveState] =
    useState<ArchiveInteractionState>("ARCHIVE_IDLE");
  const [orbitCommand, setOrbitCommand] = useState<OrbitCommand | null>(null);

  const updateArchiveState = useCallback((next: ArchiveInteractionState) => {
    archiveStateRef.current = next;
    setArchiveState(next);
  }, []);

  const updateSelectedBook = useCallback((book: IndexBook | null) => {
    selectedBookRef.current = book;
    setSelectedBook(book);
  }, []);

  const clearTransitionTimers = useCallback(() => {
    for (const timer of transitionTimersRef.current) {
      clearTimeout(timer);
    }
    transitionTimersRef.current = [];
  }, []);

  const triggerCloseSection = useCallback(() => {
    clearTransitionTimers();
    onClose();
  }, [clearTransitionTimers, onClose]);

  // Responsive viewport/WebGL detection & cleanup
  useEffect(() => {
    const syncEnv = () => {
      setIsMobile(window.innerWidth < 768);
      setReducedMotion(
        Boolean(
          window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        ),
      );
      if (!detectWebGLSupport()) {
        setWebglReady(false);
      }
    };

    const tSync = setTimeout(syncEnv, 0);
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(tSync);
      document.body.style.cursor = "";
      window.removeEventListener("resize", onResize);
      clearTransitionTimers();
    };
  }, [clearTransitionTimers]);

  // Active lifecycle: scroll lock, immediate focus, and clean state reset when hidden
  useEffect(() => {
    if (!active) {
      const tReset = setTimeout(() => {
        clearTransitionTimers();
        pendingNextBookRef.current = null;
        setHoveredBook(null);
        updateSelectedBook(null);
        updateArchiveState("ARCHIVE_IDLE");
        setActiveFrontIndex(initialIndex);
      }, 0);
      return () => clearTimeout(tReset);
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const rafFocus = requestAnimationFrame(() => returnBtnRef.current?.focus());

    return () => {
      cancelAnimationFrame(rafFocus);
      document.body.style.overflow = prevOverflow;
      document.body.style.cursor = "";
    };
  }, [
    active,
    clearTransitionTimers,
    initialIndex,
    updateArchiveState,
    updateSelectedBook,
  ]);

  // Phase 2 -> 3 -> 4: Ignites Temporal Portal, opens hinged cover/pages, reveals activity after center arrival
  const handleBookArrivedAtCenter = useCallback(
    (book: IndexBook) => {
      if (
        archiveStateRef.current !== "BOOK_MOVING_TO_CENTER" ||
        selectedBookRef.current?.id !== book.id
      ) {
        return;
      }

      clearTransitionTimers();

      if (reducedMotion) {
        updateArchiveState("ACTIVITY_REVEALED");
        return;
      }

      updateArchiveState("PORTAL_ACTIVATING");

      const tOpenBook = setTimeout(() => {
        if (selectedBookRef.current?.id === book.id) {
          updateArchiveState("BOOK_OPENING");
        }
      }, 240);

      const tRevealActivity = setTimeout(() => {
        if (selectedBookRef.current?.id === book.id) {
          updateArchiveState("ACTIVITY_REVEALED");
        }
      }, 600);

      transitionTimersRef.current.push(tOpenBook, tRevealActivity);
    },
    [clearTransitionTimers, reducedMotion, updateArchiveState],
  );

  // Phase 1: Select ANY book from anywhere in the circular archive -> glides cleanly to center
  const handleSelectBook = useCallback(
    (book: IndexBook) => {
      if (archiveStateRef.current !== "ARCHIVE_IDLE") return;

      clearTransitionTimers();
      pendingNextBookRef.current = null;
      setHoveredBook(null);
      document.body.style.cursor = "";

      const idx = INDEX_BOOKS.findIndex((b) => b.id === book.id);
      if (idx >= 0) {
        setActiveFrontIndex(idx);
      }

      updateSelectedBook(book);
      updateArchiveState("BOOK_MOVING_TO_CENTER");

      if (!webglReady) {
        const tFallback = setTimeout(() => {
          handleBookArrivedAtCenter(book);
        }, 80);
        transitionTimersRef.current.push(tFallback);
      }
    },
    [
      clearTransitionTimers,
      handleBookArrivedAtCenter,
      updateArchiveState,
      updateSelectedBook,
      webglReady,
    ],
  );

  // One-shot deep-link selection when entering THE INDEX from The Loom
  useEffect(() => {
    if (!active || !autoSelectInitialBook || !initialBookId) return;
    if (autoSelectedRef.current) return;
    const targetBook = INDEX_BOOKS.find((b) => b.id === initialBookId);
    if (!targetBook) return;

    const tAutoSelect = setTimeout(() => {
      if (autoSelectedRef.current) return;
      autoSelectedRef.current = true;
      handleSelectBook(targetBook);
    }, 220);

    return () => clearTimeout(tAutoSelect);
  }, [active, autoSelectInitialBook, handleSelectBook, initialBookId]);

  // Final phase when book completes smooth return back to its exact circular slot
  const handleBookReturnedToArchive = useCallback(
    (book: IndexBook) => {
      if (
        archiveStateRef.current !== "RETURNING_TO_ARCHIVE" ||
        selectedBookRef.current?.id !== book.id
      ) {
        return;
      }

      clearTransitionTimers();
      const queuedNext = pendingNextBookRef.current;
      pendingNextBookRef.current = null;

      updateSelectedBook(null);
      updateArchiveState("ARCHIVE_IDLE");

      if (queuedNext) {
        // Trigger next book selection smoothly on the next frame
        const tNext = setTimeout(() => {
          handleSelectBook(queuedNext);
        }, 40);
        transitionTimersRef.current.push(tNext);
      }
    },
    [
      clearTransitionTimers,
      handleSelectBook,
      updateArchiveState,
      updateSelectedBook,
    ],
  );

  // Close currently open book cleanly back into its original circular position
  const handleReturnToArchive = useCallback(() => {
    const current = selectedBookRef.current;
    if (
      !current ||
      archiveStateRef.current === "ARCHIVE_IDLE" ||
      archiveStateRef.current === "RETURNING_TO_ARCHIVE"
    ) {
      return;
    }

    clearTransitionTimers();
    pendingNextBookRef.current = null;
    updateArchiveState("RETURNING_TO_ARCHIVE");

    if (!webglReady) {
      const tFallback = setTimeout(() => {
        handleBookReturnedToArchive(current);
      }, 120);
      transitionTimersRef.current.push(tFallback);
    }
  }, [
    clearTransitionTimers,
    handleBookReturnedToArchive,
    updateArchiveState,
    webglReady,
  ]);

  // Step to previous or next possibility (in archive orbit OR switching while a book is open)
  const handleStep = useCallback(
    (delta: -1 | 1) => {
      const N = INDEX_BOOKS.length;

      if (archiveStateRef.current === "ARCHIVE_IDLE") {
        const nextIdx = (((activeFrontIndex + delta) % N) + N) % N;
        setActiveFrontIndex(nextIdx);
        orbitVersionRef.current += 1;
        setOrbitCommand({
          type: "focusIndex",
          index: nextIdx,
          version: orbitVersionRef.current,
        });
        return;
      }

      // Safely ignore rapid steps during mid-flight transitions until settled at ACTIVITY_REVEALED
      if (archiveStateRef.current !== "ACTIVITY_REVEALED") {
        return;
      }

      const current = selectedBookRef.current;
      const currentIdx = current
        ? INDEX_BOOKS.findIndex((b) => b.id === current.id)
        : activeFrontIndex;
      const baseIdx = currentIdx >= 0 ? currentIdx : activeFrontIndex;
      const nextIdx = (((baseIdx + delta) % N) + N) % N;
      const nextBook = INDEX_BOOKS[nextIdx];

      clearTransitionTimers();
      pendingNextBookRef.current = nextBook;
      updateArchiveState("RETURNING_TO_ARCHIVE");

      if (!webglReady && current) {
        const tFallback = setTimeout(() => {
          handleBookReturnedToArchive(current);
        }, 120);
        transitionTimersRef.current.push(tFallback);
      }
    },
    [
      activeFrontIndex,
      clearTransitionTimers,
      handleBookReturnedToArchive,
      updateArchiveState,
      webglReady,
    ],
  );

  // One-shot deep-link selection when entering THE INDEX from The Loom
  useEffect(() => {
    if (!active || !autoSelectInitialBook || !initialBookId) return;
    if (autoSelectedRef.current) return;
    const targetBook = INDEX_BOOKS.find((b) => b.id === initialBookId);
    if (!targetBook) return;

    const tAutoSelect = setTimeout(() => {
      if (autoSelectedRef.current) return;
      autoSelectedRef.current = true;
      handleSelectBook(targetBook);
    }, 220);

    return () => clearTimeout(tAutoSelect);
  }, [active, autoSelectInitialBook, handleSelectBook, initialBookId]);

  // Keyboard navigation: active ONLY when THE INDEX is open
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (archiveStateRef.current !== "ARCHIVE_IDLE") {
          handleReturnToArchive();
        } else {
          triggerCloseSection();
        }
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleStep(-1);
      } else if (
        e.key === "Enter" &&
        archiveStateRef.current === "ARCHIVE_IDLE" &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        const frontBook = INDEX_BOOKS[activeFrontIndex];
        if (frontBook) handleSelectBook(frontBook);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    active,
    activeFrontIndex,
    handleReturnToArchive,
    handleSelectBook,
    handleStep,
    triggerCloseSection,
  ]);

  const handleChooseHour = useCallback(
    (book: IndexBook) => {
      try {
        window.localStorage.setItem(
          "tva_chosen_hour",
          JSON.stringify({
            id: book.id,
            archiveNumber: book.archiveNumber,
            title: book.title,
            activity: book.activity,
            category: book.category,
            chosenAt: new Date().toISOString(),
          }),
        );
      } catch {
        // Ignore storage unavailable errors
      }
      clearTransitionTimers();
      onChooseBook(book);
    },
    [clearTransitionTimers, onChooseBook],
  );

  const displayedIndex = selectedBook
    ? Math.max(0, INDEX_BOOKS.findIndex((b) => b.id === selectedBook.id))
    : activeFrontIndex;
  const displayPos = String(displayedIndex + 1).padStart(2, "0");

  return (
    <div
      id="tva-index"
      role={active ? "dialog" : undefined}
      aria-modal={active ? "true" : undefined}
      aria-hidden={!active}
      aria-labelledby="the-index-heading"
      className={`fixed inset-0 overflow-hidden bg-[#090A08] text-[#F3EBDD] ${
        active
          ? "z-50 pointer-events-auto visible opacity-100"
          : "-z-10 pointer-events-none invisible opacity-0"
      }`}
    >
      {/* =========================================================
          DEEP CHAMBER RADIAL LIGHTING BACKDROP
         ========================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-100 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(48,34,22,0.44) 0%, rgba(16,12,8,0.88) 54%, rgba(9,10,8,1) 100%)",
        }}
      />

      {/* =========================================================
          3D LIVING BOOK ARCHIVE & TEMPORAL PORTAL STAGE
         ========================================================= */}
      {webglReady ? (
        <LazyChamberCanvas3D
          active={active}
          books={INDEX_BOOKS}
          initialIndex={initialIndex}
          selectedBook={selectedBook}
          hoveredBookId={hoveredBook?.id ?? null}
          archiveState={archiveState}
          orbitCommand={orbitCommand}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
          onActiveFrontIndexChange={setActiveFrontIndex}
          onHoverBook={setHoveredBook}
          onSelectBook={handleSelectBook}
          onArrivedAtCenter={handleBookArrivedAtCenter}
          onReturnedToArchive={handleBookReturnedToArchive}
          onSwipeNavigate={handleStep}
          onFallback={() => setWebglReady(false)}
        />
      ) : (
        <ChamberFallback
          books={INDEX_BOOKS}
          activeFrontIndex={activeFrontIndex}
          selectedBook={selectedBook}
          archiveState={archiveState}
          onSelectBook={handleSelectBook}
          onStep={handleStep}
        />
      )}

      {/* =========================================================
          FOREGROUND HUD: TOP ARCHIVE BAR + CHAMBER HEADING + BOTTOM NAV
         ========================================================= */}
      <div className="pointer-events-none relative z-20 flex h-full w-full flex-col justify-between px-4 pt-4 pb-8 sm:px-8 sm:pt-6 sm:pb-9">
        {/* TOP HEADER */}
        <header className="pointer-events-auto mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-b border-[#D58A38]/25 pb-3">
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="font-mono text-[11px] sm:text-xs font-semibold tracking-[0.2em] sm:tracking-[0.24em] text-[#E8B45C] uppercase">
              TVA {"//"} THE INDEX
            </span>
            <span className="hidden text-[#D58A38]/40 sm:inline">|</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-[#B7F536] uppercase sm:text-[11px]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_rgba(183,245,54,0.95)]"
                aria-hidden="true"
              />
              CHRONAL ENGINE ACTIVE
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-[11px] tracking-[0.2em] text-[#F3EBDD]/65 uppercase md:inline">
              12 LIVING VOLUMES
            </span>
            <button
              ref={returnBtnRef}
              type="button"
              onClick={triggerCloseSection}
              className="group inline-flex cursor-pointer items-center gap-1.5 sm:gap-2 rounded border border-[#D58A38]/55 bg-[#120E0A]/85 px-2.5 py-1.5 sm:px-4 sm:py-2 font-mono text-[10px] sm:text-xs font-semibold tracking-[0.14em] sm:tracking-[0.16em] text-[#F3EBDD] uppercase backdrop-blur-md transition-all duration-300 hover:border-[#E8B45C] hover:text-white hover:shadow-[0_0_20px_rgba(213,138,56,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
            >
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-300 group-hover:-translate-x-1"
              >
                ←
              </span>
              <span className="sm:hidden">RETURN</span>
              <span className="hidden sm:inline">RETURN TO TIMELINE</span>
            </button>
          </div>
        </header>

        {/* CHAMBER HEADING (Fades softly back when a book portal is open) */}
        <div
          className={`mx-auto mt-2 max-w-2xl text-center transition-all duration-500 ${
            selectedBook
              ? "-translate-y-2 opacity-20"
              : "translate-y-0 opacity-100"
          }`}
        >
          <p className="font-mono text-[10px] tracking-[0.28em] text-[#D58A38] uppercase sm:text-[11px]">
            TVA {"//"} THE INDEX
          </p>
          <h1
            id="the-index-heading"
            className="mt-1 font-display text-xl font-bold tracking-[0.07em] text-[#F3EBDD] uppercase sm:text-3xl"
            style={{ textShadow: "0 2px 24px rgba(0,0,0,0.9)" }}
          >
            THE CHAMBER OF POSSIBILITIES
          </h1>
        </div>

        {/* FLEX SPACER SO 3D ARCHIVE & PORTAL REMAIN CENTER STAGE */}
        <div className="flex-1" />

        {/* HOVER / FRONT VOLUME TITLE TAG (MINIMAL — NO FULL ACTIVITY DESCRIPTION) */}
        <div className="mb-2 flex h-9 items-center justify-center">
          {!selectedBook && (hoveredBook || (isMobile && INDEX_BOOKS[activeFrontIndex])) && (
            (() => {
              const tagBook = hoveredBook ?? INDEX_BOOKS[activeFrontIndex];
              return (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[#E8B45C]/45 bg-[#090A08]/85 px-4 py-1.5 backdrop-blur-md shadow-[0_0_24px_rgba(213,138,56,0.28)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536]" />
                  <span className="font-mono text-[11px] tracking-[0.2em] text-[#E8B45C] uppercase">
                    {tagBook.archiveNumber}
                  </span>
                  <span className="text-[#D58A38]/45">·</span>
                  <span className="font-display text-xs font-semibold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-sm">
                    {tagBook.title}
                  </span>
                </div>
              );
            })()
          )}
        </div>

        {/* BOTTOM NAVIGATION & ARCHIVE POSITION BAR */}
        <footer className="pointer-events-auto relative z-40 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-[#D58A38]/20 pt-3">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Previous possibility"
            className="group inline-flex cursor-pointer items-center gap-2 rounded border border-[#D58A38]/40 bg-[#120E0A]/80 px-3.5 py-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#F3EBDD]/90 uppercase backdrop-blur-md transition-all hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] sm:text-[11px]"
          >
            <span className="transition-transform duration-200 group-hover:-translate-x-0.5">
              ‹
            </span>
            <span>PREVIOUS</span>
          </button>

          <div className="flex flex-col items-center gap-0.5 text-center">
            <span className="font-mono text-xs font-semibold tracking-[0.24em] text-[#B7F536] tabular-nums">
              {displayPos} / {String(INDEX_BOOKS.length).padStart(2, "0")}
            </span>
            <span className="hidden font-mono text-[10px] tracking-[0.18em] text-[#F3EBDD]/60 uppercase sm:inline">
              {selectedBook
                ? "SWIPE OR USE ARROWS TO SWITCH POSSIBILITIES"
                : "EVERY POSSIBILITY BEGINS WITH TIME · CLICK A BOOK TO ENTER"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next possibility"
            className="group inline-flex cursor-pointer items-center gap-2 rounded border border-[#D58A38]/40 bg-[#120E0A]/80 px-3.5 py-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#F3EBDD]/90 uppercase backdrop-blur-md transition-all hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] sm:text-[11px]"
          >
            <span>NEXT</span>
            <span className="transition-transform duration-200 group-hover:translate-x-0.5">
              ›
            </span>
          </button>
        </footer>
      </div>

      {/* =========================================================
          TVA // TEMPORAL RECORD — PHYSICAL TWO-PAGE CLASSIFIED SPREAD
         ========================================================= */}
      {selectedBook && (
        <TemporalRecordSpread
          book={selectedBook}
          visible={archiveState === "ACTIVITY_REVEALED"}
          reducedMotion={reducedMotion}
          onChooseHour={handleChooseHour}
          onReturnToArchive={handleReturnToArchive}
        />
      )}
    </div>
  );
}
