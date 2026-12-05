"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { INDEX_BOOKS, getBookServiceFee } from "../../data/indexBooks";
import {
  buildBookingQrPayload,
  formatUsdCurrency,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";
import { tvaAudio } from "../../utils/tvaAudioEngine";
import {
  TvaAuthorizationSeal,
  type SealMode,
} from "./TvaAuthorizationSeal";

interface AuthorizationProtocolProps {
  record: TemporalInvoiceRecord;
  reducedMotion: boolean;
  initialScene?: 1 | 2;
  onComplete: () => void;
  onAbortToIdentification: () => void;
}

type ProtocolScene = 1 | 2 | 3;

const SCENE_1_MESSAGES = [
  "INITIALIZING CUSTOMER RECORD...",
  "SCANNING IDENTITY...",
  "MATCHING RESERVATION DETAILS...",
  "VERIFYING TEMPORAL ACCESS...",
] as const;

const SCENE_2_MESSAGES = [
  "CHECKING SERVICE AUTHORIZATION...",
  "VALIDATING BOOKING REFERENCE...",
  "CONFIRMING TEMPORAL RESERVATION...",
] as const;

function validateInvoiceRecord(record: TemporalInvoiceRecord): string | null {
  if (!record.customerName || record.customerName.trim().length === 0) {
    return "Customer identity missing from record.";
  }
  const book = INDEX_BOOKS.find((b) => b.id === record.bookId);
  if (!book) {
    return "Selected archive book could not be resolved.";
  }
  const canonicalFee = getBookServiceFee(book.id);
  if (record.serviceFeeUsd !== canonicalFee) {
    return "Service fee mismatch detected during authorization verification.";
  }
  if (!record.invoiceNumber || !record.bookingReference) {
    return "Official invoice or booking reference is missing.";
  }
  try {
    const qr = QRCode.create(buildBookingQrPayload(record), {
      errorCorrectionLevel: "M",
    });
    if (!qr.modules || qr.modules.size <= 0) {
      return "Unable to encode booking verification QR matrix.";
    }
  } catch {
    return "Unable to generate booking verification QR matrix.";
  }
  return null;
}

export function AuthorizationProtocol({
  record,
  reducedMotion,
  initialScene = 1,
  onComplete,
  onAbortToIdentification,
}: AuthorizationProtocolProps) {
  const validationError = useMemo(
    () => validateInvoiceRecord(record),
    [record],
  );

  const [scene, setScene] = useState<ProtocolScene>(initialScene);
  const [typedCount, setTypedCount] = useState<number>(
    reducedMotion ? record.customerName.length : 0,
  );
  const [identityStepsCount, setIdentityStepsCount] = useState<number>(
    reducedMotion ? 4 : 0,
  );
  const [verifyStepsCount, setVerifyStepsCount] = useState<number>(
    reducedMotion ? 3 : 0,
  );
  const [sealMode, setSealMode] = useState<SealMode>("scanning");
  const [muted, setMuted] = useState<boolean>(() => tvaAudio.isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    tvaAudio.setMuted(next);
    setMuted(next);
    if (!next) {
      tvaAudio.unlock();
    }
  };

  // Subtle typewriter effect for customer name in Scene 1
  useEffect(() => {
    if (validationError || scene !== 1) return;
    if (reducedMotion) return;

    const fullLen = record.customerName.length;
    if (typedCount >= fullLen) return;

    const stepMs = Math.max(
      22,
      Math.min(48, Math.floor(620 / Math.max(1, fullLen))),
    );
    const timer = window.setTimeout(() => {
      setTypedCount((prev) => Math.min(fullLen, prev + 1));
    }, stepMs);

    return () => window.clearTimeout(timer);
  }, [scene, typedCount, record.customerName.length, reducedMotion, validationError]);

  // 3-scene Authorization Protocol ending cleanly at TEMPORAL ACCESS GRANTED
  // (Printer & Bill only run if user clicks PRINT THE BILL afterward)
  useEffect(() => {
    if (validationError) return;

    if (reducedMotion) {
      const quickTimer = window.setTimeout(() => {
        tvaAudio.playFinalReveal();
        onComplete();
      }, 360);
      return () => window.clearTimeout(quickTimer);
    }

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (initialScene === 2) {
      // Seamless continuation from Temporal Registration Chamber straight into Reservation Verification
      at(40, () => {
        setSealMode("scanning");
        tvaAudio.playReservationVerify();
      });
      at(420, () => setVerifyStepsCount(1));
      at(920, () => {
        setVerifyStepsCount(2);
        tvaAudio.playReservationVerify();
      });
      at(1420, () => setVerifyStepsCount(3));

      at(2050, () => {
        setScene(3);
        setSealMode("locking");
      });
      at(2750, () => {
        setSealMode("locked");
        tvaAudio.playSealLock();
      });
      at(3900, () => {
        tvaAudio.playFinalReveal();
        onComplete();
      });
    } else {
      // Scene 1 — Customer Identity Received
      at(60, () => tvaAudio.playIdentityScan());
      at(420, () => setIdentityStepsCount(1));
      at(820, () => setIdentityStepsCount(2));
      at(1220, () => setIdentityStepsCount(3));
      at(1620, () => setIdentityStepsCount(4));

      // Scene 2 — Reservation Verification
      at(2150, () => {
        setScene(2);
        setSealMode("scanning");
        tvaAudio.playReservationVerify();
      });
      at(2550, () => setVerifyStepsCount(1));
      at(3100, () => {
        setVerifyStepsCount(2);
        tvaAudio.playReservationVerify();
      });
      at(3650, () => setVerifyStepsCount(3));

      // Scene 3 — TVA Authorization Seal -> TEMPORAL ACCESS GRANTED
      at(4300, () => {
        setScene(3);
        setSealMode("locking");
      });
      at(5050, () => {
        setSealMode("locked");
        tvaAudio.playSealLock();
      });
      at(6250, () => {
        tvaAudio.playFinalReveal();
        onComplete();
      });
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [initialScene, onComplete, reducedMotion, validationError]);

  const stageLabel =
    scene === 1
      ? "STAGE 01/03 // IDENTITY RECEIVED"
      : scene === 2
        ? "STAGE 02/03 // RESERVATION VERIFICATION"
        : "STAGE 03/03 // TEMPORAL ACCESS GRANTED";

  const progressPct = scene === 1 ? 33 : scene === 2 ? 68 : 100;

  if (validationError) {
    return (
      <section
        aria-label="TVA Authorization Error"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#080705]/96 px-4 text-[#F3EBDD]"
      >
        <div className="w-full max-w-md rounded-[6px] border border-[#FF8A35]/55 bg-[#130D09] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
          <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#FF8A35] uppercase">
            TVA // PROTOCOL INTERRUPTED
          </p>
          <h2 className="mt-2 font-display text-lg font-bold text-[#F3EBDD] uppercase">
            VERIFICATION FAILED
          </h2>
          <p className="mt-3 font-body text-sm text-[#F3EBDD]/80">
            {validationError}
          </p>
          <button
            type="button"
            onClick={onAbortToIdentification}
            className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[4px] bg-[#B7F536] px-5 py-2.5 font-label text-xs font-bold tracking-[0.16em] text-[#090A08] uppercase"
          >
            ← RETURN & RECOVER
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-live="polite"
      aria-label="TVA The Authorization Protocol"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#070605] text-[#F3EBDD]"
    >
      {/* Subtle TVA Dark Chamber Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            scene === 3 && sealMode === "locked"
              ? "radial-gradient(circle at 50% 48%, rgba(232, 180, 92, 0.2) 0%, rgba(22, 16, 10, 0.72) 52%, rgba(5, 5, 6, 0.98) 100%)"
              : "radial-gradient(circle at 50% 42%, rgba(213, 138, 56, 0.14) 0%, rgba(16, 12, 8, 0.76) 54%, rgba(5, 5, 6, 0.98) 100%)",
        }}
      />

      {/* Faint TVA Background Insignia Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-[0.04]"
      >
        <Image
          src="/images/tva-logo.png"
          alt=""
          width={360}
          height={210}
          unoptimized
          className="h-auto w-72 sm:w-96 object-contain grayscale contrast-200 invert"
        />
      </div>

      {/* Holographic micro scanlines */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 opacity-[0.055]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(232,180,92,0.45) 0px, rgba(232,180,92,0.45) 1px, transparent 1px, transparent 4px)",
          }}
        />
      )}

      {/* Persistent Protocol Console Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#D58A38]/25 bg-[#0C0906]/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]" />
          <div>
            <p className="font-mono text-[9.5px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase sm:text-[10px]">
              TVA {"//"} THE AUTHORIZATION PROTOCOL
            </p>
            <p className="font-mono text-[8.5px] tracking-[0.16em] text-[#F3EBDD]/65 uppercase">
              {stageLabel}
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
            SKIP CEREMONY →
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

      {/* Main Protocol Stage (Scenes 1–3) */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
        {/* SCENE ONE — CUSTOMER IDENTITY RECEIVED */}
        {scene === 1 && (
          <div className="w-full max-w-xl rounded-[6px] border border-[#D58A38]/45 bg-[#110D09]/92 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.88)] sm:p-8">
            <div className="flex items-center justify-between gap-2 border-b border-[#D58A38]/25 pb-3">
              <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#E8B45C] uppercase">
                TVA {"//"} CUSTOMER IDENTIFICATION
              </span>
              <span className="font-mono text-[9.5px] tracking-[0.16em] text-[#B7F536] uppercase">
                IDENTITY RECEIVED
              </span>
            </div>

            <div className="mt-5 rounded-[4px] border border-[#D58A38]/30 bg-[#090705] px-4 py-4">
              <span className="block font-mono text-[9px] tracking-[0.2em] text-[#D58A38] uppercase">
                SUBJECT IDENTIFICATION RECORD
              </span>
              <p className="mt-1.5 font-mono text-base font-bold tracking-[0.06em] text-[#F3EBDD] sm:text-xl break-words">
                CUSTOMER:{" "}
                <span className="text-[#B7F536]">
                  {record.customerName.slice(0, typedCount)}
                </span>
                {typedCount < record.customerName.length && !reducedMotion && (
                  <span className="typewriter-caret" aria-hidden="true" />
                )}
              </p>
            </div>

            <ul className="mt-5 space-y-2.5 font-mono text-[11px] tracking-[0.14em] uppercase">
              {SCENE_1_MESSAGES.map((msg, idx) => {
                const active = identityStepsCount >= idx + 1;
                return (
                  <li
                    key={msg}
                    className={`flex items-center gap-3 transition-all duration-300 ${
                      active
                        ? "translate-x-0 opacity-100 text-[#F3EBDD]"
                        : "translate-x-1 opacity-30 text-[#F3EBDD]/40"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full transition-colors duration-300 ${
                        active
                          ? "bg-[#B7F536] shadow-[0_0_8px_#B7F536]"
                          : "bg-[#5E3B16]"
                      }`}
                    />
                    <span>{msg}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* SCENE TWO — RESERVATION VERIFICATION */}
        {scene === 2 && (
          <div className="grid w-full max-w-3xl grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="flex justify-center md:col-span-5">
              <TvaAuthorizationSeal
                mode="scanning"
                sizeClass="h-44 w-44 sm:h-52 sm:w-52"
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="relative overflow-hidden rounded-[6px] border border-[#D58A38]/45 bg-[#110D09]/92 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.88)] md:col-span-7 sm:p-6">
              {!reducedMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 h-8"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 0%, rgba(232,180,92,0.22) 50%, rgba(183,245,54,0.12) 60%, transparent 100%)",
                    animation: "scanLineSweep 1.6s ease-in-out infinite",
                  }}
                />
              )}

              <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#E8B45C] uppercase">
                RESERVATION UNDER REVIEW
              </p>

              <dl className="mt-4 grid grid-cols-1 gap-2.5 border-y border-[#D58A38]/25 py-3.5 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-[#D58A38] uppercase">
                    CUSTOMER
                  </dt>
                  <dd className="mt-0.5 font-serif text-sm font-bold text-[#F3EBDD] break-words">
                    {record.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-[#D58A38] uppercase">
                    BOOKING REFERENCE
                  </dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#F3EBDD] tabular-nums">
                    {record.bookingReference}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-[#D58A38] uppercase">
                    SELECTED SERVICE
                  </dt>
                  <dd className="mt-0.5 font-display text-sm font-bold text-[#E8B45C] uppercase">
                    {record.activityName}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-[#D58A38] uppercase">
                    ARCHIVE / DURATION
                  </dt>
                  <dd className="mt-0.5 font-mono text-[#F3EBDD]">
                    {record.archiveNumber} {"//"} 60 MINUTES
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-[#D58A38] uppercase">
                    SERVICE FEE
                  </dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#B7F536] tabular-nums">
                    {formatUsdCurrency(record.serviceFeeUsd)} USD
                  </dd>
                </div>
              </dl>

              <ul className="mt-4 space-y-2 font-mono text-[10.5px] tracking-[0.14em] uppercase">
                {SCENE_2_MESSAGES.map((msg, idx) => {
                  const done = verifyStepsCount >= idx + 1;
                  return (
                    <li
                      key={msg}
                      className={`flex items-center gap-2.5 transition-opacity duration-300 ${
                        done
                          ? "opacity-100 text-[#B7F536]"
                          : "opacity-35 text-[#F3EBDD]/50"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          done ? "bg-[#B7F536]" : "bg-[#6B441C]"
                        }`}
                      />
                      <span>{msg}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* SCENE THREE — TVA AUTHORIZATION SEAL (TEMPORAL ACCESS GRANTED) */}
        {scene === 3 && (
          <div className="flex w-full max-w-xl flex-col items-center text-center">
            <TvaAuthorizationSeal
              mode={sealMode}
              sizeClass="h-52 w-52 sm:h-64 sm:w-64"
              reducedMotion={reducedMotion}
            />

            <div className="mt-6 space-y-2 transition-all duration-500">
              <p className="font-mono text-[11px] font-bold tracking-[0.26em] text-[#E8B45C] uppercase">
                RESERVATION VERIFIED
              </p>
              <h2
                className={`font-display text-2xl font-bold tracking-[0.1em] uppercase transition-colors duration-500 sm:text-3xl ${
                  sealMode === "locked" ? "text-[#B7F536]" : "text-[#F3EBDD]"
                }`}
              >
                TEMPORAL ACCESS GRANTED
              </h2>
              <p className="font-mono text-[11px] tracking-[0.18em] text-[#F3EBDD]/80 uppercase">
                YOUR TEMPORAL RESERVATION HAS BEEN OFFICIALLY AUTHORIZED.
              </p>
            </div>
          </div>
        )}
      </main>
    </section>
  );
}
