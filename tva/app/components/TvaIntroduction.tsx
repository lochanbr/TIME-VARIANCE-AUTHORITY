"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CharacterExpression,
  CharacterFacing,
  CharacterPose,
} from "../types/character3d";
import { MissMinutesAdapter } from "./MissMinutesAdapter";
import type { OrientationMissMinutesPatch } from "./orientation/TemporalOrientation";
import { TvaOfficeEnvironment } from "./TvaOfficeEnvironment";

const LazyTemporalOrientation = dynamic(
  () =>
    import("./orientation/TemporalOrientation").then(
      (m) => m.TemporalOrientation,
    ),
  { ssr: false },
);

interface TvaIntroductionProps {
  onProceed: () => void;
}

const INTRO_DIALOGUE = "Well, hello there! I'm Miss Minutes";

export function TvaIntroduction({ onProceed }: TvaIntroductionProps) {
  // Ground-anchored horizontal position (% of stage width) & vertical drop offset (px above ground)
  const [charVisible, setCharVisible] = useState(false);
  const [charX, setCharX] = useState(50);
  const [mmBottomPx, setMmBottomPx] = useState(24);
  const [mmScale, setMmScale] = useState(1);
  const [dropOffsetPx, setDropOffsetPx] = useState(-900);
  const [pose, setPose] = useState<CharacterPose>("falling");
  const [facing, setFacing] = useState<CharacterFacing>("front");
  const [expression, setExpression] = useState<CharacterExpression>("surprised");
  const [pointAngleDeg, setPointAngleDeg] = useState(0);
  const [walkPhase, setWalkPhase] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakPhase, setSpeakPhase] = useState(0);
  const [squash, setSquash] = useState({ x: 1, y: 1 });
  const [showBoard, setShowBoard] = useState(false);
  const [impactRing, setImpactRing] = useState(false);
  const [officeRevealed, setOfficeRevealed] = useState(false);

  // H0 transition into THE TEMPORAL ORIENTATION (replaces legacy 3-panel tour)
  const [orientationActive, setOrientationActive] = useState(false);
  const [hideLegacyOffice, setHideLegacyOffice] = useState(false);
  const [previewStaticHall, setPreviewStaticHall] = useState(false);

  // Opening introduction dialogue state
  const [introSpeechVisible, setIntroSpeechVisible] = useState(false);
  const [introTypedCount, setIntroTypedCount] = useState(0);

  // Viewport responsiveness
  const [isDesktop, setIsDesktop] = useState(true);

  const sessionIdRef = useRef<number>(0);
  const charXRef = useRef(50);

  // Preload Orientation bundle during idle frames while pre-H0 intro plays
  useEffect(() => {
    const preload = () => {
      void import("./orientation/TemporalOrientation");
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(preload);
      return () => w.cancelIdleCallback?.(id);
    }
    const tid = window.setTimeout(preload, 200);
    return () => window.clearTimeout(tid);
  }, []);

  const handleOrientationMmPatch = useCallback(
    (patch: OrientationMissMinutesPatch) => {
      if (patch.charXPercent !== undefined) {
        charXRef.current = patch.charXPercent;
        setCharX(patch.charXPercent);
      }
      if (patch.bottomPx !== undefined) setMmBottomPx(patch.bottomPx);
      if (patch.scale !== undefined) setMmScale(patch.scale);
      if (patch.pose !== undefined) setPose(patch.pose);
      if (patch.facing !== undefined) setFacing(patch.facing);
      if (patch.expression !== undefined) setExpression(patch.expression);
      if (patch.pointAngleDeg !== undefined) setPointAngleDeg(patch.pointAngleDeg);
      if (patch.walkPhase !== undefined) setWalkPhase(patch.walkPhase);
      if (patch.isSpeaking !== undefined) setIsSpeaking(patch.isSpeaking);
      if (patch.speakPhase !== undefined) setSpeakPhase(patch.speakPhase);
    },
    [],
  );

  useEffect(() => {
    const updateViewport = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const setCharXBoth = useCallback((x: number) => {
    charXRef.current = x;
    setCharX(x);
  }, []);

  const sleep = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      setTimeout(() => resolve(), ms);
    });
  }, []);

  useEffect(() => {
    const sid = ++sessionIdRef.current;

    // Debug inspection modes (?orient_preview= or ?orient_time=): jump straight to H0
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const previewMode = params?.get("orient_preview") ?? null;
    const seekMode = params?.get("orient_time") ?? null;
    if (previewMode === "dial" || previewMode === "console" || previewMode === "wide") {
      Promise.resolve().then(() => {
        if (sessionIdRef.current !== sid) return;
        setCharVisible(false);
        setShowBoard(false);
        setOfficeRevealed(true);
        setHideLegacyOffice(true);
        setPreviewStaticHall(true);
        setOrientationActive(true);
      });
      return () => {
        sessionIdRef.current += 1;
      };
    }
    if (seekMode !== null) {
      Promise.resolve().then(() => {
        if (sessionIdRef.current !== sid) return;
        setCharVisible(true);
        setCharXBoth(50);
        setDropOffsetPx(0);
        setMmBottomPx(24);
        setMmScale(1);
        setPose("idle");
        setFacing("front");
        setExpression("cheerful");
        setShowBoard(false);
        setOfficeRevealed(true);
        setOrientationActive(true);
      });
      return () => {
        sessionIdRef.current += 1;
      };
    }

    const runOpening = async () => {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 1. Pure black screen
      await sleep(550);
      if (sessionIdRef.current !== sid) return;

      // 2. Miss Minutes falls naturally from top of screen down to ground near center
      const startDrop = -Math.max(600, window.innerHeight * 0.88);
      setCharVisible(true);
      setCharXBoth(50);
      setFacing("front");
      setExpression(reducedMotion ? "cheerful" : "surprised");
      setPose(reducedMotion ? "idle" : "falling");
      setDropOffsetPx(reducedMotion ? 0 : startDrop);

      if (!reducedMotion) {
        await new Promise<void>((resolve) => {
          const fallDuration = 780;
          let startTs: number | null = null;
          const tickFall = (ts: number) => {
            if (sessionIdRef.current !== sid) return;
            if (startTs === null) startTs = ts;
            const t = Math.min(1, (ts - startTs) / fallDuration);
            const eased = t * t;
            setDropOffsetPx(startDrop * (1 - eased));
            setWalkPhase(t * 9);
            if (t < 1) {
              requestAnimationFrame(tickFall);
            } else {
              setDropOffsetPx(0);
              resolve();
            }
          };
          requestAnimationFrame(tickFall);
        });
        if (sessionIdRef.current !== sid) return;

        // 3. Landing impact and small bounce on ground
        setPose("impact");
        setImpactRing(true);
        await new Promise<void>((resolve) => {
          const bounceDuration = 540;
          let startTs: number | null = null;
          const tickBounce = (ts: number) => {
            if (sessionIdRef.current !== sid) return;
            if (startTs === null) startTs = ts;
            const t = Math.min(1, (ts - startTs) / bounceDuration);
            const hopPx = Math.abs(Math.sin(t * Math.PI * 1.5)) * (1 - t) * 26;
            const sx = 1 + Math.sin(t * Math.PI * 2) * 0.15 * (1 - t);
            const sy = 1 - Math.sin(t * Math.PI * 2) * 0.15 * (1 - t);
            setSquash({ x: sx, y: sy });
            setDropOffsetPx(-hopPx);
            if (t < 1) {
              requestAnimationFrame(tickBounce);
            } else {
              setSquash({ x: 1, y: 1 });
              setDropOffsetPx(0);
              resolve();
            }
          };
          requestAnimationFrame(tickBounce);
        });
        if (sessionIdRef.current !== sid) return;
      }

      // 4. Gets up naturally, looks at visitor with cheerful smile, and briefly dusts herself off
      setPose("getup");
      setExpression("cheerful");
      await sleep(340);
      if (sessionIdRef.current !== sid) return;

      await runTimedPose("dustoff", 620, 4.5, sid);
      if (sessionIdRef.current !== sid) return;

      // 5. Friendly welcoming wave toward the visitor (still on black background)
      await runTimedPose("wave", 950, 5.2, sid);
      if (sessionIdRef.current !== sid) return;

      // 6. Miss Minutes introduces herself
      setPose("idle");
      setExpression("cheerful");
      setIntroTypedCount(0);
      setIntroSpeechVisible(true);

      if (reducedMotion) {
        setIntroTypedCount(INTRO_DIALOGUE.length);
        await sleep(1600);
      } else {
        setIsSpeaking(true);
        await new Promise<void>((resolve) => {
          const speakDuration = 1950;
          let startTs: number | null = null;
          let lastTs: number | null = null;
          let sPhase = 0;

          const tickSpeak = (ts: number) => {
            if (sessionIdRef.current !== sid) return;
            if (startTs === null) startTs = ts;
            if (lastTs === null) lastTs = ts;

            const dt = (ts - lastTs) / 1000;
            lastTs = ts;

            const elapsed = ts - startTs;
            // Natural pause after "Well, hello there!" (index 18)
            let count = 0;
            if (elapsed < 900) {
              count = Math.floor((elapsed / 900) * 18);
              sPhase += dt * 19;
              setIsSpeaking(true);
            } else if (elapsed < 1200) {
              count = 18;
              setIsSpeaking(false);
            } else if (elapsed < speakDuration) {
              const t2 = (elapsed - 1200) / (speakDuration - 1200);
              count = 18 + Math.floor(t2 * (INTRO_DIALOGUE.length - 18));
              sPhase += dt * 19;
              setIsSpeaking(true);
            } else {
              count = INTRO_DIALOGUE.length;
              setIsSpeaking(false);
            }

            setIntroTypedCount(count);
            setSpeakPhase(sPhase);

            if (elapsed < speakDuration) {
              requestAnimationFrame(tickSpeak);
            } else {
              setIntroTypedCount(INTRO_DIALOGUE.length);
              setIsSpeaking(false);
              resolve();
            }
          };

          requestAnimationFrame(tickSpeak);
        });
        if (sessionIdRef.current !== sid) return;
        await sleep(650);
      }
      if (sessionIdRef.current !== sid) return;

      setIntroSpeechVisible(false);
      await sleep(280);
      if (sessionIdRef.current !== sid) return;

      // 7. ONLY AFTER introducing herself: reveal the TVA office background video
      setOfficeRevealed(true);
      await sleep(reducedMotion ? 900 : 2100);
      if (sessionIdRef.current !== sid) return;

      // 8. Miss Minutes presents the HTML/CSS TVA welcome board for ~3 seconds
      setPose("board");
      setExpression("cheerful");
      setShowBoard(true);
      await sleep(3000);
      if (sessionIdRef.current !== sid) return;

      // 9. H0 HANDOFF: board vanishes -> mount THE TEMPORAL ORIENTATION (Chronometer Hall)
      setShowBoard(false);
      setPose("idle");
      setOrientationActive(true);
    };

    runOpening();

    return () => {
      sessionIdRef.current += 1;
    };
  }, [setCharXBoth, sleep]);

  const runTimedPose = useCallback(
    (targetPose: CharacterPose, durationMs: number, speed: number, sessionId: number) => {
      return new Promise<void>((resolve) => {
        const reducedMotion =
          typeof window !== "undefined" &&
          window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        setPose(targetPose);
        if (reducedMotion) {
          setWalkPhase(0.4);
          setTimeout(() => {
            if (sessionIdRef.current === sessionId) {
              setWalkPhase(0);
              resolve();
            }
          }, Math.min(450, durationMs));
          return;
        }

        let startTs: number | null = null;
        let lastTs: number | null = null;
        let phase = 0;

        const step = (ts: number) => {
          if (sessionIdRef.current !== sessionId) return;
          if (startTs === null) startTs = ts;
          if (lastTs === null) lastTs = ts;

          const dt = (ts - lastTs) / 1000;
          lastTs = ts;

          phase += dt * speed;
          setWalkPhase(phase);

          if (ts - startTs < durationMs) {
            requestAnimationFrame(step);
          } else {
            setWalkPhase(0);
            resolve();
          }
        };

        requestAnimationFrame(step);
      });
    },
    []
  );

  const renderWhiteboard = () => (
    <div
      role="region"
      aria-label="Time Variance Authority Welcome Board"
      className="relative pointer-events-none select-none w-[280px] sm:w-[310px] lg:w-[324px] rounded-xl bg-[#FCFBF7] border-2 border-[#E26A1B] shadow-[0_18px_40px_rgba(0,0,0,0.68)] px-6 py-2.5 text-center animate-[fadeInScale_360ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
    >
      {/* Left & Right Cartoon Glove Grips clasping the outer borders */}
      <svg
        viewBox="0 0 28 36"
        className="w-6 h-8 absolute -left-3.5 top-1/2 -translate-y-1/2 drop-shadow-md"
        aria-hidden="true"
      >
        <path
          d="M 8 4 C 18 2 24 9 24 18 C 24 27 17 32 9 30 C 3 28 2 7 8 4 Z"
          fill="#EFE5CF"
          stroke="#3C1605"
          strokeWidth="2.5"
        />
      </svg>
      <svg
        viewBox="0 0 28 36"
        className="w-6 h-8 absolute -right-3.5 top-1/2 -translate-y-1/2 drop-shadow-md"
        aria-hidden="true"
      >
        <path
          d="M 20 4 C 10 2 4 9 4 18 C 4 27 11 32 19 30 C 25 28 26 7 20 4 Z"
          fill="#EFE5CF"
          stroke="#3C1605"
          strokeWidth="2.5"
        />
      </svg>

      <div className="rounded-lg border border-[#E26A1B]/25 px-3 py-1.5">
        <p className="font-label text-[10px] sm:text-[11px] font-semibold tracking-[0.26em] uppercase text-[#4B505B] opacity-0 animate-[staggerLine_420ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
          WELCOME TO
        </p>
        <h2
          style={{ animationDelay: "100ms" }}
          className="font-display text-base sm:text-lg lg:text-[20px] font-bold tracking-[0.05em] text-[#15171C] leading-tight mt-0.5 opacity-0 animate-[staggerLine_450ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
        >
          TIME VARIANCE AUTHORITY
        </h2>
        <p
          style={{ animationDelay: "200ms" }}
          className="font-label text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B84A0C] mt-1 opacity-0 animate-[staggerLine_450ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
        >
          YOUR TIME. OUR RESPONSIBILITY.
        </p>
      </div>
    </div>
  );

  return (
    <div
      className="relative min-h-screen w-full bg-[#000000] text-white overflow-x-hidden lg:overflow-hidden select-none"
      style={{ backgroundColor: "#000000" }}
    >
      {/* LAYER 1: TVA OFFICE VIDEO (swaps cleanly to Chronometer Hall at 2.4 s under flare peak) */}
      <TvaOfficeEnvironment
        revealed={officeRevealed && !hideLegacyOffice}
        hasActiveText={false}
        isFinalScene={false}
      />

      {/* =========================================================
          UNIFIED FIXED GROUND STAGE (Feet aligned with floor on Desktop & Mobile)
         ========================================================= */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-6 right-6 lg:left-8 lg:right-8 bottom-[28px] h-px bg-white/[0.08] z-10 transition-opacity duration-1000 ${
          officeRevealed ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Responsive Speech Bubble above Miss Minutes during self-introduction */}
      {introSpeechVisible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-[228px] lg:bottom-[272px] z-40 w-[90vw] max-w-md lg:max-w-lg px-5 py-3.5 lg:px-7 lg:py-4 rounded-2xl bg-[#0D1017]/95 border border-[#F27B29]/50 backdrop-blur-md text-center shadow-[0_18px_44px_rgba(0,0,0,0.85)] animate-[panelReveal_340ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
        >
          <p className="font-body text-base sm:text-lg xl:text-xl text-white font-medium tracking-tight">
            <span>{INTRO_DIALOGUE.slice(0, introTypedCount)}</span>
            {introTypedCount < INTRO_DIALOGUE.length && <span className="typewriter-caret" />}
          </p>
          <span
            aria-hidden="true"
            className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 rotate-45 w-3.5 h-3.5 bg-[#0D1017] border-r border-b border-[#F27B29]/50"
          />
        </div>
      )}

      {/* Persistent Miss Minutes Rig (Floor-grounded & continuously driven on both Desktop & Mobile) */}
      {!previewStaticHall && (
        <div
          className={`fixed z-30 pointer-events-none transition-[opacity,filter] duration-700 ${
            charVisible ? "opacity-100" : "opacity-0"
          }`}
          style={{
            bottom: `${mmBottomPx.toFixed(1)}px`,
            left: `${charX.toFixed(2)}%`,
            transform: `translate(-50%, ${dropOffsetPx.toFixed(1)}px) scale(${(
              orientationActive ? mmScale : isDesktop ? mmScale : 0.84
            ).toFixed(3)})`,
            transformOrigin: "50% 94%",
            width: "268px",
            height: "228px",
            willChange: "transform, left, bottom",
            filter: officeRevealed ? "brightness(0.95) contrast(1.04) sepia(0.06)" : "none",
          }}
        >
          {impactRing && (
            <div
              aria-hidden="true"
              onAnimationEnd={() => setImpactRing(false)}
              className="absolute left-1/2 bottom-2 -translate-x-1/2 w-28 h-5 rounded-full border border-[#F27B29]/60 animate-[impactShock_550ms_ease-out_forwards]"
            />
          )}
          <MissMinutesAdapter
            pose={pose}
            facing={facing}
            expression={expression}
            pointAngleDeg={pointAngleDeg}
            walkPhase={walkPhase}
            isSpeaking={isSpeaking}
            speakPhase={speakPhase}
            squashX={squash.x}
            squashY={squash.y}
            showBoard={showBoard}
            officeRevealed={officeRevealed}
            visible={charVisible}
            className="w-full h-full"
          />
        </div>
      )}

      {/* HTML/CSS Whiteboard held in front of her lower body on the floor (Desktop & Mobile) */}
      {showBoard && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-[30px] z-40 scale-[0.88] lg:scale-100 origin-bottom">
          {renderWhiteboard()}
        </div>
      )}

      {/* H0 HANDOFF: THE TEMPORAL ORIENTATION (Chronometer Hall) */}
      <LazyTemporalOrientation
        active={orientationActive}
        isDesktop={isDesktop}
        onProceed={onProceed}
        onHideLegacyOffice={setHideLegacyOffice}
        onMissMinutesUpdate={handleOrientationMmPatch}
      />
    </div>
  );
}
