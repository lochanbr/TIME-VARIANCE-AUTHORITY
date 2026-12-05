"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  UNWRITTEN_POSSIBILITIES,
  type UnwrittenPossibility,
} from "../../data/unwrittenTimeline";

const TOTAL_CARDS = UNWRITTEN_POSSIBILITIES.length;
const BASE_CYCLE_RATE = 0.038; // Full corridor traversal every ~26.3s (smooth, majestic pace)

function computeDepthOpacity(t: number): number {
  if (t < 0.03) return 0;
  if (t < 0.16) return (t - 0.03) / 0.13;
  if (t > 0.88) return Math.max(0, 1 - (t - 0.88) / 0.12);
  return 1;
}

export function UnwrittenTimelineExperience() {
  const router = useRouter();

  const [entered, setEntered] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedPossibility, setSelectedPossibility] =
    useState<UnwrittenPossibility | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const corridorCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const phaseRef = useRef<number>(0);
  const targetSpeedMultRef = useRef<number>(1);
  const currentSpeedMultRef = useRef<number>(1);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Cinematic entry reveal + reduced-motion sync
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    const tEnter = window.setTimeout(() => {
      syncMotion();
      setEntered(true);
    }, 30);

    mq.addEventListener("change", syncMotion);
    return () => {
      window.clearTimeout(tEnter);
      mq.removeEventListener("change", syncMotion);
    };
  }, []);

  // Gentle velocity modulation on card hover or modal inspection (never abruptly stops/resets)
  useEffect(() => {
    if (selectedPossibility) {
      targetSpeedMultRef.current = 0.14;
    } else if (hoveredId) {
      targetSpeedMultRef.current = 0.42;
    } else {
      targetSpeedMultRef.current = 1;
    }
  }, [hoveredId, selectedPossibility]);

  // Escape closes inspection popup cleanly
  useEffect(() => {
    if (!selectedPossibility) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPossibility(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedPossibility]);

  // Centralized 60 FPS infinite dual-stream 3D corridor transform loop (ZERO per-frame React state updates)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const updateCardTransforms = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const stageEl = stageRef.current;
      const vw = stageEl?.clientWidth ?? window.innerWidth;
      const vh = stageEl?.clientHeight ?? window.innerHeight;
      const isMobile = vw < 640;
      const isTablet = vw >= 640 && vw < 1024;

      if (!reducedMotion) {
        currentSpeedMultRef.current +=
          (targetSpeedMultRef.current - currentSpeedMultRef.current) *
          Math.min(1, dt * 6);
        phaseRef.current =
          (phaseRef.current + dt * BASE_CYCLE_RATE * currentSpeedMultRef.current) %
          1;
      }

      currentTiltRef.current.x +=
        (pointerTiltRef.current.x - currentTiltRef.current.x) *
        Math.min(1, dt * 4);
      currentTiltRef.current.y +=
        (pointerTiltRef.current.y - currentTiltRef.current.y) *
        Math.min(1, dt * 4);

      const maxSpreadX = isMobile ? vw * 0.34 : isTablet ? vw * 0.41 : vw * 0.43;
      const minSpreadX = isMobile ? vw * 0.04 : vw * 0.05;
      const spreadYRange = isMobile ? vh * 0.28 : vh * 0.21;

      for (let i = 0; i < TOTAL_CARDS; i += 1) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const baseOffset = i / TOTAL_CARDS;
        const t = reducedMotion ? baseOffset : (phaseRef.current + baseOffset) % 1;
        const side = i % 2 === 0 ? -1 : 1; // Alternating strictly Left (-1) & Right (+1) mirrored streams

        // Non-linear perspective acceleration as cards approach the camera
        const d = Math.pow(t, 1.85);
        const rawOpacity = computeDepthOpacity(t);

        // Tablet/mobile card density optimization: skip faint distant slots seamlessly
        const densityHidden = (isMobile || isTablet) && i % 3 === 2 && t < 0.25;
        const opacity = densityHidden ? 0 : rawOpacity;

        const x =
          side * (minSpreadX + d * maxSpreadX) +
          currentTiltRef.current.x * (8 + d * 24);
        const y =
          (isMobile ? -82 : -46) +
          d * spreadYRange +
          currentTiltRef.current.y * (6 + d * 18);
        const scale = (isMobile ? 0.2 : 0.16) + d * (isMobile ? 0.78 : 1.06);
        const rotY = side * (-42 + d * 28);
        const rotZ = side * (-3.2 + d * 2.4);

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0px) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(10 + d * 80));
        el.style.pointerEvents = opacity > 0.28 ? "auto" : "none";
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(updateCardTransforms);
      }
    };

    updateCardTransforms(performance.now());
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Subtle outward radial dust particles flowing from the vanishing point
  useEffect(() => {
    const canvas = corridorCanvasRef.current;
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

    const particles = Array.from({ length: 48 }, (_, idx) => {
      const angle = ((idx * 137.5) % 360) * (Math.PI / 180);
      return {
        angle,
        distRatio: (idx % 12) / 12,
        speed: 0.0022 + (idx % 5) * 0.00045,
        size: 0.9 + (idx % 3) * 0.65,
        isLime: idx % 9 === 0,
      };
    });

    let rafId = 0;

    const renderParticles = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h * 0.48;
      const maxR = Math.hypot(cx, cy);

      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        if (!reducedMotion) {
          p.distRatio = (p.distRatio + p.speed) % 1;
        }
        const r = Math.pow(p.distRatio, 1.7) * maxR;
        const px = cx + Math.cos(p.angle) * r;
        const py = cy + Math.sin(p.angle) * r;
        const alpha = Math.min(0.65, Math.sin(p.distRatio * Math.PI) * 0.72);

        ctx.fillStyle = p.isLime
          ? `rgba(183, 245, 54, ${alpha.toFixed(2)})`
          : `rgba(244, 194, 108, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (0.6 + p.distRatio * 1.1), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderParticles);
      }
    };

    renderParticles();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    pointerTiltRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const navigateSmoothly = useCallback(
    (targetUrl: string) => {
      if (exiting) return;
      try {
        window.sessionStorage.setItem("tva_return_to_homepage", "1");
      } catch {
        // Ignore storage restrictions
      }
      setExiting(true);
      window.setTimeout(
        () => {
          router.push(targetUrl);
        },
        reducedMotion ? 80 : 280,
      );
    },
    [exiting, reducedMotion, router],
  );

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      className={`relative h-[100dvh] w-full overflow-hidden bg-[#060503] text-[#F7EFE2] select-none transition-opacity ${
        reducedMotion ? "duration-150" : "duration-500"
      } ${entered && !exiting ? "opacity-100" : "opacity-0"}`}
      style={{
        perspective: "1100px",
        perspectiveOrigin: "50% 48%",
      }}
    >
      {/* ====================================================================
          TVA ARCHITECTURAL CORRIDOR BACKDROP + PERSPECTIVE VANISHING RAILS
         ==================================================================== */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      >
        {/* Warm charcoal & deep bronze horizon glow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 47%, rgba(232, 180, 92, 0.22) 0%, rgba(72, 46, 18, 0.28) 28%, rgba(12, 9, 6, 0.94) 68%, #050403 100%)",
          }}
        />

        {/* Perspective Horizon Grid & Converging Light Guides */}
        <svg
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full opacity-35"
        >
          <line x1="600" y1="384" x2="0" y2="80" stroke="#D58A38" strokeOpacity="0.32" strokeWidth="1" />
          <line x1="600" y1="384" x2="1200" y2="80" stroke="#D58A38" strokeOpacity="0.32" strokeWidth="1" />
          <line x1="600" y1="384" x2="0" y2="740" stroke="#E8B45C" strokeOpacity="0.38" strokeWidth="1.2" />
          <line x1="600" y1="384" x2="1200" y2="740" stroke="#E8B45C" strokeOpacity="0.38" strokeWidth="1.2" />
          <line x1="600" y1="384" x2="220" y2="800" stroke="#B7F536" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="600" y1="384" x2="980" y2="800" stroke="#B7F536" strokeOpacity="0.16" strokeWidth="1" />
          <circle cx="600" cy="384" r="90" fill="none" stroke="#E8B45C" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="600" cy="384" r="175" fill="none" stroke="#D58A38" strokeOpacity="0.14" strokeWidth="1" />
        </svg>

        {/* Central Vanishing Point Radiant Aperture */}
        <div
          className="absolute left-1/2 top-[48%] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl sm:h-36 sm:w-36"
          style={{
            background:
              "radial-gradient(circle, rgba(255,222,148,0.65) 0%, rgba(213,138,56,0.22) 55%, transparent 100%)",
          }}
        />
        <div className="absolute left-1/2 top-[48%] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFE8B4] shadow-[0_0_24px_8px_rgba(255,212,126,0.65)]" />

        {/* Outward Vanishing Point Dust Canvas */}
        <canvas
          ref={corridorCanvasRef}
          className="absolute inset-0 h-full w-full"
        />
      </div>

      {/* ====================================================================
          INFINITE MIRRORED DUAL 3D IMAGE STREAM LAYER
         ==================================================================== */}
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        style={{ transformStyle: "preserve-3d" }}
        aria-label="3D Dual Image Stream of Twelve Possibilities"
      >
        {UNWRITTEN_POSSIBILITIES.map((item, idx) => {
          const isHovered = hoveredId === item.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              type="button"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() =>
                setHoveredId((cur) => (cur === item.id ? null : cur))
              }
              onFocus={() => setHoveredId(item.id)}
              onBlur={() =>
                setHoveredId((cur) => (cur === item.id ? null : cur))
              }
              onClick={() => setSelectedPossibility(item)}
              aria-label={`Archive ${item.archiveNumber}: ${item.theme} — ${item.title}`}
              className="group absolute left-1/2 top-[48%] -ml-[78px] -mt-[52px] h-[104px] w-[156px] cursor-pointer text-left will-change-transform focus:outline-none sm:-ml-[108px] sm:-mt-[72px] sm:h-[144px] sm:w-[216px] lg:-ml-[136px] lg:-mt-[90px] lg:h-[180px] lg:w-[272px]"
              style={{
                opacity: 0,
                transformStyle: "preserve-3d",
              }}
            >
              {/* Inner Card Shell (owns hover scale/border cleanly without fighting rAF transforms) */}
              <div
                className={`relative h-full w-full overflow-hidden rounded-[6px] border bg-[#0E0A06] shadow-[0_18px_45px_rgba(0,0,0,0.78)] transition-all duration-300 ${
                  isHovered
                    ? "scale-[1.07] border-[#FFB347] brightness-115 shadow-[0_0_32px_rgba(255,179,71,0.45)]"
                    : "border-[#D58A38]/40 brightness-95"
                }`}
              >
                <Image
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  fill
                  sizes="(max-width: 640px) 160px, (max-width: 1024px) 220px, 280px"
                  priority={idx < 6}
                  loading={idx < 6 ? "eager" : "lazy"}
                  className="object-cover object-center"
                />

                {/* Soft dark gradient veil for legibility of hover telemetry */}
                <div
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                    isHovered ? "opacity-90" : "opacity-35"
                  }`}
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(8,6,4,0.4) 0%, transparent 40%, rgba(8,6,4,0.88) 100%)",
                  }}
                />

                {/* Top Corner Classification Badge on Hover */}
                <div
                  className={`pointer-events-none absolute inset-x-2 top-2 flex items-center justify-between gap-1 font-mono text-[8px] font-bold tracking-[0.14em] uppercase transition-opacity duration-200 sm:text-[8.5px] ${
                    isHovered ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <span className="rounded-[2px] bg-[#0B0805]/85 px-1.5 py-0.5 text-[#B7F536]">
                    POSSIBILITY DETECTED
                  </span>
                </div>

                {/* Bottom Archive Telemetry Strip */}
                <div
                  className={`pointer-events-none absolute inset-x-2 bottom-2 flex flex-col gap-0.5 transition-all duration-200 ${
                    isHovered
                      ? "translate-y-0 opacity-100"
                      : "translate-y-1 opacity-75"
                  }`}
                >
                  <span className="font-mono text-[7.5px] font-semibold tracking-[0.16em] text-[#FFB347] uppercase sm:text-[8.5px]">
                    ARCHIVE {item.archiveNumber} {"//"} {item.theme}
                  </span>
                  {isHovered && (
                    <span className="line-clamp-1 font-display text-[10px] font-semibold text-[#FAF3E6] sm:text-xs">
                      {item.title}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          FOREGROUND TVA NAVIGATION & REFINED CORRIDOR EDITORIAL HUD
         ==================================================================== */}
      <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-7xl flex-col justify-between px-4 py-4 sm:px-8 sm:py-6">
        {/* TOP NAVIGATION & SYSTEM HEADER */}
        <header className="flex flex-col gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigateSmoothly("/?stage=homepage")}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-[5px] border border-[#D58A38]/45 bg-[#120D08]/85 px-3.5 py-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#E8B45C] uppercase backdrop-blur-md transition-all hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] sm:text-[11px]"
            >
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:-translate-x-0.5"
              >
                ←
              </span>
              <span>BACK TO TVA</span>
            </button>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0D0A06]/80 px-3 py-1.5 backdrop-blur-md">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]"
                aria-hidden="true"
              />
              <span className="font-mono text-[9.5px] font-semibold tracking-[0.18em] text-[#D8B98A] uppercase sm:text-[10px]">
                THE UNWRITTEN TIMELINE {"//"} 12 BRANCHES LIVE
              </span>
            </div>
          </div>

          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[9.5px] font-semibold tracking-[0.22em] text-[#E8B45C] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-[10.5px]">
              TVA // POSSIBILITY VISUALIZATION DEPARTMENT
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-[0.06em] text-[#FAF3E6] uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:text-4xl">
              THE UNWRITTEN TIMELINE
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#DFD0B8]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-sm">
              Every moment holds a possibility. Every possibility creates a
              different timeline.
            </p>
          </div>
        </header>

        {/* CENTER VANISHING CORE MESSAGE (SLIM SO BOTH STREAMS REMAIN UNOBSTRUCTED) */}
        <div className="my-auto mx-auto max-w-md px-3 text-center">
          <div className="rounded-xl bg-[#070503]/55 px-4 py-3 backdrop-blur-[3px]">
            <h2 className="font-display text-sm font-bold tracking-[0.18em] text-[#FFE4AF] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-base">
              YOUR TIME. YOUR POSSIBILITIES.
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-[#D8C5A5] sm:text-xs">
              One extra hour. Countless possibilities. Discover what you could
              make of yours.
            </p>
          </div>
        </div>

        {/* BOTTOM PRIMARY CALL TO ACTION -> NAVIGATES TO EXISTING THE INDEX */}
        <footer className="flex flex-col items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => navigateSmoothly("/?stage=homepage&open=index")}
            className="pointer-events-auto group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D9FF84]/75 bg-[#B7F536] px-7 py-3.5 font-label text-xs font-bold tracking-wider text-[#151719] uppercase shadow-[0_0_28px_rgba(183,245,54,0.34)] transition-all duration-300 hover:scale-[1.03] hover:bg-[#C6FA58] hover:shadow-[0_0_40px_rgba(183,245,54,0.58)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536] sm:px-8 sm:py-4 sm:text-sm"
          >
            <span>EXPLORE YOUR POSSIBILITIES</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-1.5"
            >
              →
            </span>
          </button>
          <span className="font-mono text-[9.5px] tracking-[0.16em] text-[#9E8766] uppercase">
            HOVER OR SELECT ANY STREAM NODE TO INSPECT
          </span>
        </footer>
      </div>

      {/* ====================================================================
          POSSIBILITY DETAIL MODAL WHEN A STREAM IMAGE IS CLICKED
         ==================================================================== */}
      {selectedPossibility && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="possibility-detail-title"
          onClick={() => setSelectedPossibility(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-[#D58A38]/60 bg-[#120D08] shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52 w-full sm:h-64">
              <Image
                src={selectedPossibility.imageSrc}
                alt={selectedPossibility.imageAlt}
                fill
                sizes="(max-width: 640px) 92vw, 512px"
                className="object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(8,6,4,0.2) 0%, rgba(18,13,8,0.95) 100%)",
                }}
              />
              <span className="absolute top-3 left-3 rounded-[3px] border border-[#FFB347]/55 bg-[#0D0905]/85 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.18em] text-[#FFB347] uppercase">
                ARCHIVE {selectedPossibility.archiveNumber} {"//"}{" "}
                {selectedPossibility.theme}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <h3
                id="possibility-detail-title"
                className="font-display text-xl font-bold tracking-wide text-[#FAF3E6] uppercase sm:text-2xl"
              >
                {selectedPossibility.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#D8C5A5]">
                {selectedPossibility.shortDesc}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    navigateSmoothly(
                      `/?stage=homepage&open=index&book=${selectedPossibility.bookId}`,
                    )
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[5px] bg-[#B7F536] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] text-[#14170E] uppercase transition-colors hover:bg-[#C7FA58]"
                >
                  <span>OPEN IN THE INDEX</span>
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPossibility(null)}
                  className="inline-flex cursor-pointer items-center justify-center rounded-[5px] border border-[#D58A38]/45 bg-[#1B130B] px-5 py-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#E8B45C] uppercase transition-colors hover:border-[#FFE19C]"
                >
                  <span>CLOSE</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
