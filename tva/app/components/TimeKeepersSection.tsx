"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

interface TimeKeepersSectionProps {
  onClose: () => void;
}

type EntryPhase = "connecting" | "authenticating" | "granted" | "revealed";

interface KeeperProfile {
  id: string;
  name: string;
  designation: string;
  position: string;
  division: string;
  authorityLevel: string;
  status: string;
  description: string;
  photoSrc: string;
  photoAlt: string;
  staggerDelayMs: number;
}

const TIME_KEEPERS: KeeperProfile[] = [
  {
    id: "TVA-ID // 001-CA",
    name: "LOCHAN B R",
    designation: "THE CHRONO ARCHITECT",
    position: "Chief Timeline Architect",
    division: "VISION & STRATEGY",
    authorityLevel: "01",
    status: "ACTIVE",
    description:
      "The strategist behind the vision. Responsible for shaping the direction, experience, and overall architecture of the 25th Hour.",
    photoSrc: "/images/keepers/lochan.jpg",
    photoAlt: "Lochan B R — Chief Timeline Architect in TVA uniform",
    staggerDelayMs: 160,
  },
  {
    id: "TVA-ID // 002-TE",
    name: "KOUSHAL",
    designation: "THE TEMPORAL ENGINEER",
    position: "Chief Temporal Systems Engineer",
    division: "SYSTEMS & DEVELOPMENT",
    authorityLevel: "02",
    status: "ACTIVE",
    description:
      "The mind behind the machinery. Responsible for transforming ideas into functional systems, interactive experiences, and technical solutions.",
    photoSrc: "/images/keepers/koushal.jpg",
    photoAlt: "Koushal — Chief Temporal Systems Engineer in TVA uniform",
    staggerDelayMs: 300,
  },
];

