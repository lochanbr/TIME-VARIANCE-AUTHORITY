"use client";

import Image from "next/image";
import type { TemporalInvoiceRecord } from "../../data/temporalInvoice";
import { ThermalReceiptPaper } from "./ThermalReceiptPaper";

export type PrinterStage =
  | "activating"
  | "initializing"
  | "processing"
  | "emerging"
  | "printed"
  | "stamping-down"
  | "stamp-impact"
  | "stamped"
  | "complete";

interface TvaDocumentPrinterProps {
  record: TemporalInvoiceRecord;
  stage: PrinterStage;
  reducedMotion: boolean;
}

export function TvaDocumentPrinter({
  record,
  stage,
  reducedMotion,
}: TvaDocumentPrinterProps) {
  const isActivating = stage === "activating";
  const isInitializing = stage === "initializing";
  const isProcessing = stage === "processing";
  const isEmerging = stage === "emerging";
  const isStampingDown = stage === "stamping-down";
  const isStampImpact = stage === "stamp-impact";
  const isStamped =
    isStampImpact || stage === "stamped" || stage === "complete";
  const isComplete = stage === "complete";

  const powerOn = true;
  const mechanicalRunning =
    isInitializing || isProcessing || isEmerging;
  const cavityLit =
    isInitializing ||
    isProcessing ||
    isEmerging ||
    stage === "printed" ||
    isStampingDown ||
    isStampImpact ||
    stage === "stamped" ||
    isComplete;
  const switchesFlipped = !isActivating;
  const gaugesActive = !isActivating;
  const readyGreen =
    isInitializing ||
    stage === "printed" ||
    stage === "stamped" ||
    isComplete;

  const showEmergingPaper =
    isEmerging ||
    stage === "printed" ||
    isStampingDown ||
    isStampImpact ||
    stage === "stamped" ||
    isComplete;

  const showInternalPaperFeed = isProcessing || showEmergingPaper;

  const machineVibrating =
    !reducedMotion && (isInitializing || isProcessing || isEmerging);

  const crtLine1 = isComplete
    ? "DOCUMENT SUCCESSFULLY GENERATED"
    : "TEMPORAL RECORD PROCESSING";
  const crtLine2 = isComplete
    ? "AUTHORIZATION STATUS: COMPLETE"
    : "CUSTOMER RECORD: VERIFIED";
  const crtLine3 = isActivating
    ? "INITIALIZING DOCUMENT FABRICATION UNIT..."
    : isInitializing
      ? "TEMPORAL DOCUMENT SYSTEM ONLINE"
      : isProcessing
        ? "DOCUMENT STATUS: GENERATING"
        : isEmerging
          ? "DOCUMENT STATUS: PRINTING RECORD"
          : isComplete
            ? "MACHINE STATUS: READY"
            : "DOCUMENT SUCCESSFULLY GENERATED";

  return (
    <div className="relative mx-auto flex w-full max-w-[540px] flex-col items-center select-none">
      {/* ============================================================
          MAIN RETRO-INDUSTRIAL TVA FABRICATION CHASSIS
         ============================================================ */}
      <div
        className="relative z-20 w-full"
        style={
          machineVibrating
            ? { animation: "tvaPrinterHum 115ms linear infinite" }
            : undefined
        }
      >
        {/* Left & Right Industrial Grab Handles */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute top-24 -left-3.5 z-10 h-28 w-4 rounded-l-[5px] border-2 border-r-0 border-[#9E6E2F] bg-gradient-to-r from-[#2D2014] to-[#563C22] shadow-[-6px_4px_12px_rgba(0,0,0,0.75)]"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute top-24 -right-3.5 z-10 h-28 w-4 rounded-r-[5px] border-2 border-l-0 border-[#9E6E2F] bg-gradient-to-l from-[#2D2014] to-[#563C22] shadow-[6px_4px_12px_rgba(0,0,0,0.75)]"
        />

        {/* Heavy Dark-Bronze Upper & Main Body Housing */}
        <div className="relative overflow-hidden rounded-t-[14px] rounded-b-[8px] border-2 border-[#C28E3E]/70 bg-gradient-to-b from-[#332416] via-[#20160D] to-[#120C07] p-3.5 shadow-[0_28px_72px_rgba(0,0,0,0.92),inset_0_2px_0_rgba(244,210,132,0.24),inset_0_-4px_12px_rgba(0,0,0,0.7)] sm:p-5">
          {/* Brushed Metallic Surface Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, rgba(255,220,160,0.03) 0px, rgba(255,220,160,0.03) 1px, transparent 1px, transparent 4px)",
            }}
          />

          {/* Corner Recessed Brass Hex Bolts */}
          <span className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] shadow-inner" />
          <span className="pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] shadow-inner" />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] shadow-inner" />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18] shadow-inner" />

          {/* ========================================================
              ZONE A — 1970s TVA CONTROL PANEL
             ======================================================== */}
          <section
            aria-label="Zone A — TVA Control Panel"
            className="relative z-10 rounded-[6px] border border-[#C28E3E]/50 bg-gradient-to-b from-[#291D12] to-[#17100A] p-3 shadow-[inset_0_2px_10px_rgba(0,0,0,0.75)] sm:p-3.5"
          >
            {/* Engraved Machine Nameplate + Emblem + Serial Plate */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8E622A]/45 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="rounded-[3px] border border-[#C28E3E]/55 bg-[#FAF6EC] px-1.5 py-1 shadow-sm">
                  <Image
                    src="/images/tva-logo.png"
                    alt="TVA Insignia"
                    width={48}
                    height={28}
                    unoptimized
                    className="h-4 w-auto object-contain sm:h-4.5"
                  />
                </div>
                <div>
                  <h2 className="font-mono text-[9.5px] font-bold tracking-[0.16em] text-[#F1C977] uppercase sm:text-[10.5px]">
                    TVA {"//"} DOCUMENT FABRICATION UNIT
                  </h2>
                  <p className="font-mono text-[7.5px] tracking-[0.18em] text-[#D58A38] uppercase sm:text-[8px]">
                    MODEL 25-A · TEMPORAL SERVICE DIVISION
                  </p>
                </div>
              </div>

              <div className="hidden min-[440px]:flex flex-col items-end font-mono text-[7px] tracking-[0.16em] text-[#A88658] uppercase">
                <span>SER. 0025-A-1974</span>
                <span>ARCHIVE // {record.archiveNumber}</span>
              </div>
            </div>

            {/* Physical Controls Row: Analog Gauges + Integrated CRT + Knobs/Switches/Lamps */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
              {/* Analog Pressure & Flux Gauges + Toggle Switches */}
              <div className="flex items-center justify-between gap-2.5 sm:col-span-5 sm:justify-start">
                {/* Gauge 1: Chronal Pressure */}
                <div className="flex flex-col items-center">
                  <div className="relative h-12 w-12 rounded-full border-2 border-[#C28E3E]/70 bg-[#0F0B07] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]">
                    <svg viewBox="0 0 48 48" className="h-full w-full">
                      <path
                        d="M 10 34 A 16 16 0 1 1 38 34"
                        fill="none"
                        stroke="#7A4E22"
                        strokeWidth="2"
                        strokeDasharray="2 3"
                      />
                      <path
                        d="M 30 12 A 16 16 0 0 1 38 34"
                        fill="none"
                        stroke="#D58A38"
                        strokeWidth="2"
                      />
                      <line
                        x1="24"
                        y1="25"
                        x2="24"
                        y2="11"
                        stroke="#FFB347"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        style={{
                          transformOrigin: "24px 25px",
                          transform: gaugesActive
                            ? "rotate(46deg)"
                            : "rotate(-118deg)",
                          transition: reducedMotion
                            ? "none"
                            : "transform 850ms cubic-bezier(0.22,1,0.36,1)",
                        }}
                      />
                      <circle cx="24" cy="25" r="2.6" fill="#E8B45C" />
                    </svg>
                  </div>
                  <span className="mt-1 font-mono text-[6.5px] tracking-[0.14em] text-[#B89462] uppercase">
                    PSI // 42
                  </span>
                </div>

                {/* Gauge 2: Feed Torque */}
                <div className="flex flex-col items-center">
                  <div className="relative h-12 w-12 rounded-full border-2 border-[#C28E3E]/70 bg-[#0F0B07] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]">
                    <svg viewBox="0 0 48 48" className="h-full w-full">
                      <path
                        d="M 10 34 A 16 16 0 1 1 38 34"
                        fill="none"
                        stroke="#7A4E22"
                        strokeWidth="2"
                        strokeDasharray="2 3"
                      />
                      <line
                        x1="24"
                        y1="25"
                        x2="24"
                        y2="11"
                        stroke="#B7F536"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        style={{
                          transformOrigin: "24px 25px",
                          transform: gaugesActive
                            ? isEmerging || isProcessing
                              ? "rotate(68deg)"
                              : "rotate(22deg)"
                            : "rotate(-118deg)",
                          transition: reducedMotion
                            ? "none"
                            : "transform 700ms cubic-bezier(0.22,1,0.36,1)",
                        }}
                      />
                      <circle cx="24" cy="25" r="2.6" fill="#E8B45C" />
                    </svg>
                  </div>
                  <span className="mt-1 font-mono text-[6.5px] tracking-[0.14em] text-[#B89462] uppercase">
                    FLUX // kV
                  </span>
                </div>

                {/* Mechanical Toggle Switches & Knurled Dial */}
                <div className="flex items-center gap-2 border-l border-[#8E622A]/35 pl-2.5">
                  {["PWR", "FEED"].map((lbl) => (
                    <div key={lbl} className="flex flex-col items-center gap-1">
                      <div className="flex h-7 w-4 items-center justify-center rounded-[2px] border border-[#8E622A] bg-[#0B0805] p-0.5 shadow-inner">
                        <div
                          className={`h-3 w-2.5 rounded-[1px] border border-[#E8B45C]/70 bg-gradient-to-b from-[#D5A353] to-[#7A5428] transition-transform duration-300 ${
                            switchesFlipped
                              ? "-translate-y-1.5"
                              : "translate-y-1.5"
                          }`}
                        />
                      </div>
                      <span className="font-mono text-[6px] tracking-[0.12em] text-[#9E7B4E] uppercase">
                        {lbl}
                      </span>
                    </div>
                  ))}

                  {/* Rotary Calibration Knob */}
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C28E3E]/70 bg-gradient-to-b from-[#49341E] to-[#1D140B] shadow-md transition-transform duration-700"
                      style={{
                        transform: switchesFlipped
                          ? "rotate(52deg)"
                          : "rotate(-30deg)",
                      }}
                    >
                      <div className="h-2.5 w-0.5 -translate-y-1 rounded-full bg-[#F4D284]" />
                    </div>
                    <span className="font-mono text-[6px] tracking-[0.12em] text-[#9E7B4E] uppercase">
                      CAL
                    </span>
                  </div>
                </div>
              </div>

              {/* Integrated Recessed Amber CRT Status Display */}
              <div className="sm:col-span-7">
                <div className="relative overflow-hidden rounded-[4px] border-2 border-[#7A5428] bg-[#0B0804] px-3 py-2 shadow-[inset_0_0_16px_rgba(213,138,56,0.22),inset_0_2px_8px_rgba(0,0,0,0.95)]">
                  {/* Subtle curved glass glare */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -right-6 h-16 w-32 rotate-12 bg-gradient-to-b from-white/[0.08] to-transparent"
                  />

                  <div className="relative z-10 space-y-0.5 font-mono leading-tight uppercase">
                    <p className="text-[8px] font-bold tracking-[0.14em] text-[#FFB347]">
                      {crtLine1}
                    </p>
                    <p className="text-[8px] font-semibold tracking-[0.12em] text-[#E8C688]">
                      {crtLine2}
                    </p>
                    <p
                      className={`text-[8.5px] font-bold tracking-[0.14em] ${
                        isComplete || stage === "printed"
                          ? "text-[#B7F536]"
                          : "text-[#F4D284]"
                      }`}
                    >
                      {crtLine3}
                    </p>
                  </div>
                </div>

                {/* Indicator Lamps & Prominent Green READY Lamp */}
                <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2.5">
                    {[
                      { label: "STBY", lit: powerOn },
                      { label: "SYNC", lit: switchesFlipped },
                      { label: "SCAN", lit: isProcessing || isEmerging },
                      { label: "SEAL", lit: isStamped },
                    ].map((lamp) => (
                      <div
                        key={lamp.label}
                        className="flex items-center gap-1"
                      >
                        <span
                          className={`h-2 w-2 rounded-full border border-black/60 transition-all duration-300 ${
                            lamp.lit
                              ? "bg-[#FFB347] shadow-[0_0_7px_#FFB347]"
                              : "bg-[#3A2816]"
                          }`}
                        />
                        <span className="font-mono text-[6.5px] tracking-[0.12em] text-[#A88658] uppercase">
                          {lamp.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Prominent Green READY Lamp */}
                  <div className="flex items-center gap-1.5 rounded-[2px] border border-[#8E622A]/40 bg-[#120D08] px-2 py-0.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full border border-black/70 transition-all duration-300 ${
                        readyGreen
                          ? "bg-[#B7F536] shadow-[0_0_10px_#B7F536]"
                          : "bg-[#21310C]"
                      }`}
                    />
                    <span
                      className={`font-mono text-[7px] font-bold tracking-[0.15em] uppercase ${
                        readyGreen ? "text-[#B7F536]" : "text-[#7A6A52]"
                      }`}
                    >
                      READY
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Ventilation Louvers Strip Divider */}
          <div
            aria-hidden="true"
            className="relative z-10 my-2.5 flex items-center justify-between gap-2 px-1"
          >
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full bg-[#090604] shadow-[inset_0_1px_1px_rgba(0,0,0,0.9)]"
                />
              ))}
            </div>
            <span className="font-mono text-[6.5px] tracking-[0.2em] text-[#8E622A] uppercase">
              CAUTION // HIGH CHRONAL PRESSURE
            </span>
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full bg-[#090604] shadow-[inset_0_1px_1px_rgba(0,0,0,0.9)]"
                />
              ))}
            </div>
          </div>

          {/* ========================================================
              ZONE B — VISIBLE MECHANICAL PRINTING CHAMBER (GLASS)
             ======================================================== */}
          <section
            aria-label="Zone B — Mechanical Printing Chamber"
            className="relative z-10 overflow-hidden rounded-[6px] border-2 border-[#B38137]/65 bg-[#090604] shadow-[inset_0_6px_24px_rgba(0,0,0,0.95)]"
          >
            {/* Internal Amber Cavity Lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-700"
              style={{
                opacity: cavityLit ? 1 : 0.18,
                background:
                  "radial-gradient(circle at 50% 42%, rgba(242,163,60,0.28) 0%, rgba(122,72,22,0.14) 55%, rgba(6,4,3,0.94) 100%)",
              }}
            />

            {/* Mechanical Chamber Assembly Height */}
            <div className="relative flex h-36 w-full items-center justify-center px-3 sm:h-40 sm:px-5">
              {/* Left Connected Brass Gear Train + Drive Belt */}
              <svg
                viewBox="0 0 110 130"
                aria-hidden="true"
                className="h-28 w-24 shrink-0 sm:h-32 sm:w-28"
              >
                {/* Drive Belt Connecting Upper Drive & Lower Roller Pinion */}
                <path
                  d="M 32 32 L 72 62 L 64 96 L 24 66 Z"
                  fill="none"
                  stroke="#3E2B19"
                  strokeWidth="4.5"
                />
                <path
                  d="M 32 32 L 72 62 L 64 96 L 24 66 Z"
                  fill="none"
                  stroke="#9E6E2F"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Gear 1 (Large Drive Gear) */}
                <g
                  style={{
                    transformOrigin: "34px 42px",
                    animation:
                      mechanicalRunning && !reducedMotion
                        ? "tvaRingCw 4.2s linear infinite"
                        : undefined,
                  }}
                >
                  <circle
                    cx="34"
                    cy="42"
                    r="21"
                    fill="#2B1E12"
                    stroke="#C28E3E"
                    strokeWidth="2.4"
                    strokeDasharray="5 3"
                  />
                  <circle
                    cx="34"
                    cy="42"
                    r="13"
                    fill="#18100A"
                    stroke="#8E622A"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="21"
                    y1="42"
                    x2="47"
                    y2="42"
                    stroke="#B38137"
                    strokeWidth="2"
                  />
                  <line
                    x1="34"
                    y1="29"
                    x2="34"
                    y2="55"
                    stroke="#B38137"
                    strokeWidth="2"
                  />
                  <circle cx="34" cy="42" r="4" fill="#E8B45C" />
                </g>

                {/* Gear 2 (Counter-Rotating Meshed Idler Gear) */}
                <g
                  style={{
                    transformOrigin: "67px 66px",
                    animation:
                      mechanicalRunning && !reducedMotion
                        ? "tvaRingCcw 2.8s linear infinite"
                        : undefined,
                  }}
                >
                  <circle
                    cx="67"
                    cy="66"
                    r="15"
                    fill="#342314"
                    stroke="#D5A353"
                    strokeWidth="2.2"
                    strokeDasharray="4 2.5"
                  />
                  <circle cx="67" cy="66" r="8" fill="#17100A" />
                  <circle cx="67" cy="66" r="3" fill="#FFB347" />
                </g>

                {/* Gear 3 (Roller Drive Pinion connecting to Platen Roller) */}
                <g
                  style={{
                    transformOrigin: "82px 95px",
                    animation:
                      mechanicalRunning && !reducedMotion
                        ? "tvaRingCw 2.1s linear infinite"
                        : undefined,
                  }}
                >
                  <circle
                    cx="82"
                    cy="95"
                    r="12"
                    fill="#2B1E12"
                    stroke="#B38137"
                    strokeWidth="2"
                    strokeDasharray="3.5 2.5"
                  />
                  <circle cx="82" cy="95" r="3.5" fill="#E8B45C" />
                </g>

                {/* Horizontal Axle Connecting Gear 3 into Pinch Roller */}
                <rect
                  x="84"
                  y="92"
                  width="26"
                  height="6"
                  rx="2"
                  fill="#8E622A"
                />
              </svg>

              {/* Central Paper Feed Guide & Rotating Pinch Rollers */}
              <div className="relative mx-1 flex h-full flex-1 flex-col items-center justify-between py-2">
                {/* Vertical Metal Paper Guide Rails */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1 left-1/2 w-[140px] max-w-full -translate-x-1/2 border-x-2 border-[#9E6E2F]/65"
                />

                {/* Upper Feed Supply Hood */}
                <div className="relative z-10 h-3 w-[150px] max-w-full rounded-b-[4px] border border-[#C28E3E]/60 bg-gradient-to-b from-[#49341E] to-[#23180E] shadow-md" />

                {/* Ivory Paper Ribbon Traveling Slowly Down Inside Chamber Through Pinch Rollers */}
                <div className="relative z-0 -my-2 w-[124px] max-w-[82%] flex-1 overflow-hidden bg-[#120D08]/60">
                  <div
                    className={`mx-auto h-full w-full border-x border-[#D5B98A] bg-gradient-to-b from-[#F4EBDA] via-[#FAF6EC] to-[#EADCC1] px-2 py-2 shadow-inner transition-transform ${
                      reducedMotion ? "duration-200" : "duration-[2200ms] ease-linear"
                    } ${
                      showInternalPaperFeed
                        ? "translate-y-0 opacity-100"
                        : "-translate-y-full opacity-0"
                    }`}
                  >
                    {/* Crisp Thermal Print Lines Inside Chamber */}
                    <div className="space-y-1.5 opacity-65">
                      <div className="mx-auto h-1.5 w-16 rounded-full bg-[#7A4E22]" />
                      <div className="h-1 w-full bg-[#3E2B19]/60" />
                      <div className="h-1 w-4/5 bg-[#3E2B19]/45" />
                      <div className="h-1 w-full bg-[#3E2B19]/50" />
                      <div className="h-1 w-3/4 bg-[#9E4E12]/60" />
                    </div>
                  </div>
                </div>

                {/* Rotating Metallic Pinch Roller Pair */}
                <div className="relative z-10 w-[166px] max-w-full space-y-1">
                  {/* Upper Pinch Roller */}
                  <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-[#E8B45C]/70 bg-gradient-to-b from-[#A87D3E] via-[#4D361E] to-[#23170B] shadow-md">
                    {mechanicalRunning && !reducedMotion && (
                      <div
                        className="absolute inset-0 opacity-50"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(90deg, rgba(255,236,188,0.5) 0px, rgba(255,236,188,0.5) 2px, transparent 2px, transparent 8px)",
                          animation: "tvaSlotScan 900ms linear infinite",
                        }}
                      />
                    )}
                  </div>
                  {/* Lower Platen Roller */}
                  <div className="relative h-3 w-full overflow-hidden rounded-full border border-[#9E6E2F]/70 bg-gradient-to-b from-[#855C29] via-[#3A2715] to-[#1A1109] shadow-md" />
                </div>

                {/* Optical Scanning Beam Sweeping Across Paper Feed */}
                {!reducedMotion && (isProcessing || isEmerging) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 bottom-4 left-1/2 z-20 w-16 -translate-x-1/2"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 0%, rgba(183,245,54,0.4) 50%, transparent 100%)",
                      animation: "tvaSlotScan 1500ms ease-in-out infinite",
                    }}
                  />
                )}
              </div>

              {/* Right Connected Tension Arm & Secondary Spur Gears */}
              <svg
                viewBox="0 0 110 130"
                aria-hidden="true"
                className="hidden min-[400px]:block h-28 w-24 shrink-0 sm:h-32 sm:w-28"
              >
                {/* Axle into Upper Roller */}
                <rect
                  x="0"
                  y="90"
                  width="28"
                  height="6"
                  rx="2"
                  fill="#8E622A"
                />
                <g
                  style={{
                    transformOrigin: "34px 93px",
                    animation:
                      mechanicalRunning && !reducedMotion
                        ? "tvaRingCcw 2.1s linear infinite"
                        : undefined,
                  }}
                >
                  <circle
                    cx="34"
                    cy="93"
                    r="13"
                    fill="#2B1E12"
                    stroke="#C28E3E"
                    strokeWidth="2.2"
                    strokeDasharray="4 2.5"
                  />
                  <circle cx="34" cy="93" r="4" fill="#E8B45C" />
                </g>

                <g
                  style={{
                    transformOrigin: "64px 66px",
                    animation:
                      mechanicalRunning && !reducedMotion
                        ? "tvaRingCw 3.4s linear infinite"
                        : undefined,
                  }}
                >
                  <circle
                    cx="64"
                    cy="66"
                    r="19"
                    fill="#261A10"
                    stroke="#B38137"
                    strokeWidth="2.2"
                    strokeDasharray="5 3"
                  />
                  <circle
                    cx="64"
                    cy="66"
                    r="10"
                    fill="#160F08"
                    stroke="#8E622A"
                    strokeWidth="1.4"
                  />
                  <circle cx="64" cy="66" r="4" fill="#FFB347" />
                </g>

                {/* Articulated Tension Caliper Arm */}
                <path
                  d="M 64 66 L 78 28 L 44 22"
                  fill="none"
                  stroke="#9E6E2F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="78" cy="28" r="4" fill="#D5A353" />
              </svg>
            </div>

            {/* Protective Glass Reflection Overlay & Rivets */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 border border-white/10"
              style={{
                background:
                  "linear-gradient(125deg, rgba(255,244,214,0.08) 0%, transparent 32%, transparent 72%, rgba(255,220,160,0.05) 100%)",
              }}
            />
            <span className="pointer-events-none absolute top-1.5 right-2 font-mono text-[6.5px] tracking-[0.16em] text-[#D5A353]/70 uppercase">
              INSPECTION BAY // TEMPERED GLASS
            </span>
          </section>

          {/* ========================================================
              ZONE C — DEDICATED HORIZONTAL RECEIPT OUTPUT SLOT
             ======================================================== */}
          <section
            aria-label="Zone C — Temporal Receipt Output"
            className="relative z-10 mt-3 rounded-[4px] border border-[#C28E3E]/60 bg-gradient-to-b from-[#2B1F13] to-[#140E08] px-4 py-2.5 shadow-[inset_0_2px_6px_rgba(244,210,132,0.16)]"
          >
            <div className="mb-1.5 flex items-center justify-between font-mono text-[7px] tracking-[0.18em] text-[#D5A353] uppercase">
              <span>OUTPUT CHUTE // 80MM FEED</span>
              <span>ALIGNED GUIDE</span>
            </div>

            {/* Recessed Horizontal Metallic Paper Slot */}
            <div className="relative mx-auto flex h-4 w-full max-w-[366px] items-center justify-between overflow-hidden rounded-[2px] border border-[#E8B45C]/55 bg-[#040302] px-2 shadow-[inset_0_4px_10px_rgba(0,0,0,0.98)]">
              {/* Steel Side Paper Guides */}
              <span className="h-2.5 w-1.5 rounded-[1px] bg-[#A87D3E]" />
              <div
                className="mx-2 h-1 flex-1 rounded-full transition-opacity duration-300"
                style={{
                  opacity: cavityLit ? 0.95 : 0.2,
                  background: isStamped
                    ? "linear-gradient(90deg, rgba(183,245,54,0.35), rgba(232,180,92,0.85), rgba(183,245,54,0.35))"
                    : "linear-gradient(90deg, transparent, rgba(255,179,71,0.85), transparent)",
                }}
              />
              <span className="h-2.5 w-1.5 rounded-[1px] bg-[#A87D3E]" />
            </div>
          </section>
        </div>

        {/* Heavy Cast-Bronze Pedestal Feet Resting Firmly on Industrial Workbench */}
        <div
          aria-hidden="true"
          className="relative z-10 mx-auto flex w-[88%] justify-between px-4"
        >
          <div className="h-2.5 w-12 rounded-b-[4px] border-x border-b border-[#9E6E2F]/70 bg-gradient-to-b from-[#2B1E12] to-[#120C07] shadow-[0_6px_12px_rgba(0,0,0,0.9)]" />
          <div className="h-2.5 w-12 rounded-b-[4px] border-x border-b border-[#9E6E2F]/70 bg-gradient-to-b from-[#2B1E12] to-[#120C07] shadow-[0_6px_12px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Physical Metallic Workbench Platform & Soft Contact Reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-0 -mx-3 -mt-1 h-4 rounded-[3px] border-t border-[#C28E3E]/45 bg-gradient-to-b from-[#241A10] via-[#130D08] to-[#080504] shadow-[0_12px_28px_rgba(0,0,0,0.9)] sm:-mx-6"
        >
          <div
            className="mx-auto h-full w-3/4 opacity-45"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, rgba(232,180,92,0.38) 0%, transparent 72%)",
            }}
          />
        </div>
      </div>

      {/* ============================================================
          EMERGING PHYSICAL RECEIPT & ATTACHED STAMPING MECHANISM
         ============================================================ */}
      <div className="relative z-30 -mt-8 flex w-full justify-center px-3">
        {/* Lip Cast Shadow Where Paper Exits Zone C Slot */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 z-20 h-5 w-[332px] max-w-full bg-gradient-to-b from-black/85 to-transparent transition-opacity duration-300 ${
            showEmergingPaper ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Progressive Receipt Mask Window Directly Under Slot */}
        <div className="relative w-full max-w-[332px] overflow-hidden pt-1">
          <div
            className={`transition-transform ${
              reducedMotion
                ? "duration-200 ease-out"
                : "duration-[4400ms] ease-linear"
            } ${
              showEmergingPaper
                ? "translate-y-0 opacity-100"
                : "-translate-y-full opacity-0"
            }`}
          >
            {/* Subtle Natural Receipt Curvature Shadow on Edges */}
            <div className="relative shadow-[0_22px_50px_rgba(0,0,0,0.82)]">
              <ThermalReceiptPaper
                record={record}
                stamped={isStamped}
                compactForStage
              />
            </div>
          </div>
        </div>

        {/* ==========================================================
            ATTACHED METALLIC STAMPING ASSEMBLY (EXTENDS FROM CHASSIS)
           ========================================================== */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 bottom-[106px] z-30 -translate-x-1/2 transition-all ${
            reducedMotion ? "duration-150" : "duration-[480ms] ease-in-out"
          } ${
            isStampingDown
              ? "translate-y-0 scale-100 opacity-100"
              : isStampImpact
                ? "translate-y-[15px] scale-95 opacity-100"
                : " -translate-y-14 scale-105 opacity-0"
          }`}
        >
          {/* Telescoping Brass Hydraulic Piston Connecting Upward to Chassis */}
          <div className="mx-auto flex flex-col items-center">
            <div className="h-12 w-3.5 rounded-t-sm border-x border-t border-[#E8B45C]/65 bg-gradient-to-r from-[#2D2014] via-[#B38137] to-[#2D2014] shadow-md" />
            <div className="h-2.5 w-7 rounded-sm border border-[#E8B45C]/70 bg-[#3B2A18]" />
          </div>

          {/* Circular Engraved Bronze Stamp Head */}
          <div
            className={`flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#E8B45C] bg-gradient-to-b from-[#4B351E] via-[#271C10] to-[#150F09] p-2 text-center shadow-[0_14px_32px_rgba(0,0,0,0.88),0_0_24px_rgba(232,180,92,0.45)] ${
              isStampImpact ? "ring-4 ring-[#FFB347]/55" : ""
            }`}
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-[#E8B45C]/75 px-1">
              <span className="font-mono text-[6.5px] font-bold tracking-[0.14em] text-[#E8B45C] uppercase">
                TEMPORAL ACCESS
              </span>
              <span className="my-0.5 font-mono text-[8.5px] font-bold tracking-[0.14em] text-[#B7F536] uppercase">
                AUTHORIZED
              </span>
              <span className="font-mono text-[6px] tracking-[0.14em] text-[#E8B45C]/80 uppercase">
                TVA // UNIT 25-A
              </span>
            </div>
          </div>

          {/* Controlled Impact Pulse Ring */}
          {isStampImpact && !reducedMotion && (
            <div
              className="pointer-events-none absolute bottom-0 left-0 h-24 w-24 rounded-full border-2 border-[#FFB347]/85"
              style={{
                animation: "tvaPulseOut 450ms ease-out forwards",
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
