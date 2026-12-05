"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MissMinutesAdapter } from "./MissMinutesAdapter";
import { TvaOfficeEnvironment } from "./TvaOfficeEnvironment";
import type { CharacterExpression, CharacterFacing, CharacterPose } from "../types/character3d";

interface TvaIntroductionProps {
  onProceed: () => void;
}

type WaitingStep = 2 | 3 | 4 | null;

const INTRO_DIALOGUE = "Well, hello there! I'm Miss Minutes";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function TvaIntroduction({ onProceed }: TvaIntroductionProps) {
  // Ground-anchored horizontal position (% of stage width) & vertical drop offset (px above ground)
  const [charVisible, setCharVisible] = useState(false);
  const [charX, setCharX] = useState(50);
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

  // Opening introduction dialogue state
  const [introSpeechVisible, setIntroSpeechVisible] = useState(false);
  const [introTypedCount, setIntroTypedCount] = useState(0);

  // Strictly sequential reveal states
  const [panel1Visible, setPanel1Visible] = useState(false);
  const [panel2Visible, setPanel2Visible] = useState(false);
  const [panel3Visible, setPanel3Visible] = useState(false);
  const [finalStageVisible, setFinalStageVisible] = useState(false);

  // Viewport responsiveness
  const [isDesktop, setIsDesktop] = useState(true);

  // Interaction locks
  const [waitingForStep, setWaitingForStep] = useState<WaitingStep>(null);
  const waitingForStepRef = useRef<WaitingStep>(null);
  const isAnimatingRef = useRef<boolean>(true);
  const sessionIdRef = useRef<number>(0);
  const charXRef = useRef(50);
  const celebrateRafRef = useRef<number | null>(null);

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

  /**
   * Walks Miss Minutes horizontally along the fixed ground plane (dropOffsetPx stays 0).
   */
  const walkAlongGround = useCallback(
    (targetX: number, durationMs: number, sessionId: number) => {
      return new Promise<void>((resolve) => {
        const startX = charXRef.current;
        const dx = targetX - startX;
        const reducedMotion =
          typeof window !== "undefined" &&
          window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (Math.abs(dx) > 1) {
          setFacing(dx >= 0 ? "right" : "left");
        }
        setDropOffsetPx(0);
        setPose(reducedMotion ? "idle" : "walk");
        setExpression("cheerful");

        const actualDuration = reducedMotion ? Math.min(360, durationMs) : durationMs;
        let startTs: number | null = null;
        let lastTs: number | null = null;
        let phase = 0;

        const step = (ts: number) => {
          if (sessionIdRef.current !== sessionId) return;
          if (startTs === null) startTs = ts;
          if (lastTs === null) lastTs = ts;

          const dt = (ts - lastTs) / 1000;
          lastTs = ts;

          const t = Math.min(1, (ts - startTs) / actualDuration);
          const eased = easeInOutCubic(t);

          setCharXBoth(startX + dx * eased);

          if (!reducedMotion) {
            phase += dt * 11;
            setWalkPhase(phase);
          }

          if (t < 1) {
            requestAnimationFrame(step);
          } else {
            setWalkPhase(0);
            setPose("idle");
            resolve();
          }
        };

        requestAnimationFrame(step);
      });
    },
    [setCharXBoth]
  );

  /**
   * Turns Miss Minutes toward the target information panel, raises her arm,
   * and completes pointing BEFORE the panel is revealed.
   */
  const turnAndPoint = useCallback(
    async (
      targetFacing: CharacterFacing,
      angleDeg: number,
      sessionId: number,
      expr: CharacterExpression = "cheerful"
    ) => {
      if (sessionIdRef.current !== sessionId) return;
      setFacing(targetFacing);
      setExpression(expr);
      await sleep(200);
      if (sessionIdRef.current !== sessionId) return;
      setPointAngleDeg(angleDeg);
      setPose("point");
      await sleep(460);
    },
    [sleep]
  );

  /**
   * Runs a temporary continuous pose cycle (dustoff or wave) while feet stay on the ground.
   */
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

  /**
   * Runs Miss Minutes' cheerful final celebration loop on the ground.
   */
  const startCelebrationLoop = useCallback((sessionId: number) => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setFacing("front");
    setExpression("encouraging");
    setPose("celebrate");

    if (reducedMotion) {
      setWalkPhase(0.5);
      return;
    }

    let lastTs: number | null = null;
    let phase = 0;

    const tickCelebrate = (ts: number) => {
      if (sessionIdRef.current !== sessionId) return;
      if (lastTs === null) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      phase += dt * 4.2;
      setWalkPhase(phase);
      celebrateRafRef.current = requestAnimationFrame(tickCelebrate);
    };

    celebrateRafRef.current = requestAnimationFrame(tickCelebrate);
  }, []);

  // =========================================================
  // OPENING SEQUENCE:
  // FALL -> LAND -> GET UP & DUST OFF -> WAVE -> INTRODUCE HERSELF
  // -> REVEAL OFFICE VIDEO -> WHITEBOARD (3s) -> WALK LEFT -> PANEL 1
  // =========================================================
  useEffect(() => {
    const sid = ++sessionIdRef.current;
    isAnimatingRef.current = true;
    waitingForStepRef.current = null;

    const runOpening = async () => {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const desktopNow = typeof window !== "undefined" ? window.innerWidth >= 1024 : true;

      // 1. Pure black screen
      await sleep(550);
      if (sessionIdRef.current !== sid) return;

      // 2. Miss Minutes falls naturally from top of screen down to ground near center
      const startDrop = desktopNow ? -Math.max(600, window.innerHeight * 0.85) : -280;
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

      // 9. Puts the board away naturally before walking left
      setShowBoard(false);
      setPose("idle");
      await sleep(240);
      if (sessionIdRef.current !== sid) return;

      // =========================================================
      // SCENE 02 — Walk LEFT on ground -> Turn -> Point -> Panel 1
      // =========================================================
      const s2TargetX = desktopNow ? 13 : 20;
      await walkAlongGround(s2TargetX, 1300, sid);
      if (sessionIdRef.current !== sid) return;

      await turnAndPoint("right", desktopNow ? -32 : 35, sid, "cheerful");
      if (sessionIdRef.current !== sid) return;

      setPanel1Visible(true);

      await sleep(320);
      if (sessionIdRef.current !== sid) return;
      isAnimatingRef.current = false;
      waitingForStepRef.current = 2;
      setWaitingForStep(2);
    };

    runOpening();

    return () => {
      sessionIdRef.current += 1;
      if (celebrateRafRef.current !== null) {
        cancelAnimationFrame(celebrateRafRef.current);
      }
    };
  }, [runTimedPose, setCharXBoth, sleep, turnAndPoint, walkAlongGround]);

  // =========================================================
  // SEQUENTIAL STORY ADVANCEMENT (Scenes 03, 04, 05 & 06)
  // =========================================================
  const advanceStory = useCallback(async () => {
    if (isAnimatingRef.current) return;
    const currentWait = waitingForStepRef.current;
    if (currentWait === null) return;

    const sid = sessionIdRef.current;
    isAnimatingRef.current = true;
    waitingForStepRef.current = null;
    setWaitingForStep(null);

    const desktopNow = typeof window !== "undefined" ? window.innerWidth >= 1024 : true;

    if (currentWait === 2) {
      const s3TargetX = desktopNow ? 46 : 50;
      await walkAlongGround(s3TargetX, 1250, sid);
      if (sessionIdRef.current !== sid) return;

      await turnAndPoint("right", desktopNow ? -58 : 65, sid, "cheerful");
      if (sessionIdRef.current !== sid) return;

      setPanel2Visible(true);
      await sleep(320);
      if (sessionIdRef.current !== sid) return;

      isAnimatingRef.current = false;
      waitingForStepRef.current = 3;
      setWaitingForStep(3);
      return;
    }

    if (currentWait === 3) {
      const s4TargetX = desktopNow ? 86 : 80;
      await walkAlongGround(s4TargetX, 1300, sid);
      if (sessionIdRef.current !== sid) return;

      await turnAndPoint("left", desktopNow ? -142 : 145, sid, "cheerful");
      if (sessionIdRef.current !== sid) return;

      setPanel3Visible(true);
      await sleep(320);
      if (sessionIdRef.current !== sid) return;

      isAnimatingRef.current = false;
      waitingForStepRef.current = 4;
      setWaitingForStep(4);
      return;
    }

    if (currentWait === 4) {
      setPose("idle");
      setFacing("front");
      setExpression("cheerful");

      setPanel1Visible(false);
      setPanel2Visible(false);
      setPanel3Visible(false);
      await sleep(220);
      if (sessionIdRef.current !== sid) return;

      setFinalStageVisible(true);

      await sleep(2000);
      if (sessionIdRef.current !== sid) return;

      startCelebrationLoop(sid);
      isAnimatingRef.current = false;
    }
  }, [sleep, startCelebrationLoop, turnAndPoint, walkAlongGround]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (e.repeat) return;
      if (isAnimatingRef.current) return;
      if (waitingForStepRef.current === null) return;
      advanceStory();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceStory]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (isAnimatingRef.current) return;
    if (waitingForStepRef.current === null) return;
    advanceStory();
  };

  const hasActiveText = panel1Visible || panel2Visible || panel3Visible || finalStageVisible;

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
      onClick={handleStageClick}
      className="relative min-h-screen w-full bg-[#000000] text-white overflow-x-hidden lg:overflow-hidden select-none"
      style={{ backgroundColor: "#000000" }}
    >
      {/* =========================================================
          LAYER 1: TVA OFFICE VIDEO (Reveals ONLY after Miss Minutes introduces herself)
         ========================================================= */}
      <TvaOfficeEnvironment
        revealed={officeRevealed}
        hasActiveText={hasActiveText}
        isFinalScene={finalStageVisible}
      />

      {/* =========================================================
          MOBILE / TABLET UPPER GROUND STAGE (Character sits above info)
         ========================================================= */}
      {!isDesktop && (
        <div
          className={`relative z-20 w-full h-[215px] sm:h-[235px] shrink-0 transition-colors duration-1000 ${
            officeRevealed ? "border-b border-amber-200/10 bg-black/25" : "border-b border-white/[0.08]"
          }`}
        >
          <div
            className={`absolute bottom-[2px] z-30 pointer-events-none transition-opacity duration-200 ${
              charVisible ? "opacity-100" : "opacity-0"
            }`}
            style={{
              left: `${charX}%`,
              transform: `translate(-50%, ${dropOffsetPx.toFixed(1)}px)`,
              width: "212px",
              height: "181px",
              filter: officeRevealed ? "brightness(0.96) contrast(1.03)" : "none",
            }}
          >
            {impactRing && (
              <div
                aria-hidden="true"
                onAnimationEnd={() => setImpactRing(false)}
                className="absolute left-1/2 bottom-1 -translate-x-1/2 w-24 h-4 rounded-full border border-[#F27B29]/60 animate-[impactShock_550ms_ease-out_forwards]"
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

          {/* Mobile/Tablet HTML Whiteboard held directly beneath her smiling face */}
          {showBoard && (
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-40">
              {renderWhiteboard()}
            </div>
          )}
        </div>
      )}

      {/* Mobile/Tablet Speech Bubble right below upper character stage */}
      {!isDesktop && introSpeechVisible && (
        <div className="relative z-30 w-full flex justify-center px-5 pt-5">
          <div
            role="status"
            aria-live="polite"
            className="relative max-w-md w-full rounded-xl bg-[#0D1017]/95 border border-[#F27B29]/45 px-5 py-3.5 text-center shadow-[0_14px_34px_rgba(0,0,0,0.85)] animate-[panelReveal_320ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
          >
            <p className="font-body text-base sm:text-lg text-white font-medium tracking-tight">
              <span>{INTRO_DIALOGUE.slice(0, introTypedCount)}</span>
              {introTypedCount < INTRO_DIALOGUE.length && <span className="typewriter-caret" />}
            </p>
          </div>
        </div>
      )}

      {/* =========================================================
          DESKTOP FIXED GROUND STAGE (Feet aligned with the office floor)
         ========================================================= */}
      {isDesktop && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed left-8 right-8 bottom-[28px] h-px bg-white/[0.08] z-10 transition-opacity duration-1000 ${
              officeRevealed ? "opacity-0" : "opacity-100"
            }`}
          />

          {/* Desktop Speech Bubble above Miss Minutes during self-introduction */}
          {introSpeechVisible && (
            <div
              role="status"
              aria-live="polite"
              className="fixed left-1/2 -translate-x-1/2 bottom-[272px] z-40 max-w-lg px-7 py-4 rounded-2xl bg-[#0D1017]/95 border border-[#F27B29]/50 backdrop-blur-md text-center shadow-[0_18px_44px_rgba(0,0,0,0.85)] animate-[panelReveal_340ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
            >
              <p className="font-body text-lg xl:text-xl text-white font-medium tracking-tight">
                <span>{INTRO_DIALOGUE.slice(0, introTypedCount)}</span>
                {introTypedCount < INTRO_DIALOGUE.length && <span className="typewriter-caret" />}
              </p>
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 rotate-45 w-3.5 h-3.5 bg-[#0D1017] border-r border-b border-[#F27B29]/50"
              />
            </div>
          )}

          {/* Desktop Miss Minutes Rig */}
          <div
            className={`fixed bottom-[24px] z-30 pointer-events-none transition-[opacity,filter] duration-700 ${
              charVisible ? "opacity-100" : "opacity-0"
            }`}
            style={{
              left: `${charX}%`,
              transform: `translate(-50%, ${dropOffsetPx.toFixed(1)}px)`,
              width: "268px",
              height: "228px",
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

          {/* Desktop HTML/CSS Whiteboard held in front of her lower body without blocking her smiling face */}
          {showBoard && (
            <div className="fixed left-1/2 -translate-x-1/2 bottom-[14px] z-40">
              {renderWhiteboard()}
            </div>
          )}
        </>
      )}

      {/* =========================================================
          SCENES 02, 03, 04 — PROGRESSIVE CINEMATIC STORYTELLING
          All 3 sections stay visible simultaneously until Final Scene.
         ========================================================= */}
      {!finalStageVisible && (panel1Visible || panel2Visible || panel3Visible) && (
        <div
          className={
            isDesktop
              ? "fixed top-6 left-8 right-8 bottom-[258px] z-20 flex items-center justify-center"
              : "relative z-20 w-full px-5 pt-8 pb-16"
          }
        >
          <div
            className={
              isDesktop
                ? "w-full max-w-[1400px] grid grid-cols-3 gap-7 xl:gap-10 items-start"
                : "w-full max-w-2xl mx-auto flex flex-col gap-10"
            }
          >
            {/* SCENE 02 — WHERE DID YOUR DAY GO? */}
            <div className="min-h-[1px]">
              {panel1Visible && (
                <article className="relative border-l border-white/20 pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl bg-[#050608]/52 backdrop-blur-[2px]">
                  <div className="mb-3.5 flex items-center gap-2.5 opacity-0 animate-[staggerLine_480ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                    <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
                      <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
                      <circle
                        cx="14"
                        cy="14"
                        r="11"
                        fill="none"
                        stroke="#B7F536"
                        strokeWidth="1.8"
                        strokeDasharray="69"
                        strokeLinecap="round"
                        transform="rotate(-90 14 14)"
                        className="animate-[clockFadeArc_4.5s_ease-in-out_infinite]"
                      />
                      <line x1="14" y1="14" x2="14" y2="8" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                      <line x1="14" y1="14" x2="18.5" y2="14" stroke="#B7F536" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>

                  <h2 className="font-display font-bold tracking-tight leading-[1.03] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[34px] text-white opacity-0 animate-[staggerLine_520ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                      WHERE DID YOUR
                    </span>
                    <span
                      style={{ animationDelay: "110ms" }}
                      className="block text-3xl sm:text-4xl xl:text-[42px] text-[#B7F536] opacity-0 animate-[staggerLine_520ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    >
                      DAY GO?
                    </span>
                  </h2>

                  <p
                    style={{ animationDelay: "220ms" }}
                    className="font-body text-sm xl:text-[15.5px] text-white/90 leading-[1.75] text-pretty opacity-0 animate-[staggerLine_560ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  >
                    Between work, studies, and everyday responsibilities, our 24 hours disappear faster than we realize.
                    Our dreams get postponed, personal moments get sacrificed, and the things we love are left waiting
                    for tomorrow. Sometimes, all we need is one more hour to make time for what truly matters.
                  </p>
                </article>
              )}
            </div>

            {/* SCENE 03 — IMAGINE WHAT 60 MINUTES COULD CHANGE. */}
            <div className="min-h-[1px]">
              {panel2Visible && (
                <article className="relative border-l border-white/20 pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl bg-[#050608]/52 backdrop-blur-[2px]">
                  <div className="mb-3.5 flex items-center gap-2.5 opacity-0 animate-[staggerLine_480ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                    <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
                      <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(183,245,54,0.35)" strokeWidth="1.5" strokeDasharray="3 2.5" />
                      <g className="origin-[14px_14px] animate-[minuteSweep_8s_linear_infinite]">
                        <line x1="14" y1="14" x2="14" y2="6" stroke="#B7F536" strokeWidth="1.7" strokeLinecap="round" />
                      </g>
                      <circle cx="14" cy="14" r="1.6" fill="#FFFFFF" />
                    </svg>
                  </div>

                  <h2 className="font-display font-bold tracking-tight leading-[1.03] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[31px] text-white opacity-0 animate-[staggerLine_500ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                      IMAGINE WHAT
                    </span>
                    <span
                      style={{ animationDelay: "110ms" }}
                      className="block text-3xl sm:text-4xl xl:text-[42px] text-[#B7F536] opacity-0 animate-[staggerLine_520ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    >
                      60 MINUTES
                    </span>
                    <span
                      style={{ animationDelay: "200ms" }}
                      className="block text-2xl sm:text-3xl xl:text-[31px] text-white opacity-0 animate-[staggerLine_520ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    >
                      COULD CHANGE.
                    </span>
                  </h2>

                  <p
                    style={{ animationDelay: "300ms" }}
                    className="font-body text-sm xl:text-[15.5px] text-white/90 leading-[1.75] text-pretty opacity-0 animate-[staggerLine_560ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  >
                    One extra hour can open doors to new possibilities. Learn a skill, follow your passion, spend time
                    with loved ones, or simply relax. Just 60 minutes can turn forgotten dreams into meaningful moments
                    and bring you closer to the life you imagine.
                  </p>
                </article>
              )}
            </div>

            {/* SCENE 04 — YOUR MISSING HOUR HAS FINALLY ARRIVED. */}
            <div className="min-h-[1px]">
              {panel3Visible && (
                <article
                  className="relative border-l-2 border-[#B7F536] pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl backdrop-blur-[2px]"
                  style={{
                    background:
                      "radial-gradient(ellipse at 25% 30%, rgba(183, 245, 54, 0.14) 0%, rgba(5, 6, 8, 0.62) 60%, rgba(5, 6, 8, 0.56) 100%)",
                  }}
                >
                  <div className="mb-3.5 flex items-center gap-2.5 opacity-0 animate-[staggerLine_480ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                    <svg viewBox="0 0 28 28" className="w-7 h-7 drop-shadow-[0_0_8px_rgba(183,245,54,0.45)]" aria-hidden="true">
                      <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
                      <path
                        d="M 14 3 A 11 11 0 0 1 24.4 10.5"
                        fill="none"
                        stroke="#B7F536"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <circle cx="14" cy="14" r="2.2" fill="#B7F536" />
                    </svg>
                  </div>

                  <h2 className="font-display font-bold tracking-tight leading-[1.04] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[34px] text-white opacity-0 animate-[staggerLine_520ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
                      YOUR{" "}
                      <span className="text-[#B7F536] drop-shadow-[0_0_16px_rgba(183,245,54,0.35)]">
                        MISSING HOUR
                      </span>
                    </span>
                    <span
                      style={{ animationDelay: "130ms" }}
                      className="block text-2xl sm:text-3xl xl:text-[34px] text-white opacity-0 animate-[staggerLine_540ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    >
                      HAS FINALLY ARRIVED.
                    </span>
                  </h2>

                  <p
                    style={{ animationDelay: "260ms" }}
                    className="font-body text-sm xl:text-[16px] text-white/95 leading-[1.75] text-pretty opacity-0 animate-[staggerLine_580ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  >
                    Finished your 24 hours and still have more dreams to chase? Don&apos;t worry! Our organization
                    introduces the{" "}
                    <span className="text-[#B7F536] font-semibold drop-shadow-[0_0_10px_rgba(183,245,54,0.35)]">
                      25th Hour
                    </span>{" "}
                    — an extra hour designed to help you focus on what truly matters. Because your day may end at 24,
                    but your possibilities don&apos;t have to!
                  </p>
                </article>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FINAL SCENE — THE BIG INVITATION (ALL PREVIOUS INFO ERASED)
         ========================================================= */}
      {finalStageVisible && (
        <div
          className={
            isDesktop
              ? "fixed inset-x-8 top-10 bottom-[260px] z-20 flex flex-col items-center justify-center text-center px-6"
              : "relative z-20 flex flex-col items-center justify-center text-center px-6 pt-10 pb-16"
          }
        >
          <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.08] max-w-4xl mb-10">
            <span className="block text-white opacity-0 animate-[staggerLine_550ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
              SO... ARE YOU READY
            </span>
            <span
              style={{ animationDelay: "130ms" }}
              className="block text-white opacity-0 animate-[staggerLine_550ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
            >
              TO MEET YOUR
            </span>
            <span
              style={{ animationDelay: "260ms" }}
              className="block text-[#B7F536] drop-shadow-[0_0_24px_rgba(183,245,54,0.32)] opacity-0 animate-[staggerLine_580ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
            >
              25TH HOUR?
            </span>
          </h1>

          <button
            type="button"
            style={{ animationDelay: "400ms" }}
            onClick={(e) => {
              e.stopPropagation();
              onProceed();
            }}
            className="opacity-0 animate-[staggerLine_600ms_cubic-bezier(0.22,1,0.36,1)_forwards] inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 rounded-full bg-[#090C06] border border-[#B7F536] text-white font-label text-sm sm:text-base font-semibold tracking-wider uppercase cursor-pointer shadow-[0_0_26px_rgba(183,245,54,0.28)] hover:bg-[#B7F536] hover:text-[#080A04] hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(183,245,54,0.6)] active:scale-[0.98] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            <span>PROCEED TO THE 25TH HOUR →</span>
          </button>
        </div>
      )}

      {/* =========================================================
          SUBTLE INTERACTION CUE (ONLY WHEN WAITING FOR USER)
         ========================================================= */}
      {waitingForStep !== null && (
        <div className="fixed bottom-2 right-5 z-30 pointer-events-none animate-pulse">
          <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-white/40">
            CLICK OR PRESS ENTER
          </span>
        </div>
      )}
    </div>
  );
}
