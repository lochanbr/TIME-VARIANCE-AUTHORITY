"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { IndexBook } from "../data/indexBooks";
import { ArchiveBookArtwork } from "./ArchiveBookArtwork";

interface InfiniteBookShelfProps {
  books: IndexBook[];
  activeIndex: number;
  initialIndex?: number;
  isPausedByModal: boolean;
  onActiveIndexChange: (index: number) => void;
  onSelectActiveBook: (book: IndexBook) => void;
}

function wrapIndex(idx: number, length: number): number {
  return ((idx % length) + length) % length;
}

export const InfiniteBookShelf = memo(function InfiniteBookShelf({
  books,
  activeIndex,
  initialIndex = 0,
  isPausedByModal,
  onActiveIndexChange,
  onSelectActiveBook,
}: InfiniteBookShelfProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bookOuterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bookInnerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Imperative animation state (never triggers per-frame React re-renders)
  const scrollPosRef = useRef<number>(initialIndex);
  const targetPosRef = useRef<number | null>(null);
  const lastReportedIdxRef = useRef<number>(initialIndex);
  const isPausedRef = useRef<boolean>(isPausedByModal);
  const tiltRef = useRef<{ x: number; y: number; targetX: number; targetY: number }>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });

  // Pointer drag state
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startPos: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    movedPx: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startPos: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    movedPx: 0,
  });

  const [viewportMode, setViewportMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    isPausedRef.current = isPausedByModal;
  }, [isPausedByModal]);

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      setViewportMode(w >= 1024 ? "desktop" : w >= 640 ? "tablet" : "mobile");
      setReducedMotion(
        Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      );
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const stepToOffset = useCallback((deltaSteps: number) => {
    const base =
      targetPosRef.current !== null ? targetPosRef.current : Math.round(scrollPosRef.current);
    targetPosRef.current = base + deltaSteps;
  }, []);

  // Keyboard navigation (Left / Right)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPausedRef.current) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepToOffset(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepToOffset(-1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stepToOffset]);

  // Single 60 FPS centralized infinite carousel loop
  useEffect(() => {
    const N = books.length;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // 1. Advance circular position
      if (!dragRef.current.active && !isPausedRef.current) {
        if (targetPosRef.current !== null) {
          const diff = targetPosRef.current - scrollPosRef.current;
          if (Math.abs(diff) < 0.002) {
            scrollPosRef.current = targetPosRef.current;
            targetPosRef.current = null;
          } else {
            scrollPosRef.current += diff * Math.min(1, dt * 8.5);
          }
        } else if (!reducedMotion) {
          // Continuous infinite orbit loop
          scrollPosRef.current += dt * 0.24;
        }
      }

      // Smooth pointer tilt on central book
      tiltRef.current.x += (tiltRef.current.targetX - tiltRef.current.x) * Math.min(1, dt * 10);
      tiltRef.current.y += (tiltRef.current.targetY - tiltRef.current.y) * Math.min(1, dt * 10);

      const pos = scrollPosRef.current;
      const nearestIdx = wrapIndex(Math.round(pos), N);

      if (nearestIdx !== lastReportedIdxRef.current) {
        lastReportedIdxRef.current = nearestIdx;
        onActiveIndexChange(nearestIdx);
      }

      // Responsive arc geometry
      const w = window.innerWidth;
      const isDesktop = w >= 1024;
      const isTablet = w >= 640 && w < 1024;

      const visibleRadius = isDesktop ? 5.3 : isTablet ? 3.4 : 2.3;
      const arcRadiusX = isDesktop ? Math.min(640, w * 0.48) : isTablet ? Math.min(430, w * 0.54) : w * 0.62;
      const arcDepthZ = isDesktop ? 360 : isTablet ? 260 : 190;
      const anglePerBook = isDesktop ? 0.255 : isTablet ? 0.34 : 0.44;
      const centerScale = isDesktop ? 1.16 : isTablet ? 1.08 : 1.04;
      const scaleFalloff = isDesktop ? 0.1 : isTablet ? 0.13 : 0.16;

      // 2. Position every book seamlessly around the curved 3D shelf
      for (let i = 0; i < N; i++) {
        const outer = bookOuterRefs.current[i];
        const inner = bookInnerRefs.current[i];
        const shadow = shadowRefs.current[i];
        if (!outer || !inner) continue;

        let delta = ((i - pos) % N + N) % N;
        if (delta > N / 2) delta -= N;

        const absDelta = Math.abs(delta);
        if (absDelta > visibleRadius) {
          outer.style.opacity = "0";
          outer.style.pointerEvents = "none";
          outer.style.transform = `translate3d(0px, 0px, -900px) scale(0.4)`;
          if (shadow) shadow.style.opacity = "0";
          continue;
        }

        const angle = delta * anglePerBook;
        const x = Math.sin(angle) * arcRadiusX;
        const z = (Math.cos(angle) - 1) * arcDepthZ + (absDelta < 0.5 ? (1 - absDelta * 2) * 75 : 0);
        const yArc = absDelta * absDelta * (isDesktop ? 2.4 : 1.8);
        const rotY = Math.max(-56, Math.min(56, -delta * (isDesktop ? 13.5 : 16)));
        const scale = Math.max(0.56, centerScale - absDelta * scaleFalloff);
        const edgeFade = absDelta > visibleRadius - 0.9 ? Math.max(0, (visibleRadius - absDelta) / 0.9) : 1;
        const brightness = Math.max(0.44, 1 - absDelta * 0.12);
        const zIndex = 100 - Math.round(absDelta * 12);

        outer.style.opacity = edgeFade.toFixed(3);
        outer.style.pointerEvents = edgeFade > 0.2 ? "auto" : "none";
        outer.style.zIndex = String(zIndex);
        outer.style.filter = `brightness(${brightness.toFixed(3)})`;
        outer.style.transform = `translate3d(${x.toFixed(1)}px, ${yArc.toFixed(1)}px, ${z.toFixed(
          1
        )}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        // Apply subtle pointer tilt only to the central book
        const isCenter = absDelta < 0.28;
        if (isCenter) {
          inner.style.transform = `rotateX(${tiltRef.current.x.toFixed(2)}deg) rotateY(${tiltRef.current.y.toFixed(
            2
          )}deg)`;
        } else {
          inner.style.transform = "rotateX(0deg) rotateY(0deg)";
        }

        if (shadow) {
          const shadowScale = Math.max(0.4, 1 - absDelta * 0.16);
          shadow.style.opacity = (edgeFade * Math.max(0.2, 0.88 - absDelta * 0.14)).toFixed(3);
          shadow.style.transform = `translateX(-50%) scale(${shadowScale.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [books.length, onActiveIndexChange, reducedMotion]);

  // Pointer drag / swipe handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    targetPosRef.current = null;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startPos: scrollPosRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Update central book subtle pointer tilt
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      tiltRef.current.targetY = nx * 5.5;
      tiltRef.current.targetX = -ny * 4.5;
    }

    if (!dragRef.current.active) return;

    const dx = e.clientX - dragRef.current.startX;
    const pixelsPerBook = viewportMode === "mobile" ? 130 : 165;
    scrollPosRef.current = dragRef.current.startPos - dx / pixelsPerBook;
    dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.abs(dx));

    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastTime);
    dragRef.current.velocity = -(e.clientX - dragRef.current.lastX) / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;
  };

  const handlePointerEnd = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const inertiaOffset = Math.max(-2.2, Math.min(2.2, dragRef.current.velocity * 1.4));
    targetPosRef.current = Math.round(scrollPosRef.current + inertiaOffset);
  };

  const wheelLockRef = useRef<number>(0);
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 12) return;
    const now = performance.now();
    if (now - wheelLockRef.current < 160) return;
    wheelLockRef.current = now;
    stepToOffset(dominant > 0 ? 1 : -1);
  };

  const bookW = viewportMode === "mobile" ? 136 : viewportMode === "tablet" ? 156 : 176;
  const bookH = viewportMode === "mobile" ? 196 : viewportMode === "tablet" ? 224 : 252;
  const thickness = viewportMode === "mobile" ? 26 : 34;

  return (
    <div className="relative w-full select-none">
      {/* Curved 3D Perspective Stage */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={() => {
          tiltRef.current.targetX = 0;
          tiltRef.current.targetY = 0;
          handlePointerEnd();
        }}
        onWheel={handleWheel}
        className="relative w-full h-[300px] sm:h-[340px] lg:h-[385px] flex items-center justify-center overflow-visible cursor-grab active:cursor-grabbing touch-pan-y"
        style={{ perspective: viewportMode === "mobile" ? "950px" : "1450px" }}
      >
        {/* Subtle curved metallic archival shelf surface below the books */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-4 w-[92%] max-w-5xl h-16 rounded-[100%] border-t border-[#D58A38]/25 bg-gradient-to-b from-[#302216]/35 via-[#16100A]/25 to-transparent"
        />

        {/* Warm spotlight directly behind the center selected book */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[380px] h-[300px] sm:h-[380px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(232, 180, 92, 0.22) 0%, rgba(213, 138, 56, 0.08) 44%, transparent 74%)",
          }}
        />

        {/* 12 Physical 3D Books */}
        {books.map((book, idx) => {
          const isActive = idx === activeIndex;

          return (
            <div
              key={book.id}
              ref={(el) => {
                bookOuterRefs.current[idx] = el;
              }}
              onClick={() => {
                if (dragRef.current.movedPx > 8) return;
                const N = books.length;
                let delta = ((idx - scrollPosRef.current) % N + N) % N;
                if (delta > N / 2) delta -= N;
                if (isActive && Math.abs(delta) < 0.25) {
                  onSelectActiveBook(book);
                  return;
                }
                targetPosRef.current = scrollPosRef.current + delta;
              }}
              role="button"
              tabIndex={isActive ? 0 : -1}
              aria-label={`${book.title} — ${book.activity}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectActiveBook(book);
                }
              }}
              className="absolute left-1/2 top-1/2 cursor-pointer will-change-transform focus:outline-none"
              style={{
                width: `${bookW}px`,
                height: `${bookH}px`,
                marginLeft: `${-bookW / 2}px`,
                marginTop: `${-bookH / 2 - 8}px`,
                transformStyle: "preserve-3d",
              }}
            >
              {/* 3D Physical Book Volume (Front Cover + Left Spine + Right Pages + Top Pages) */}
              <div
                ref={(el) => {
                  bookInnerRefs.current[idx] = el;
                }}
                className="relative w-full h-full will-change-transform"
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* FRONT HARDCOVER */}
                <div
                  className={`absolute inset-0 rounded-r-[5px] rounded-l-[2px] overflow-hidden border transition-shadow duration-500 ${
                    isActive
                      ? "border-[#E8B45C]/85 shadow-[0_0_32px_rgba(232,180,92,0.34)]"
                      : "border-[#D58A38]/35 shadow-[0_14px_30px_rgba(0,0,0,0.85)]"
                  }`}
                  style={{
                    transform: `translateZ(${thickness / 2}px)`,
                    background: `linear-gradient(155deg, ${book.spineTint} 0%, #17110C 52%, #0B0907 100%)`,
                  }}
                >
                  {/* Subtle textured hardback grain */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(90deg, rgba(255,255,255,0.2) 0px, transparent 1px, transparent 3px)",
                    }}
                  />

                  {/* Top metallic archival identifier strip */}
                  <div className="relative z-10 flex items-center justify-between px-3 py-2 border-b border-[#D58A38]/25 bg-black/35">
                    <span className="font-mono text-[8px] sm:text-[9px] tracking-[0.2em] text-[#E8B45C]">
                      TVA // {book.archiveNumber}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? "bg-[#B7F536] shadow-[0_0_8px_rgba(183,245,54,0.95)]"
                          : "bg-[#D58A38]/40"
                      }`}
                    />
                  </div>

                  {/* Unique Bespoke Illustrated Cover Artwork */}
                  <div className="relative z-10 w-full h-[54%] px-2 pt-1">
                    <ArchiveBookArtwork book={book} />
                  </div>

                  {/* Embossed Book Title & Category Footer */}
                  <div className="relative z-10 px-3 pb-3 pt-1 flex flex-col justify-end h-[33%] bg-gradient-to-t from-[#090A08] via-[#090A08]/85 to-transparent">
                    <span className="font-mono text-[7px] sm:text-[8px] tracking-[0.2em] uppercase text-[#D58A38]">
                      {book.category}
                    </span>
                    <h3 className="font-display text-[11px] sm:text-[13px] font-bold tracking-[0.04em] uppercase text-[#F3EBDD] leading-snug mt-0.5 line-clamp-2">
                      {book.title}
                    </h3>
                  </div>

                  {/* Subtle scanning line over the active central book */}
                  {isActive && !reducedMotion && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#B7F536]/80 to-transparent shadow-[0_0_8px_rgba(183,245,54,0.65)] animate-[scanLineSweep_4.2s_linear_infinite]"
                    />
                  )}

                  {/* Subtle corner brass accents */}
                  <span className="pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t border-l border-[#E8B45C]/55" />
                  <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r border-[#E8B45C]/55" />
                </div>

                {/* LEFT 3D SPINE */}
                <div
                  className="absolute top-0 bottom-0 flex flex-col items-center justify-between py-3 px-0.5 border-y border-l border-[#D58A38]/45"
                  style={{
                    width: `${thickness}px`,
                    left: `${-thickness / 2}px`,
                    transform: "rotateY(-90deg)",
                    background: `linear-gradient(90deg, #120C08 0%, ${book.spineTint} 50%, #1F150D 100%)`,
                  }}
                >
                  <span className="font-mono text-[8px] tracking-widest text-[#E8B45C]">
                    {book.archiveNumber}
                  </span>
                  <span
                    className="font-display text-[8px] font-semibold tracking-[0.18em] uppercase text-[#F3EBDD]/80 whitespace-nowrap"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    {book.title}
                  </span>
                  <span className="w-3 h-[2px] bg-[#D58A38]/70" />
                </div>

                {/* RIGHT 3D STACKED PAPER PAGE BLOCK */}
                <div
                  className="absolute top-[3px] bottom-[3px]"
                  style={{
                    width: `${thickness - 4}px`,
                    right: `${-(thickness - 4) / 2}px`,
                    transform: "rotateY(90deg)",
                    background:
                      "repeating-linear-gradient(90deg, #EDE3CE 0px, #EDE3CE 1.5px, #C7B99D 1.5px, #C7B99D 3px)",
                    boxShadow: "inset 0 0 8px rgba(0,0,0,0.45)",
                  }}
                />

                {/* TOP PAPER PAGE EDGE */}
                <div
                  className="absolute left-[2px] right-[2px]"
                  style={{
                    height: `${thickness - 4}px`,
                    top: `${-(thickness - 4) / 2}px`,
                    transform: "rotateX(90deg)",
                    background:
                      "repeating-linear-gradient(0deg, #EAE0CA 0px, #EAE0CA 1.5px, #C2B396 1.5px, #C2B396 3px)",
                  }}
                />

                {/* BACK COVER */}
                <div
                  className="absolute inset-0 rounded-l-[5px] rounded-r-[2px] border border-[#302216]"
                  style={{
                    transform: `translateZ(${-thickness / 2}px) rotateY(180deg)`,
                    backgroundColor: "#120D08",
                  }}
                />
              </div>

              {/* Realistic Floor Contact Shadow directly beneath book */}
              <div
                ref={(el) => {
                  shadowRefs.current[idx] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -bottom-7 w-[115%] h-6 rounded-full"
                style={{
                  background: isActive
                    ? "radial-gradient(ellipse, rgba(213, 138, 56, 0.28) 0%, rgba(0, 0, 0, 0.85) 58%, transparent 80%)"
                    : "radial-gradient(ellipse, rgba(0, 0, 0, 0.82) 0%, transparent 72%)",
                }}
              />
            </div>
          );
        })}

        {/* Previous / Next Navigation Arrows */}
        <button
          type="button"
          onClick={() => stepToOffset(-1)}
          aria-label="Previous archived book"
          className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-[120] w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#120E0A]/90 border border-[#D58A38]/55 text-[#F3EBDD] flex items-center justify-center cursor-pointer backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.75)] hover:border-[#B7F536] hover:text-[#B7F536] hover:scale-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
        >
          <span aria-hidden="true" className="text-lg sm:text-xl leading-none">
            ‹
          </span>
        </button>

        <button
          type="button"
          onClick={() => stepToOffset(1)}
          aria-label="Next archived book"
          className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-[120] w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#120E0A]/90 border border-[#D58A38]/55 text-[#F3EBDD] flex items-center justify-center cursor-pointer backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.75)] hover:border-[#B7F536] hover:text-[#B7F536] hover:scale-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
        >
          <span aria-hidden="true" className="text-lg sm:text-xl leading-none">
            ›
          </span>
        </button>
      </div>
    </div>
  );
});
