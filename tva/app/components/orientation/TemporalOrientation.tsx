"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type {
  CharacterExpression,
  CharacterFacing,
  CharacterPose,
} from "../../types/character3d";
import { tvaAudio } from "../../utils/tvaAudioEngine";
import { CameraRig } from "./CameraRig";
import { HallChoreographer } from "./HallChoreographer";
import { HallScene } from "./HallScene";
import { MissMinutesController } from "./MissMinutesController";
import { OrientationDirector } from "./OrientationDirector";
import type { DialogueCue, OrientationPhase } from "./orientation.config";

export type HallPreviewPreset = "dial" | "console" | "wide";

export interface OrientationMissMinutesPatch {
  charXPercent?: number;
  bottomPx?: number;
  scale?: number;
  pose?: CharacterPose;
  facing?: CharacterFacing;
  expression?: CharacterExpression;
  pointAngleDeg?: number;
  walkPhase?: number;
  isSpeaking?: boolean;
  speakPhase?: number;
}

export interface TemporalOrientationProps {
  active: boolean;
  isDesktop: boolean;
  onProceed: () => void;
  onHideLegacyOffice?: (hidden: boolean) => void;
  onMissMinutesUpdate?: (patch: OrientationMissMinutesPatch) => void;
}

interface OverlayHudFlags {
  phraseP1a: boolean;
  phraseP1b: boolean;
  phraseP2: boolean;
  titleVisible: boolean;
  phraseP4: boolean;
  ctaVisible: boolean;
  skipVisible: boolean;
}

const INITIAL_HUD_FLAGS: OverlayHudFlags = {
  phraseP1a: false,
  phraseP1b: false,
  phraseP2: false,
  titleVisible: false,
  phraseP4: false,
  ctaVisible: false,
  skipVisible: false,
};

function parsePreviewParam(): HallPreviewPreset | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("orient_preview");
  if (raw === "dial" || raw === "console" || raw === "wide") return raw;
  return null;
}

function parseSeekParam(): number | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("orient_time");
  if (raw === null) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(34, parsed)) : null;
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * THE TEMPORAL ORIENTATION — Full 34s Chronometer Hall cinematic sequence:
 * imperative 3D HallScene + Temporal Bloom + Temporal Infinity Loop +
 * CameraRig + MissMinutesController + Web Audio cues + synced subtitle/CTA HUD.
 */
