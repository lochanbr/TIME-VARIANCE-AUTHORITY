"use client";

import { memo, useEffect, useRef } from "react";

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
  color: string;
  zDepth: number;
  drift: number;
}

interface FloatingGlyph {
  text: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  depth: number;
}

interface Spark {
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  speed: number;
  isLime: boolean;
}

const SYMBOLS = ["24:00", "25:00", "+60", "XII", "XXIV", "XXV", "00:60", "ΔT", "15", "30", "45", "60"];

interface TimeDimensionBackdropProps {
  paused?: boolean;
}

export const TimeDimensionBackdrop = memo(function TimeDimensionBackdrop({
  paused = false,
}: TimeDimensionBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef<boolean>(paused);
  const resumeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) {
      resumeLoopRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = { targetX: 0, targetY: 0, curX: 0, curY: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      mouse.targetX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      mouse.targetY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const isMobile = width < 768;
    const particleCount = isMobile ? 65 : 130;

    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 90 + Math.random() * Math.max(width, height) * 0.52,
      speed: (0.04 + Math.random() * 0.12) * (i % 3 === 0 ? -1 : 1),
      size: 0.8 + Math.random() * 1.9,
      alpha: 0.16 + Math.random() * 0.55,
      color: i % 9 === 0 ? "#B7F536" : i % 2 === 0 ? "#FFB347" : "#FF8A35",
      zDepth: 0.4 + Math.random() * 0.9,
      drift: Math.random() * Math.PI * 2,
    }));

    const glyphs: FloatingGlyph[] = Array.from({ length: isMobile ? 8 : 14 }, (_, i) => ({
      text: SYMBOLS[i % SYMBOLS.length],
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.06 - Math.random() * 0.12,
      alpha: 0.045 + Math.random() * 0.065,
      size: 10 + Math.floor(Math.random() * 5),
      depth: 0.5 + Math.random() * 0.8,
    }));

    const sparks: Spark[] = [];
    let lastTs = performance.now();
    let running = false;

    const drawFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (pausedRef.current) {
        running = false;
        return;
      }

      // Smooth pointer parallax
      mouse.curX += (mouse.targetX - mouse.curX) * 0.04;
      mouse.curY += (mouse.targetY - mouse.curY) * 0.04;

      // Center-right vortex origin on desktop; balanced lower-center on mobile
      const desktopLayout = width >= 1024;
      const vx = (desktopLayout ? width * 0.69 : width * 0.5) + mouse.curX * 14;
      const vy = (desktopLayout ? height * 0.5 : height * 0.68) + mouse.curY * 10;

      // 1. Deep #08090B to #151719 space base
      ctx.fillStyle = "#08090B";
      ctx.fillRect(0, 0, width, height);

      const spaceGrad = ctx.createRadialGradient(vx, vy, 20, vx, vy, Math.max(width, height) * 0.85);
      spaceGrad.addColorStop(0, "rgba(255, 138, 53, 0.16)");
      spaceGrad.addColorStop(0.24, "rgba(255, 179, 71, 0.07)");
      spaceGrad.addColorStop(0.48, "rgba(21, 23, 25, 0.72)");
      spaceGrad.addColorStop(1, "rgba(8, 9, 11, 0.98)");
      ctx.fillStyle = spaceGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Gentle volumetric light rays radiating softly from the vortex
      ctx.save();
      ctx.translate(vx, vy);
      const rayRotation = reducedMotion ? 0 : ts * 0.00004;
      ctx.rotate(rayRotation);
      for (let r = 0; r < 6; r++) {
        ctx.rotate(Math.PI / 3);
        const rayGrad = ctx.createLinearGradient(0, 0, Math.max(width, height) * 0.55, 0);
        rayGrad.addColorStop(0, "rgba(255, 179, 71, 0.05)");
        rayGrad.addColorStop(0.5, "rgba(255, 138, 53, 0.015)");
        rayGrad.addColorStop(1, "rgba(8, 9, 11, 0)");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.max(width, height) * 0.55, -36);
        ctx.lineTo(Math.max(width, height) * 0.55, 36);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Faint floating numerical markings & timeline symbols
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const g of glyphs) {
        if (!reducedMotion) {
          g.x += g.vx;
          g.y += g.vy;
          if (g.y < -30) {
            g.y = height + 30;
            g.x = Math.random() * width;
          }
          if (g.x < -40) g.x = width + 40;
          if (g.x > width + 40) g.x = -40;
        }
        const px = g.x - mouse.curX * 16 * g.depth;
        const py = g.y - mouse.curY * 12 * g.depth;
        ctx.font = `500 ${g.size}px monospace`;
        ctx.fillStyle = `rgba(255, 179, 71, ${g.alpha.toFixed(3)})`;
        ctx.fillText(g.text, px, py);
      }
      ctx.restore();

      // 4. Concentric golden-orange vortex energy trails & distortion rings
      const baseR = Math.min(width, height) * (desktopLayout ? 0.28 : 0.24);
      const ringRadii = [baseR * 0.92, baseR * 1.18, baseR * 1.48, baseR * 1.84];

      for (let i = 0; i < ringRadii.length; i++) {
        const radius = ringRadii[i];
        const dir = i % 2 === 0 ? 1 : -1;
        const rot = reducedMotion ? i * 0.6 : ts * 0.00018 * dir * (1 + i * 0.15);

        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(rot);

        // Faint continuous orbital track
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.04, radius * 0.96, 0.15 * i, 0, Math.PI * 2);
        ctx.strokeStyle = i === 1 ? "rgba(183, 245, 54, 0.08)" : "rgba(255, 138, 53, 0.11)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Thin glowing light trail arc following ring rotation
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.04, radius * 0.96, 0.15 * i, 0, Math.PI * 0.55);
        ctx.strokeStyle = i === 1 ? "rgba(183, 245, 54, 0.28)" : "rgba(255, 179, 71, 0.34)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Orbiting glowing particles with parallax
      for (const p of particles) {
        if (!reducedMotion) {
          p.angle += p.speed * dt;
        }
        const wave = Math.sin(ts * 0.0008 + p.drift) * 6;
        const rx = (p.radius + wave) * 1.05;
        const ry = (p.radius + wave) * 0.92;
        const px = vx + Math.cos(p.angle) * rx - mouse.curX * 18 * p.zDepth;
        const py = vy + Math.sin(p.angle) * ry - mouse.curY * 14 * p.zDepth;

        // Avoid cluttering far-left headline readability
        const leftFade = desktopLayout && px < width * 0.42 ? Math.max(0.22, px / (width * 0.42)) : 1;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * leftFade;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 6. Occasional crisp energy sparks around the central clock perimeter
      if (!reducedMotion && Math.random() < 0.14 && sparks.length < 18) {
        sparks.push({
          angle: Math.random() * Math.PI * 2,
          radius: baseR * (0.85 + Math.random() * 0.35),
          life: 0,
          maxLife: 0.6 + Math.random() * 0.8,
          speed: 28 + Math.random() * 44,
          isLime: Math.random() < 0.22,
        });
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const progress = s.life / s.maxLife;
        const r = s.radius + s.speed * s.life;
        const sx = vx + Math.cos(s.angle) * r;
        const sy = vy + Math.sin(s.angle) * r;
        const ex = vx + Math.cos(s.angle) * (r + 8);
        const ey = vy + Math.sin(s.angle) * (r + 8);

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = s.isLime
          ? `rgba(183, 245, 54, ${(1 - progress) * 0.7})`
          : `rgba(255, 179, 71, ${(1 - progress) * 0.75})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 7. Left-side readability protection gradient so hero headline & copy stay razor-sharp
      if (desktopLayout) {
        const leftGuard = ctx.createLinearGradient(0, 0, width * 0.56, 0);
        leftGuard.addColorStop(0, "rgba(8, 9, 11, 0.86)");
        leftGuard.addColorStop(0.65, "rgba(8, 9, 11, 0.45)");
        leftGuard.addColorStop(1, "rgba(8, 9, 11, 0)");
        ctx.fillStyle = leftGuard;
        ctx.fillRect(0, 0, width * 0.56, height);
      }

      if (!reducedMotion && !pausedRef.current) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        running = false;
      }
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      lastTs = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    };

    resumeLoopRef.current = startLoop;
    startLoop();

    return () => {
      running = false;
      resumeLoopRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 w-full h-full"
    />
  );
});
