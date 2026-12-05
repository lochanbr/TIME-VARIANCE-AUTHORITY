"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LOOM_TIMELINES,
  type UnwrittenTimelineItem,
} from "../../data/timelines";
import {
  LoomScene,
  type HoveredFrameTelemetry,
  type LoomViewState,
} from "./loom/LoomScene";
import { DialRail } from "./overlays/DialRail";
import { FallbackGrid } from "./overlays/FallbackGrid";
import { FoldOverlay } from "./overlays/FoldOverlay";
import { TimelineDossier } from "./overlays/TimelineDossier";

export default function UnwrittenTimeline() {
  const router = useRouter();

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<LoomScene | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const lastHoveredIdRef = useRef<string | null>(null);
  const foldTimerRef = useRef<number | null>(null);
  const introMaskTimersRef = useRef<number[]>([]);

  const [viewState, setViewState] = useState<LoomViewState>("BOOT");
  const [introBeat, setIntroBeat] = useState<
    "pinpoint" | "hairline" | "title" | "complete"
  >("pinpoint");
  const [isReturningVisit, setIsReturningVisit] = useState(false);
  const [hoveredMeta, setHoveredMeta] = useState<{
    id: string;
    code: string;
    title: string;
    activity: string;
    tint: string;
  } | null>(null);
  const [summonedItem, setSummonedItem] =
    useState<UnwrittenTimelineItem | null>(null);
  const [focusedItem, setFocusedItem] = useState<UnwrittenTimelineItem | null>(
    null,
  );
  const [dossierReady, setDossierReady] = useState(false);
  const [focusOrigin, setFocusOrigin] = useState<{ x: number; y: number }>({
    x: 34,
    y: 50,
  });
  const [foldingItem, setFoldingItem] = useState<UnwrittenTimelineItem | null>(
    null,
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const clearIntroTimers = useCallback(() => {
    for (const id of introMaskTimersRef.current) {
      window.clearTimeout(id);
    }
    introMaskTimersRef.current = [];
  }, []);

  // Mount imperative LoomScene & synchronize media queries + lifecycle callbacks
  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqPointer = window.matchMedia("(pointer: coarse)");
    const isReduced = mqMotion.matches;
    const isCoarse = mqPointer.matches;

    let returning = false;
    try {
      returning = window.sessionStorage.getItem("tva-ut-seen") === "1";
      window.sessionStorage.setItem("tva-ut-seen", "1");
    } catch {
      // Ignore storage access errors
    }

    const host = canvasHostRef.current;
    if (!host) return;

    const loom = new LoomScene();
    sceneRef.current = loom;
    loom.setReducedMotion(isReduced);

    loom.onContextLost(() => {
      setWebglFallback(true);
      setLiveAnnouncement(
        "WebGL context lost. Switched to interactive archive grid.",
      );
    });

    loom.onHover((telemetry: HoveredFrameTelemetry | null) => {
      const reticleEl = reticleRef.current;
      if (!telemetry) {
        if (reticleEl) {
          reticleEl.style.opacity = "0";
        }
        if (lastHoveredIdRef.current !== null) {
          lastHoveredIdRef.current = null;
          setHoveredMeta(null);
        }
        return;
      }

      if (reticleEl) {
        reticleEl.style.opacity = "1";
        reticleEl.style.transform = `translate3d(${telemetry.screenX.toFixed(1)}px, ${telemetry.screenY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        reticleEl.style.width = `${Math.round(telemetry.widthPx)}px`;
        reticleEl.style.height = `${Math.round(telemetry.heightPx)}px`;
      }

      if (lastHoveredIdRef.current !== telemetry.id) {
        lastHoveredIdRef.current = telemetry.id;
        setHoveredMeta({
          id: telemetry.id,
          code: telemetry.code,
          title: telemetry.title,
          activity: telemetry.activity,
          tint: telemetry.tint,
        });
      }
    });

    loom.onStateChange((nextState: LoomViewState) => {
      setViewState(nextState);
      if (nextState === "EXPLORE" || nextState === "OVERVIEW") {
        setDossierReady(false);
        setFocusedItem(null);
      }
    });

    loom.onSelect((item: UnwrittenTimelineItem) => {
      setSummonedItem(null);
      setDossierReady(false);
      setFocusedItem(item);
      setLiveAnnouncement(`Thread ${item.code} ${item.title} threading into focus.`);
      loom.select(item.id);
    });

    loom.onFocusReady((item: UnwrittenTimelineItem, centerPct) => {
      setFocusedItem(item);
      setFocusOrigin(centerPct);
      setDossierReady(true);
      setLiveAnnouncement(
        `Branch ${item.code} ${item.title} open. ${item.activity}.`,
      );
      router.prefetch("/");
    });

    loom.onBackgroundClick(() => {
      setDossierReady(false);
      setFocusedItem(null);
      setSummonedItem(null);
      loom.release();
      setLiveAnnouncement("Returned to corridor view.");
    });

    const ok = loom.init(host);
    if (!ok) {
      Promise.resolve().then(() => {
        setReducedMotion(isReduced);
        setIsCoarsePointer(isCoarse);
        setIsReturningVisit(returning);
        setIntroBeat("complete");
        setWebglFallback(true);
        setViewState("OVERVIEW");
      });
      return () => {
        loom.dispose();
        sceneRef.current = null;
      };
    }

    const initialTarget: LoomViewState = isReduced ? "OVERVIEW" : "INTRO";
    loom.setState(initialTarget, returning);

    const tSync = window.setTimeout(() => {
      setReducedMotion(isReduced);
      setIsCoarsePointer(isCoarse);
      setIsReturningVisit(returning);
      setViewState(initialTarget);
      if (isReduced) {
        setIntroBeat("complete");
      }
    }, 0);

    if (!isReduced) {
      const scale = returning ? 0.36 : 1;
      const tHairline = window.setTimeout(
        () => setIntroBeat("hairline"),
        Math.round(150 * scale),
      );
      const tTitle = window.setTimeout(
        () => setIntroBeat("title"),
        Math.round(2200 * scale),
      );
      const tComplete = window.setTimeout(() => {
        setIntroBeat("complete");
        setViewState((cur) => (cur === "INTRO" ? "OVERVIEW" : cur));
      }, Math.round(3850 * scale));
      introMaskTimersRef.current = [tHairline, tTitle, tComplete];
    }

    const onMotionChange = () => {
      const next = mqMotion.matches;
      setReducedMotion(next);
      loom.setReducedMotion(next);
    };
    const onPointerChange = () => {
      setIsCoarsePointer(mqPointer.matches);
    };
    mqMotion.addEventListener("change", onMotionChange);
    mqPointer.addEventListener("change", onPointerChange);

    return () => {
      window.clearTimeout(tSync);
      clearIntroTimers();
      if (foldTimerRef.current !== null) {
        window.clearTimeout(foldTimerRef.current);
      }
      mqMotion.removeEventListener("change", onMotionChange);
      mqPointer.removeEventListener("change", onPointerChange);
      loom.dispose();
      sceneRef.current = null;
    };
  }, [clearIntroTimers, router]);

  const handleSkipIntro = useCallback(() => {
    clearIntroTimers();
    setIntroBeat("complete");
    sceneRef.current?.skipIntro();
    setViewState("OVERVIEW");
    setLiveAnnouncement("Intro skipped. Temporal Loom corridor ready.");
  }, [clearIntroTimers]);

  const handleReleaseFocus = useCallback(() => {
    if (webglFallback) {
      setDossierReady(false);
      setFocusedItem(null);
      return;
    }
    setDossierReady(false);
    setFocusedItem(null);
    setSummonedItem(null);
    sceneRef.current?.release();
    setLiveAnnouncement("Thread released. Returned to corridor exploration.");
  }, [webglFallback]);

  // Global keyboard shortcuts: Intro skip (Esc/Space/Enter) & Focus release (Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (foldingItem) return;
      if (viewState === "INTRO") {
        if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
          e.preventDefault();
          handleSkipIntro();
        }
        return;
      }
      if (
        (viewState === "FOCUS" || viewState === "THREADING" || dossierReady) &&
        e.key === "Escape"
      ) {
        e.preventDefault();
        handleReleaseFocus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewState, dossierReady, foldingItem, handleSkipIntro, handleReleaseFocus]);

  const handleEnterExplore = useCallback(() => {
    setSummonedItem(null);
    sceneRef.current?.setState("EXPLORE");
    setViewState("EXPLORE");
    setLiveAnnouncement(
      "Corridor navigation active. Scroll to travel, hover to slow time, select to open a thread.",
    );
  }, []);

  const handleBackToTva = useCallback(() => {
    try {
      window.sessionStorage.setItem("tva_return_to_homepage", "1");
    } catch {
      // Ignore storage access errors
    }
    router.push("/?stage=homepage");
  }, [router]);

  const handleExploreIndexDirect = useCallback(() => {
    try {
      window.sessionStorage.setItem("tva_return_to_homepage", "1");
    } catch {
      // Ignore storage access errors
    }
    router.push("/?stage=homepage&open=index");
  }, [router]);

  const handleOpenInIndex = useCallback(
    (item: UnwrittenTimelineItem) => {
      if (foldingItem) return;

      const center = sceneRef.current?.getFocusedCenterPercent() ?? {
        x: 50,
        y: 50,
      };
      setFocusOrigin(center);
      setFoldingItem(item);
      setViewState("FOLDING");
      sceneRef.current?.setState("FOLDING");
      setLiveAnnouncement(`Opening ${item.activity} in The Index.`);

      try {
        window.sessionStorage.setItem("tva_return_to_homepage", "1");
        window.sessionStorage.setItem("tva:select-book", item.indexKey);
      } catch {
        // Ignore storage access errors
      }

      const foldDelay = reducedMotion ? 200 : 800;
      foldTimerRef.current = window.setTimeout(() => {
        setViewState("NAVIGATING");
        router.push(`/?stage=homepage&open=index&book=${item.indexKey}`);
      }, foldDelay);
    },
    [foldingItem, reducedMotion, router],
  );

  const handleSelectThread = useCallback(
    (item: UnwrittenTimelineItem) => {
      if (webglFallback) {
        setFocusedItem(item);
        setDossierReady(true);
        setLiveAnnouncement(`Branch ${item.code} ${item.title} open.`);
        return;
      }
      setSummonedItem(null);
      setDossierReady(false);
      setFocusedItem(item);
      setLiveAnnouncement(`Thread ${item.code} ${item.title} selected.`);
      sceneRef.current?.select(item.id);
    },
    [webglFallback],
  );

  const handleDialSummon = useCallback(
    (item: UnwrittenTimelineItem) => {
      if (webglFallback) {
        handleSelectThread(item);
        return;
      }
      if (viewState === "FOCUS" || viewState === "THREADING") {
        handleSelectThread(item);
        return;
      }
      if (summonedItem?.id === item.id) {
        handleSelectThread(item);
        return;
      }
      setSummonedItem(item);
      sceneRef.current?.summon(item.id);
      setLiveAnnouncement(
        `Summoned ${item.code} ${item.title} to front of corridor.`,
      );
    },
    [webglFallback, viewState, summonedItem, handleSelectThread],
  );

  const handlePrevThread = useCallback(() => {
    if (!focusedItem) return;
    const idx = LOOM_TIMELINES.findIndex((t) => t.id === focusedItem.id);
    const prev =
      LOOM_TIMELINES[(idx - 1 + LOOM_TIMELINES.length) % LOOM_TIMELINES.length];
    handleSelectThread(prev);
  }, [focusedItem, handleSelectThread]);

  const handleNextThread = useCallback(() => {
    if (!focusedItem) return;
    const idx = LOOM_TIMELINES.findIndex((t) => t.id === focusedItem.id);
    const next = LOOM_TIMELINES[(idx + 1) % LOOM_TIMELINES.length];
    handleSelectThread(next);
  }, [focusedItem, handleSelectThread]);

  const isIntro = viewState === "INTRO";
  const isExplore = viewState === "EXPLORE";
  const isFocusPhase =
    viewState === "THREADING" ||
    viewState === "FOCUS" ||
    viewState === "RELEASING" ||
    dossierReady;
  const showHeroText = introBeat === "title" || introBeat === "complete" || !isIntro;
  const showCta =
    (introBeat === "complete" || !isIntro) &&
    viewState !== "FOCUS" &&
    viewState !== "THREADING" &&
    viewState !== "FOLDING" &&
    viewState !== "NAVIGATING";

  const statusPillText =
    focusedItem && (viewState === "FOCUS" || dossierReady)
      ? `BRANCH ${focusedItem.code} // OPEN`
      : "THE UNWRITTEN TIMELINE // 12 BRANCHES LIVE";

  const showDialRail =
    !foldingItem &&
    (webglFallback ||
      viewState === "OVERVIEW" ||
      viewState === "EXPLORE" ||
      viewState === "THREADING" ||
      viewState === "FOCUS");

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#050403] text-[#F2E6CF] select-none">
      {/* Screen-reader status announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Accessible 12-item keyboard list so all branches remain keyboard operable */}
      <nav aria-label="Accessible Timeline Branches List" className="sr-only">
        <ul>
          {LOOM_TIMELINES.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => handleSelectThread(item)}>
                {item.code} {item.title}: {item.activity}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* 3D TEMPORAL LOOM CANVAS MOUNT */}
      {!webglFallback && (
        <div
          ref={canvasHostRef}
          className="absolute inset-0 z-0 h-full w-full"
          aria-hidden="true"
        />
      )}

      {/* FALLBACK GRID IF WEBGL UNAVAILABLE OR CONTEXT LOST */}
      {webglFallback && (
        <FallbackGrid
          items={LOOM_TIMELINES}
          selectedId={focusedItem?.id ?? null}
          onSelect={handleSelectThread}
        />
      )}

      {/* ====================================================================
          PHASE 5 INTRO PINPOINT & 22vw AMBER HAIRLINE (0.15s - 0.55s)
         ==================================================================== */}
      {isIntro && !reducedMotion && introBeat !== "complete" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
        >
          <div className="relative flex items-center justify-center">
            <span
              className={`h-1.5 w-1.5 rounded-full bg-[#B7F536] shadow-[0_0_16px_#B7F536] transition-opacity duration-500 ${
                introBeat === "title" ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className="absolute h-px bg-gradient-to-r from-transparent via-[#FFB52E] to-transparent transition-all duration-500 ease-out"
              style={{
                width:
                  introBeat === "hairline"
                    ? "22vw"
                    : introBeat === "title"
                      ? "30vw"
                      : "0vw",
                opacity: introBeat === "hairline" ? 0.9 : 0,
              }}
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          LIVE HOVER RETICLE & READOUT CARD (Updated via refs — zero frame renders)
         ==================================================================== */}
      {!webglFallback && (
        <div
          ref={reticleRef}
          className="pointer-events-none fixed left-0 top-0 z-20 opacity-0 transition-opacity duration-150"
          aria-hidden="true"
        >
          <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#B7F536]" />
          <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#B7F536]" />
          <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#B7F536]" />
          <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#B7F536]" />

          {hoveredMeta && !isFocusPhase && (
            <div className="absolute left-1/2 -bottom-20 w-max max-w-[270px] -translate-x-1/2 rounded border border-[#C48A3E]/55 bg-[#050403]/90 px-3 py-2 text-center backdrop-blur-md">
              <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#B7F536] uppercase">
                {hoveredMeta.code} {"//"} {hoveredMeta.title}
              </div>
              <div className="mt-0.5 text-xs text-[#F2E6CF]">
                {hoveredMeta.activity}
              </div>
              <div className="mt-1 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#F5C45E] uppercase">
                OPEN THREAD ↵
              </div>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          RIGHT-EDGE / BOTTOM-MOBILE 12-TICK DIAL RAIL
         ==================================================================== */}
      <DialRail
        items={LOOM_TIMELINES}
        visible={showDialRail}
        activeId={
          focusedItem?.id ?? summonedItem?.id ?? hoveredMeta?.id ?? null
        }
        onHoverItem={(id) => sceneRef.current?.setRailHover(id)}
        onSummon={handleDialSummon}
      />

      {/* ====================================================================
          THREAD DOSSIER PANEL (FOCUS STATE)
         ==================================================================== */}
      {focusedItem && (
        <TimelineDossier
          item={focusedItem}
          visible={dossierReady && !foldingItem}
          reducedMotion={reducedMotion}
          onOpenIndex={handleOpenInIndex}
          onPrev={handlePrevThread}
          onNext={handleNextThread}
          onRelease={handleReleaseFocus}
        />
      )}

      {/* ====================================================================
          HUD CHROME (Back Button, State-Aware Status Pill & Staggered Mask Rise)
         ==================================================================== */}
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-6">
        {/* TOP ROW: ← BACK TO TVA + STATUS PILL */}
        <header
          className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 transition-opacity duration-300"
          style={{
            opacity: viewState === "BOOT" ? 0 : 1,
          }}
        >
          <button
            type="button"
            onClick={handleBackToTva}
            className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[5px] border border-[#C48A3E]/50 bg-[#0E0C09]/85 px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase backdrop-blur-md transition-colors hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            <span>BACK TO TVA</span>
          </button>

          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C48A3E]/35 bg-[#0E0C09]/82 px-3.5 py-1.5 backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase">
              {statusPillText}
            </span>
          </div>
        </header>

        {/* UPPER-CENTER TITLE & SUBTITLE (Staggered masked rise; suppressed during FOCUS) */}
        <div
          className={`mx-auto max-w-3xl text-center transition-all duration-700 ${
            isFocusPhase
              ? "pointer-events-none -translate-y-6 opacity-0"
              : isExplore
                ? "-translate-y-4 scale-75 opacity-85"
                : "translate-y-0 scale-100 opacity-100"
          }`}
          style={{ marginTop: "0.5vh" }}
        >
          <div className="overflow-hidden">
            <p
              className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-xs"
              style={{
                transform: showHeroText ? "translateY(0%)" : "translateY(115%)",
                opacity: showHeroText ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : `transform ${isReturningVisit ? 500 : 1000}ms cubic-bezier(0.2, 0.7, 0.2, 1) 0ms, opacity 600ms ease 0ms`,
              }}
            >
              TVA // POSSIBILITY VISUALIZATION DEPARTMENT
            </p>
          </div>
          <div className="overflow-hidden">
            <h1
              className="mt-1.5 font-display text-[clamp(1.85rem,4.4vw,4.1rem)] leading-tight font-bold tracking-[0.02em] text-[#F2E6CF] uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]"
              style={{
                transform: showHeroText ? "translateY(0%)" : "translateY(115%)",
                opacity: showHeroText ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : `transform ${isReturningVisit ? 500 : 1000}ms cubic-bezier(0.2, 0.7, 0.2, 1) 70ms, opacity 600ms ease 70ms`,
              }}
            >
              THE UNWRITTEN TIMELINE
            </h1>
          </div>
          {!isExplore && (
            <div className="overflow-hidden [@media(max-height:500px)]:hidden">
              <p
                className="mt-2 hidden text-sm text-[#F2E6CF]/85 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:block"
                style={{
                  transform: showHeroText
                    ? "translateY(0%)"
                    : "translateY(115%)",
                  opacity: showHeroText ? 1 : 0,
                  transition: reducedMotion
                    ? "none"
                    : `transform ${isReturningVisit ? 500 : 1000}ms cubic-bezier(0.2, 0.7, 0.2, 1) 140ms, opacity 600ms ease 140ms`,
                }}
              >
                Every moment holds a possibility. Every possibility creates a
                different timeline.
              </p>
            </div>
          )}
        </div>

        {/* BOTTOM STAGE AREA */}
        <footer className="relative flex flex-col items-center justify-end gap-3 pb-10 sm:pb-2">
          {/* Touch / Summoned Action Pill (when a tick was tapped or summoned in Explore) */}
          {summonedItem &&
            !isFocusPhase &&
            (isCoarsePointer || isExplore) && (
              <div className="pointer-events-auto mb-1 flex items-center gap-3 rounded-lg border border-[#B7F536]/60 bg-[#050403]/92 px-4 py-2 backdrop-blur-md">
                <div className="text-left">
                  <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#B7F536] uppercase">
                    {summonedItem.code} {"//"} {summonedItem.title}
                  </div>
                  <div className="text-xs text-[#F2E6CF]">
                    {summonedItem.activity}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectThread(summonedItem)}
                  className="min-h-[44px] cursor-pointer rounded bg-[#B7F536] px-3.5 py-2 font-mono text-[11px] font-bold tracking-[0.12em] text-[#131F00] uppercase hover:bg-[#C6FA58]"
                >
                  OPEN THREAD →
                </button>
              </div>
            )}

          <div
            className={`flex w-full items-end justify-between gap-4 transition-opacity duration-500 ${
              isFocusPhase ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
          >
            {/* Bottom-left relocated secondary statement */}
            <aside className="hidden max-w-[320px] text-left lg:block [@media(max-height:500px)]:hidden">
              <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase">
                YOUR TIME. YOUR POSSIBILITIES.
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#F2E6CF]/75">
                One extra hour. Countless possibilities. Discover what you could
                make of yours.
              </p>
            </aside>

            {/* Primary CTA in OVERVIEW / Navigation Prompt in EXPLORE */}
            <div
              className="mx-auto flex flex-col items-center gap-2 text-center transition-opacity duration-500"
              style={{
                opacity: showCta ? 1 : 0,
              }}
            >
              {!isExplore ? (
                <button
                  type="button"
                  onClick={handleEnterExplore}
                  disabled={!showCta}
                  className="pointer-events-auto group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#D9FF84]/75 bg-[#B7F536] px-6 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase shadow-[0_0_24px_rgba(183,245,54,0.34)] transition-all duration-300 hover:scale-[1.03] hover:bg-[#C6FA58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                >
                  <span>EXPLORE YOUR POSSIBILITIES</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <p className="rounded border border-[#8A5A2B]/40 bg-[#050403]/80 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-[#F5C45E] uppercase backdrop-blur-md [@media(max-height:500px)]:hidden">
                    SCROLL TO TRAVEL · HOVER TO SLOW TIME · SELECT TO OPEN A
                    THREAD
                  </p>
                  <button
                    type="button"
                    onClick={handleExploreIndexDirect}
                    className="pointer-events-auto min-h-[44px] cursor-pointer px-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#B7F536] uppercase underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                  >
                    PROCEED TO THE INDEX →
                  </button>
                </div>
              )}
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#C48A3E] uppercase [@media(max-height:500px)]:hidden">
                SCROLL OR DRAG CORRIDOR TO TRAVERSE
              </span>
            </div>

            {/* Bottom-right Skip Intro (visible during INTRO sequence) */}
            <div className="min-w-[120px] text-right">
              {isIntro && !reducedMotion && (
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  className="pointer-events-auto inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded border border-[#C48A3E]/50 bg-[#0E0C09]/85 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F2E6CF] uppercase backdrop-blur-md transition-colors hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                >
                  <span>SKIP INTRO ▸</span>
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* ====================================================================
          FOLD TRANSITION IRIS INTO THE INDEX
         ==================================================================== */}
      {foldingItem && (
        <FoldOverlay
          key={foldingItem.id}
          item={foldingItem}
          originXPercent={focusOrigin.x}
          originYPercent={focusOrigin.y}
          reducedMotion={reducedMotion}
        />
      )}
    </div>
  );
}
