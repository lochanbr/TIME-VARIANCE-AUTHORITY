"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ExperienceWorldSpec } from "../../../data/experienceWorlds";
import type { IndexBook } from "../../../data/indexBooks";
import {
  CENTRAL_CLOSURE_QUOTE,
  OUTCOME_MESSAGES,
  getTemporalClosureSpec,
} from "../../../data/temporalClosures";
import { tvaAmbientAudio } from "../../../utils/tvaAmbientAudio";
import { FinalTimelineVisualization } from "./FinalTimelineVisualization";
import { TemporalMomentSeal } from "./TemporalMomentSeal";

type ClosureStage = "darkening" | "timeline" | "environment" | "report";

interface TemporalClosureExperienceProps {
  book: IndexBook;
  world: ExperienceWorldSpec;
  elapsedMs: number;
  durationMs: number;
  spentFormatted: string;
  isCompleted: boolean;
  completedStages: string[];
  recordedTimestampLabel: string;
  reducedMotion: boolean;
  skipIntro?: boolean;
  onExploreAnother: () => void;
  onReturnHome: () => void;
}

interface ConvergingParticle {
  x: number;
  y: number;
  angle: number;
  dist: number;
  speed: number;
  size: number;
  alpha: number;
}

export function TemporalClosureExperience({
  book,
  world,
  elapsedMs,
  durationMs,
  spentFormatted,
  isCompleted,
  completedStages,
  recordedTimestampLabel,
  reducedMotion,
  skipIntro = false,
  onExploreAnother,
  onReturnHome,
}: TemporalClosureExperienceProps) {
  const closure = useMemo(() => getTemporalClosureSpec(book.id), [book.id]);
  const outcome = isCompleted
    ? OUTCOME_MESSAGES.completed
    : OUTCOME_MESSAGES.endedEarly;

  const [stage, setStage] = useState<ClosureStage>(() =>
    skipIntro || reducedMotion ? "report" : "darkening",
  );
  const [soundMuted, setSoundMuted] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [parallax, setParallax] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cuePlayedRef = useRef(false);

  const hasEnvironmentRevealed =
    stage === "environment" || stage === "report";
  const hasTimelineRevealed =
    stage === "timeline" || stage === "environment" || stage === "report";
  const hasReportRevealed = stage === "report";
  const isMissingAsset = failedSrc === world.sessionBackground;

  // Choreographed multi-phase reveal sequence (fires strictly once on initial entry)
  useEffect(() => {
    if (skipIntro || reducedMotion) {
      const immediate = window.setTimeout(() => setStage("report"), 0);
      return () => window.clearTimeout(immediate);
    }

    const t1 = window.setTimeout(() => {
      setStage("timeline");
      if (!cuePlayedRef.current && !soundMuted) {
        cuePlayedRef.current = true;
        tvaAmbientAudio.playClosureCue(isCompleted);
      }
    }, 1150);

    const t2 = window.setTimeout(() => {
      setStage("environment");
    }, 2750);

    const t3 = window.setTimeout(() => {
      setStage("report");
    }, 3950);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [skipIntro, reducedMotion, isCompleted, soundMuted]);

  // Converging center particles during closure -> drifting embers afterward
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const count = 42;
    const particles: ConvergingParticle[] = Array.from(
      { length: count },
      (_, i) => {
        const s1 = Math.sin((i + 1) * 19.37) * 43758.54;
        const r1 = s1 - Math.floor(s1);
        const s2 = Math.sin((i + 1) * 41.13) * 28411.19;
        const r2 = s2 - Math.floor(s2);
        return {
          x: r1 * window.innerWidth,
          y: r2 * window.innerHeight,
          angle: (i / count) * Math.PI * 2,
          dist: 120 + r1 * 420,
          speed: 0.65 + r2 * 1.15,
          size: 1.2 + r1 * 2.2,
          alpha: 0.28 + r2 * 0.45,
        };
      },
    );

    let rafId = 0;

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        if (!reducedMotion) {
          if (stage === "darkening") {
            p.dist = Math.max(8, p.dist - p.speed * 4.2);
            p.x = cx + Math.cos(p.angle) * p.dist;
            p.y = cy + Math.sin(p.angle) * p.dist;
          } else {
            p.y -= p.speed * 0.38;
            p.x += Math.sin(p.angle) * 0.14;
            if (p.y < -12) {
              p.y = h + 12;
            }
          }
        }

        ctx.fillStyle = `rgba(${world.particleRgb}, ${Number(p.alpha.toFixed(2))})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [stage, reducedMotion, world.particleRgb]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    setParallax({ x: nx * -10, y: ny * -8 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#060402] text-[#F7EFE2]"
      role="dialog"
      aria-modal="true"
      aria-label={`TVA Temporal Closure — ${book.activity}`}
    >
      {/* ====================================================================
          PHASE 3 — 2.5D ACTIVITY-SPECIFIC CLOSING ENVIRONMENT
         ==================================================================== */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {!isMissingAsset ? (
          <div
            className="absolute inset-[-3%] transition-all ease-out"
            style={{
              opacity: hasEnvironmentRevealed
                ? isCompleted
                  ? 0.92
                  : 0.78
                : 0.08,
              transitionDuration: reducedMotion ? "200ms" : "1800ms",
              transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(${
                hasEnvironmentRevealed ? 1.03 : 1.08
              })`,
              filter: isCompleted
                ? "brightness(0.84) contrast(1.06) saturate(1.08)"
                : "brightness(0.68) contrast(1.05)",
            }}
          >
            <Image
              src={world.sessionBackground}
              alt={world.sessionAlt}
              fill
              priority
              unoptimized
              sizes="100vw"
              className="object-cover object-center"
              onError={() => {
                console.error(
                  "[TVA ClosureExperience] Missing session closing image:",
                  world.sessionBackground,
                );
                setFailedSrc(world.sessionBackground);
              }}
            />
          </div>
        ) : (
          <div
            data-missing-closure-asset={world.sessionBackground}
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 42%, ${closure.glowColor} 0%, rgba(20,14,8,0.92) 60%, #060402 100%)`,
            }}
          />
        )}

        {/* Volumetric Lighting Layer */}
        <div
          className="absolute inset-0 transition-opacity duration-1000"
          style={{
            opacity: hasEnvironmentRevealed ? 1 : 0.2,
            background: `linear-gradient(122deg, transparent 15%, ${closure.rayTint} 48%, transparent 82%)`,
          }}
        />

        {/* Completion Golden Energy Wave Sweep */}
        {isCompleted && hasEnvironmentRevealed && !reducedMotion && (
          <div
            className="absolute inset-0 opacity-35"
            style={{
              background: `radial-gradient(circle at 50% 35%, rgba(255,222,148,0.28), transparent 65%)`,
              animation: "tvaBreathSlow 6s ease-in-out infinite",
            }}
          />
        )}

        {/* Atmospheric Converging / Embers Canvas */}
        <canvas
          ref={particleCanvasRef}
          className="absolute inset-0 h-full w-full"
        />

        {/* Subtle Darkness Veil & Readability Contrast Gradient */}
        <div
          className="absolute inset-0 transition-opacity duration-1000"
          style={{
            background: hasEnvironmentRevealed
              ? "linear-gradient(180deg, rgba(6,4,2,0.72) 0%, rgba(6,4,2,0.44) 36%, rgba(6,4,2,0.82) 72%, rgba(5,4,2,0.95) 100%)"
              : "radial-gradient(circle at 50% 50%, rgba(18,12,6,0.76) 0%, rgba(5,4,2,0.97) 75%)",
          }}
        />
      </div>

      {/* ====================================================================
          FOREGROUND CINEMATIC CEREMONY & INTEGRATED TVA REPORT
         ==================================================================== */}
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-5xl flex-col justify-between gap-6 px-4 py-5 sm:px-8 sm:py-8">
        {/* TOP CLOSURE HUD: PROTOCOL STATUS + OPTIONAL SOUND + SKIP */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{
                backgroundColor: isCompleted ? "#B7F536" : "#E8B45C",
                boxShadow: isCompleted
                  ? "0 0 10px rgba(183,245,54,0.8)"
                  : "0 0 10px rgba(232,180,92,0.8)",
              }}
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#E8B45C] uppercase sm:text-[11px]">
              {hasReportRevealed
                ? outcome.systemBanner
                : "TVA // TEMPORAL CLOSURE PROTOCOL INITIATED"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextMuted = !soundMuted;
                setSoundMuted(nextMuted);
                if (nextMuted) {
                  tvaAmbientAudio.stop();
                } else {
                  tvaAmbientAudio.playClosureCue(isCompleted);
                }
              }}
              aria-pressed={!soundMuted}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D58A38]/40 bg-[#120D08]/80 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.15em] text-[#D8BA8B] uppercase backdrop-blur-md transition-colors hover:border-[#E8B45C] hover:text-[#FAF3E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
            >
              <span aria-hidden="true">{soundMuted ? "◎" : "◉"}</span>
              <span>AUDIO: {soundMuted ? "MUTED" : "ON"}</span>
            </button>

            {stage !== "report" && (
              <button
                type="button"
                onClick={() => setStage("report")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/20 bg-[#140F09]/80 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.15em] text-[#F5EDE0]/85 uppercase backdrop-blur-md transition-colors hover:border-[#E8B45C] hover:text-[#E8B45C]"
              >
                <span>SKIP SEQUENCE →</span>
              </button>
            )}
          </div>
        </header>

        {/* CENTER CEREMONY STAGE */}
        <main className="my-auto flex flex-col items-center gap-7 py-2 sm:gap-9">
          {/* STAGE 1 MESSAGE (DURING DARKENING PROTOCOL) */}
          {stage === "darkening" && (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="h-3 w-3 rounded-full bg-[#FFE29A] shadow-[0_0_28px_10px_rgba(246,194,94,0.45)]" />
              <p className="mt-6 font-mono text-xs font-semibold tracking-[0.26em] text-[#E8B45C] uppercase sm:text-sm">
                TVA // TEMPORAL CLOSURE PROTOCOL INITIATED
              </p>
              <p className="mt-2 font-mono text-[11px] tracking-[0.18em] text-[#B89F7A] uppercase">
                ARCHIVE {book.archiveNumber} {"//"} CALIBRATING FINAL TIMELINE
              </p>
            </div>
          )}

          {/* PHASE 2 — THE FINAL TIMELINE (EMERGES IN DARKNESS & PERSISTS INTO REPORT) */}
          {hasTimelineRevealed && (
            <section
              aria-label="TVA Final Timeline Visualization"
              className="w-full transition-all duration-1000"
            >
              <FinalTimelineVisualization
                elapsedMs={elapsedMs}
                durationMs={durationMs}
                spentFormatted={spentFormatted}
                isCompleted={isCompleted}
                completedStages={completedStages}
                animateFill={hasTimelineRevealed}
                reducedMotion={reducedMotion}
                glowColor={closure.glowColor}
              />
            </section>
          )}

          {/* PHASE 3 — ACTIVITY-SPECIFIC EMOTIONAL NARRATIVE ("THE MOMENT THAT REMAINS") */}
          {hasEnvironmentRevealed && (
            <section
              aria-label="The Moment That Remains"
              className="mx-auto max-w-3xl text-center transition-all duration-1000"
            >
              <span className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#E8B45C] uppercase sm:text-[11px]">
                ARCHIVE {book.archiveNumber} {"//"} {closure.atmosphereLabel}
              </span>
              <h2 className="mt-2.5 font-display text-2xl leading-tight font-bold tracking-wide text-[#FFF7E8] uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-4xl lg:text-[42px]">
                {closure.closingHeadline}
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#E6D7BE] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base">
                {closure.closingSupport}
              </p>
              <p className="mt-4 font-mono text-[10px] font-semibold tracking-[0.22em] text-[#B89F7A] uppercase">
                &ldquo;{CENTRAL_CLOSURE_QUOTE}&rdquo;
              </p>
            </section>
          )}

          {/* PHASE 4, 5, 6 — INTEGRATED OFFICIAL TEMPORAL RECORD + SEAL */}
          {hasReportRevealed && (
            <section
              aria-label="TVA Official Temporal Record"
              className="w-full border-t border-b border-[#D58A38]/35 bg-gradient-to-b from-[#120C07]/72 via-[#0C0805]/84 to-[#120C07]/72 px-4 py-6 backdrop-blur-md transition-opacity duration-1000 sm:px-8 sm:py-8"
            >
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                {/* LEFT / MAIN LEDGER REPORT */}
                <div className="lg:col-span-8 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D58A38]/25 pb-3">
                    <div>
                      <div className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#E8B45C] uppercase">
                        TVA // OFFICIAL TEMPORAL RECORD
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold tracking-[0.14em] text-[#FAF3E6] uppercase">
                        ARCHIVE {book.archiveNumber} {"//"} {book.activity}
                      </div>
                    </div>

                    <span
                      className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase"
                      style={{
                        borderColor: isCompleted
                          ? "rgba(183,245,54,0.6)"
                          : "rgba(232,180,92,0.55)",
                        backgroundColor: isCompleted
                          ? "rgba(183,245,54,0.12)"
                          : "rgba(213,138,56,0.14)",
                        color: isCompleted ? "#B7F536" : "#F4CB7D",
                      }}
                    >
                      {outcome.statusLabel}
                    </span>
                  </div>

                  {/* Phase 5 Distinct Encouraging Narrative */}
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-wide text-[#FAF3E6] uppercase sm:text-xl">
                      {outcome.headline}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#D8C7AC]">
                      {outcome.supporting}
                    </p>
                  </div>

                  {/* Technical Ledger Key-Value Grid with Golden Hairline Dividers */}
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[#D58A38]/20 pt-4 sm:grid-cols-2 md:grid-cols-3">
                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        TIME INVESTED
                      </dt>
                      <dd className="mt-0.5 font-mono text-lg font-bold text-[#FAF3E6] tabular-nums">
                        {isCompleted ? "60:00" : spentFormatted}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        MILESTONES COMPLETED
                      </dt>
                      <dd className="mt-0.5 font-mono text-lg font-bold text-[#E8B45C] tabular-nums">
                        {completedStages.length} / 4
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        STATUS
                      </dt>
                      <dd
                        className="mt-1 font-mono text-[11px] font-bold tracking-[0.1em] uppercase"
                        style={{ color: isCompleted ? "#B7F536" : "#F2C46D" }}
                      >
                        {isCompleted ? "COMPLETED" : "CONCLUDED EARLY"}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        MISSION
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs font-semibold text-[#F2E5CE] uppercase">
                        {book.activity}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        TEMPORAL INSTRUMENT
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs font-semibold text-[#E8B45C] uppercase">
                        {world.clockName}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[9px] tracking-[0.18em] text-[#9E8766] uppercase">
                        DATE &amp; TIME
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs text-[#D8C7AC] uppercase">
                        {recordedTimestampLabel}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* RIGHT COLUMN: PHASE 6 TVA AUTHORIZATION SEAL */}
                <div className="lg:col-span-4 flex justify-center border-t border-[#D58A38]/25 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                  <TemporalMomentSeal
                    isCompleted={isCompleted}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
            </section>
          )}
        </main>

        {/* PHASE 7 — FINAL NAVIGATION ACTIONS */}
        {hasReportRevealed && (
          <footer className="mx-auto flex w-full max-w-2xl flex-col gap-3 pb-2 sm:flex-row">
            <button
              type="button"
              onClick={onExploreAnother}
              className="group inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[5px] bg-[#B7F536] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.16em] text-[#14170E] uppercase shadow-[0_0_24px_rgba(183,245,54,0.3)] transition-all duration-200 hover:bg-[#C7FA58] hover:shadow-[0_0_34px_rgba(183,245,54,0.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              <span>EXPLORE ANOTHER POSSIBILITY</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </button>

            <button
              type="button"
              onClick={onReturnHome}
              className="group inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[5px] border border-[#D58A38]/55 bg-[#1B130B]/90 px-6 py-3.5 font-mono text-xs font-semibold tracking-[0.16em] text-[#E8B45C] uppercase backdrop-blur-md transition-all duration-200 hover:border-[#FFE19C] hover:bg-[#291C0E] hover:text-[#FFF2D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
            >
              <span>RETURN TO TVA</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
