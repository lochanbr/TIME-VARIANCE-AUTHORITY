"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type {
  AmbientMotionKind,
  ExperienceWorldSpec,
} from "../../data/experienceWorlds";

interface TemporalWorldBackdropProps {
  world: ExperienceWorldSpec;
  paused: boolean;
  reducedMotion: boolean;
}

interface WorldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function createSeededParticles(
  count: number,
  width: number,
  height: number,
  kind: AmbientMotionKind,
): WorldParticle[] {
  let seed = kind
    .split("")
    .reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 17), 1337);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  return Array.from({ length: count }, () => {
    const r1 = rand();
    const r2 = rand();
    const r3 = rand();
    const r4 = rand();

    let vx = (r3 - 0.5) * 0.25;
    let vy = -0.15 - r4 * 0.28;
    let size = 1.4 + r3 * 2.4;

    if (kind === "sanctuary-breeze") {
      vx = -0.06;
      vy = 0.75 + r4 * 0.9;
      size = 1.1 + r3 * 1.1;
    } else if (kind === "workshop-sparks" || kind === "memory-embers") {
      vx = (r3 - 0.5) * 0.45;
      vy = -0.32 - r4 * 0.5;
      size = 1.2 + r3 * 2.1;
    } else if (kind === "cafe-bokeh" || kind === "studio-pigment") {
      vx = (r3 - 0.5) * 0.16;
      vy = -0.08 - r4 * 0.16;
      size = 3.2 + r3 * 7.5;
    } else if (kind === "holo-grid" || kind === "kinetic-grid") {
      vx = (r3 > 0.5 ? 1 : -1) * (0.18 + r4 * 0.25);
      vy = 0;
      size = 1.8 + r3 * 2;
    }

    return {
      x: r1 * width,
      y: r2 * height,
      vx,
      vy,
      size,
      alpha: 0.18 + r4 * 0.5,
      phase: r1 * Math.PI * 2,
    };
  });
}

export function TemporalWorldBackdrop({
  world,
  paused,
  reducedMotion,
}: TemporalWorldBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const playState = paused || reducedMotion ? "paused" : "running";
  const isMissingSessionAsset = failedSrc === world.sessionBackground;

  useEffect(() => {
    const canvas = canvasRef.current;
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

    const particles = createSeededParticles(
      world.motionKind === "sanctuary-breeze" ? 26 : 38,
      window.innerWidth,
      window.innerHeight,
      world.motionKind,
    );

    let rafId = 0;
    let tick = 0;

    const drawFrame = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (!paused && !reducedMotion) {
        tick += 0.018;
      }

      for (const p of particles) {
        if (!paused && !reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.y < -16) p.y = h + 16;
          if (p.y > h + 16) p.y = -16;
          if (p.x < -16) p.x = w + 16;
          if (p.x > w + 16) p.x = -16;
        }

        const shimmer = 0.65 + 0.35 * Math.sin(tick + p.phase);
        const alpha = Number((p.alpha * shimmer).toFixed(3));
        ctx.fillStyle = `rgba(${world.particleRgb}, ${alpha})`;

        if (world.motionKind === "sanctuary-breeze") {
          ctx.strokeStyle = `rgba(${world.particleRgb}, ${alpha * 0.65})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 1.5, p.y + 12);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!paused && !reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [world, paused, reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080604]"
      aria-hidden="true"
    >
      {!isMissingSessionAsset ? (
        <div
          className="absolute inset-[-3%]"
          style={{
            animation: reducedMotion
              ? "none"
              : "tvaBackdropDrift 34s ease-in-out infinite",
            animationPlayState: playState,
            filter: paused
              ? "brightness(0.55) saturate(0.72)"
              : "brightness(0.76) contrast(1.06)",
            transition: "filter 600ms ease",
          }}
        >
          <Image
            key={world.sessionBackground}
            src={world.sessionBackground}
            alt={world.sessionAlt}
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover object-center"
            onError={() => {
              console.error(
                "[TVA TemporalSession] Missing or unloadable sessionBackground asset:",
                world.sessionBackground,
              );
              setFailedSrc(world.sessionBackground);
            }}
          />
        </div>
      ) : (
        /* Deliberate temporary fallback — NEVER silently substitutes book artwork */
        <div
          data-missing-session-asset={world.sessionBackground}
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${world.glowRgba} 0%, rgba(20,14,8,0.92) 55%, #070503 100%)`,
          }}
        >
          <div className="absolute bottom-3 left-4 font-mono text-[10px] tracking-[0.16em] text-[#E8B45C]/70 uppercase">
            SESSION ENVIRONMENT UNAVAILABLE {"//"} {world.sessionBackground}
          </div>
        </div>
      )}

      {(world.motionKind === "horizon-rays" ||
        world.motionKind === "library-dust" ||
        world.motionKind === "curtains-warmth") && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(115deg, rgba(0,0,0,0) 20%, ${world.glowRgba} 48%, rgba(0,0,0,0) 76%)`,
            animation: reducedMotion
              ? "none"
              : "tvaRaySweep 16s ease-in-out infinite",
            animationPlayState: playState,
          }}
        />
      )}

      {(world.motionKind === "mountain-clouds" ||
        world.motionKind === "sanctuary-breeze") && (
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse 75% 28% at 50% 72%, rgba(255,244,218,0.16), transparent 72%)",
            animation: reducedMotion
              ? "none"
              : "tvaCloudDrift 30s ease-in-out infinite",
            animationPlayState: playState,
          }}
        />
      )}

      {(world.motionKind === "holo-grid" ||
        world.motionKind === "kinetic-grid") && (
        <div
          className="absolute inset-0 opacity-22"
          style={{
            backgroundImage: `linear-gradient(to right, ${world.primaryHex}22 1px, transparent 1px), linear-gradient(to bottom, ${world.primaryHex}22 1px, transparent 1px)`,
            backgroundSize: "52px 52px",
            maskImage:
              "radial-gradient(circle at 50% 48%, rgba(0,0,0,0.85) 20%, transparent 78%)",
          }}
        />
      )}

      {world.motionKind === "sound-shimmer" && (
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${world.glowRgba}, transparent 68%)`,
            animation: reducedMotion
              ? "none"
              : "tvaBreathSlow 5s ease-in-out infinite",
            animationPlayState: playState,
          }}
        />
      )}

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(8,6,4,0.22) 0%, rgba(8,6,4,0.68) 62%, rgba(6,5,3,0.92) 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            "linear-gradient(to top, rgba(6,5,3,0.95) 0%, rgba(6,5,3,0.72) 55%, rgba(6,5,3,0) 100%)",
        }}
      />
    </div>
  );
}
