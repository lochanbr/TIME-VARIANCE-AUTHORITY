"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { TemporalInvoiceRecord } from "../../data/temporalInvoice";
import { tvaAudio } from "../../utils/tvaAudioEngine";
import { TvaDocumentPrinter, type PrinterStage } from "./TvaDocumentPrinter";

interface BillPrintingCeremonyProps {
  record: TemporalInvoiceRecord;
  reducedMotion: boolean;
  onComplete: () => void;
}

export function BillPrintingCeremony({
  record,
  reducedMotion,
  onComplete,
}: BillPrintingCeremonyProps) {
  const [printerStage, setPrinterStage] =
    useState<PrinterStage>("initializing");
  const [muted, setMuted] = useState<boolean>(() => tvaAudio.isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    tvaAudio.setMuted(next);
    setMuted(next);
    if (!next) {
      tvaAudio.unlock();
    }
  };

  useEffect(() => {
    if (reducedMotion) {
      const quickTimer = window.setTimeout(() => {
        tvaAudio.playFinalReveal();
        onComplete();
      }, 280);
      return () => window.clearTimeout(quickTimer);
    }

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // Immediate startup & rollers running right away (zero dead wait)
    at(20, () => {
      tvaAudio.playPrinterStart();
    });

    // Paper threads through Zone B immediately (~250ms)
    at(240, () => {
      setPrinterStage("processing");
      tvaAudio.playReservationVerify();
    });

    // Receipt starts emerging smoothly right at 550ms at a steady calm hotel-printer pace (4.4s)
    at(550, () => {
      setPrinterStage("emerging");
      tvaAudio.playReceiptPrintStep();
    });
    at(1200, () => tvaAudio.playReceiptPrintStep());
    at(1850, () => tvaAudio.playReceiptPrintStep());
    at(2500, () => tvaAudio.playReceiptPrintStep());
    at(3150, () => tvaAudio.playReceiptPrintStep());
    at(3800, () => tvaAudio.playReceiptPrintStep());
    at(4450, () => tvaAudio.playReceiptPrintStep());
    at(5000, () => {
      setPrinterStage("printed");
    });

    // Official TVA Authorization Stamp (steady mechanical press & lift)
    at(5350, () => {
      setPrinterStage("stamping-down");
    });
    at(5820, () => {
      setPrinterStage("stamp-impact");
      tvaAudio.playAuthorizationStamp();
    });
    at(6320, () => {
      setPrinterStage("stamped");
    });

    // Final Machine Status ("DOCUMENT SUCCESSFULLY GENERATED" / "MACHINE STATUS: READY")
    at(6750, () => {
      setPrinterStage("complete");
      tvaAudio.playSealLock();
    });

    // Smooth transition to standalone Bill screen
    at(7950, () => {
      tvaAudio.playFinalReveal();
      onComplete();
    });

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [onComplete, reducedMotion]);

  const progressPct =
    printerStage === "activating"
      ? 14
      : printerStage === "initializing"
        ? 30
        : printerStage === "processing"
          ? 48
          : printerStage === "emerging"
            ? 68
            : printerStage === "printed"
              ? 80
              : printerStage === "complete"
                ? 100
                : 92;

  const subStageLabel =
    printerStage === "activating"
      ? "STAGE 01 // POWER ACTIVATION"
      : printerStage === "initializing"
        ? "STAGE 02 // MECHANICAL INITIALIZATION"
        : printerStage === "processing" || printerStage === "emerging"
          ? "STAGE 03 // DOCUMENT PROCESSING & EMERGENCE"
          : printerStage === "complete"
            ? "MACHINE STATUS // READY"
            : "STAGE 04 // OFFICIAL STAMPING";

  return (
    <section
      aria-live="polite"
      aria-label="TVA Document Fabrication Environment"
      className="print:hidden fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#090705] text-[#F3EBDD]"
    >
      {/* ============================================================
          DEDICATED TVA HEADQUARTERS DOCUMENT-PROCESSING BAY BACKDROP
         ============================================================ */}
      {/* Fluted Architectural Bronze Wall Paneling + Directional Overhead Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 50% at 50% 18%, rgba(232, 180, 92, 0.2) 0%, rgba(44, 30, 16, 0.45) 48%, rgba(8, 6, 4, 0.98) 88%), repeating-linear-gradient(90deg, rgba(194,142,62,0.035) 0px, rgba(194,142,62,0.035) 2px, transparent 2px, transparent 36px)",
        }}
      />

      {/* Recessed Background Wall TVA Insignia & Technical Bay Stencil */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex flex-col items-center justify-start pt-20 opacity-[0.055]"
      >
        <Image
          src="/images/tva-logo.png"
          alt=""
          width={360}
          height={210}
          unoptimized
          className="h-auto w-72 sm:w-96 object-contain grayscale contrast-200 invert"
        />
        <span className="mt-2 font-mono text-[10px] tracking-[0.38em] text-[#E8B45C] uppercase">
          HEADQUARTERS // FABRICATION BAY 25-A
        </span>
      </div>

      {/* Top Protocol Telemetry Console Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#D58A38]/25 bg-[#0C0906]/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]" />
          <div>
            <p className="font-mono text-[9.5px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase sm:text-[10px]">
              TVA {"//"} TEMPORAL DOCUMENT FABRICATION UNIT
            </p>
            <p className="font-mono text-[8.5px] tracking-[0.16em] text-[#F3EBDD]/65 uppercase">
              {subStageLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={!muted}
            className="cursor-pointer rounded-[3px] border border-[#D58A38]/40 bg-[#16110B] px-2.5 py-1.5 font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:text-[#FFF0CE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
          >
            {muted ? "SOUND: OFF" : "SOUND: ON"}
          </button>

          <button
            type="button"
            onClick={() => {
              tvaAudio.playFinalReveal();
              onComplete();
            }}
            className="cursor-pointer rounded-[3px] border border-[#B7F536]/45 bg-[#B7F536]/12 px-3 py-1.5 font-mono text-[9.5px] font-bold tracking-[0.16em] text-[#B7F536] uppercase transition-colors hover:bg-[#B7F536]/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            SKIP ANIMATION →
          </button>
        </div>

        <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#241B12]">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${progressPct}%`,
              background:
                "linear-gradient(90deg, #9E6E2F 0%, #E8B45C 70%, #B7F536 100%)",
            }}
          />
        </div>
      </header>

      {/* Main Fabrication Stage with Industrial Workbench Surface */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-8">
        <div className="relative w-full">
          {/* Metallic Workbench Platform & Contact Reflection Behind/Under Machine Base */}
          <div
            aria-hidden="true"
            className="pointer-events-none mx-auto mb-[-10px] hidden sm:block max-w-[600px]"
          />
          <TvaDocumentPrinter
            record={record}
            stage={printerStage}
            reducedMotion={reducedMotion}
          />
          {/* Subtle Industrial Bay Caption Below Workbench */}
          <p className="mt-5 text-center font-mono text-[9px] tracking-[0.24em] text-[#C28E3E]/70 uppercase">
            ENGINEERED BY THE TVA · POWERED BY TEMPORAL TECHNOLOGY
          </p>
        </div>
      </main>
    </section>
  );
}