interface ArchiveDustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function TimeKeepersSection({ onClose }: TimeKeepersSectionProps) {
  const returnBtnRef = useRef<HTMLButtonElement>(null);
  const expandedCloseBtnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<EntryPhase>("connecting");
  const [closing, setClosing] = useState(false);
  const [selectedKeeper, setSelectedKeeper] = useState<KeeperProfile | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const triggerReturn = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      onClose();
    }, 340);
  }, [onClose]);

  // Body scroll lock, Escape handling, and smooth 3-stage cinematic entry sequence
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const isReduced =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (isReduced) {
      timers.push(
        setTimeout(() => {
          setReducedMotion(true);
          setPhase("revealed");
          returnBtnRef.current?.focus();
        }, 0)
      );
    } else {
      // Scene 01 (0-650ms) -> Scene 02 (650-1200ms authenticating, 1200-1650ms access granted) -> Scene 03 (1650ms reveal)
      timers.push(setTimeout(() => setPhase("authenticating"), 650));
      timers.push(setTimeout(() => setPhase("granted"), 1200));
      timers.push(
        setTimeout(() => {
          setPhase("revealed");
          requestAnimationFrame(() => returnBtnRef.current?.focus());
        }, 1650)
      );
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      for (const t of timers) clearTimeout(t);
    };
  }, []);

  // Escape closes expanded keeper record first, then returns to main timeline
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (selectedKeeper) {
        setSelectedKeeper(null);
      } else {
        triggerReturn();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedKeeper, triggerReturn]);

  // Move focus into expanded identification view when opened
  useEffect(() => {
    if (selectedKeeper) {
      requestAnimationFrame(() => expandedCloseBtnRef.current?.focus());
    }
  }, [selectedKeeper]);

  // Atmospheric floating dust motes (desktop/tablet, skipped on reduced motion)
  useEffect(() => {
    if (reducedMotion || phase !== "revealed") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const isMobile = window.innerWidth < 768;
    const motes: ArchiveDustMote[] = Array.from({ length: isMobile ? 12 : 34 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.7 + Math.random() * 1.25,
      vx: (Math.random() - 0.35) * 0.11,
      vy: -0.04 - Math.random() * 0.09,
      alpha: 0.09 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));

    const tick = (ts: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(ts * 0.0005 + m.phase) * 0.04;
        m.y += m.vy;
        if (m.y < -8) m.y = canvas.height + 8;
        if (m.x < -8) m.x = canvas.width + 8;
        if (m.x > canvas.width + 8) m.x = -8;

        const shimmer = 0.6 + 0.4 * Math.sin(ts * 0.0014 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 180, 92, ${(m.alpha * shimmer).toFixed(3)})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [phase, reducedMotion]);

  const isRevealed = phase === "revealed";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="time-keepers-heading"
      className={`fixed inset-0 z-50 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#090A08] text-[#F3EBDD] transition-opacity duration-300 ${
        closing ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* =========================================================
          COMMAND CENTER ARCHITECTURAL ENVIRONMENT
         ========================================================= */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#090A08]">
        {/* Massive TVA Archive Facility Backdrop */}
        <Image
          src="/images/tva-personnel-archive.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className={`object-cover object-center transition-all duration-1000 ${
            isRevealed ? "opacity-50 scale-100" : "opacity-15 scale-[1.03]"
          }`}
        />

        {/* Deep charcoal & bronze atmospheric depth overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 42%, rgba(48, 34, 22, 0.42) 0%, rgba(16, 13, 10, 0.84) 56%, rgba(9, 10, 8, 0.96) 100%)",
          }}
        />

        {/* Metallic floor reflection plane at bottom */}
        <div
          className="absolute inset-x-0 bottom-0 h-[30%]"
          style={{
            background:
              "linear-gradient(180deg, rgba(9, 10, 8, 0) 0%, rgba(48, 34, 22, 0.24) 55%, rgba(213, 138, 56, 0.08) 100%)",
          }}
        />

        {/* Slow-moving volumetric amber light beams */}
        {!reducedMotion && (
          <div className="hidden md:block absolute -top-24 left-1/4 w-[46vw] h-[130vh] bg-gradient-to-b from-[#E8B45C]/[0.09] via-[#D58A38]/[0.03] to-transparent blur-2xl animate-[amberBeamSweep_16s_ease-in-out_infinite]" />
        )}

        {/* Giant slowly rotating TVA insignia & holographic timeline branches */}
        <div
          className={`hidden sm:flex absolute inset-0 items-center justify-center transition-opacity duration-1000 ${
            isRevealed ? "opacity-[0.13]" : "opacity-[0.05]"
          }`}
        >
          <svg
            viewBox="0 0 800 800"
            className={`w-[740px] h-[740px] lg:w-[920px] lg:h-[920px] ${
              reducedMotion ? "" : "animate-[scannerSpin_90s_linear_infinite]"
            }`}
          >
            <circle cx="400" cy="400" r="360" fill="none" stroke="#D58A38" strokeWidth="1" strokeDasharray="6 14" />
            <circle cx="400" cy="400" r="300" fill="none" stroke="#E8B45C" strokeWidth="1.2" />
            <circle cx="400" cy="400" r="245" fill="none" stroke="#D58A38" strokeWidth="0.9" strokeDasharray="24 12" />
            <circle cx="400" cy="400" r="155" fill="none" stroke="#E8B45C" strokeWidth="1.4" />
            {/* 12 orbital radial ticks */}
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={400 + Math.cos(a) * 245}
                  y1={400 + Math.sin(a) * 245}
                  x2={400 + Math.cos(a) * 300}
                  y2={400 + Math.sin(a) * 300}
                  stroke="#E8B45C"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>
        </div>

        {/* Faint horizontal timeline branches extending through the background */}
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className={`hidden md:block absolute inset-x-0 top-[26%] w-full h-[38vh] transition-opacity duration-1000 ${
            isRevealed ? "opacity-[0.14]" : "opacity-0"
          }`}
        >
          <path d="M 0 250 L 1440 250" stroke="#D58A38" strokeWidth="1" />
          <path d="M 180 250 Q 420 140 760 155 T 1440 120" fill="none" stroke="#E8B45C" strokeWidth="1" strokeDasharray="4 6" />
          <path d="M 120 250 Q 460 360 880 335 T 1440 370" fill="none" stroke="#D58A38" strokeWidth="1" strokeDasharray="5 7" />
          <circle cx="420" cy="250" r="3" fill="#B7F536" />
          <circle cx="1020" cy="250" r="3" fill="#E8B45C" />
        </svg>

        {/* Subtle geometric coordinate grid */}
        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(213, 138, 56, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(213, 138, 56, 0.35) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
          }}
        />

        {/* Atmospheric dust motes */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      </div>

      {/* =========================================================
          CINEMATIC ENTRY SEQUENCE (SCENES 01 & 02)
         ========================================================= */}
      {!isRevealed && (
        <div className="relative z-20 min-h-screen w-full flex flex-col items-center justify-center px-6 text-center">
          {phase === "connecting" && (
            <div className="w-full max-w-md flex flex-col items-center gap-4 animate-[panelReveal_280ms_ease-out_forwards]">
              <p className="font-mono text-xs sm:text-sm tracking-[0.26em] uppercase text-[#E8B45C]">
                TVA CENTRAL NETWORK &#47;&#47; CONNECTING...
              </p>
              <div className="w-full h-[2px] bg-[#302216] overflow-hidden rounded-full">
                <div className="h-full w-full bg-[#D58A38] origin-left animate-[loadingLineSweep_620ms_cubic-bezier(0.22,1,0.36,1)_forwards]" />
              </div>
            </div>
          )}

          {(phase === "authenticating" || phase === "granted") && (
            <div className="w-full max-w-md flex flex-col items-center gap-5 animate-[panelReveal_260ms_ease-out_forwards]">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg viewBox="0 0 80 80" className="w-full h-full animate-[scannerSpin_2.2s_linear_infinite]">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="#302216" strokeWidth="2" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke={phase === "granted" ? "#B7F536" : "#D58A38"}
                    strokeWidth="2.5"
                    strokeDasharray="64 150"
                    strokeLinecap="round"
                  />
                  <circle cx="40" cy="40" r="24" fill="none" stroke="#E8B45C" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 5" />
                </svg>
                <span
                  className={`absolute w-2.5 h-2.5 rounded-full transition-colors duration-200 ${
                    phase === "granted"
                      ? "bg-[#B7F536] shadow-[0_0_14px_rgba(183,245,54,0.95)]"
                      : "bg-[#D58A38] shadow-[0_0_10px_rgba(213,138,56,0.8)]"
                  }`}
                />
              </div>

              {phase === "authenticating" ? (
                <p className="font-mono text-xs sm:text-sm tracking-[0.24em] uppercase text-[#E8B45C]">
                  AUTHENTICATING PERSONNEL DATABASE...
                </p>
              ) : (
                <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded border border-[#B7F536]/55 bg-[#12160D]/90">
                  <span className="w-2 h-2 rounded-full bg-[#B7F536] shadow-[0_0_10px_rgba(183,245,54,0.95)]" />
                  <span className="font-mono text-xs sm:text-sm font-semibold tracking-[0.26em] uppercase text-[#B7F536]">
                    ACCESS GRANTED
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          SCENE 03 — TVA PERSONNEL COMMAND CENTER
         ========================================================= */}
      {isRevealed && (
        <div className="relative z-10 min-h-screen w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-6 sm:py-8 flex flex-col justify-between gap-8 animate-[panelReveal_600ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
          {/* TOP-LEVEL SYSTEM INTERFACE */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D58A38]/25 pb-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[11px] font-semibold tracking-[0.26em] uppercase text-[#E8B45C]">
                TIME VARIANCE AUTHORITY
              </span>
              <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#F3EBDD]/65">
                CENTRAL PERSONNEL REGISTRY
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-6">
              <div className="flex flex-col sm:items-end gap-0.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] uppercase text-[#B7F536]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_rgba(183,245,54,0.9)]" aria-hidden="true" />
                  SYSTEM STATUS: OPERATIONAL
                </span>
                <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#D58A38]">
                  ACCESS LEVEL: AUTHORIZED
                </span>
              </div>

              <button
                ref={returnBtnRef}
                type="button"
                onClick={triggerReturn}
                className="group inline-flex items-center gap-2 px-4 py-2.5 rounded border border-[#D58A38]/55 bg-[#120E0A]/90 text-[#F3EBDD] font-mono text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer hover:border-[#E8B45C] hover:text-white hover:shadow-[0_0_22px_rgba(213,138,56,0.28)] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-300 group-hover:-translate-x-1"
                >
                  ←
                </span>
                <span>RETURN TO TIMELINE</span>
              </button>
            </div>
          </div>

          {/* SECTION HEADER */}
          <header className="text-center max-w-3xl mx-auto">
            <p className="font-mono text-xs tracking-[0.28em] uppercase text-[#D58A38] mb-2">
              TVA &#47;&#47; PERSONNEL COMMAND CENTER
            </p>
            <h1
              id="time-keepers-heading"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[0.05em] uppercase text-[#F3EBDD]"
            >
              MEET THE TIME KEEPERS
            </h1>
            <p className="font-body text-sm sm:text-base text-[#F3EBDD]/80 leading-relaxed mt-3 max-w-2xl mx-auto">
              Two appointed guardians. One shared mission. Maintaining the vision and systems of the 25th Hour.
            </p>
          </header>

          {/* TWO INTERACTIVE HOLOGRAPHIC PERSONNEL STATIONS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7 lg:gap-10 max-w-6xl w-full mx-auto">
            {TIME_KEEPERS.map((keeper) => (
              <button
                key={keeper.id}
                type="button"
                onClick={() => setSelectedKeeper(keeper)}
                style={{ animationDelay: `${keeper.staggerDelayMs}ms` }}
                className="group relative text-left rounded-md bg-[#0E0C0A]/92 border border-[#D58A38]/40 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-md overflow-hidden cursor-pointer opacity-0 animate-[panelReveal_620ms_cubic-bezier(0.22,1,0.36,1)_forwards] transition-all duration-400 hover:-translate-y-1.5 hover:border-[#E8B45C]/85 hover:shadow-[0_24px_64px_rgba(213,138,56,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
              >
                {/* Station internal metallic frame & blueprint grid */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.05]"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(232, 180, 92, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(232, 180, 92, 0.55) 1px, transparent 1px)",
                    backgroundSize: "26px 26px",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#302216]/35 via-transparent to-black/45"
                />

                {/* Top Terminal Identification Plate */}
                <div className="relative z-10 flex items-center justify-between gap-3 px-5 py-3 bg-[#1A130D]/95 border-b border-[#D58A38]/30">
                  <span className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#E8B45C] group-hover:text-[#F3EBDD] transition-colors">
                    {keeper.id}
                  </span>

                  <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-sm bg-[#B7F536]/10 border border-[#B7F536]/45 font-mono text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B7F536]">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_rgba(183,245,54,0.95)] group-hover:animate-ping"
                      aria-hidden="true"
                    />
                    {keeper.status}
                  </span>
                </div>

                {/* Station Body */}
                <div className="relative z-10 p-5 sm:p-6 flex flex-col lg:flex-row gap-5 lg:gap-6 items-stretch">
                  {/* Left: Illuminated Holographic Identification Frame */}
                  <div className="relative w-full lg:w-[46%] shrink-0 aspect-[4/5] rounded-sm bg-[#090A08] border border-[#D58A38]/45 overflow-hidden shadow-[inset_0_0_24px_rgba(213,138,56,0.12)]">
                    <Image
                      src={keeper.photoSrc}
                      alt={keeper.photoAlt}
                      fill
                      sizes="(max-width: 768px) 90vw, 280px"
                      className="object-cover object-top transition-all duration-700 ease-out group-hover:scale-[1.03] group-hover:brightness-105"
                    />

                    {/* Subtle holographic tint & warm amber perimeter illumination */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A08]/80 via-transparent to-[#D58A38]/[0.06] group-hover:to-[#E8B45C]/[0.14] transition-colors duration-500"
                    />

                    {/* Subtle circular perimeter scanner (sits at outer edge, never blocks face) */}
                    <svg
                      viewBox="0 0 200 240"
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 w-full h-full opacity-20 group-hover:opacity-65 transition-opacity duration-500 ${
                        reducedMotion ? "" : "group-hover:animate-[scannerSpin_18s_linear_infinite]"
                      }`}
                    >
                      <circle cx="100" cy="120" r="88" fill="none" stroke="#E8B45C" strokeWidth="0.8" strokeDasharray="10 18" />
                    </svg>

                    {/* Gentle horizontal scanning beam */}
                    {!reducedMotion && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#E8B45C]/70 to-transparent shadow-[0_0_8px_rgba(232,180,92,0.55)] animate-[scanLineSweep_5.5s_linear_infinite]"
                      />
                    )}

                    {/* Four futuristic corner brackets */}
                    <span className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-[#E8B45C]/80 group-hover:border-[#B7F536] transition-colors" aria-hidden="true" />
                    <span className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-[#E8B45C]/80 group-hover:border-[#B7F536] transition-colors" aria-hidden="true" />
                    <span className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-[#E8B45C]/80 group-hover:border-[#B7F536] transition-colors" aria-hidden="true" />
                    <span className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-[#E8B45C]/80 group-hover:border-[#B7F536] transition-colors" aria-hidden="true" />

                    {/* Technical biometric verification micro-tag at bottom rim */}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono text-[9px] tracking-[0.2em] uppercase text-[#F3EBDD]/75">
                      <span>BIOMETRIC LOCK</span>
                      <span className="text-[#B7F536]">VERIFIED</span>
                    </div>
                  </div>

                  {/* Right: Technical Metadata & Division Panel */}
                  <div className="flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[0.06em] uppercase text-[#F3EBDD] leading-tight">
                        {keeper.name}
                      </h2>
                      <p className="font-mono text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-[#D58A38] group-hover:text-[#E8B45C] mt-1 transition-colors">
                        {keeper.designation}
                      </p>
                      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#F3EBDD]/65 mt-1.5">
                        {keeper.position}
                      </p>
                    </div>

                    {/* Separate Division & Authority Level Telemetry Panel */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-sm bg-[#16110C]/95 border border-[#302216] group-hover:border-[#D58A38]/40 transition-colors">
                      <div>
                        <span className="block font-mono text-[9px] tracking-[0.2em] uppercase text-[#D58A38]">
                          DIVISION
                        </span>
                        <span className="block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-[#F3EBDD] mt-0.5">
                          {keeper.division}
                        </span>
                      </div>
                      <div className="border-l border-[#302216] pl-3">
                        <span className="block font-mono text-[9px] tracking-[0.2em] uppercase text-[#D58A38]">
                          AUTHORITY LEVEL
                        </span>
                        <span className="block font-mono text-sm font-bold tracking-[0.16em] text-[#E8B45C] mt-0.5">
                          {keeper.authorityLevel}
                        </span>
                      </div>
                    </div>

                    <p className="font-body text-sm text-[#F3EBDD]/85 leading-[1.68]">
                      {keeper.description}
                    </p>

                    <div className="pt-1 flex items-center justify-between border-t border-[#302216]/90">
                      <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#F3EBDD]/50 group-hover:text-[#E8B45C] transition-colors">
                        OPEN DOSSIER
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-xs text-[#D58A38] group-hover:text-[#B7F536] group-hover:translate-x-1 transition-all"
                      >
                        →
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* CLOSING STATEMENT WITH ANIMATED AMBER TIMELINE POINT */}
          <footer className="max-w-4xl w-full mx-auto text-center pt-2 pb-8 flex flex-col items-center gap-4">
            <div>
              <p className="font-display text-lg sm:text-2xl font-bold tracking-[0.12em] uppercase text-[#F3EBDD]">
                TWO KEEPERS. ONE MISSION.
              </p>
              <p className="font-display text-lg sm:text-2xl font-bold tracking-[0.12em] uppercase text-[#E8B45C] mt-0.5">
                AN ENTIRE TIMELINE TO PROTECT.
              </p>
            </div>

            {/* Subtle amber timeline bar with glowing moving point */}
            <div className="relative w-full h-[1px] bg-gradient-to-r from-transparent via-[#D58A38]/65 to-transparent">
              {!reducedMotion && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#E8B45C] shadow-[0_0_14px_rgba(232,180,92,0.95)] animate-[timelineOrbTravel_7s_linear_infinite]"
                />
              )}
            </div>

            <p className="font-mono text-xs tracking-[0.22em] uppercase text-[#F3EBDD]/70">
              Every timeline has a purpose. Every second has a guardian.
            </p>
          </footer>
        </div>
      )}

      {/* =========================================================
          EXPANDED PERSONNEL IDENTIFICATION VIEW (ON STATION CLICK)
         ========================================================= */}
      {selectedKeeper && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="expanded-keeper-name"
          onClick={() => setSelectedKeeper(null)}
          className="fixed inset-0 z-50 bg-[#090A08]/88 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 overflow-y-auto animate-[panelReveal_280ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-md bg-[#110D09] border border-[#E8B45C]/65 shadow-[0_30px_90px_rgba(0,0,0,0.95)] overflow-hidden"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-3.5 bg-[#1B140E] border-b border-[#D58A38]/35">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold tracking-[0.22em] text-[#E8B45C]">
                  {selectedKeeper.id}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-[#B7F536]/12 border border-[#B7F536]/50 font-mono text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B7F536]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B7F536]" aria-hidden="true" />
                  PERSONNEL VERIFIED · {selectedKeeper.status}
                </span>
              </div>

              <button
                ref={expandedCloseBtnRef}
                type="button"
                onClick={() => setSelectedKeeper(null)}
                className="px-3.5 py-1.5 rounded border border-[#D58A38]/55 bg-[#0E0B08] text-[#F3EBDD] font-mono text-xs tracking-[0.16em] uppercase cursor-pointer hover:border-[#E8B45C] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
              >
                CLOSE RECORD [ESC]
              </button>
            </div>

            {/* Expanded Grid */}
            <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="md:col-span-5 relative aspect-[4/5] rounded-sm bg-[#090A08] border border-[#D58A38]/55 overflow-hidden">
                <Image
                  src={selectedKeeper.photoSrc}
                  alt={selectedKeeper.photoAlt}
                  fill
                  sizes="(max-width: 768px) 92vw, 360px"
                  className="object-cover object-top"
                />
                <span className="pointer-events-none absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-[#B7F536]" aria-hidden="true" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-[#B7F536]" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 border-[#B7F536]" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 border-[#B7F536]" aria-hidden="true" />
              </div>

              <div className="md:col-span-7 flex flex-col gap-5">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#D58A38]">
                    OFFICIAL PERSONNEL IDENTIFICATION RECORD
                  </span>
                  <h2
                    id="expanded-keeper-name"
                    className="font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] uppercase text-[#F3EBDD] mt-1"
                  >
                    {selectedKeeper.name}
                  </h2>
                  <p className="font-mono text-sm sm:text-base font-semibold tracking-[0.2em] uppercase text-[#E8B45C] mt-1">
                    {selectedKeeper.designation}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-sm bg-[#16110C] border border-[#302216]">
                  <div>
                    <span className="block font-mono text-[9px] tracking-[0.2em] uppercase text-[#D58A38]">
                      OFFICIAL POSITION
                    </span>
                    <span className="block font-mono text-xs text-[#F3EBDD] mt-1">
                      {selectedKeeper.position}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9px] tracking-[0.2em] uppercase text-[#D58A38]">
                      DIVISION
                    </span>
                    <span className="block font-mono text-xs text-[#F3EBDD] mt-1">
                      {selectedKeeper.division}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9px] tracking-[0.2em] uppercase text-[#D58A38]">
                      AUTHORITY LEVEL
                    </span>
                    <span className="block font-mono text-sm font-bold text-[#B7F536] mt-1">
                      {selectedKeeper.authorityLevel}
                    </span>
                  </div>
                </div>

                <p className="font-body text-base text-[#F3EBDD]/90 leading-[1.75]">
                  {selectedKeeper.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
