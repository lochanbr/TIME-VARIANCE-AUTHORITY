"use client";

import type { ExperienceWorldSpec } from "../../../data/experienceWorlds";
import {
  ChromaticTemporalEngine,
  ConnectionChronometer,
  DreamforgeChronometer,
  ExplorersAstrolabe,
  KnowledgeOrrery,
  PrecisionEngine,
  type ClockMechanismProps,
} from "./ClocksSetA";
import {
  KineticPowerChronometer,
  MemoryCapsuleChronometer,
  ResonanceChronometer,
  SocialConstellationClock,
  StillnessOrbit,
  StrategistsChronograph,
} from "./ClocksSetB";

interface TemporalWorldClockProps {
  world: ExperienceWorldSpec;
  remainingFormatted: string;
  progressRatio: number;
  elapsedMinutes: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  reducedMotion: boolean;
}

export function TemporalWorldClock({
  world,
  remainingFormatted,
  progressRatio,
  elapsedMinutes,
  isRunning,
  isPaused,
  isCompleted,
  reducedMotion,
}: TemporalWorldClockProps) {
  const mechanismProps: ClockMechanismProps = {
    progressRatio,
    elapsedMinutes,
    isRunning,
    isPaused,
    isCompleted,
    reducedMotion,
  };

  let mechanism: React.ReactNode;
  switch (world.clockVariant) {
    case "connection-chronometer":
      mechanism = <ConnectionChronometer {...mechanismProps} />;
      break;
    case "dreamforge-chronometer":
      mechanism = <DreamforgeChronometer {...mechanismProps} />;
      break;
    case "knowledge-orrery":
      mechanism = <KnowledgeOrrery {...mechanismProps} />;
      break;
    case "precision-engine":
      mechanism = <PrecisionEngine {...mechanismProps} />;
      break;
    case "chromatic-engine":
      mechanism = <ChromaticTemporalEngine {...mechanismProps} />;
      break;
    case "explorers-astrolabe":
      mechanism = <ExplorersAstrolabe {...mechanismProps} />;
      break;
    case "kinetic-chronometer":
      mechanism = <KineticPowerChronometer {...mechanismProps} />;
      break;
    case "stillness-orbit":
      mechanism = <StillnessOrbit {...mechanismProps} />;
      break;
    case "social-constellation":
      mechanism = <SocialConstellationClock {...mechanismProps} />;
      break;
    case "strategist-chronograph":
      mechanism = <StrategistsChronograph {...mechanismProps} />;
      break;
    case "resonance-chronometer":
      mechanism = <ResonanceChronometer {...mechanismProps} />;
      break;
    case "memory-capsule":
      mechanism = <MemoryCapsuleChronometer {...mechanismProps} />;
      break;
  }

  return (
    <div
      className="relative mx-auto flex h-[300px] w-[300px] items-center justify-center sm:h-[360px] sm:w-[360px] lg:h-[400px] lg:w-[400px] xl:h-[420px] xl:w-[420px]"
      aria-label={`${world.clockName} — Remaining ${remainingFormatted}`}
    >
      <div
        className="pointer-events-none absolute inset-[10%] rounded-full blur-2xl transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle, ${world.glowRgba} 0%, rgba(0,0,0,0) 72%)`,
          opacity: isPaused ? 0.45 : 0.95,
        }}
      />

      <div className="relative h-full w-full">{mechanism}</div>

      <div
        className="pointer-events-none absolute left-1/2 top-1/2 z-20 flex h-[142px] w-[142px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border bg-[#0E0B07]/88 px-3 text-center backdrop-blur-md sm:h-[164px] sm:w-[164px] lg:h-[176px] lg:w-[176px]"
        style={{
          borderColor: isPaused
            ? "rgba(232,180,92,0.55)"
            : `${world.primaryHex}88`,
          boxShadow: `inset 0 0 24px rgba(0,0,0,0.78), 0 0 28px ${world.glowRgba}`,
        }}
      >
        <span
          className="font-mono text-[8.5px] font-semibold tracking-[0.22em] uppercase sm:text-[9px]"
          style={{
            color: isCompleted
              ? "#B7F536"
              : isPaused
                ? "#F2C26D"
                : world.primaryHex,
          }}
        >
          {isCompleted
            ? "SESSION COMPLETE"
            : isPaused
              ? "TEMPORAL SESSION PAUSED"
              : "TIME REMAINING"}
        </span>

        <div
          className="mt-1 font-mono text-[38px] leading-none font-bold tracking-[0.05em] tabular-nums sm:text-[46px] lg:text-[50px]"
          style={{
            color: isPaused ? "#D8C5A0" : "#F8F0E1",
            textShadow: isPaused
              ? "none"
              : `0 0 18px ${world.glowRgba}`,
          }}
        >
          {remainingFormatted}
        </div>

        <span className="mt-1.5 font-mono text-[9px] tracking-[0.16em] text-[#B89F7A] uppercase tabular-nums sm:text-[9.5px]">
          {isCompleted
            ? "60 / 60 MIN RECORDED"
            : `MIN ${String(Math.min(60, Math.floor(elapsedMinutes))).padStart(2, "0")} / 60`}
        </span>
      </div>
    </div>
  );
}
