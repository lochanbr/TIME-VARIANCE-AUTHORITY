"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../../data/indexBooks";

interface TemporalMemoryProjectionProps {
  book: IndexBook;
  visible: boolean;
  reducedMotion: boolean;
}

type ProjectionPhase =
  | "stable"
  | "deactivating"
  | "recalibrating"
  | "reconstructing";

interface MemoryArtworkSpec {
  src: string;
  alt: string;
  accentGlow: string;
  beamTint: string;
}

const MEMORY_ARTWORK_MAP: Record<string, MemoryArtworkSpec> = {
  "book-01": {
    src: "/images/memories/memory-001.jpg",
    alt: "Warm candlelit family dining table bathed in golden evening glow",
    accentGlow: "rgba(255, 198, 108, 0.24)",
    beamTint: "rgba(244, 184, 92, 0.16)",
  },
  "book-02": {
    src: "/images/memories/memory-002.jpg",
    alt: "Solitary traveler standing before a monumental bronze archway opening onto a golden mountain valley",
    accentGlow: "rgba(255, 207, 112, 0.28)",
    beamTint: "rgba(248, 193, 94, 0.18)",
  },
  "book-03": {
    src: "/images/memories/memory-003.jpg",
    alt: "Reader immersed in an archival volume beside a sunlit library desk with floating dust motes",
    accentGlow: "rgba(245, 187, 102, 0.24)",
    beamTint: "rgba(232, 174, 88, 0.16)",
  },
  "book-04": {
    src: "/images/memories/memory-004.jpg",
    alt: "Craftsman drafting delicate brass clockwork mechanisms under a warm workbench lamp",
    accentGlow: "rgba(247, 192, 98, 0.25)",
    beamTint: "rgba(217, 167, 74, 0.17)",
  },
  "book-05": {
    src: "/images/memories/memory-005.jpg",
    alt: "Artist painting a luminous canvas inside a sunlit amber studio filled with suspended light",
    accentGlow: "rgba(255, 188, 92, 0.26)",
    beamTint: "rgba(248, 178, 86, 0.18)",
  },
  "book-06": {
    src: "/images/memories/memory-006.jpg",
    alt: "Lone explorer standing atop a misty canyon overlook at golden hour",
    accentGlow: "rgba(242, 204, 134, 0.25)",
    beamTint: "rgba(214, 184, 118, 0.16)",
  },
  "book-07": {
    src: "/images/memories/memory-007.jpg",
    alt: "Runner cresting an open hillside trail illuminated by golden dawn light",
    accentGlow: "rgba(255, 205, 118, 0.26)",
    beamTint: "rgba(242, 186, 98, 0.18)",
  },
  "book-08": {
    src: "/images/memories/memory-008.jpg",
    alt: "Quiet figure sitting peacefully beside a rain-streaked window warmed by amber lantern light",
    accentGlow: "rgba(235, 186, 116, 0.22)",
    beamTint: "rgba(183, 245, 54, 0.08)",
  },
  "book-09": {
    src: "/images/memories/memory-009.jpg",
    alt: "Two close friends sharing laughter across a warm twilight terrace table",
    accentGlow: "rgba(255, 194, 108, 0.25)",
    beamTint: "rgba(244, 179, 92, 0.17)",
  },
  "book-10": {
    src: "/images/memories/memory-010.jpg",
    alt: "Figure ascending monumental stone steps toward a bright sunlit horizon",
    accentGlow: "rgba(255, 212, 126, 0.27)",
    beamTint: "rgba(245, 198, 102, 0.18)",
  },
  "book-11": {
    src: "/images/memories/memory-011.jpg",
    alt: "Musician playing an acoustic guitar in an atmospheric amber-lit timber studio",
    accentGlow: "rgba(246, 184, 96, 0.25)",
    beamTint: "rgba(236, 168, 84, 0.17)",
  },
  "book-12": {
    src: "/images/memories/memory-012.jpg",
    alt: "Hands arranging cherished photographs bathed in golden desk lamp glow",
    accentGlow: "rgba(255, 202, 116, 0.26)",
    beamTint: "rgba(246, 192, 98, 0.17)",
  },
};

interface DustParticle {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  isLime: boolean;
}

function createParticles(count: number): DustParticle[] {
  const list: DustParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    // Deterministic spread seeded cleanly so layout feels organic
    const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const s2 = Math.sin((i + 1) * 78.233) * 28411.1923;
    const s3 = Math.sin((i + 1) * 39.425) * 19283.7311;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    list.push({
      x: r1,
      y: r2,
      radius: 0.7 + r3 * 1.45,
      vx: (r2 - 0.5) * 0.00018,
      vy: -(0.00014 + r3 * 0.00024),
      alpha: 0.22 + r1 * 0.45,
      phase: r3 * Math.PI * 2,
      isLime: i % 11 === 0,
    });
  }
  return list;
}

