"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getExperienceWorld } from "../data/experienceWorlds";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import {
  TEMPORAL_SESSION_STORAGE_KEY,
  type PersistedTemporalSession,
} from "../data/temporalPlans";
import { tvaAmbientAudio } from "../utils/tvaAmbientAudio";
import { TemporalWorldClock } from "./session/clocks/TemporalWorldClock";
import { TemporalClosureExperience } from "./session/closure/TemporalClosureExperience";
import { TemporalWorldBackdrop } from "./session/TemporalWorldBackdrop";

const TEMPORAL_DURATION_MS = 60 * 60 * 1000;

interface TemporalSessionProps {
  book: IndexBook;
  initialSession?: PersistedTemporalSession | null;
  onExploreAnother: (bookId: string) => void;
  onReturnHome: () => void;
}

export function savePersistedTemporalSession(
  session: PersistedTemporalSession,
): void {
  try {
    window.localStorage.setItem(
      TEMPORAL_SESSION_STORAGE_KEY,
      JSON.stringify(session),
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedTemporalSession(): void {
  try {
    window.localStorage.removeItem(TEMPORAL_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors gracefully
  }
}

export function loadPersistedTemporalSession(): PersistedTemporalSession | null {
  try {
    const raw = window.localStorage.getItem(TEMPORAL_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTemporalSession>;
    if (
      !parsed ||
      typeof parsed.bookId !== "string" ||
      !INDEX_BOOKS.some((b) => b.id === parsed.bookId)
    ) {
      return null;
    }
    const validPhases = [
      "briefing",
      "ready",
      "running",
      "paused",
      "completed",
      "ended_early",
    ] as const;
    if (!parsed.phase || !validPhases.includes(parsed.phase)) {
      return null;
    }
    return {
      bookId: parsed.bookId,
      phase: parsed.phase,
      startedAtMs:
        typeof parsed.startedAtMs === "number" ? parsed.startedAtMs : null,
      accumulatedElapsedMs:
        typeof parsed.accumulatedElapsedMs === "number"
          ? Math.max(0, Math.min(TEMPORAL_DURATION_MS, parsed.accumulatedElapsedMs))
          : 0,
      completedStages: Array.isArray(parsed.completedStages)
        ? parsed.completedStages.filter((s): s is string => typeof s === "string")
        : [],
      endedAtMs:
        typeof parsed.endedAtMs === "number" ? parsed.endedAtMs : null,
    };
  } catch {
    return null;
  }
}

function createInitialSession(
  bookId: string,
  restored: PersistedTemporalSession | null,
): PersistedTemporalSession {
  if (restored && restored.bookId === bookId) {
    // Ensure restored active/paused sessions run cleanly since pause control is removed
    if (
      restored.phase === "briefing" ||
      restored.phase === "ready" ||
      restored.phase === "paused"
    ) {
      return {
        ...restored,
        phase: "running",
        startedAtMs: Date.now(),
      };
    }
    return restored;
  }

  return {
    bookId,
    phase: "running",
    startedAtMs: Date.now(),
    accumulatedElapsedMs: 0,
    completedStages: [],
    endedAtMs: null,
  };
}

function computeElapsedMs(
  session: PersistedTemporalSession,
  nowMs: number,
): number {
  if (session.phase === "completed") {
    return TEMPORAL_DURATION_MS;
  }
  if (session.phase === "running" && session.startedAtMs !== null) {
    const delta = Math.max(0, nowMs - session.startedAtMs);
    return Math.min(TEMPORAL_DURATION_MS, session.accumulatedElapsedMs + delta);
  }
  return Math.min(TEMPORAL_DURATION_MS, Math.max(0, session.accumulatedElapsedMs));
}

function formatMinSec(ms: number, roundMode: "ceil" | "floor"): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds =
    roundMode === "ceil" ? Math.ceil(safeMs / 1000) : Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TemporalSession({
  book,
  initialSession = null,
  onExploreAnother,
  onReturnHome,
}: TemporalSessionProps) {
  const world = useMemo(() => getExperienceWorld(book.id), [book.id]);

  const [session, setSession] = useState<PersistedTemporalSession>(() => {
    const initial = createInitialSession(book.id, initialSession);
    return initial;
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const endingTriggeredRef = useRef<boolean>(
    Boolean(
      initialSession &&
        (initialSession.phase === "completed" ||
          initialSession.phase === "ended_early"),
    ),
  );
  const restoredIntoEnding =
    initialSession !== null &&
    initialSession.bookId === book.id &&
    (initialSession.phase === "completed" ||
      initialSession.phase === "ended_early");

  // Persist initial session cleanly on mount and keep storage synchronized
  useEffect(() => {
    savePersistedTemporalSession(session);
  }, [session]);

  // Respect user reduced motion preference & clean audio on unmount
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    Promise.resolve().then(sync);
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      tvaAmbientAudio.stop();
    };
  }, []);

  // Timestamp-based accurate tick & tab-visibility synchronization
  useEffect(() => {
    if (session.phase !== "running") return;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      const elapsed = computeElapsedMs(session, current);
      if (elapsed >= TEMPORAL_DURATION_MS && !endingTriggeredRef.current) {
        endingTriggeredRef.current = true;
        tvaAmbientAudio.stop();
        setSoundEnabled(false);
        setShowEndConfirm(false);
        setSession((prev) => {
          if (prev.phase === "completed" || prev.phase === "ended_early") {
            return prev;
          }
          return {
            ...prev,
            phase: "completed",
            accumulatedElapsedMs: TEMPORAL_DURATION_MS,
            startedAtMs: null,
            endedAtMs: prev.endedAtMs ?? current,
          };
        });
      }
    };

    const immediateId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 250);
    const handleVisibility = () => {
      if (!document.hidden) {
        tick();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);
    return () => {
      window.clearTimeout(immediateId);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [session]);

  // Escape closes confirmation modal cleanly (never accidentally ends session)
  useEffect(() => {
    if (!showEndConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowEndConfirm(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showEndConfirm]);

  const elapsedMs = computeElapsedMs(session, nowMs);
  const remainingMs = Math.max(0, TEMPORAL_DURATION_MS - elapsedMs);
  const progressRatio = Math.max(0, Math.min(1, elapsedMs / TEMPORAL_DURATION_MS));
  const elapsedMinutes = elapsedMs / 60000;
  const remainingFormatted = formatMinSec(remainingMs, "ceil");
  const spentFormatted = formatMinSec(elapsedMs, "floor");

  const handleToggleSound = useCallback(() => {
    if (soundEnabled) {
      tvaAmbientAudio.stop();
      setSoundEnabled(false);
    } else {
      tvaAmbientAudio.start(world);
      setSoundEnabled(true);
    }
  }, [soundEnabled, world]);

  const handleConfirmEndEarly = useCallback(() => {
    if (endingTriggeredRef.current) return;
    endingTriggeredRef.current = true;
    const current = Date.now();
    const capturedElapsed = computeElapsedMs(session, current);
    setNowMs(current);
    setShowEndConfirm(false);
    tvaAmbientAudio.stop();
    setSoundEnabled(false);
    setSession((prev) => {
      if (prev.phase === "completed" || prev.phase === "ended_early") {
        return prev;
      }
      return {
        ...prev,
        phase: "ended_early",
        accumulatedElapsedMs: capturedElapsed,
        startedAtMs: null,
        endedAtMs: prev.endedAtMs ?? current,
      };
    });
  }, [session]);

  const handleExploreAnotherClick = useCallback(() => {
    tvaAmbientAudio.stop();
    clearPersistedTemporalSession();
    onExploreAnother(book.id);
  }, [book.id, onExploreAnother]);

  const handleReturnHomeClick = useCallback(() => {
    tvaAmbientAudio.stop();
    clearPersistedTemporalSession();
    onReturnHome();
  }, [onReturnHome]);

  const isRunning = session.phase === "running";
  const isPaused = session.phase === "paused";
  const isCompleted = session.phase === "completed";
  const isEndedEarly = session.phase === "ended_early";
  const isSummaryScreen = isCompleted || isEndedEarly;

  const formattedRecordedTimestamp = useMemo(() => {
    const stamp = session.endedAtMs ?? nowMs;
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(stamp));
    } catch {
      return "OFFICIAL RECORD LOGGED";
    }
  }, [session.endedAtMs, nowMs]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#080604] text-[#F5EDE0]"
      role="dialog"
      aria-modal="true"
      aria-label={`TVA Temporal Experience — ${book.activity}`}
    >
      {/* LAYER 1: ACTIVITY-SPECIFIC CINEMATIC ENVIRONMENT */}
      <TemporalWorldBackdrop
        world={world}
        paused={isPaused || isSummaryScreen}
        reducedMotion={reducedMotion}
      />

      {/* FOREGROUND WORKSPACE */}
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-6xl flex-col justify-between gap-4 px-4 py-4 sm:px-8 sm:py-6">
        {/* TOP HUD BAR */}
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{
                  backgroundColor: isPaused
                    ? "#E8B45C"
                    : isEndedEarly
                      ? "#D97745"
                      : "#B7F536",
                  boxShadow: isPaused
                    ? "0 0 8px rgba(232,180,92,0.75)"
                    : "0 0 8px rgba(183,245,54,0.8)",
                }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[10px] font-semibold tracking-[0.2em] uppercase sm:text-[11px]"
                style={{ color: world.primaryHex }}
              >
                ARCHIVE {book.archiveNumber} {"//"} {world.worldTitle}
              </span>
            </div>
            <h1 className="font-display text-lg font-semibold tracking-tight text-[#FAF3E6] sm:text-2xl">
              {book.activity}
            </h1>
            <p className="font-mono text-[10px] tracking-[0.16em] text-[#B89F7A] uppercase">
              {world.clockName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isSummaryScreen && (
              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.15em] uppercase backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
                style={{
                  borderColor: soundEnabled
                    ? "rgba(183,245,54,0.55)"
                    : "rgba(213,138,56,0.35)",
                  backgroundColor: "rgba(18,14,9,0.72)",
                  color: soundEnabled ? "#B7F536" : "#D6BA8D",
                }}
              >
                <span aria-hidden="true">{soundEnabled ? "◉" : "◎"}</span>
                <span>SOUND: {soundEnabled ? "ON" : "OFF"}</span>
              </button>
            )}

            {!isSummaryScreen && (
              <button
                type="button"
                onClick={() => setShowEndConfirm(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D96B43]/45 bg-[#1B100C]/80 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.15em] text-[#F2A384] uppercase backdrop-blur-md transition-colors hover:border-[#F2A384] hover:bg-[#2C1710]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A384]"
              >
                <span>END SESSION</span>
              </button>
            )}
          </div>
        </header>

        {/* ================================================================
            ACTIVE / PAUSED WORLD CLOCK STAGE OR FINAL SESSION SUMMARY
           ================================================================ */}
        {!isSummaryScreen ? (
          <main className="my-auto flex flex-col items-center justify-center gap-5 py-2">
            <TemporalWorldClock
              world={world}
              remainingFormatted={remainingFormatted}
              progressRatio={progressRatio}
              elapsedMinutes={elapsedMinutes}
              isRunning={isRunning}
              isPaused={isPaused}
              isCompleted={isCompleted}
              reducedMotion={reducedMotion}
            />

            {/* Primary Session Control */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowEndConfirm(true)}
                className="inline-flex min-w-[168px] cursor-pointer items-center justify-center gap-2 rounded-[5px] border border-[#D58A38]/45 bg-[#14100A]/82 px-5 py-2.5 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#D8B98A] uppercase backdrop-blur-md transition-all hover:border-[#E88B4D] hover:text-[#FFD6B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D58A38]"
              >
                <span>END SESSION</span>
              </button>
            </div>
          </main>
        ) : (
          /* ================================================================
             TVA // THE MOMENT THAT REMAINS (CHOREOGRAPHED CLOSURE CEREMONY)
             ================================================================ */
          <TemporalClosureExperience
            book={book}
            world={world}
            elapsedMs={elapsedMs}
            durationMs={TEMPORAL_DURATION_MS}
            spentFormatted={spentFormatted}
            isCompleted={isCompleted}
            completedStages={session.completedStages}
            recordedTimestampLabel={formattedRecordedTimestamp}
            reducedMotion={reducedMotion}
            skipIntro={restoredIntoEnding}
            onExploreAnother={handleExploreAnotherClick}
            onReturnHome={handleReturnHomeClick}
          />
        )}
      </div>

      {/* ================================================================
          END SESSION CONFIRMATION DIALOG
         ================================================================ */}
      {showEndConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="end-session-dialog-title"
          aria-describedby="end-session-dialog-desc"
        >
          <div className="w-full max-w-md rounded-lg border border-[#D58A38]/60 bg-[#140E08] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <p className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#E8B45C] uppercase">
              TVA // TEMPORAL PROTOCOL INTERRUPT
            </p>
            <h2
              id="end-session-dialog-title"
              className="mt-2 font-display text-xl font-bold tracking-wide text-[#FAF3E6] uppercase"
            >
              TERMINATE TEMPORAL SESSION?
            </h2>
            <p
              id="end-session-dialog-desc"
              className="mt-2.5 text-sm leading-relaxed text-[#CDBDA3]"
            >
              Your current session will end. Your recorded progress will be
              preserved.
            </p>

            <div className="mt-4 rounded border border-white/10 bg-[#0D0905] px-3.5 py-2.5 font-mono text-xs text-[#D8B98A]">
              ELAPSED SO FAR:{" "}
              <span className="font-bold text-[#FAF3E6] tabular-nums">
                {spentFormatted}
              </span>{" "}
              / 60:00
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-[5px] border border-[#B7F536]/75 bg-[#B7F536] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] text-[#14170E] uppercase transition-colors hover:bg-[#C6FA58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
              >
                CONTINUE SESSION
              </button>

              <button
                type="button"
                onClick={handleConfirmEndEarly}
                className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-[5px] border border-[#D96B43]/65 bg-[#2A140E] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#FFB89E] uppercase transition-colors hover:bg-[#3A1B13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D96B43]"
              >
                CONFIRM END SESSION
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
