"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

const DURATION_MS = 10000;
const DIALOGUE =
  "Well, well! Look who's running out of time! What if I told you that you could have one more hour?";

interface StarConfig {
  className: string;
  top: string;
  left: string;
  dur: string;
  delay: string;
  minOp: string;
  maxOp: string;
}

const STARS: StarConfig[] = [
  { className: "star-dot star-md absolute", top: "12%", left: "14%", dur: "4.2s", delay: "0.1s", minOp: "0.2", maxOp: "0.85" },
  { className: "star-dot star-lg star-dot-warm absolute", top: "18%", left: "82%", dur: "5.4s", delay: "0.8s", minOp: "0.25", maxOp: "0.95" },
  { className: "star-dot star-sm absolute", top: "26%", left: "28%", dur: "3.8s", delay: "1.4s", minOp: "0.15", maxOp: "0.75" },
  { className: "star-dot star-md absolute", top: "22%", left: "64%", dur: "4.8s", delay: "0.4s", minOp: "0.2", maxOp: "0.9" },
  { className: "star-dot star-sm absolute", top: "38%", left: "9%", dur: "5.1s", delay: "1.9s", minOp: "0.12", maxOp: "0.7" },
  { className: "star-dot star-md star-dot-warm absolute", top: "34%", left: "91%", dur: "4.4s", delay: "0.6s", minOp: "0.2", maxOp: "0.85" },
  { className: "star-dot star-lg absolute", top: "48%", left: "18%", dur: "5.8s", delay: "1.2s", minOp: "0.22", maxOp: "0.92" },
  { className: "star-dot star-sm absolute", top: "54%", left: "84%", dur: "4.0s", delay: "2.1s", minOp: "0.15", maxOp: "0.8" },
  { className: "star-dot star-md absolute", top: "66%", left: "11%", dur: "4.6s", delay: "0.3s", minOp: "0.2", maxOp: "0.85" },
  { className: "star-dot star-md star-dot-warm absolute", top: "72%", left: "74%", dur: "5.2s", delay: "1.5s", minOp: "0.18", maxOp: "0.88" },
  { className: "star-dot star-sm absolute", top: "78%", left: "26%", dur: "3.9s", delay: "0.9s", minOp: "0.14", maxOp: "0.75" },
  { className: "star-dot star-lg absolute", top: "84%", left: "88%", dur: "5.6s", delay: "0.5s", minOp: "0.2", maxOp: "0.9" },
  { className: "star-dot star-sm absolute", top: "88%", left: "42%", dur: "4.3s", delay: "1.7s", minOp: "0.15", maxOp: "0.78" },
  { className: "star-dot star-md absolute", top: "10%", left: "48%", dur: "5.0s", delay: "1.1s", minOp: "0.18", maxOp: "0.85" },
];

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function getDialogueState(elapsed: number) {
  if (elapsed < 1500) return { count: 0, speaking: false };
  if (elapsed < 2150) {
    const t = (elapsed - 1500) / 650;
    return { count: Math.floor(t * 11), speaking: true };
  }
  if (elapsed < 2550) return { count: 11, speaking: false };
  if (elapsed < 4250) {
    const t = (elapsed - 2550) / 1700;
    return { count: 11 + Math.floor(t * 32), speaking: true };
  }
  if (elapsed < 4700) return { count: 43, speaking: false };
  if (elapsed < 7000) {
    const t = (elapsed - 4700) / 2300;
    return { count: 43 + Math.floor(t * (DIALOGUE.length - 43)), speaking: true };
  }
  return { count: DIALOGUE.length, speaking: false };
}

interface InitialLoaderProps {
  onComplete: () => void;
}