export function TemporalMemoryProjection({
  book,
  visible,
  reducedMotion,
}: TemporalMemoryProjectionProps) {
  const [displayBook, setDisplayBook] = useState<IndexBook>(book);
  const [phase, setPhase] = useState<ProjectionPhase>("stable");

  const activeBookIdRef = useRef<string>(book.id);
  const phaseRef = useRef<ProjectionPhase>("stable");

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const artLayerRef = useRef<HTMLDivElement | null>(null);
  const atmosLayerRef = useRef<HTMLDivElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanBeamRef = useRef<HTMLDivElement | null>(null);

  const targetPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scanProgressRef = useRef<number>(0);

  // Sync ref for rAF loop
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Preload adjacent memory artworks so Next/Prev switches are instantaneous
  useEffect(() => {
    if (!visible || typeof window === "undefined") return;
    const idx = INDEX_BOOKS.findIndex((entry) => entry.id === book.id);
    if (idx === -1) return;

    const adjacentIndices = [
      (idx - 1 + INDEX_BOOKS.length) % INDEX_BOOKS.length,
      (idx + 1) % INDEX_BOOKS.length,
    ];

    for (const adjIdx of adjacentIndices) {
      const adjBook = INDEX_BOOKS[adjIdx];
      if (adjBook?.bookArtwork) {
        const preloader = new window.Image();
        preloader.src = adjBook.bookArtwork;
      }
    }
  }, [book.id, visible]);

  // Smooth 5-phase holographic memory switching transition
  useEffect(() => {
    if (book.id === activeBookIdRef.current) return;

    if (reducedMotion) {
      const t = window.setTimeout(() => {
        activeBookIdRef.current = book.id;
        setDisplayBook(book);
        setPhase("stable");
      }, 0);
      return () => window.clearTimeout(t);
    }

    const t0 = window.setTimeout(() => {
      setPhase("deactivating");
    }, 0);

    const t1 = window.setTimeout(() => {
      setPhase("recalibrating");
      scanProgressRef.current = 0;
    }, 150);

    const t2 = window.setTimeout(() => {
      activeBookIdRef.current = book.id;
      setDisplayBook(book);
      setPhase("reconstructing");
    }, 390);

    const t3 = window.setTimeout(() => {
      setPhase("stable");
    }, 760);

    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [book, reducedMotion]);

  // Subtle pointer parallax + 2.5D breathing + foreground atmospheric dust particles
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles = createParticles(32);

    const updateCanvasSize = () => {
      const host = viewportRef.current;
      if (!host) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(host.clientWidth));
      const h = Math.max(1, Math.floor(host.clientHeight));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    updateCanvasSize();

    // Draw a crisp single static atmospheric frame when reduced motion is enabled
    if (reducedMotion || !visible) {
      if (artLayerRef.current) {
        artLayerRef.current.style.transform = "translate3d(0px, 0px, 0px) scale(1.02)";
      }
      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = "translate3d(0px, 0px, 0px)";
      }
      if (atmosLayerRef.current) {
        atmosLayerRef.current.style.transform = "translate3d(0px, 0px, 0px)";
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.radius * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(183, 245, 54, ${(p.alpha * 0.45).toFixed(3)})`
          : `rgba(255, 214, 134, ${(p.alpha * 0.55).toFixed(3)})`;
        ctx.fill();
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      updateCanvasSize();

      // Smooth pointer interpolation
      const target = targetPointerRef.current;
      const curr = currentPointerRef.current;
      const lerp = 1 - Math.exp(-0.0085 * dt);
      curr.x += (target.x - curr.x) * lerp;
      curr.y += (target.y - curr.y) * lerp;

      // Calm atmospheric breathing
      const timeSec = now * 0.001;
      const breathe = 1.058 + Math.sin(timeSec * 0.55) * 0.008;
      const driftX = Math.sin(timeSec * 0.34) * 1.8;
      const driftY = Math.cos(timeSec * 0.28) * 1.2;

      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = `translate3d(${(-curr.x * 3.5 + driftX * 0.5).toFixed(2)}px, ${(-curr.y * 2.5 + driftY * 0.5).toFixed(2)}px, 0px)`;
      }

      if (artLayerRef.current) {
        const ax = curr.x * 6 + driftX;
        const ay = curr.y * 4 + driftY;
        const rotY = curr.x * 1.35;
        const rotX = -curr.y * 0.95;
        artLayerRef.current.style.transform = `perspective(900px) translate3d(${ax.toFixed(2)}px, ${ay.toFixed(2)}px, 0px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${breathe.toFixed(4)})`;
      }

      if (atmosLayerRef.current) {
        atmosLayerRef.current.style.transform = `translate3d(${(curr.x * 10 + driftX * 1.4).toFixed(2)}px, ${(curr.y * 6.5 + driftY * 1.2).toFixed(2)}px, 0px)`;
      }

      const activePhase = phaseRef.current;
      if (scanBeamRef.current) {
        if (activePhase === "recalibrating" || activePhase === "reconstructing") {
          scanProgressRef.current = Math.min(1, scanProgressRef.current + dt / 460);
          scanBeamRef.current.style.opacity =
            activePhase === "recalibrating" ? "0.92" : "0.35";
          scanBeamRef.current.style.transform = `translateY(${(scanProgressRef.current * 115 - 10).toFixed(1)}%)`;
        } else {
          scanBeamRef.current.style.opacity = "0";
        }
      }

      // Render drifting golden dust motes & occasional temporal lime sparks
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      const speedBoost =
        activePhase === "recalibrating" || activePhase === "deactivating" ? 2.6 : 1;
      const alphaBoost = activePhase === "recalibrating" ? 1.45 : 1;

      for (const p of particles) {
        p.x += p.vx * dt * speedBoost;
        p.y += p.vy * dt * speedBoost;
        if (p.y < -0.04) p.y = 1.04;
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;

        const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 1.8 + p.phase);
        const px = p.x * cw + curr.x * 14;
        const py = p.y * ch + curr.y * 9;
        const rad = p.radius * Math.max(1, cw / 360);
        const a = Math.min(0.85, p.alpha * twinkle * alphaBoost);

        ctx.beginPath();
        ctx.arc(px, py, rad * 2.3, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(183, 245, 54, ${(a * 0.22).toFixed(3)})`
          : `rgba(255, 206, 110, ${(a * 0.22).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(212, 255, 118, ${a.toFixed(3)})`
          : `rgba(255, 232, 178, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetPointerRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const handlePointerLeave = () => {
    targetPointerRef.current = { x: 0, y: 0 };
  };

  const artwork =
    MEMORY_ARTWORK_MAP[displayBook.id] ?? MEMORY_ARTWORK_MAP["book-02"];

  const isTransitioning = phase !== "stable";
  const isRecalibrating =
    phase === "deactivating" || phase === "recalibrating";

  const artworkTransitionClass =
    phase === "deactivating"
      ? "opacity-25 brightness-75 saturate-75"
      : phase === "recalibrating"
        ? "opacity-15 brightness-110 saturate-125"
        : phase === "reconstructing"
          ? "opacity-90 brightness-105"
          : "opacity-100 brightness-100";

  return (
    <div
      ref={viewportRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-44 min-[380px]:h-48 sm:h-52 rounded-[4px] overflow-hidden border border-[#2B2014] bg-[#0B0805] shadow-[inset_0_0_24px_rgba(0,0,0,0.88),0_2px_10px_rgba(43,32,20,0.34)] select-none"
      aria-label={`Temporal memory projection for ${displayBook.title}`}
    >
      {/* Inner recessed bronze & antique-gold architectural bezel */}
      <div className="pointer-events-none absolute inset-[4px] z-30 border border-[#D9A74A]/35" />

      {/* Corner calibration brackets */}
      <span className="pointer-events-none absolute top-[6px] left-[6px] z-30 h-2.5 w-2.5 border-t border-l border-[#D9A74A]/70" />
      <span className="pointer-events-none absolute top-[6px] right-[6px] z-30 h-2.5 w-2.5 border-t border-r border-[#D9A74A]/70" />
      <span className="pointer-events-none absolute bottom-[6px] left-[6px] z-30 h-2.5 w-2.5 border-b border-l border-[#D9A74A]/70" />
      <span className="pointer-events-none absolute bottom-[6px] right-[6px] z-30 h-2.5 w-2.5 border-b border-r border-[#D9A74A]/70" />

      {/* LAYER 1 — Background Ambient Light & Warm Temporal Haze */}
      <div
        ref={bgLayerRef}
        className="pointer-events-none absolute inset-[-8%] z-0 will-change-transform"
        style={{
          background: `radial-gradient(circle at 52% 46%, ${artwork.accentGlow} 0%, rgba(45, 29, 13, 0.34) 48%, rgba(8, 6, 4, 0.96) 100%)`,
        }}
      />

      {/* LAYER 2 — Main Cinema-Grade Memory Film Still (Overscanned 2.5D Layer) */}
      <div
        ref={artLayerRef}
        className={`pointer-events-none absolute inset-0 z-10 transition-[opacity,filter] duration-300 ease-out will-change-transform ${artworkTransitionClass}`}
      >
        <Image
          key={displayBook.id}
          src={displayBook.bookArtwork}
          alt={artwork.alt}
          fill
          sizes="(max-width: 768px) 92vw, 420px"
          priority={book.id === "book-02"}
          className="object-cover object-center"
        />
      </div>

      {/* LAYER 3 — Foreground Volumetric Light Rays & Warm Atmospheric Depth */}
      <div
        ref={atmosLayerRef}
        className="pointer-events-none absolute inset-[-10%] z-20 mix-blend-screen will-change-transform"
        style={{
          background: `linear-gradient(126deg, transparent 16%, ${artwork.beamTint} 44%, rgba(255, 214, 128, 0.08) 58%, transparent 80%)`,
        }}
      />

      {/* LAYER 4 — Dynamic Foreground Dust Motes & Temporal Embers */}
      <canvas
        ref={particleCanvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        aria-hidden="true"
      />

      {/* LAYER 5 — Subtle Holographic Scanlines, Lens Vignette & Switch Scan Sweep */}
      <div
        className="pointer-events-none absolute inset-0 z-20 opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,232,175,0.45) 0px, rgba(255,232,175,0.45) 1px, transparent 1px, transparent 3px)",
        }}
      />

      <div
        ref={scanBeamRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-25 h-10 opacity-0 transition-opacity duration-150 will-change-transform"
        style={{
          background:
            "linear-gradient(180deg, transparent 0%, rgba(255,212,118,0.46) 48%, rgba(183,245,54,0.22) 56%, transparent 100%)",
        }}
      />

      {/* Soft perimeter framing vignette so text bars remain crisp without obscuring the artwork */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            "linear-gradient(180deg, rgba(8,6,4,0.68) 0%, rgba(8,6,4,0.06) 24%, rgba(8,6,4,0.04) 74%, rgba(8,6,4,0.78) 100%), radial-gradient(circle at 50% 50%, transparent 56%, rgba(8,6,4,0.48) 100%)",
        }}
      />

      {/* Top Holographic Telemetry Strip */}
      <div className="pointer-events-none absolute top-[7px] left-[9px] right-[9px] z-30 flex items-center justify-between gap-2 text-[7px] min-[380px]:text-[7.5px] font-mono tracking-[0.17em] uppercase text-[#F4DDA8]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
              isRecalibrating
                ? "bg-[#F4C462] shadow-[0_0_6px_#F4C462]"
                : "bg-[#B7F536] shadow-[0_0_6px_#B7F536]"
            }`}
          />
          <span>TVA // TEMPORAL MEMORY PROJECTION</span>
        </span>
        <span className="text-[#D9A74A]">
          MEMORY RECORD // {displayBook.archiveNumber}
        </span>
      </div>

      {/* Center Recalibration Readout During Switch */}
      {isRecalibrating && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <span className="px-2.5 py-1 rounded-[2px] border border-[#D9A74A]/45 bg-[#120D08]/80 text-[8.5px] font-mono tracking-[0.22em] uppercase text-[#F4D284] shadow-[0_0_16px_rgba(217,167,74,0.28)]">
            RECALIBRATING TEMPORAL MEMORY...
          </span>
        </div>
      )}

      {/* Bottom Memory Status Strip */}
      <div className="pointer-events-none absolute bottom-[6px] left-[9px] right-[9px] z-30 flex items-center justify-between gap-2 text-[6.5px] min-[380px]:text-[7px] font-mono tracking-[0.16em] uppercase text-[#D8B982]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        <span
          className={
            isTransitioning ? "text-[#F6C86E]" : "text-[#B7F536]/90"
          }
        >
          {isRecalibrating
            ? "RECALIBRATING TEMPORAL MEMORY..."
            : phase === "reconstructing"
              ? "RECONSTRUCTING ARCHIVE..."
              : "MEMORY PROJECTION // STABLE"}
        </span>
        <span className="hidden min-[360px]:inline text-[#D9A74A]/85">
          EVERY BOOK CONTAINS A WORLD.
        </span>
      </div>
    </div>
  );
}

export default TemporalMemoryProjection;
