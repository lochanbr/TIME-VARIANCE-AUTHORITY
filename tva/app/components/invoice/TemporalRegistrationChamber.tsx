"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { IndexBook } from "../../data/indexBooks";
import type { TemporalInvoiceRecord } from "../../data/temporalInvoice";
import { tvaAudio } from "../../utils/tvaAudioEngine";
import {
  IdentityScanner,
  type IdentityScannerMode,
} from "./IdentityScanner";
import {
  TemporalIdentityBadge,
  type BadgeBuildPhase,
} from "./TemporalIdentityBadge";
import {
  TVARegistrationTerminal,
  type TerminalPhase,
} from "./TVARegistrationTerminal";

interface TemporalRegistrationChamberProps {
  book: IndexBook;
  reducedMotion: boolean;
  onRegisterRecord: (trimmedName: string) => TemporalInvoiceRecord;
  onRegistrationComplete: (record: TemporalInvoiceRecord) => void;
  onBack: () => void;
}

export function TemporalRegistrationChamber({
  book,
  reducedMotion,
  onRegisterRecord,
  onRegistrationComplete,
  onBack,
}: TemporalRegistrationChamberProps) {
  const [nameInput, setNameInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const [savedRecord, setSavedRecord] = useState<TemporalInvoiceRecord | null>(
    null,
  );
  const [terminalPhase, setTerminalPhase] = useState<TerminalPhase>("input");
  const [badgePhase, setBadgePhase] = useState<BadgeBuildPhase>("outline");
  const [typedBadgeChars, setTypedBadgeChars] = useState<number>(0);
  const [scannerMode, setScannerMode] = useState<IdentityScannerMode>("idle");
  const [muted, setMuted] = useState<boolean>(() => tvaAudio.isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    tvaAudio.setMuted(next);
    setMuted(next);
    if (!next) {
      tvaAudio.unlock();
    }
  };

  const handleSubmitName = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = nameInput.trim().replace(/\s+/g, " ");
    if (!trimmed) {
      setValidationError(
        "Identification required: please enter your full name before generating your TVA badge.",
      );
      return;
    }

    tvaAudio.unlock();

    try {
      // Save & validate record BEFORE running badge verification ceremony
      const created = onRegisterRecord(trimmed);
      setValidationError(null);
      setSavedRecord(created);
      setTypedBadgeChars(reducedMotion ? created.customerName.length : 0);
      setTerminalPhase("received");
      setBadgePhase("outline");
      setScannerMode("idle");
      tvaAudio.playTerminalActivate();
    } catch {
      setValidationError(
        "Unable to register visitor record in TVA storage. Please verify your entry and retry.",
      );
    }
  };

  // Subtle typewriter reveal of customer name inside badge during Stage 2
  useEffect(() => {
    if (!savedRecord || badgePhase !== "populating" || reducedMotion) return;
    const len = savedRecord.customerName.length;
    if (typedBadgeChars >= len) return;

    const stepMs = Math.max(24, Math.min(54, Math.floor(650 / Math.max(1, len))));
    const t = window.setTimeout(() => {
      setTypedBadgeChars((prev) => Math.min(len, prev + 1));
    }, stepMs);

    return () => window.clearTimeout(t);
  }, [savedRecord, badgePhase, typedBadgeChars, reducedMotion]);

  // Master Choreography After Record Persistence (Stages 1 -> 5 -> Authorization Protocol)
  useEffect(() => {
    if (!savedRecord) return;

    if (reducedMotion) {
      const t0 = window.setTimeout(() => {
        setTerminalPhase("verified");
        setBadgePhase("verified");
        setScannerMode("locked");
        tvaAudio.playSealLock();
      }, 40);
      const t1 = window.setTimeout(() => {
        onRegistrationComplete(savedRecord);
      }, 480);
      return () => {
        window.clearTimeout(t0);
        window.clearTimeout(t1);
      };
    }

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // Stage 2: Badge Generation inside Chute
    at(780, () => {
      setTerminalPhase("generating");
      setBadgePhase("outline");
      tvaAudio.playBadgeManufactureStep();
    });
    at(1120, () => {
      setBadgePhase("framing");
      tvaAudio.playBadgeManufactureStep();
    });
    at(1460, () => {
      setBadgePhase("populating");
      tvaAudio.playBadgeManufactureStep();
    });

    // Stage 3: Badge Emerges Physically from Chute
    at(2450, () => {
      setTerminalPhase("emerging");
      setBadgePhase("emerged");
      tvaAudio.playReceiptPrintStep();
    });

    // Stage 4: Circular Temporal Identity Scanner Activates Around Badge
    at(3450, () => {
      setTerminalPhase("scanning");
      setScannerMode("scanning");
      tvaAudio.playIdentityScan();
    });
    at(4250, () => {
      tvaAudio.playReservationVerify();
    });

    // Stage 5: Verified Result & Completed Badge Hold
    at(5050, () => {
      setTerminalPhase("verified");
      setBadgePhase("verified");
      setScannerMode("locked");
      tvaAudio.playSealLock();
    });

    // Seamless Transition into Existing Authorization Protocol
    at(6550, () => {
      onRegistrationComplete(savedRecord);
    });

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [savedRecord, reducedMotion, onRegistrationComplete]);

  const inCeremony = savedRecord !== null;
  const inScannerPresentation =
    terminalPhase === "scanning" || terminalPhase === "verified";

  return (
    <section
      aria-live="polite"
      aria-label="TVA Temporal Identity Registration Chamber"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#080604] text-[#F3EBDD]"
    >
      {/* Fluted Bronze Architectural Chamber Wall & Overhead Amber Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 68% 52% at 50% 18%, rgba(232,180,92,0.18) 0%, rgba(42,28,15,0.45) 50%, rgba(7,6,4,0.98) 90%), repeating-linear-gradient(90deg, rgba(194,142,62,0.035) 0px, rgba(194,142,62,0.035) 2px, transparent 2px, transparent 38px)",
        }}
      />

      {/* Recessed Chamber Wall Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex flex-col items-center justify-start pt-16 opacity-[0.045]"
      >
        <Image
          src="/images/tva-logo.png"
          alt=""
          width={360}
          height={210}
          unoptimized
          className="h-auto w-72 sm:w-96 object-contain grayscale contrast-200 invert"
        />
        <span className="mt-2 font-mono text-[10px] tracking-[0.36em] text-[#E8B45C] uppercase">
          TEMPORAL VISITOR REGISTRATION // BAY 25-R
        </span>
      </div>

      {/* Top Chamber Utility Bar (Audio & Skip Controls) */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#D58A38]/25 bg-[#0C0906]/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]" />
          <div>
            <p className="font-mono text-[9.5px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase sm:text-[10px]">
              TVA {"//"} TEMPORAL IDENTITY REGISTRATION
            </p>
            <p className="font-mono text-[8.5px] tracking-[0.16em] text-[#F3EBDD]/65 uppercase">
              {terminalPhase === "input"
                ? "VISITOR CREDENTIAL TERMINAL"
                : terminalPhase === "received"
                  ? "STAGE 01 // RECORD RECEIVED"
                  : terminalPhase === "generating" || terminalPhase === "emerging"
                    ? "STAGE 02 // BADGE FABRICATION"
                    : terminalPhase === "scanning"
                      ? "STAGE 03 // IDENTITY SCANNER"
                      : "STAGE 04 // IDENTITY AUTHENTICATED"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={!muted}
            className="cursor-pointer rounded-[3px] border border-[#D58A38]/40 bg-[#16110B] px-2.5 py-1.5 font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:text-[#FFF0CE]"
          >
            {muted ? "SOUND: OFF" : "SOUND: ON"}
          </button>

          {inCeremony && savedRecord && (
            <button
              type="button"
              onClick={() => onRegistrationComplete(savedRecord)}
              className="cursor-pointer rounded-[3px] border border-[#B7F536]/45 bg-[#B7F536]/12 px-3 py-1.5 font-mono text-[9.5px] font-bold tracking-[0.16em] text-[#B7F536] uppercase transition-colors hover:bg-[#B7F536]/22"
            >
              SKIP ANIMATION →
            </button>
          )}
        </div>
      </header>

      {/* Main Registration Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
        {!inScannerPresentation ? (
          <TVARegistrationTerminal
            book={book}
            nameInput={nameInput}
            onNameChange={(val) => {
              setNameInput(val);
              if (validationError && val.trim().length > 0) {
                setValidationError(null);
              }
            }}
            validationError={validationError}
            terminalPhase={terminalPhase}
            badgePhase={badgePhase}
            typedBadgeChars={typedBadgeChars}
            confirmedName={savedRecord?.customerName ?? ""}
            reducedMotion={reducedMotion}
            onSubmitName={handleSubmitName}
            onBack={onBack}
          />
        ) : (
          /* Stages 4 & 5: Circular Temporal Identity Scanner + Verified Badge Presentation */
          <div className="flex w-full max-w-xl flex-col items-center text-center">
            <IdentityScanner
              mode={scannerMode}
              reducedMotion={reducedMotion}
            >
              <TemporalIdentityBadge
                customerName={savedRecord?.customerName ?? ""}
                archiveNumber={book.archiveNumber}
                phase={badgePhase}
                reducedMotion={reducedMotion}
              />
            </IdentityScanner>

            <div className="mt-4 space-y-1.5 transition-all duration-500">
              {terminalPhase === "scanning" ? (
                <>
                  <p className="font-mono text-[10.5px] font-bold tracking-[0.24em] text-[#E8B45C] uppercase">
                    TEMPORAL IDENTITY SCANNER ACTIVE
                  </p>
                  <p className="font-mono text-[11px] tracking-[0.18em] text-[#F3EBDD]/78 uppercase">
                    AUTHENTICATING CREDENTIAL RECORD...
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-xl font-bold tracking-[0.08em] text-[#B7F536] uppercase sm:text-2xl">
                    IDENTITY SUCCESSFULLY REGISTERED
                  </h2>
                  <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#E8B45C] uppercase">
                    WELCOME TO THE TEMPORAL SERVICE DIVISION.
                  </p>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#F3EBDD]/80 uppercase">
                    CUSTOMER RECORD AUTHENTICATED.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </section>
  );
}