export function InitialLoader({ onComplete }: InitialLoaderProps) {
  const loaderOverlayRef = useRef<HTMLElement>(null);
  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const mmWrapperRef = useRef<HTMLDivElement>(null);
  const speechBubbleRef = useRef<HTMLDivElement>(null);
  const dialogueTextRef = useRef<HTMLSpanElement>(null);
  const dialogueCaretRef = useRef<HTMLSpanElement>(null);
  const loadingPercentRef = useRef<HTMLSpanElement>(null);
  const loadingBarFillRef = useRef<HTMLDivElement>(null);
  const loadingProgressbarRef = useRef<HTMLDivElement>(null);
  const limeOverlayRef = useRef<HTMLDivElement>(null);
  const limeCircleRef = useRef<HTMLDivElement>(null);

  const eyelidLeftRef = useRef<SVGRectElement>(null);
  const eyelidRightRef = useRef<SVGRectElement>(null);
  const pupilLeftRef = useRef<SVGEllipseElement>(null);
  const pupilRightRef = useRef<SVGEllipseElement>(null);
  const browLeftRef = useRef<SVGPathElement>(null);
  const browRightRef = useRef<SVGPathElement>(null);
  const mouthClosedRef = useRef<SVGPathElement>(null);
  const mouthOpenRef = useRef<SVGGElement>(null);
  const hourHandRef = useRef<SVGGElement>(null);
  const minuteHandRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const loaderOverlay = loaderOverlayRef.current;
    const ambientGlow = ambientGlowRef.current;
    const mmWrapper = mmWrapperRef.current;
    const speechBubble = speechBubbleRef.current;
    const dialogueText = dialogueTextRef.current;
    const dialogueCaret = dialogueCaretRef.current;
    const loadingPercent = loadingPercentRef.current;
    const loadingBarFill = loadingBarFillRef.current;
    const loadingProgressbar = loadingProgressbarRef.current;
    const limeOverlay = limeOverlayRef.current;
    const limeCircle = limeCircleRef.current;
    const eyelidLeft = eyelidLeftRef.current;
    const eyelidRight = eyelidRightRef.current;
    const pupilLeft = pupilLeftRef.current;
    const pupilRight = pupilRightRef.current;
    const browLeft = browLeftRef.current;
    const browRight = browRightRef.current;
    const mouthClosed = mouthClosedRef.current;
    const mouthOpen = mouthOpenRef.current;
    const hourHand = hourHandRef.current;
    const minuteHand = minuteHandRef.current;

    if (
      !loaderOverlay ||
      !ambientGlow ||
      !mmWrapper ||
      !speechBubble ||
      !dialogueText ||
      !dialogueCaret ||
      !loadingPercent ||
      !loadingBarFill ||
      !loadingProgressbar ||
      !limeOverlay ||
      !limeCircle ||
      !eyelidLeft ||
      !eyelidRight ||
      !pupilLeft ||
      !pupilRight ||
      !browLeft ||
      !browRight ||
      !mouthClosed ||
      !mouthOpen ||
      !hourHand ||
      !minuteHand
    ) {
      return;
    }

    let rafId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let hasCompleted = false;
    let startTime: number | null = null;

    const setBlink = (amount: number) => {
      const h = Math.max(0, Math.min(1, amount)) * 82;
      eyelidLeft.setAttribute("height", h.toFixed(1));
      eyelidRight.setAttribute("height", h.toFixed(1));
    };

    const setGaze = (dx: number, dy: number) => {
      pupilLeft.setAttribute("cx", (157 + dx).toFixed(1));
      pupilLeft.setAttribute("cy", (180 + dy).toFixed(1));
      pupilRight.setAttribute("cx", (243 + dx).toFixed(1));
      pupilRight.setAttribute("cy", (180 + dy).toFixed(1));
    };

    const setBrowLift = (liftPx: number) => {
      browLeft.setAttribute("transform", `translate(0,${(-liftPx).toFixed(1)})`);
      browRight.setAttribute("transform", `translate(0,${(-liftPx).toFixed(1)})`);
    };

    const setSpeaking = (isSpeaking: boolean, elapsedMs: number) => {
      if (!isSpeaking) {
        mouthClosed.setAttribute("opacity", "1");
        mouthOpen.setAttribute("opacity", "0");
        return;
      }
      const wave = Math.sin(elapsedMs * 0.025);
      const openRatio = wave > -0.1 ? 1 : 0;
      mouthClosed.setAttribute("opacity", openRatio ? "0" : "1");
      mouthOpen.setAttribute("opacity", openRatio ? "1" : "0");
    };

    const completeTransition = () => {
      if (hasCompleted) return;
      hasCompleted = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      onComplete();
    };

    const tick = (timestamp: number) => {
      if (hasCompleted) return;
      if (startTime === null) startTime = timestamp;

      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / DURATION_MS);

      const pct = Math.round(progress * 100);
      loadingPercent.textContent = `${pct}%`;
      loadingBarFill.style.width = `${(progress * 100).toFixed(2)}%`;
      loadingProgressbar.setAttribute("aria-valuenow", String(pct));

      const minuteDeg = 52 + progress * 42;
      const hourDeg = 312 + progress * 7;
      minuteHand.style.transform = `rotate(${minuteDeg.toFixed(2)}deg)`;
      hourHand.style.transform = `rotate(${hourDeg.toFixed(2)}deg)`;

      const gazeX = Math.sin(elapsed * 0.0018) * 3.5;
      const gazeY = Math.cos(elapsed * 0.0014) * 1.8;
      setGaze(gazeX, gazeY);

      const browLift =
        (elapsed >= 1500 && elapsed <= 2450) || (elapsed >= 4700 && elapsed <= 7000)
          ? 2.8 + Math.sin(elapsed * 0.008) * 1.2
          : 0;
      setBrowLift(browLift);

      if (elapsed <= 1000) {
        const t = easeOutCubic(elapsed / 1000);
        const scale = 0.65 + 0.35 * t;
        mmWrapper.style.opacity = t.toFixed(3);
        mmWrapper.style.transform = `scale(${scale.toFixed(4)})`;
        ambientGlow.style.opacity = t.toFixed(3);
      } else {
        mmWrapper.style.opacity = "1";
        mmWrapper.style.transform = "scale(1)";
        ambientGlow.style.opacity = "1";
      }

      let blinkAmount = 0;
      if (elapsed >= 1050 && elapsed <= 1280) {
        blinkAmount = Math.sin(((elapsed - 1050) / 230) * Math.PI);
      } else if (elapsed >= 4350 && elapsed <= 4580) {
        blinkAmount = Math.sin(((elapsed - 4350) / 230) * Math.PI);
      } else if (elapsed >= 7600 && elapsed <= 7820) {
        blinkAmount = Math.sin(((elapsed - 7600) / 220) * Math.PI);
      } else if (elapsed >= 8600 && elapsed <= 8840) {
        blinkAmount = Math.sin(((elapsed - 8600) / 240) * Math.PI);
      }
      setBlink(blinkAmount);

      if (elapsed >= 1500 && elapsed < 8600) {
        speechBubble.style.opacity = "1";
        speechBubble.style.transform = "translateY(0px)";

        const state = getDialogueState(elapsed);
        dialogueText.textContent = DIALOGUE.slice(0, state.count);
        dialogueCaret.style.display = state.count < DIALOGUE.length ? "inline-block" : "none";
        setSpeaking(state.speaking, elapsed);
      } else if (elapsed >= 8600) {
        dialogueText.textContent = DIALOGUE;
        dialogueCaret.style.display = "none";
        setSpeaking(false, elapsed);

        const fadeT = Math.min(1, (elapsed - 8600) / 400);
        speechBubble.style.opacity = (1 - fadeT).toFixed(3);
        speechBubble.style.transform = `translateY(${(fadeT * 8).toFixed(1)}px)`;

        const irisT = easeInOutQuad(Math.max(0, Math.min(1, (elapsed - 8900) / 1100)));
        limeOverlay.style.opacity = irisT > 0 ? "1" : "0";
        const maxScale = Math.max(window.innerWidth, window.innerHeight) / 20;
        limeCircle.style.transform = `scale(${(irisT * maxScale).toFixed(2)})`;
        limeCircle.style.opacity = (0.18 + irisT * 0.82).toFixed(3);
        loaderOverlay.style.opacity = (1 - Math.max(0, (irisT - 0.55) / 0.45)).toFixed(3);
      }

      if (elapsed >= DURATION_MS) {
        completeTransition();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      mmWrapper.style.opacity = "1";
      mmWrapper.style.transform = "scale(1)";
      ambientGlow.style.opacity = "1";
      speechBubble.style.opacity = "1";
      speechBubble.style.transform = "translateY(0px)";
      dialogueText.textContent = DIALOGUE;
      dialogueCaret.style.display = "none";
      loadingPercent.textContent = "100%";
      loadingBarFill.style.width = "100%";
      loadingProgressbar.setAttribute("aria-valuenow", "100");
      timeoutId = setTimeout(completeTransition, DURATION_MS);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [onComplete]);

  return (
    <section
      ref={loaderOverlayRef}
      id="loader-overlay"
      aria-label="THE 25TH HOUR Loading Experience"
      className="relative min-h-screen w-full bg-surface flex flex-col items-center justify-between px-gutter-lg py-gutter-xl transition-opacity duration-500 overflow-hidden"
    >
      <div
        ref={ambientGlowRef}
        id="ambient-glow"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 tva-radial-glow opacity-0 transition-opacity duration-arrival"
      />

      <div id="particles-layer" aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {STARS.map((star, idx) => (
          <span
            key={idx}
            className={star.className}
            style={
              {
                top: star.top,
                left: star.left,
                "--dur": star.dur,
                "--delay": star.delay,
                "--min-op": star.minOp,
                "--max-op": star.maxOp,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="w-full flex items-center justify-between z-10 min-h-[24px]">
        <span
          className="font-label text-label-mono text-on-surface-variant/70 uppercase tracking-widest"
          data-design-text-token="label-mono"
        >
          THE 25TH HOUR
        </span>
        <span
          id="phase-badge"
          className="font-label text-label-mono text-primary/80 uppercase tabular-nums"
          data-design-text-token="label-mono"
        >
          00:25:00
        </span>
      </div>

      <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-center gap-gutter-lg my-auto py-gutter-md">
        <div
          ref={mmWrapperRef}
          id="miss-minutes-wrapper"
          className="miss-minutes-stage flex items-center justify-center opacity-0"
          style={{ transform: "scale(0.65)" }}
        >
          <div className="mm-floating w-full h-full flex items-center justify-center">
            <svg
              id="miss-minutes-svg"
              viewBox="0 0 400 400"
              className="w-full h-full mm-svg-shadow overflow-visible"
              role="img"
              aria-label="Miss Minutes floating animated clock character"
            >
              <defs>
                <radialGradient id="mmAura" cx="50%" cy="50%" r="50%">
                  <stop offset="52%" stopColor="#F5B942" stopOpacity="0.34" />
                  <stop offset="76%" stopColor="#F27B29" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#050608" stopOpacity="0" />
                </radialGradient>

                <radialGradient id="mmOrangeBody" cx="35%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#FFB25C" />
                  <stop offset="45%" stopColor="#F57B24" />
                  <stop offset="82%" stopColor="#D45010" />
                  <stop offset="100%" stopColor="#9A2E05" />
                </radialGradient>

                <linearGradient id="mmBevel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFD08E" />
                  <stop offset="50%" stopColor="#E8681A" />
                  <stop offset="100%" stopColor="#7D2404" />
                </linearGradient>

                <radialGradient id="mmClockFace" cx="42%" cy="34%" r="68%">
                  <stop offset="0%" stopColor="#FFFDF8" />
                  <stop offset="68%" stopColor="#FBEED7" />
                  <stop offset="92%" stopColor="#EAD0AA" />
                  <stop offset="100%" stopColor="#D9B68A" />
                </radialGradient>

                <clipPath id="leftEyeClip">
                  <ellipse cx="152" cy="176" rx="30" ry="38" />
                </clipPath>
                <clipPath id="rightEyeClip">
                  <ellipse cx="248" cy="176" rx="30" ry="38" />
                </clipPath>
              </defs>

              <circle cx="200" cy="200" r="198" fill="url(#mmAura)" className="golden-halo-pulse" />
              <circle cx="200" cy="200" r="168" fill="none" stroke="#F5B942" strokeOpacity="0.28" strokeWidth="2" />
              <circle cx="200" cy="200" r="162" fill="url(#mmOrangeBody)" stroke="#2A1205" strokeWidth="4.5" />
              <path
                d="M 84 124 A 146 146 0 0 1 288 80"
                fill="none"
                stroke="#FFE0B2"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeOpacity="0.52"
              />
              <circle cx="200" cy="200" r="136" fill="url(#mmBevel)" stroke="#2A1205" strokeWidth="3" />
              <circle cx="200" cy="200" r="127" fill="url(#mmClockFace)" stroke="#3B1D0A" strokeWidth="2.5" />
              <circle cx="200" cy="200" r="118" fill="none" stroke="#D9B991" strokeWidth="1.2" strokeDasharray="3 5" />

              <g
                fill="#2D1608"
                fontFamily="'Wix Madefor Display', sans-serif"
                fontWeight="700"
                fontSize="18"
                textAnchor="middle"
                dominantBaseline="central"
              >
                <text x="200" y="95">12</text>
                <text x="252" y="109">1</text>
                <text x="291" y="148">2</text>
                <text x="305" y="200">3</text>
                <text x="291" y="252">4</text>
                <text x="252" y="291">5</text>
                <text x="200" y="305">6</text>
                <text x="148" y="291">7</text>
                <text x="109" y="252">8</text>
                <text x="95" y="200">9</text>
                <text x="109" y="148">10</text>
                <text x="148" y="109">11</text>
              </g>

              <g opacity="0.88">
                <g ref={hourHandRef} id="mm-hour-hand" className="svg-pivot-origin" style={{ transform: "rotate(312deg)" }}>
                  <path d="M 196 208 L 195 142 L 200 130 L 205 142 L 204 208 Z" fill="#2A1205" />
                </g>
                <g ref={minuteHandRef} id="mm-minute-hand" className="svg-pivot-origin" style={{ transform: "rotate(52deg)" }}>
                  <path d="M 197.5 212 L 197 112 L 200 98 L 203 112 L 202.5 212 Z" fill="#2A1205" />
                </g>
                <circle cx="200" cy="200" r="6" fill="#F27420" stroke="#2A1205" strokeWidth="2" />
              </g>

              <ellipse cx="122" cy="214" rx="14" ry="8" fill="#F27420" opacity="0.28" />
              <ellipse cx="278" cy="214" rx="14" ry="8" fill="#F27420" opacity="0.28" />

              <g id="mm-eyes">
                <g>
                  <ellipse cx="152" cy="176" rx="30" ry="38" fill="#FFFFFF" stroke="#231005" strokeWidth="3.2" />
                  <g clipPath="url(#leftEyeClip)">
                    <ellipse ref={pupilLeftRef} id="mm-pupil-left" cx="157" cy="180" rx="14" ry="18" fill="#1C0E05" />
                    <circle cx="163" cy="171" r="5" fill="#FFFFFF" />
                    <circle cx="151" cy="187" r="2.2" fill="#FFFFFF" opacity="0.85" />
                    <rect
                      ref={eyelidLeftRef}
                      id="mm-eyelid-left"
                      x="118"
                      y="132"
                      width="68"
                      height="0"
                      fill="#F27420"
                      stroke="#231005"
                      strokeWidth="2.5"
                    />
                  </g>
                  <path d="M 124 156 Q 116 146 112 140" fill="none" stroke="#231005" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 131 146 Q 126 135 123 128" fill="none" stroke="#231005" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 142 140 Q 139 129 138 122" fill="none" stroke="#231005" strokeWidth="3" strokeLinecap="round" />
                </g>

                <g>
                  <ellipse cx="248" cy="176" rx="30" ry="38" fill="#FFFFFF" stroke="#231005" strokeWidth="3.2" />
                  <g clipPath="url(#rightEyeClip)">
                    <ellipse ref={pupilRightRef} id="mm-pupil-right" cx="243" cy="180" rx="14" ry="18" fill="#1C0E05" />
                    <circle cx="249" cy="171" r="5" fill="#FFFFFF" />
                    <circle cx="237" cy="187" r="2.2" fill="#FFFFFF" opacity="0.85" />
                    <rect
                      ref={eyelidRightRef}
                      id="mm-eyelid-right"
                      x="214"
                      y="132"
                      width="68"
                      height="0"
                      fill="#F27420"
                      stroke="#231005"
                      strokeWidth="2.5"
                    />
                  </g>
                  <path d="M 276 156 Q 284 146 288 140" fill="none" stroke="#231005" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 269 146 Q 274 135 277 128" fill="none" stroke="#231005" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 258 140 Q 261 129 262 122" fill="none" stroke="#231005" strokeWidth="3" strokeLinecap="round" />
                </g>

                <path
                  ref={browLeftRef}
                  id="mm-brow-left"
                  d="M 132 132 Q 152 122 172 132"
                  fill="none"
                  stroke="#231005"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  ref={browRightRef}
                  id="mm-brow-right"
                  d="M 228 132 Q 248 122 268 132"
                  fill="none"
                  stroke="#231005"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>

              <path
                d="M 195 206 Q 200 198 205 206 Q 200 212 195 206 Z"
                fill="#F27420"
                stroke="#231005"
                strokeWidth="2"
              />

              <g id="mm-mouth-group" className="svg-center-origin">
                <path
                  ref={mouthClosedRef}
                  id="mm-mouth-closed"
                  d="M 156 232 Q 200 264 244 232"
                  fill="none"
                  stroke="#231005"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <g ref={mouthOpenRef} id="mm-mouth-open" opacity="0">
                  <path
                    d="M 158 232 Q 200 242 242 232 Q 236 274 200 274 Q 164 274 158 232 Z"
                    fill="#3B100A"
                    stroke="#231005"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 178 263 Q 200 253 222 263 Q 208 272 200 272 Q 192 272 178 263 Z"
                    fill="#E85A5A"
                  />
                  <path d="M 172 235 Q 200 242 228 235 L 224 244 Q 200 248 176 244 Z" fill="#FFFFFF" />
                </g>
                <path d="M 151 229 Q 155 234 159 230" fill="none" stroke="#231005" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M 241 230 Q 245 234 249 229" fill="none" stroke="#231005" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        </div>

        <div
          ref={speechBubbleRef}
          id="speech-bubble"
          role="status"
          aria-live="polite"
          className="speech-bubble relative w-full max-w-[600px] px-gutter-lg py-gutter-md rounded-xl bg-surface-container/90 border border-primary/30 backdrop-blur-md text-center opacity-0 translate-y-3 transition-all duration-300"
        >
          <p className="font-body text-body-md sm:text-body-lg text-on-surface text-pretty">
            <span ref={dialogueTextRef} id="dialogue-text" />
            <span ref={dialogueCaretRef} id="dialogue-caret" className="typewriter-caret" />
          </p>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-md mx-auto pb-gutter-xs">
        <div
          data-component-id="loading-linear"
          data-component-type="loading"
          data-component-variant="linear"
          className="w-full flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between gap-gutter-md">
            <span
              aria-live="polite"
              className="font-label text-label-mono text-on-surface-variant uppercase"
              data-design-text-token="label-mono"
            >
              PREPARING YOUR 25TH HOUR...
            </span>
            <span
              ref={loadingPercentRef}
              id="loading-percent"
              className="font-label text-label-mono text-primary tabular-nums"
              data-design-text-token="label-mono"
            >
              0%
            </span>
          </div>
          <div
            ref={loadingProgressbarRef}
            role="progressbar"
            id="loading-progressbar"
            aria-valuenow={0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Preparing your 25th hour"
            className="w-full h-1 rounded-full bg-surface-container-high overflow-hidden"
          >
            <div ref={loadingBarFillRef} id="loading-bar-fill" className="h-full bg-primary rounded-full" style={{ width: "0%" }} />
          </div>
        </div>
      </footer>

      <div
        ref={limeOverlayRef}
        id="lime-transition-iris"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center opacity-0"
      >
        <div
          ref={limeCircleRef}
          id="lime-iris-circle"
          className="w-12 h-12 rounded-full bg-primary"
          style={{ transform: "scale(0)", opacity: 0 }}
        />
      </div>
    </section>
  );
}
