"use client";

import { useEffect, useRef, useState } from "react";

interface ChronalClosureCeremonyProps {
  archiveNumber: string;
  activity: string;
  spentFormatted: string;
  elapsedMs: number;
  durationMs: number;
  isCompleted: boolean;
  clockName: string;
  glowColor: string;
  reducedMotion: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuart(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

const PHASE_LABELS = [
  "CALIBRATING TEMPORAL MATRIX",
  "ENGAGING CHRONAL IRIS LOCK",
  "CRYSTALLIZING FINAL TIMELINE",
] as const;

/**
 * Multi-beat TVA Chronal Seal & Timeline Extraction animation shown when ending a session.
 * Replaces the static single-dot placeholder with an articulated closing iris,
 * counter-rotating astrolabe rings, shockwave pulse, and horizontal thread extraction.
 */
export function ChronalClosureCeremony({
  archiveNumber,
  activity,
  spentFormatted,
  elapsedMs,
  durationMs,
  isCompleted,
  clockName,
  glowColor,
  reducedMotion,
}: ChronalClosureCeremonyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);

  const ratio = isCompleted ? 1 : clamp(elapsedMs / Math.max(1, durationMs), 0, 1);
  const pct = Math.round(ratio * 100);

  useEffect(() => {
    if (reducedMotion) return;
    const t1 = window.setTimeout(() => setPhaseIdx(1), 780);
    const t2 = window.setTimeout(() => setPhaseIdx(2), 1520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const startTs = performance.now();
    const durationSec = 2.35;

    const drawFrame = (nowMs: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const elapsedSec = reducedMotion ? 1.8 : Math.min(durationSec + 0.5, (nowMs - startTs) / 1000);
      const u = clamp(elapsedSec / durationSec, 0, 1);

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w * 0.28, h * 0.34, 118);

      const accentStroke = isCompleted ? "#B7F536" : "#FFB52E";
      const accentRgba = isCompleted ? "183, 245, 54" : "255, 181, 46";

      // 1. Soft Ambient Volumetric Halo behind Chronal Vault
      const haloR = baseR * (1.25 + 0.45 * easeOutCubic(u));
      const haloGrad = ctx.createRadialGradient(cx, cy, baseR * 0.12, cx, cy, haloR);
      haloGrad.addColorStop(0, `rgba(${accentRgba}, ${0.28 + 0.16 * Math.sin(u * Math.PI)})`);
      haloGrad.addColorStop(0.5, "rgba(213, 138, 56, 0.12)");
      haloGrad.addColorStop(1, "rgba(6, 4, 2, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Horizontal Timeline Crystallization Beam (shoots outward at u >= 0.56)
      if (u > 0.54) {
        const beamU = easeOutCubic((u - 0.54) / 0.42);
        const halfSpan = (w * 0.46) * beamU;

        const lineGrad = ctx.createLinearGradient(cx - halfSpan, cy, cx + halfSpan, cy);
        lineGrad.addColorStop(0, "rgba(232, 180, 92, 0)");
        lineGrad.addColorStop(0.2, `rgba(${accentRgba}, 0.72)`);
        lineGrad.addColorStop(0.5, "#FFF4CE");
        lineGrad.addColorStop(0.8, `rgba(${accentRgba}, 0.72)`);
        lineGrad.addColorStop(1, "rgba(232, 180, 92, 0)");

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - halfSpan, cy);
        ctx.lineTo(cx + halfSpan, cy);
        ctx.stroke();

        // 4 Diamond Milestone Constellation Nodes along extracted horizon
        const nodeFractions = [-0.88, -0.56, 0.56, 0.88];
        for (let i = 0; i < nodeFractions.length; i += 1) {
          const nf = nodeFractions[i];
          const nx = cx + nf * halfSpan;
          const fade = clamp((beamU - 0.18) * 1.4, 0, 1);
          if (fade > 0.02) {
            ctx.save();
            ctx.translate(nx, cy);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = `rgba(${accentRgba}, ${0.85 * fade})`;
            ctx.fillRect(-3.5, -3.5, 7, 7);
            ctx.restore();
          }
        }
      }

      // 3. Expanding Lock Shockwave Rings (trigger around iris lock u = 0.48)
      if (u >= 0.46 && u <= 0.92) {
        const waveU = (u - 0.46) / 0.46;
        const ringR = baseR * (0.72 + waveU * 1.65);
        const waveAlpha = Math.sin(waveU * Math.PI) * 0.75;
        ctx.strokeStyle = `rgba(${accentRgba}, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 3.2 * (1 - waveU));
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Outer Chronal Ring (60 fine ticks + 12 major ticks rotating clockwise)
      const appear = easeOutCubic(u / 0.35);
      const outerSpin = elapsedSec * 0.45 * (1 - 0.45 * smoothClamp((u - 0.65) / 0.35));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.84 + 0.16 * appear, 0.84 + 0.16 * appear);
      ctx.rotate(outerSpin);
      ctx.globalAlpha = appear;

      ctx.strokeStyle = "rgba(213, 138, 56, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 60; i += 1) {
        const ang = (i / 60) * Math.PI * 2;
        const isMajor = i % 5 === 0;
        const rIn = baseR - (isMajor ? 10 : 5);
        ctx.strokeStyle = isMajor ? "#FFE19C" : "rgba(213, 138, 56, 0.45)";
        ctx.lineWidth = isMajor ? 1.8 : 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * baseR, Math.sin(ang) * baseR);
        ctx.stroke();
      }
      ctx.restore();

      // 5. Mid Counter-Rotating Segmented Ring
      const innerSpin = -elapsedSec * 0.78;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(innerSpin);
      ctx.globalAlpha = appear * 0.92;
      ctx.strokeStyle = accentStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([16, 10, 5, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.79, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 6. 8-Blade Articulated Mechanical TVA Iris Closure (closes 0.15->0.50, locks, then re-opens)
      const irisClose = easeInOutQuart((u - 0.12) / 0.38);
      const irisOpen = easeOutCubic((u - 0.54) / 0.36);
      const bladeClosedAmt = clamp(irisClose - irisOpen * 0.95, 0, 1);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.74, 0, Math.PI * 2);
      ctx.clip();

      // Vault inner obsidian backdrop
      ctx.fillStyle = "rgba(12, 8, 4, 0.92)";
      ctx.fillRect(-baseR, -baseR, baseR * 2, baseR * 2);

      const bladeCount = 8;
      for (let i = 0; i < bladeCount; i += 1) {
        const ang = (i / bladeCount) * Math.PI * 2 + outerSpin * 0.4;
        ctx.save();
        ctx.rotate(ang);
        const swing = -0.78 + bladeClosedAmt * 0.62;
        ctx.translate(baseR * 0.72, 0);
        ctx.rotate(swing);

        ctx.fillStyle = "rgba(38, 25, 12, 0.94)";
        ctx.strokeStyle = "rgba(232, 180, 92, 0.65)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-baseR * 0.88, -baseR * 0.32);
        ctx.lineTo(-baseR * 0.88, baseR * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 7. Central Core Readout Ring + Time Lock Emblem
      const corePulse = 0.94 + 0.06 * Math.sin(elapsedSec * 7.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(corePulse, corePulse);

      ctx.fillStyle = "rgba(14, 10, 5, 0.92)";
      ctx.strokeStyle = u >= 0.48 ? accentStroke : "#E8B45C";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live Circular Progress Arc around Core Readout
      const sweepEnd = -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, ratio * easeOutCubic(u / 0.65));
      ctx.strokeStyle = accentStroke;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.46, -Math.PI / 2, sweepEnd);
      ctx.stroke();

      // Time Stamp inside Vault Core
      ctx.fillStyle = "#FFF5DF";
      ctx.font = `700 ${Math.round(baseR * 0.2)}px "Spline Sans Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isCompleted ? "60:00" : spentFormatted, 0, -baseR * 0.04);

      ctx.fillStyle = accentStroke;
      ctx.font = `600 ${Math.round(baseR * 0.1)}px "Spline Sans Mono", monospace`;
      ctx.fillText(`${pct}% SEALED`, 0, baseR * 0.14);
      ctx.restore();

      if (!reducedMotion && elapsedSec < durationSec + 0.45) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [isCompleted, pct, ratio, reducedMotion, spentFormatted]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center py-4 text-center sm:py-6">
      {/* Subtle radial anchor behind instrument */}
      <div className="relative w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${glowColor} 0%, rgba(213,138,56,0.08) 60%, transparent 100%)`,
          }}
        />
        <canvas
          ref={canvasRef}
          className="relative mx-auto block h-[270px] w-full sm:h-[320px]"
          aria-hidden="true"
        />
      </div>

      {/* Live TVA Instrument Telemetry */}
      <div className="mt-2 flex flex-col items-center gap-2">
        <p className="font-mono text-xs font-semibold tracking-[0.26em] text-[#E8B45C] uppercase sm:text-sm">
          {PHASE_LABELS[phaseIdx]}
        </p>
        <p className="font-mono text-[10px] tracking-[0.18em] text-[#B89F7A] uppercase sm:text-[11px]">
          {`ARCHIVE ${archiveNumber} // ${activity} • ${clockName}`}
        </p>

        {/* Precision sealing bar */}
        <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-[width] duration-700 ease-out"
            style={{
              width: phaseIdx === 0 ? "34%" : phaseIdx === 1 ? "72%" : "100%",
              backgroundColor: isCompleted ? "#B7F536" : "#FFB52E",
              boxShadow: isCompleted
                ? "0 0 12px rgba(183,245,54,0.8)"
                : "0 0 12px rgba(255,181,46,0.75)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function smoothClamp(v: number): number {
  const x = clamp(v, 0, 1);
  return x * x * (3 - 2 * x);
}
