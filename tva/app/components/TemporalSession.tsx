"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import {
  SESSION_DURATION_MS,
  TEMPORAL_PLANS,
  TEMPORAL_SESSION_STORAGE_KEY,
  type PersistedTemporalSession,
  type TemporalMissionPlan,
} from "../data/temporalPlans";
import { TemporalClockDisplay } from "./TemporalClockDisplay";

type InternalViewPhase =
  | "init"
  | "briefing"
  | "ready"
  | "running"
  | "paused"
  | "completed";

interface TemporalSessionProps {
  book: IndexBook;
  initialSession?: PersistedTemporalSession | null;
  onExploreAnother: (bookId: string) => void;
  onReturnHome: () => void;
}

function formatMsAsClock(ms: number): string {
  const clampedSec = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(clampedSec / 60);
  const seconds = clampedSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function savePersistedTemporalSession(session: PersistedTemporalSession): void {
  try {
    window.localStorage.setItem(TEMPORAL_SESSION_STORAGE_KEY, JSON.stringify(session));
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
    const validPhases = ["briefing", "ready", "running", "paused", "completed"] as const;
    if (!parsed.phase || !validPhases.includes(parsed.phase)) {
      return null;
    }
    return {
      bookId: parsed.bookId,
      phase: parsed.phase,
      startedAtMs: typeof parsed.startedAtMs === "number" ? parsed.startedAtMs : null,
      accumulatedElapsedMs:
        typeof parsed.accumulatedElapsedMs === "number"
          ? Math.max(0, parsed.accumulatedElapsedMs)
          : 0,
      completedStages: Array.isArray(parsed.completedStages)
        ? parsed.completedStages.filter((s): s is string => typeof s === "string")
        : [],
    };
  } catch {
    return null;
  }
}

export function TemporalSession({
  book,
  initialSession = null,
  onExploreAnother,
  onReturnHome,
}: TemporalSessionProps) {
  const plan: TemporalMissionPlan = useMemo(() => {
    return TEMPORAL_PLANS[book.id] ?? Object.values(TEMPORAL_PLANS)[0];
  }, [book.id]);

  const [reducedMotion, setReducedMotion] = useState(false);

  // Restore persisted state if matching this book; otherwise begin at cinematic init
  const [phase, setPhase] = useState<InternalViewPhase>(() => {
    if (initialSession && initialSession.bookId === book.id) {
      return initialSession.phase;
    }
    return "init";
  });

  const [initStep, setInitStep] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(() =>
    initialSession && initialSession.bookId === book.id
      ? initialSession.startedAtMs
      : null,
  );
  const [accumulatedElapsedMs, setAccumulatedElapsedMs] = useState<number>(() =>
    initialSession && initialSession.bookId === book.id
      ? initialSession.accumulatedElapsedMs
      : 0,
  );
  const [completedStages, setCompletedStages] = useState<string[]>(() =>
    initialSession && initialSession.bookId === book.id
      ? initialSession.completedStages
      : [],
  );
  const [nowMs, setNowMs] = useState<number>(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Detect reduced motion asynchronously
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(mq.matches);
    };
    Promise.resolve().then(syncMotion);
    mq.addEventListener("change", syncMotion);
    return () => mq.removeEventListener("change", syncMotion);
  }, []);

  // Helper to persist current snapshot to localStorage
  const persistSnapshot = useCallback(
    (
      nextPhase: InternalViewPhase,
      nextStartedAtMs: number | null,
      nextAccumulatedMs: number,
      nextCompletedStages: string[],
    ) => {
      if (nextPhase === "init") return;
      savePersistedTemporalSession({
        bookId: book.id,
        phase: nextPhase,
        startedAtMs: nextStartedAtMs,
        accumulatedElapsedMs: nextAccumulatedMs,
        completedStages: nextCompletedStages,
      });
    },
    [book.id],
  );

  // Cinematic intro progression -> briefing
  useEffect(() => {
    if (phase !== "init") return;

    if (reducedMotion) {
      const immediate = window.setTimeout(() => {
        setPhase("briefing");
        persistSnapshot("briefing", null, 0, []);
      }, 150);
      return () => window.clearTimeout(immediate);
    }

    const t1 = window.setTimeout(() => setInitStep(1), 450);
    const t2 = window.setTimeout(() => setInitStep(2), 1050);
    const t3 = window.setTimeout(() => {
      setPhase("briefing");
      persistSnapshot("briefing", null, 0, []);
    }, 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [phase, reducedMotion, persistSnapshot]);

  // High-accuracy timestamp countdown ticker while running (handles tab throttling & refresh)
  useEffect(() => {
    if (phase !== "running" || startedAtMs === null) return;

    const tick = () => {
      const current = Date.now();
      const totalElapsed = accumulatedElapsedMs + Math.max(0, current - startedAtMs);
      if (totalElapsed >= SESSION_DURATION_MS) {
        setNowMs(current);
        setAccumulatedElapsedMs(SESSION_DURATION_MS);
        setStartedAtMs(null);
        setPhase("completed");
        persistSnapshot("completed", null, SESSION_DURATION_MS, completedStages);
        return;
      }
      setNowMs(current);
    };

    const microtaskId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 250);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearTimeout(microtaskId);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [phase, startedAtMs, accumulatedElapsedMs, completedStages, persistSnapshot]);

  // Compute current elapsed & remaining time safely from state
  const elapsedMs = useMemo(() => {
    if (phase === "completed") return SESSION_DURATION_MS;
    if (phase === "running" && startedAtMs !== null) {
      const liveDelta = nowMs > 0 ? Math.max(0, nowMs - startedAtMs) : 0;
      return Math.min(SESSION_DURATION_MS, accumulatedElapsedMs + liveDelta);
    }
    return Math.min(SESSION_DURATION_MS, accumulatedElapsedMs);
  }, [phase, startedAtMs, accumulatedElapsedMs, nowMs]);

  const remainingMs = Math.max(0, SESSION_DURATION_MS - elapsedMs);
  const progressRatio = elapsedMs / SESSION_DURATION_MS;
  const progressPercent = Math.min(100, Math.round(progressRatio * 100));
  const elapsedFormatted = formatMsAsClock(elapsedMs);
  const remainingFormatted = formatMsAsClock(remainingMs);
  const elapsedMinutes = Math.floor(elapsedMs / 60000);

  // Active stage highlighted automatically based on elapsed session minutes
  const activeStageIndex = useMemo(() => {
    if (phase === "init" || phase === "briefing") return 0;
    const idx = plan.stages.findIndex(
      (stage) =>
        elapsedMinutes >= stage.startMinute && elapsedMinutes < stage.endMinute,
    );
    return idx === -1 ? plan.stages.length - 1 : idx;
  }, [phase, plan.stages, elapsedMinutes]);

  const activeStage = plan.stages[activeStageIndex] ?? null;

  // Handlers
  const handleSkipInit = useCallback(() => {
    setPhase("briefing");
    persistSnapshot("briefing", null, 0, completedStages);
  }, [completedStages, persistSnapshot]);

  const handleBeginWorkspace = useCallback(() => {
    setPhase("ready");
    persistSnapshot("ready", null, 0, completedStages);
  }, [completedStages, persistSnapshot]);

  const handleStartExtraHour = useCallback(() => {
    const startNow = Date.now();
    setNowMs(startNow);
    setStartedAtMs(startNow);
    setPhase("running");
    persistSnapshot("running", startNow, accumulatedElapsedMs, completedStages);
  }, [accumulatedElapsedMs, completedStages, persistSnapshot]);

  const handlePauseSession = useCallback(() => {
    if (phase !== "running" || startedAtMs === null) return;
    const pauseNow = Date.now();
    const nextAccumulated = Math.min(
      SESSION_DURATION_MS,
      accumulatedElapsedMs + Math.max(0, pauseNow - startedAtMs),
    );
    setNowMs(pauseNow);
    setAccumulatedElapsedMs(nextAccumulated);
    setStartedAtMs(null);
    setPhase("paused");
    persistSnapshot("paused", null, nextAccumulated, completedStages);
  }, [phase, startedAtMs, accumulatedElapsedMs, completedStages, persistSnapshot]);

  const handleResumeSession = useCallback(() => {
    if (phase !== "paused") return;
    const resumeNow = Date.now();
    setNowMs(resumeNow);
    setStartedAtMs(resumeNow);
    setPhase("running");
    persistSnapshot("running", resumeNow, accumulatedElapsedMs, completedStages);
  }, [phase, accumulatedElapsedMs, completedStages, persistSnapshot]);

  const handleToggleStageComplete = useCallback(
    (stageNumber: string) => {
      setCompletedStages((prev) => {
        const exists = prev.includes(stageNumber);
        const next = exists
          ? prev.filter((item) => item !== stageNumber)
          : [...prev, stageNumber];
        persistSnapshot(phase, startedAtMs, accumulatedElapsedMs, next);
        return next;
      });
    },
    [phase, startedAtMs, accumulatedElapsedMs, persistSnapshot],
  );

  const handleConfirmEndSession = useCallback(() => {
    clearPersistedTemporalSession();
    setShowEndConfirm(false);
    onExploreAnother(book.id);
  }, [book.id, onExploreAnother]);

  const handleExploreAnotherAfterComplete = useCallback(() => {
    clearPersistedTemporalSession();
    onExploreAnother(book.id);
  }, [book.id, onExploreAnother]);

  const handleReturnHomeAfterComplete = useCallback(() => {
    clearPersistedTemporalSession();
    onReturnHome();
  }, [onReturnHome]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#090A08] text-[#F3EBDD]"
      role="dialog"
      aria-modal="true"
      aria-label="TVA Temporal Session"
    >
      {/* Atmospheric TVA Command Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 22%, rgba(213,138,56,0.16) 0%, rgba(48,34,22,0.34) 40%, rgba(9,10,8,0.96) 78%), linear-gradient(180deg, #090A08 0%, #120E0A 52%, #090A08 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(213,138,56,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(213,138,56,0.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D58A38]/55 to-transparent"
        />
      )}

      {/* ============================================================
          PHASE 1: CINEMATIC SESSION INITIALIZATION
         ============================================================ */}
      {phase === "init" && (
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-12 text-center">
          <div className="w-full max-w-xl rounded-sm border border-[#D58A38]/35 bg-[#120F0B]/90 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md sm:p-10">
            <div className="mb-6 flex items-center justify-center gap-2.5 font-mono text-xs tracking-[0.28em] text-[#E8B45C] uppercase">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#B7F536]" />
              TVA // TEMPORAL OPERATIONS
            </div>

            <div className="space-y-4 font-mono text-xs tracking-[0.2em] uppercase sm:text-sm">
              <div className="flex items-center justify-between border-b border-[#D58A38]/20 pb-3 text-[#F3EBDD]">
                <span>INITIALIZING PERSONAL TEMPORAL SESSION...</span>
                <span className="text-[#B7F536]">OK</span>
              </div>

              <div
                className={`flex items-center justify-between border-b border-[#D58A38]/20 pb-3 transition-opacity duration-500 ${
                  initStep >= 1 ? "opacity-100" : "opacity-25"
                }`}
              >
                <span className="text-[#E8B45C]">ACTIVITY IDENTIFIED</span>
                <span className="text-[#F3EBDD]">{book.archiveNumber}</span>
              </div>

              <div
                className={`flex items-center justify-between border-b border-[#D58A38]/20 pb-3 transition-opacity duration-500 ${
                  initStep >= 2 ? "opacity-100" : "opacity-25"
                }`}
              >
                <span className="text-[#E8B45C]">MISSION ASSIGNED</span>
                <span className="text-[#B7F536]">{plan.missionCode}</span>
              </div>
            </div>

            {/* Subtle scanning bar */}
            <div className="mt-7 h-1 w-full overflow-hidden rounded-full bg-[#302216]">
              <div
                className="h-full bg-gradient-to-r from-[#D58A38] via-[#E8B45C] to-[#B7F536] transition-all duration-700"
                style={{ width: initStep === 0 ? "35%" : initStep === 1 ? "72%" : "100%" }}
              />
            </div>

            <button
              type="button"
              onClick={handleSkipInit}
              className="mt-6 font-mono text-[11px] tracking-[0.22em] text-[#F3EBDD]/55 uppercase transition-colors hover:text-[#E8B45C]"
            >
              SKIP INITIALIZATION →
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          PHASE 2: MISSION BRIEFING
         ============================================================ */}
      {phase === "briefing" && (
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-5 py-10 sm:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 font-mono text-xs tracking-[0.26em] text-[#E8B45C] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#B7F536]" />
              TVA // TEMPORAL OPERATIONS
            </div>

            <button
              type="button"
              onClick={() => {
                clearPersistedTemporalSession();
                onExploreAnother(book.id);
              }}
              className="rounded-sm border border-[#D58A38]/35 bg-[#15120E]/80 px-3.5 py-2 font-mono text-[11px] tracking-[0.18em] text-[#F3EBDD]/80 uppercase transition-colors hover:border-[#E8B45C] hover:text-[#E8B45C]"
            >
              ← BACK TO THE INDEX
            </button>
          </div>

          <div className="rounded-sm border border-[#D58A38]/40 bg-[#120E0A]/92 p-6 shadow-[0_28px_90px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-10">
            <div className="mb-3 inline-flex items-center gap-2 rounded-sm border border-[#B7F536]/35 bg-[#090A08]/80 px-3 py-1 font-mono text-[11px] tracking-[0.22em] text-[#B7F536] uppercase">
              {plan.missionCode} {"//"} ACTIVITY BRIEFING
            </div>

            <h1 className="font-mono text-2xl font-bold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-4xl">
              YOUR 25TH HOUR STARTS NOW.
            </h1>

            <div className="mt-6 rounded-sm border border-[#D58A38]/25 bg-[#090A08]/75 p-5 sm:p-6">
              <p className="font-mono text-[11px] tracking-[0.22em] text-[#E8B45C] uppercase">
                ASSIGNED TEMPORAL OBJECTIVE
              </p>
              <h2 className="mt-2 font-mono text-xl font-semibold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-2xl">
                {book.activity}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#B7F536]">
                {plan.missionTagline}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F3EBDD]/80">
                {book.description}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#D58A38]/20 pt-5 sm:grid-cols-4">
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                    ARCHIVAL VOLUME
                  </span>
                  <span className="mt-1 block font-mono text-xs font-medium text-[#F3EBDD] uppercase">
                    {book.title}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                    CATEGORY
                  </span>
                  <span className="mt-1 block font-mono text-xs font-medium text-[#E8B45C] uppercase">
                    {book.category}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                    DURATION
                  </span>
                  <span className="mt-1 block font-mono text-xs font-medium text-[#F3EBDD] uppercase">
                    {book.duration}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                    MISSION STATUS
                  </span>
                  <span className="mt-1 block font-mono text-xs font-semibold text-[#B7F536] uppercase">
                    READY
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <p className="font-mono text-xs tracking-[0.12em] text-[#F3EBDD]/65">
                4-STAGE DIRECTIVE PREPARED. CLOCK REMAINS IN STANDBY UNTIL LAUNCH.
              </p>

              <button
                type="button"
                onClick={handleBeginWorkspace}
                className="group inline-flex items-center gap-3 rounded-sm bg-[#B7F536] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-[#090A08] uppercase shadow-[0_0_24px_rgba(183,245,54,0.3)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(183,245,54,0.48)] sm:text-sm"
              >
                <span>BEGIN YOUR TEMPORAL SESSION</span>
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          PHASE 3: ACTIVE / STANDBY / PAUSED MISSION WORKSPACE
         ============================================================ */}
      {(phase === "ready" || phase === "running" || phase === "paused") && (
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-6 sm:px-8 sm:py-8">
          {/* Top Mission Control Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D58A38]/25 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.25em] text-[#E8B45C] uppercase">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      phase === "running"
                        ? "bg-[#B7F536]"
                        : phase === "paused"
                          ? "bg-[#E8B45C]"
                          : "bg-[#D58A38]"
                    }`}
                  />
                  TVA // TEMPORAL SESSION
                </span>
                <span className="rounded-sm border border-[#D58A38]/30 bg-[#17120C] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.2em] text-[#E8B45C] uppercase">
                  {plan.missionCode}
                </span>
                <span className="rounded-sm border border-[#D58A38]/25 bg-[#090A08] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/75 uppercase">
                  {book.category}
                </span>
              </div>

              <h1 className="mt-2 font-mono text-xl font-bold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-2xl">
                {book.activity}
              </h1>
              <p className="mt-0.5 font-mono text-xs tracking-[0.14em] text-[#F3EBDD]/60 uppercase">
                ARCHIVE RECORD: {book.title} — {plan.missionTagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {phase === "ready" && (
                <button
                  type="button"
                  onClick={() => {
                    clearPersistedTemporalSession();
                    onExploreAnother(book.id);
                  }}
                  className="rounded-sm border border-[#D58A38]/35 bg-[#15120E]/80 px-3.5 py-2 font-mono text-[11px] tracking-[0.18em] text-[#F3EBDD]/80 uppercase transition-colors hover:border-[#E8B45C] hover:text-[#E8B45C]"
                >
                  ← CHANGE ACTIVITY
                </button>
              )}
              {(phase === "running" || phase === "paused") && (
                <button
                  type="button"
                  onClick={() => setShowEndConfirm(true)}
                  className="rounded-sm border border-[#D58A38]/40 bg-[#1B140E]/90 px-4 py-2 font-mono text-[11px] tracking-[0.18em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:bg-[#302216]"
                >
                  END SESSION
                </button>
              )}
            </div>
          </header>

          {/* Main 2-Column Mission Control Grid */}
          <div className="mt-7 grid flex-1 grid-cols-1 gap-7 lg:grid-cols-12">
            {/* LEFT COLUMN: Temporal Clock + Primary Timer Controls + Progress Telemetry */}
            <section className="flex flex-col gap-6 lg:col-span-5">
              <div className="flex flex-col items-center rounded-sm border border-[#D58A38]/35 bg-[#120E0A]/90 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.75)] backdrop-blur-md">
                <TemporalClockDisplay
                  remainingFormatted={remainingFormatted}
                  progressRatio={progressRatio}
                  phase={phase}
                  activeStage={activeStage}
                  reducedMotion={reducedMotion}
                />

                {/* Primary Session Controls */}
                <div className="mt-6 flex w-full flex-col gap-3">
                  {phase === "ready" && (
                    <button
                      type="button"
                      onClick={handleStartExtraHour}
                      className="group flex w-full items-center justify-center gap-3 rounded-sm bg-[#B7F536] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-[#090A08] uppercase shadow-[0_0_24px_rgba(183,245,54,0.32)] transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_0_32px_rgba(183,245,54,0.5)] sm:text-sm"
                    >
                      <span>START MY EXTRA HOUR</span>
                      <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                        →
                      </span>
                    </button>
                  )}

                  {phase === "running" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handlePauseSession}
                        className="rounded-sm border border-[#E8B45C]/55 bg-[#302216]/80 px-4 py-3 font-mono text-xs font-semibold tracking-[0.18em] text-[#E8B45C] uppercase transition-all hover:border-[#E8B45C] hover:bg-[#302216]"
                      >
                        PAUSE SESSION
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEndConfirm(true)}
                        className="rounded-sm border border-[#D58A38]/30 bg-[#090A08]/85 px-4 py-3 font-mono text-xs font-semibold tracking-[0.18em] text-[#F3EBDD]/80 uppercase transition-all hover:border-[#E8B45C] hover:text-[#F3EBDD]"
                      >
                        END SESSION
                      </button>
                    </div>
                  )}

                  {phase === "paused" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleResumeSession}
                        className="rounded-sm bg-[#B7F536] px-4 py-3 font-mono text-xs font-bold tracking-[0.18em] text-[#090A08] uppercase shadow-[0_0_20px_rgba(183,245,54,0.28)] transition-all hover:shadow-[0_0_28px_rgba(183,245,54,0.45)]"
                      >
                        RESUME SESSION
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEndConfirm(true)}
                        className="rounded-sm border border-[#D58A38]/35 bg-[#090A08]/85 px-4 py-3 font-mono text-xs font-semibold tracking-[0.18em] text-[#F3EBDD]/80 uppercase transition-all hover:border-[#E8B45C] hover:text-[#F3EBDD]"
                      >
                        END SESSION
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* TEMPORAL SESSION PROGRESS */}
              <div className="rounded-sm border border-[#D58A38]/30 bg-[#120E0A]/88 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-[#D58A38]/20 pb-3">
                  <h2 className="font-mono text-xs font-semibold tracking-[0.22em] text-[#E8B45C] uppercase">
                    TEMPORAL SESSION PROGRESS
                  </h2>
                  <span className="font-mono text-xs font-semibold text-[#B7F536]">
                    PROGRESS: {progressPercent}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#302216]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D58A38] via-[#E8B45C] to-[#B7F536] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="rounded-sm border border-[#D58A38]/20 bg-[#090A08]/75 p-3">
                    <span className="block text-[10px] tracking-[0.18em] text-[#F3EBDD]/55 uppercase">
                      TOTAL DURATION
                    </span>
                    <span className="mt-1 block font-semibold text-[#F3EBDD]">
                      60 MINUTES
                    </span>
                  </div>
                  <div className="rounded-sm border border-[#D58A38]/20 bg-[#090A08]/75 p-3">
                    <span className="block text-[10px] tracking-[0.18em] text-[#F3EBDD]/55 uppercase">
                      STAGES LOGGED
                    </span>
                    <span className="mt-1 block font-semibold text-[#B7F536]">
                      {completedStages.length} / {plan.stages.length} COMPLETED
                    </span>
                  </div>
                  <div className="rounded-sm border border-[#D58A38]/20 bg-[#090A08]/75 p-3">
                    <span className="block text-[10px] tracking-[0.18em] text-[#F3EBDD]/55 uppercase">
                      ELAPSED
                    </span>
                    <span className="mt-1 block font-semibold tabular-nums text-[#E8B45C]">
                      {elapsedFormatted}
                    </span>
                  </div>
                  <div className="rounded-sm border border-[#D58A38]/20 bg-[#090A08]/75 p-3">
                    <span className="block text-[10px] tracking-[0.18em] text-[#F3EBDD]/55 uppercase">
                      REMAINING
                    </span>
                    <span className="mt-1 block font-semibold tabular-nums text-[#F3EBDD]">
                      {remainingFormatted}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN: Personalized 4-Stage Activity Plan */}
            <section className="flex flex-col rounded-sm border border-[#D58A38]/35 bg-[#120E0A]/90 p-5 shadow-[0_20px_70px_rgba(0,0,0,0.75)] backdrop-blur-md sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D58A38]/20 pb-4">
                <div>
                  <span className="font-mono text-[11px] tracking-[0.24em] text-[#E8B45C] uppercase">
                    DIRECTIVE PROTOCOL // 4 STAGES
                  </span>
                  <h2 className="mt-1 font-mono text-lg font-bold tracking-[0.08em] text-[#F3EBDD] uppercase">
                    YOUR TEMPORAL OBJECTIVES
                  </h2>
                </div>
                <span className="font-mono text-[11px] tracking-[0.16em] text-[#F3EBDD]/60 uppercase">
                  MARK OBJECTIVES AS COMPLETED AT YOUR PACE
                </span>
              </div>

              <div className="mt-5 flex flex-1 flex-col gap-3.5">
                {plan.stages.map((stage, idx) => {
                  const isActiveStage = idx === activeStageIndex;
                  const isCompletedStage = completedStages.includes(stage.stageNumber);

                  return (
                    <div
                      key={stage.stageNumber}
                      className={`rounded-sm border p-4 transition-all duration-300 sm:p-5 ${
                        isCompletedStage
                          ? "border-[#B7F536]/45 bg-[#0D1209]/85"
                          : isActiveStage
                            ? "border-[#E8B45C]/70 bg-[#241A10]/90 shadow-[0_0_24px_rgba(213,138,56,0.14)]"
                            : "border-[#D58A38]/22 bg-[#090A08]/75"
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`font-mono text-xs font-bold tracking-[0.2em] uppercase ${
                                isCompletedStage
                                  ? "text-[#B7F536]"
                                  : isActiveStage
                                    ? "text-[#E8B45C]"
                                    : "text-[#D58A38]/80"
                              }`}
                            >
                              STAGE {stage.stageNumber}
                            </span>

                            <span className="rounded-sm border border-[#D58A38]/25 bg-[#090A08]/80 px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-[#F3EBDD]/75 uppercase">
                              {stage.durationLabel}
                            </span>

                            {isActiveStage && !isCompletedStage && (
                              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8B45C]/45 bg-[#302216]/90 px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] text-[#E8B45C] uppercase">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536]" />
                                {phase === "running"
                                  ? "ACTIVE WINDOW"
                                  : "CURRENT STAGE"}
                              </span>
                            )}

                            {isCompletedStage && (
                              <span className="rounded-sm border border-[#B7F536]/40 bg-[#15200B] px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] text-[#B7F536] uppercase">
                                VERIFIED
                              </span>
                            )}
                          </div>

                          <h3 className="mt-2 font-mono text-sm font-semibold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-base">
                            {stage.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#F3EBDD]/78">
                            {stage.instruction}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleStageComplete(stage.stageNumber)}
                          aria-pressed={isCompletedStage}
                          className={`shrink-0 rounded-sm border px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase transition-all ${
                            isCompletedStage
                              ? "border-[#B7F536] bg-[#B7F536] text-[#090A08]"
                              : "border-[#D58A38]/40 bg-[#15110C] text-[#F3EBDD]/85 hover:border-[#B7F536] hover:text-[#B7F536]"
                          }`}
                        >
                          {isCompletedStage ? "✓ COMPLETED" : "MARK COMPLETE"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ============================================================
          PHASE 4: MISSION COMPLETION SCREEN
         ============================================================ */}
      {phase === "completed" && (
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-5 py-10 sm:px-8">
          <div className="rounded-sm border border-[#B7F536]/45 bg-[#110F0B]/95 p-6 shadow-[0_28px_100px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D58A38]/25 pb-4">
              <div className="flex items-center gap-2.5 font-mono text-xs tracking-[0.26em] text-[#E8B45C] uppercase">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B7F536] shadow-[0_0_12px_#B7F536]" />
                TVA // TEMPORAL OPERATIONS
              </div>
              <span className="inline-flex items-center gap-2 rounded-sm border border-[#B7F536]/45 bg-[#16210B] px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B7F536] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#B7F536]" />
                VERIFIED COMPLETE
              </span>
            </div>

            <div className="mt-7">
              <p className="font-mono text-xs tracking-[0.24em] text-[#B7F536] uppercase">
                TEMPORAL SESSION COMPLETED
              </p>
              <h1 className="mt-2 font-mono text-2xl font-bold tracking-[0.06em] text-[#F3EBDD] uppercase sm:text-4xl">
                YOUR EXTRA HOUR HAS BEEN WELL SPENT.
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#F3EBDD]/82">
                &ldquo;One hour. Countless possibilities. You made this moment matter.&rdquo;
              </p>
            </div>

            {/* Session Summary Record */}
            <div className="mt-7 grid grid-cols-1 gap-4 rounded-sm border border-[#D58A38]/30 bg-[#090A08]/80 p-5 sm:grid-cols-2">
              <div>
                <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                  SELECTED ACTIVITY
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#F3EBDD] uppercase">
                  {book.activity}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                  SELECTED BOOK
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#E8B45C] uppercase">
                  {book.title}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                  TOTAL TIME SPENT
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#F3EBDD] uppercase">
                  60 MINUTES
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                  COMPLETED STAGES
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#B7F536] uppercase">
                  {completedStages.length} / {plan.stages.length} OBJECTIVES
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="block font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/50 uppercase">
                  TEMPORAL STATUS
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#B7F536] uppercase">
                  COMPLETED
                </span>
              </div>
            </div>

            <p className="mt-6 font-mono text-xs tracking-[0.26em] text-[#E8B45C] uppercase">
              YOUR TIME. YOUR CHOICE. YOUR NEXT CHAPTER.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleExploreAnotherAfterComplete}
                className="group inline-flex items-center justify-center gap-3 rounded-sm bg-[#B7F536] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-[#090A08] uppercase shadow-[0_0_24px_rgba(183,245,54,0.32)] transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_0_32px_rgba(183,245,54,0.5)]"
              >
                <span>EXPLORE ANOTHER POSSIBILITY</span>
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </button>

              <button
                type="button"
                onClick={handleReturnHomeAfterComplete}
                className="group inline-flex items-center justify-center gap-3 rounded-sm border border-[#D58A38]/45 bg-[#1A130D] px-6 py-3.5 font-mono text-xs font-semibold tracking-[0.2em] text-[#F3EBDD] uppercase transition-all hover:border-[#E8B45C] hover:text-[#E8B45C]"
              >
                <span>RETURN TO TVA</span>
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          CONFIRMATION MODAL: END SESSION EARLY
         ============================================================ */}
      {showEndConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="end-session-title"
          aria-describedby="end-session-desc"
        >
          <div className="w-full max-w-md rounded-sm border border-[#D58A38]/50 bg-[#120E0A] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
            <p className="font-mono text-[11px] tracking-[0.24em] text-[#E8B45C] uppercase">
              TVA // TEMPORAL SAFETY CHECK
            </p>
            <h2
              id="end-session-title"
              className="mt-2 font-mono text-lg font-bold tracking-[0.06em] text-[#F3EBDD] uppercase"
            >
              CLOSE THIS TEMPORAL SESSION EARLY?
            </h2>
            <p
              id="end-session-desc"
              className="mt-3 text-sm leading-relaxed text-[#F3EBDD]/78"
            >
              Ending this session now will close your active 60-minute timer and reset your
              current progress for{" "}
              <span className="font-semibold text-[#E8B45C]">{book.activity}</span>.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="rounded-sm bg-[#B7F536] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.18em] text-[#090A08] uppercase transition-opacity hover:opacity-90"
              >
                CONTINUE SESSION
              </button>
              <button
                type="button"
                onClick={handleConfirmEndSession}
                className="rounded-sm border border-[#D58A38]/45 bg-[#1B140E] px-4 py-2.5 font-mono text-xs font-semibold tracking-[0.18em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:bg-[#302216]"
              >
                END SESSION EARLY
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
