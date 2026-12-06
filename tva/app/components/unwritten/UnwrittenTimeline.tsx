"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LOOM_TIMELINES,
  type UnwrittenTimelineItem,
} from "../../data/timelines";
import { useSafeNavigation } from "../navigation/useSafeNavigation";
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
  const { navigate, prefetch, isTransitioning } = useSafeNavigation();

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<LoomScene | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const lastHoveredIdRef = useRef<string | null>(null);
  const introMaskTimersRef = useRef<number[]>([]);

  const [sceneReady, setSceneReady] = useState(false);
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
  const [foldingToIndex, setFoldingToIndex] = useState(false);
  const [foldOrigin, setFoldOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 88,
  });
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
    prefetch("/the-index");
    prefetch("/?stage=homepage");

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqPointer = window.matchMedia("(pointer: coarse)");
    const isReduced = mqMotion.matches;
    const isCoarse = mqPointer.matches;

    let returning = false;
    try {
      window.sessionStorage.setItem("tva_intro_done", "1");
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
      setSceneReady(true);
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
      setLiveAnnouncement(`Branch ${item.code} ${item.title} opening.`);
      loom.select(item.id);
    });

    loom.onFocusReady((item: UnwrittenTimelineItem) => {
      setFocusedItem(item);
      setDossierReady(true);
      setLiveAnnouncement(
        `Branch ${item.code} ${item.title}: ${item.activity}`,
      );
    });

    loom.onBackgroundClick(() => {
      setDossierReady(false);
      setFocusedItem(null);
      setSummonedItem(null);
      loom.release();
      setLiveAnnouncement("Returned to corridor view.");
    });

    const initialTarget: LoomViewState = isReduced ? "OVERVIEW" : "INTRO";
    loom.setState(initialTarget, returning);

    let settled = false;
    const safetyTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      console.warn(
        "[UnwrittenTimeline] WebGL initialization timed out; switching to interactive fallback grid.",
      );
      setWebglFallback(true);
      setSceneReady(true);
      setIntroBeat("complete");
      setViewState("OVERVIEW");
    }, 2400);

    loom.onReady(() => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      setSceneReady(true);
      setReducedMotion(isReduced);
      setIsCoarsePointer(isCoarse);
      setIsReturningVisit(returning);
      setViewState(initialTarget);

      if (isReduced) {
        setIntroBeat("complete");
        return;
      }

      const scale = returning ? 0.45 : 1;
      const tHairline = window.setTimeout(
        () => setIntroBeat("hairline"),
        Math.round(80 * scale),
      );
      const tTitle = window.setTimeout(
        () => setIntroBeat("title"),
        Math.round(450 * scale),
      );
      const tComplete = window.setTimeout(() => {
        setIntroBeat("complete");
        setViewState((cur) => (cur === "INTRO" ? "OVERVIEW" : cur));
      }, Math.round(2350 * scale));
      introMaskTimersRef.current = [tHairline, tTitle, tComplete];
    });

    const ok = loom.init(host);
    if (!ok) {
      settled = true;
      window.clearTimeout(safetyTimer);
      Promise.resolve().then(() => {
        setReducedMotion(isReduced);
        setIsCoarsePointer(isCoarse);
        setIsReturningVisit(returning);
        setIntroBeat("complete");
        setWebglFallback(true);
        setSceneReady(true);
        setViewState("OVERVIEW");
      });
      return () => {
        loom.dispose();
        sceneRef.current = null;
      };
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
      settled = true;
      window.clearTimeout(safetyTimer);
      clearIntroTimers();
      mqMotion.removeEventListener("change", onMotionChange);
      mqPointer.removeEventListener("change", onPointerChange);
      loom.dispose();
      sceneRef.current = null;
    };
  }, [clearIntroTimers, prefetch]);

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
    setLiveAnnouncement("Closed branch info. Returned to corridor.");
  }, [webglFallback]);

  // Global keyboard shortcuts: Intro skip (Esc/Space/Enter) & Focus release (Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (foldingToIndex) return;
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
  }, [
    viewState,
    dossierReady,
    foldingToIndex,
    handleSkipIntro,
    handleReleaseFocus,
  ]);

  const handleBackToTva = useCallback(() => {
    navigate("/?stage=homepage", {
      delayMs: 280,
      beforeNavigate: () => {
        setLiveAnnouncement("Returning to TVA Headquarters.");
        try {
          window.sessionStorage.setItem("tva_intro_done", "1");
          window.sessionStorage.setItem("tva_return_to_homepage", "1");
        } catch {
          // Ignore storage access errors
        }
      },
    });
  }, [navigate]);

  const handleExploreIndexSmooth = useCallback(() => {
    navigate("/the-index", {
      delayMs: 460,
      beforeNavigate: () => {
        setFoldOrigin({ x: 50, y: 88 });
        setFoldingToIndex(true);
        setViewState("FOLDING");
        sceneRef.current?.setState("FOLDING");
        setLiveAnnouncement("Opening The Index archive.");
        try {
          window.sessionStorage.setItem("tva_intro_done", "1");
        } catch {
          // Ignore storage access errors
        }
      },
    });
  }, [navigate]);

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

  const isIntro = viewState === "INTRO";
  const isExplore = viewState === "EXPLORE";
  const isFocusPhase =
    viewState === "THREADING" ||
    viewState === "FOCUS" ||
    viewState === "RELEASING" ||
    dossierReady;
  const showHeroText = true;
  const showCta = !foldingToIndex && viewState !== "FOLDING" && viewState !== "NAVIGATING";

  const statusPillText =
    focusedItem && (viewState === "FOCUS" || dossierReady)
      ? `BRANCH ${focusedItem.code} // VIEWING INFO`
      : !sceneReady && !webglFallback
        ? "THE UNWRITTEN TIMELINE // INITIALIZING"
        : "THE UNWRITTEN TIMELINE // 12 BRANCHES LIVE";

  const showDialRail =
    !foldingToIndex &&
    sceneReady &&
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

      {/* 3D TEMPORAL LOOM CANVAS MOUNT — Stage 3 progressive reveal */}
      {!webglFallback && (
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 z-0 h-full w-full transition-opacity duration-600 ease-out ${
            sceneReady ? "opacity-100" : "opacity-0"
          }`}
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

      {/* STAGE 1 NON-BLOCKING ENVIRONMENT LOADER (Heading & Controls remain visible) */}
      {!sceneReady && !webglFallback && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#C48A3E]/45 bg-[#0E0C09]/90 px-5 py-2.5 backdrop-blur-md">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#B7F536]" />
            <span className="font-mono text-xs tracking-[0.16em] text-[#F5C45E] uppercase">
              LOADING TEMPORAL ENVIRONMENT...
            </span>
          </div>
        </div>
      )}

      {/* INTRO PINPOINT & 22vw AMBER HAIRLINE */}
      {sceneReady && isIntro && !reducedMotion && introBeat !== "complete" && (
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

      {/* LIVE HOVER RETICLE & READOUT CARD (Updated via refs — zero frame renders) */}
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
                VIEW INFO ↵
              </div>
            </div>
          )}
        </div>
      )}

      {/* RIGHT-EDGE / BOTTOM-MOBILE 12-TICK DIAL RAIL */}
      <DialRail
        items={LOOM_TIMELINES}
        visible={showDialRail}
        activeId={
          focusedItem?.id ?? summonedItem?.id ?? hoveredMeta?.id ?? null
        }
        onHoverItem={(id) => sceneRef.current?.setRailHover(id)}
        onSummon={handleDialSummon}
      />

      {/* CONCISE CONCEPT INFORMATION PANEL (When user selects any of the 12 images) */}
      {focusedItem && (
        <TimelineDossier
          item={focusedItem}
          visible={dossierReady && !foldingToIndex}
          reducedMotion={reducedMotion}
          onRelease={handleReleaseFocus}
        />
      )}

      {/* HUD CHROME (Top Header + Top-Centre Heading + Middle-Bottom EXPLORE THE INDEX CTA) */}
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-4 py-3.5 sm:px-8 sm:py-5">
        {/* DEDICATED UPPER REGION: TOP NAVIGATION BAR + TOP-CENTRE HEADING GROUP */}
        <div className="flex w-full flex-col items-center">
          <header
            className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-3"
          >
            <button
              type="button"
              disabled={isTransitioning}
              onClick={handleBackToTva}
              className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[5px] border border-[#C48A3E]/50 bg-[#0E0C09]/85 px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase backdrop-blur-md transition-colors hover:border-[#B7F536] hover:text-[#B7F536] disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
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

          <div
            className={`mx-auto mt-2 max-w-3xl px-2 text-center transition-all duration-700 sm:mt-3 ${
              isFocusPhase
                ? "pointer-events-none -translate-y-6 opacity-0"
                : isExplore
                  ? "-translate-y-1 scale-90 opacity-90"
                  : "translate-y-0 scale-100 opacity-100"
            }`}
          >
            <div className="overflow-hidden">
              <p
                className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                style={{
                  transform: showHeroText ? "translateY(0%)" : "translateY(115%)",
                  opacity: showHeroText ? 1 : 0,
                  transition: reducedMotion
                    ? "none"
                    : `transform ${isReturningVisit ? 450 : 850}ms cubic-bezier(0.2, 0.7, 0.2, 1) 0ms, opacity 500ms ease 0ms`,
                }}
              >
                TVA // POSSIBILITY VISUALIZATION DEPARTMENT
              </p>
            </div>
            <div className="overflow-hidden">
              <h1
                className="mt-1 font-display text-[clamp(1.45rem,3.4vw,3.15rem)] leading-[1.08] font-bold tracking-[0.025em] text-[#F2E6CF] uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]"
                style={{
                  transform: showHeroText ? "translateY(0%)" : "translateY(115%)",
                  opacity: showHeroText ? 1 : 0,
                  transition: reducedMotion
                    ? "none"
                    : `transform ${isReturningVisit ? 450 : 850}ms cubic-bezier(0.2, 0.7, 0.2, 1) 70ms, opacity 500ms ease 70ms`,
                }}
              >
                THE UNWRITTEN TIMELINE
              </h1>
            </div>
            <div className="overflow-hidden [@media(max-height:500px)]:hidden">
              <p
                className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-[#F2E6CF]/85 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-sm"
                style={{
                  transform: showHeroText
                    ? "translateY(0%)"
                    : "translateY(115%)",
                  opacity: showHeroText ? 1 : 0,
                  transition: reducedMotion
                    ? "none"
                    : `transform ${isReturningVisit ? 450 : 850}ms cubic-bezier(0.2, 0.7, 0.2, 1) 140ms, opacity 500ms ease 140ms`,
                }}
              >
                Every moment holds a possibility. Every possibility creates a
                different timeline.
              </p>
            </div>
          </div>
        </div>

        {/* BOTTOM STAGE AREA: BALANCED 3-COLUMN GRID SO CTA SITS DEAD CENTER AT MIDDLE BOTTOM */}
        <footer className="relative flex flex-col items-center justify-end gap-2 pb-8 sm:pb-8">
          {/* Summoned branch pill for coarse/touch pointers before opening full card */}
          {summonedItem &&
            !isFocusPhase &&
            (isCoarsePointer || isExplore) && (
              <div className="pointer-events-auto mb-14 sm:mb-1 flex items-center gap-3 rounded-lg border border-[#B7F536]/60 bg-[#050403]/92 px-4 py-2 backdrop-blur-md">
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
                  VIEW INFO →
                </button>
              </div>
            )}

          <div className="grid w-full grid-cols-1 items-end gap-4 lg:grid-cols-3">
            {/* Bottom-left secondary statement */}
            <aside
              className={`hidden max-w-[320px] justify-self-start text-left transition-opacity duration-500 lg:block [@media(max-height:500px)]:hidden ${
                isFocusPhase ? "opacity-0" : "opacity-100"
              }`}
            >
              <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase">
                YOUR TIME. YOUR POSSIBILITIES.
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#F2E6CF]/75">
                One extra hour. Countless possibilities. Discover what you could
                make of yours.
              </p>
            </aside>

            {/* Primary CTA centered at Middle Bottom: EXPLORE THE INDEX → */}
            <div
              className={`flex flex-col items-center justify-self-center gap-2 text-center transition-opacity duration-500 ${
                isFocusPhase
                  ? "pointer-events-none opacity-0 lg:pointer-events-auto lg:opacity-100"
                  : ""
              }`}
              style={{
                opacity: showCta ? undefined : 0,
              }}
            >
              <button
                type="button"
                onClick={handleExploreIndexSmooth}
                disabled={!showCta || isTransitioning}
                className="pointer-events-auto group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D9FF84]/75 bg-[#B7F536] px-7 py-3.5 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase shadow-[0_0_26px_rgba(183,245,54,0.34)] transition-all duration-300 hover:scale-[1.03] hover:bg-[#C6FA58] hover:shadow-[0_0_36px_rgba(183,245,54,0.52)] active:scale-[0.98] disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
              >
                <span>EXPLORE THE INDEX</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>

              {!isFocusPhase && (
                <span className="max-w-xs sm:max-w-none px-2 font-mono text-[10px] leading-snug tracking-[0.12em] text-[#E8B45C]/90 uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-[11px] sm:tracking-[0.14em] [@media(max-height:500px)]:hidden">
                  SCROLL OR CLICK ANY PANEL TO VIEW CONCEPT · ENTER THE INDEX
                </span>
              )}
            </div>

            {/* Bottom-right Skip Intro (visible during INTRO sequence) */}
            <div className="hidden min-w-[120px] justify-self-end text-right lg:block">
              {sceneReady && isIntro && !reducedMotion && (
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

      {/* SMOOTH IRIS TRANSITION INTO THE INDEX MENU SECTION */}
      {foldingToIndex && (
        <FoldOverlay
          active={foldingToIndex}
          item={focusedItem}
          originXPercent={foldOrigin.x}
          originYPercent={foldOrigin.y}
          reducedMotion={reducedMotion}
        />
      )}
    </div>
  );
}