export const TemporalOrientation = memo(function TemporalOrientation({
  active,
  isDesktop,
  onProceed,
  onHideLegacyOffice,
  onMissMinutesUpdate,
}: TemporalOrientationProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const flareOverlayRef = useRef<HTMLDivElement | null>(null);
  const hallRef = useRef<HallScene | null>(null);
  const directorRef = useRef<OrientationDirector | null>(null);
  const choreoRef = useRef<HallChoreographer | null>(null);
  const continuousSecRef = useRef(0);

  const [phase, setPhase] = useState<OrientationPhase>("ARMING");
  const [webglFallback, setWebglFallback] = useState(false);
  const [exitingFade, setExitingFade] = useState(false);
  const [muted, setMuted] = useState(() => tvaAudio.isMuted());
  const [dialogue, setDialogue] = useState<DialogueCue | null>(null);
  const [hudFlags, setHudFlags] = useState<OverlayHudFlags>(INITIAL_HUD_FLAGS);

  const [previewPreset] = useState<HallPreviewPreset | null>(parsePreviewParam);
  const [initialSeekSec] = useState<number | null>(parseSeekParam);

  const isDesktopRef = useRef(isDesktop);
  const hideOfficeRef = useRef(onHideLegacyOffice);
  const mmUpdateRef = useRef(onMissMinutesUpdate);

  useEffect(() => {
    isDesktopRef.current = isDesktop;
  }, [isDesktop]);

  useEffect(() => {
    hideOfficeRef.current = onHideLegacyOffice;
  }, [onHideLegacyOffice]);

  useEffect(() => {
    mmUpdateRef.current = onMissMinutesUpdate;
  }, [onMissMinutesUpdate]);

  const handleProceedSmooth = useCallback(() => {
    if (exitingFade) return;
    tvaAudio.unlock();
    tvaAudio.playFinalReveal();
    directorRef.current?.beginExiting();
    setExitingFade(true);
    window.setTimeout(() => {
      onProceed();
    }, 320);
  }, [exitingFade, onProceed]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !tvaAudio.isMuted();
    tvaAudio.setMuted(nextMuted);
    if (!nextMuted) tvaAudio.unlock();
    setMuted(nextMuted);
  }, []);

  const handleReplay = useCallback(() => {
    tvaAudio.unlock();
    setDialogue(null);
    setHudFlags(INITIAL_HUD_FLAGS);
    choreoRef.current?.reset();
    hideOfficeRef.current?.(false);
    if (canvasHostRef.current) {
      canvasHostRef.current.style.opacity = "0";
    }
    directorRef.current?.reset();
    directorRef.current?.setPaused(false);
  }, []);

  const handleSkip = useCallback(() => {
    tvaAudio.unlock();
    tvaAudio.playOrientationCue("ctaShow");
    directorRef.current?.beginSkipping();
    handleProceedSmooth();
  }, [handleProceedSmooth]);

  useEffect(() => {
    if (!active) return;

    const unlockOnGesture = () => {
      tvaAudio.unlock();
    };
    window.addEventListener("pointerdown", unlockOnGesture, { once: true, passive: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });

    const host = canvasHostRef.current;
    const hall = new HallScene();
    hallRef.current = hall;

    const ok = host ? hall.init(host) : false;
    if (!ok) {
      const tFail = window.setTimeout(() => {
        setWebglFallback(true);
        setPhase("FALLBACK");
        setHudFlags((prev) => ({
          ...prev,
          titleVisible: true,
          phraseP4: true,
          ctaVisible: true,
          skipVisible: false,
        }));
      }, 0);
      return () => {
        window.removeEventListener("pointerdown", unlockOnGesture);
        window.removeEventListener("keydown", unlockOnGesture);
        window.clearTimeout(tFail);
        hall.dispose();
        hallRef.current = null;
      };
    }

    hall.onContextLost(() => {
      setWebglFallback(true);
      setPhase("FALLBACK");
      setHudFlags((prev) => ({
        ...prev,
        titleVisible: true,
        phraseP4: true,
        ctaVisible: true,
        skipVisible: false,
      }));
    });

    const win = window as unknown as {
      __setHallPreview?: (preset: HallPreviewPreset) => void;
      __seekOrientation?: (sec: number, pause?: boolean) => void;
    };

    if (previewPreset) {
      if (host) host.style.opacity = "1";
      hideOfficeRef.current?.(true);
      hall.applyStaticPreviewPreset(previewPreset);
      win.__setHallPreview = (preset: HallPreviewPreset) => {
        hall.applyStaticPreviewPreset(preset);
      };

      let previewRaf = 0;
      let prevLast = performance.now();
      const tickPreview = (now: number) => {
        const dt = Math.min(0.1, Math.max(0, (now - prevLast) / 1000));
        prevLast = now;
        continuousSecRef.current += dt;
        if (previewPreset === "wide") {
          hall.setTemporalInfinityState(1, 1.15, continuousSecRef.current);
          hall.spinGears(dt, 1.2);
        }
        hall.render();
        previewRaf = requestAnimationFrame(tickPreview);
      };
      previewRaf = requestAnimationFrame(tickPreview);

      return () => {
        window.removeEventListener("pointerdown", unlockOnGesture);
        window.removeEventListener("keydown", unlockOnGesture);
        cancelAnimationFrame(previewRaf);
        delete win.__setHallPreview;
        hall.dispose();
        hallRef.current = null;
      };
    }

    const director = new OrientationDirector();
    directorRef.current = director;
    const cameraRig = new CameraRig();
    const mmController = new MissMinutesController();
    const choreographer = new HallChoreographer();
    choreoRef.current = choreographer;

    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    director.onPhaseChange((next) => setPhase(next));
    director.onCue((cueId) => {
      if (initialSeekSec === null && !reducedMotion) {
        tvaAudio.playOrientationCue(cueId);
      }
    });

    const t0 = window.setTimeout(() => setPhase(director.getPhase()), 0);

    let lastOfficeHidden = false;
    let lastDiscreteMmKey = "";
    let lastMmPushMs = -999;
    let lastDialogueId = "";
    let lastFlagsMask = "";

    const syncFrameAt = (
      snap: ReturnType<OrientationDirector["step"]>,
      nowMs: number,
      forceSync = false,
    ) => {
      const vw = host?.clientWidth || window.innerWidth;
      const vh = host?.clientHeight || window.innerHeight;

      const camSample = cameraRig.sample(snap.t, vw, vh);

      // Subtle micro-tremor on Gold Bay pin lock (24.4s) & 24->25 flip impact (27.0s)
      if (!reducedMotion) {
        let shakeAmp = 0;
        if (snap.t >= 24.35 && snap.t <= 25.0) {
          shakeAmp += Math.exp(-(snap.t - 24.35) * 6.5) * 0.045;
        }
        if (snap.t >= 27.0 && snap.t <= 27.7) {
          shakeAmp += Math.exp(-(snap.t - 27.0) * 6.0) * 0.055;
        }
        if (shakeAmp > 0.001) {
          camSample.position.x += Math.sin(nowMs * 0.06) * shakeAmp;
          camSample.position.y += Math.cos(nowMs * 0.085) * shakeAmp;
        }
      }

      hall.setCameraPose(camSample.position, camSample.target, camSample.fov);
      hall.applyAtmosphere(snap.world, snap.t);

      choreographer.update(
        hall,
        snap.t,
        continuousSecRef.current,
        initialSeekSec === null && !reducedMotion
          ? {
              onHourTick: (hr) => tvaAudio.playOrientationHourTick(hr),
              onCardEject: () => tvaAudio.playOrientationCardEject(),
            }
          : undefined,
      );

      // Hold TVA office video at H0 (0..1.15s), then gently cinema-dissolve to Hall across 1.15..2.70s
      const hallAlpha = smootherstep(1.15, 2.7, snap.t);
      if (host) {
        host.style.opacity = hallAlpha.toFixed(3);
      }
      if (flareOverlayRef.current) {
        flareOverlayRef.current.style.opacity = (snap.flareAlpha * 0.24).toFixed(3);
      }
      const shouldHideLegacy = snap.t >= 2.85;
      if (shouldHideLegacy !== lastOfficeHidden) {
        lastOfficeHidden = shouldHideLegacy;
        hideOfficeRef.current?.(shouldHideLegacy);
      }

      hall.render();

      const mmPatch = mmController.evaluate(snap.t, isDesktopRef.current);
      const discreteKey = `${mmPatch.pose}|${mmPatch.facing}|${mmPatch.expression}|${mmPatch.isSpeaking ? 1 : 0}`;
      if (forceSync || discreteKey !== lastDiscreteMmKey || nowMs - lastMmPushMs >= 16) {
        lastDiscreteMmKey = discreteKey;
        lastMmPushMs = nowMs;
        mmUpdateRef.current?.(mmPatch);
      }

      const dId = snap.dialogue?.id ?? "";
      if (forceSync || dId !== lastDialogueId) {
        lastDialogueId = dId;
        setDialogue(snap.dialogue);
      }

      const flagsMask = [
        snap.phraseP1a ? 1 : 0,
        snap.phraseP1b ? 1 : 0,
        snap.phraseP2 ? 1 : 0,
        snap.titleVisible ? 1 : 0,
        snap.phraseP4 ? 1 : 0,
        snap.ctaVisible ? 1 : 0,
        snap.skipVisible ? 1 : 0,
      ].join("");

      if (forceSync || flagsMask !== lastFlagsMask) {
        lastFlagsMask = flagsMask;
        setHudFlags({
          phraseP1a: snap.phraseP1a,
          phraseP1b: snap.phraseP1b,
          phraseP2: snap.phraseP2,
          titleVisible: snap.titleVisible,
          phraseP4: snap.phraseP4,
          ctaVisible: snap.ctaVisible,
          skipVisible: snap.skipVisible,
        });
      }
    };

    if (initialSeekSec !== null) {
      continuousSecRef.current = initialSeekSec;
      const seekSnap = director.seek(initialSeekSec);
      director.setPaused(true);
      syncFrameAt(seekSnap, performance.now(), true);
    } else if (reducedMotion) {
      continuousSecRef.current = 34.0;
      const rmSnap = director.seek(34.0);
      director.setPaused(true);
      syncFrameAt(rmSnap, performance.now(), true);
    }

    win.__seekOrientation = (sec: number, pause = true) => {
      choreographer.reset();
      continuousSecRef.current = sec;
      director.setPaused(pause);
      const seekSnap = director.seek(sec);
      syncFrameAt(seekSnap, performance.now(), true);
    };

    let rafId = 0;
    let lastMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastMs) / 1000));
      lastMs = now;
      if (!reducedMotion) {
        continuousSecRef.current += dt;
      }
      const snap = director.step(dt);

      const gearSpeed =
        snap.t >= 24.4 && snap.t <= 26.8
          ? 2.8
          : snap.label === "S2"
            ? 2.4
            : 1.0;
      hall.spinGears(reducedMotion ? 0 : dt, gearSpeed);
      syncFrameAt(snap, now);
      hall.sampleAdaptiveQuality(dt * 1000);

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      window.clearTimeout(t0);
      cancelAnimationFrame(rafId);
      delete win.__seekOrientation;
      directorRef.current = null;
      choreoRef.current = null;
      hall.dispose();
      hallRef.current = null;
    };
  }, [active, initialSeekSec, previewPreset]);

  if (!active) return null;

  return (
    <>
      <div
        ref={canvasHostRef}
        className="pointer-events-none fixed inset-0 z-[15]"
        style={{ opacity: previewPreset ? 1 : 0 }}
        aria-hidden="true"
      />

      {/* S0 -> S1 Smooth Warm Amber Dissolve Veil (mutated imperatively via ref) */}
      <div
        ref={flareOverlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[18]"
        style={{
          opacity: 0,
          background:
            "radial-gradient(circle at 50% 46%, rgba(255,212,128,0.68) 0%, rgba(196,118,32,0.28) 45%, rgba(10,8,5,0) 78%)",
        }}
      />

      {webglFallback && (
        <div
          className="fixed inset-0 z-[16] flex items-center justify-center bg-radial from-[#23190B] via-[#0E0C09] to-[#050403]"
          aria-hidden="true"
        />
      )}

      {!previewPreset && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 sm:px-8 py-5 sm:py-7 transition-opacity duration-300 ${
            exitingFade ? "opacity-0" : "opacity-100"
          }`}
          aria-label="TVA Temporal Orientation"
        >
          {/* TOP BAR: Status Pill + Controls */}
          <div className="flex w-full max-w-6xl items-center justify-between gap-3">
            <span className="rounded-full border border-[#C48A3E]/40 bg-[#0E0C09]/80 px-3.5 py-1.5 font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] text-[#F5C45E] uppercase backdrop-blur-md">
              TVA // TEMPORAL ORIENTATION • {phase}
            </span>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleMute();
                }}
                aria-label={muted ? "Unmute orientation audio" : "Mute orientation audio"}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-[#C48A3E]/40 bg-[#0E0C09]/80 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#F2E6CF] uppercase backdrop-blur-md transition hover:border-[#FFB52E] hover:text-[#FFB52E]"
              >
                {muted ? "SOUND OFF" : "SOUND ON"}
              </button>

              {phase === "S4" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReplay();
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-[#C48A3E]/40 bg-[#0E0C09]/80 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase backdrop-blur-md transition hover:border-[#FFB52E] hover:bg-[#1E160D]"
                >
                  ↺ REPLAY
                </button>
              )}

              {hudFlags.skipVisible && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSkip();
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-[#FFB52E]/50 bg-[#0E0C09]/85 px-3.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.15em] text-[#FFB52E] uppercase backdrop-blur-md transition hover:bg-[#FFB52E] hover:text-[#0E0C09]"
                >
                  SKIP →
                </button>
              )}
            </div>
          </div>

          {/* UPPER EDITORIAL PHRASE BAND (Clean header framing the Bloom & Infinity) */}
          <div className="pointer-events-none flex flex-col items-center text-center mt-0.5 max-w-2xl px-4">
            {hudFlags.phraseP1a && !hudFlags.titleVisible && (
              <p className="font-mono text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#F2E6CF]/90 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                EVERY DAY HAS ONLY TWENTY-FOUR.
              </p>
            )}
            {hudFlags.phraseP1b && !hudFlags.titleVisible && (
              <p className="mt-1 font-mono text-[11px] sm:text-xs font-medium tracking-[0.2em] text-[#FF7A1A] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                THE REST? DEFERRED.
              </p>
            )}
            {hudFlags.phraseP2 && !hudFlags.titleVisible && (
              <p className="font-mono text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#F5C45E] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                UNLESS A 25TH IS OPENED.
              </p>
            )}

            {hudFlags.titleVisible && (
              <div className="rounded-xl border border-[#C48A3E]/30 bg-[#0E0C09]/72 px-4 py-1.5 backdrop-blur-sm">
                <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-[0.14em] text-[#F5C45E] uppercase drop-shadow-[0_4px_18px_rgba(255,181,46,0.3)]">
                  THE 25TH HOUR
                </h1>
                {hudFlags.phraseP4 && (
                  <p className="mt-0.5 font-mono text-[9px] sm:text-[11px] font-medium tracking-[0.2em] text-[#B7F536]/90 uppercase">
                    THE 25TH HOUR HAS BEEN ACTIVATED.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex-1" />

          {/* SYNCED SUBTITLE PILL + FINAL CTA */}
          <div className="flex flex-col items-center gap-3 pb-7 sm:pb-[4.5vh]">
            {dialogue && (
              <div
                key={dialogue.id}
                role="status"
                aria-live="polite"
                className="pointer-events-none max-w-lg rounded-2xl border border-[#F5C45E]/35 bg-[#0E0C09]/88 px-5 py-2.5 text-center shadow-[0_12px_32px_rgba(0,0,0,0.8)] backdrop-blur-md animate-[panelReveal_260ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
              >
                <p className="font-body text-sm sm:text-base font-medium leading-snug text-[#F2E6CF]">
                  {dialogue.line1}
                  {dialogue.line2 && (
                    <>
                      <br />
                      <span className="text-[#F5C45E]">{dialogue.line2}</span>
                    </>
                  )}
                </p>
              </div>
            )}

            {hudFlags.ctaVisible && (
              <div className="pointer-events-auto flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleProceedSmooth();
                  }}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D9FF84]/75 bg-[#B7F536] px-7 py-3.5 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase shadow-[0_0_26px_rgba(183,245,54,0.34)] transition-all duration-300 hover:scale-[1.03] hover:bg-[#C6FA58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                >
                  <span>ENTER THE 25TH HOUR</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
});
