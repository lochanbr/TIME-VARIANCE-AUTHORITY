"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import {
  formatTemporalServiceFee,
  getBookServiceFee,
  type IndexBook,
} from "../../data/indexBooks";
import {
  TemporalIdentityBadge,
  type BadgeBuildPhase,
} from "./TemporalIdentityBadge";

export type TerminalPhase =
  | "input"
  | "received"
  | "generating"
  | "emerging"
  | "scanning"
  | "verified";

interface TVARegistrationTerminalProps {
  book: IndexBook;
  nameInput: string;
  onNameChange: (val: string) => void;
  validationError: string | null;
  terminalPhase: TerminalPhase;
  badgePhase: BadgeBuildPhase;
  typedBadgeChars: number;
  confirmedName: string;
  reducedMotion: boolean;
  onSubmitName: (e: React.FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
}

export function TVARegistrationTerminal({
  book,
  nameInput,
  onNameChange,
  validationError,
  terminalPhase,
  badgePhase,
  typedBadgeChars,
  confirmedName,
  reducedMotion,
  onSubmitName,
  onBack,
}: TVARegistrationTerminalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const feeUsd = book.serviceFeeUsd ?? getBookServiceFee(book.id);
  const formattedFee = formatTemporalServiceFee(feeUsd);

  const isInputPhase = terminalPhase === "input";
  const switchesActive = !isInputPhase;
  const isVerified = terminalPhase === "verified";
  const showSlotExtraction =
    terminalPhase === "generating" || terminalPhase === "emerging";

  useEffect(() => {
    if (!isInputPhase) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(focusTimer);
  }, [isInputPhase]);

  const terminalReadoutHeadline =
    terminalPhase === "input"
      ? "AWAITING VISITOR IDENTIFICATION"
      : terminalPhase === "received"
        ? "CUSTOMER RECORD RECEIVED"
        : terminalPhase === "generating"
          ? "GENERATING TEMPORAL VISITOR CREDENTIAL..."
          : terminalPhase === "emerging"
            ? "DISPENSING CREDENTIAL BADGE..."
            : terminalPhase === "scanning"
              ? "SCANNING VISITOR CREDENTIAL..."
              : "IDENTITY SUCCESSFULLY REGISTERED";

  return (
    <div className="relative mx-auto w-full max-w-[660px] select-none">
      {/* Main Heavy Dark-Bronze Retro-Industrial Chassis */}
      <div className="relative overflow-hidden rounded-t-[12px] rounded-b-[8px] border-2 border-[#C28E3E]/70 bg-gradient-to-b from-[#302215] via-[#1D140C] to-[#110B07] p-4 shadow-[0_28px_80px_rgba(0,0,0,0.92),inset_0_2px_0_rgba(244,210,132,0.22)] sm:p-6">
        {/* Brushed Metallic Surface Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,220,160,0.035) 0px, rgba(255,220,160,0.035) 1px, transparent 1px, transparent 4px)",
          }}
        />

        {/* Corner Recessed Brass Bolts */}
        <span className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18]" />
        <span className="pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18]" />
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18]" />
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#E8B45C]/60 bg-[#3B2A18]" />

        {/* ==========================================================
            UPPER IDENTIFICATION PLATE & MECHANICAL SWITCH BANK
           ========================================================== */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#8E622A]/50 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="rounded-[3px] border border-[#C28E3E]/55 bg-[#FAF6EC] px-2 py-1 shadow-sm">
              <Image
                src="/images/tva-logo.png"
                alt="TVA Registration Unit Emblem"
                width={52}
                height={30}
                priority
                unoptimized
                className="h-5 w-auto object-contain"
              />
            </div>
            <div>
              <h1 className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#F1C977] uppercase sm:text-[11px]">
                TVA {"//"} IDENTITY REGISTRATION UNIT
              </h1>
              <p className="font-mono text-[8px] tracking-[0.18em] text-[#D58A38] uppercase">
                MODEL 25-R · TEMPORAL VISITOR DIVISION
              </p>
            </div>
          </div>

          {/* Toggle Switches & Indicator LED Bank */}
          <div className="flex items-center gap-3">
            <div className="hidden min-[460px]:flex items-center gap-2 border-r border-[#8E622A]/40 pr-3">
              {["REG", "LINK"].map((lbl) => (
                <div key={lbl} className="flex flex-col items-center gap-0.5">
                  <div className="flex h-6 w-3.5 items-center justify-center rounded-[2px] border border-[#8E622A] bg-[#090604] p-0.5">
                    <div
                      className={`h-2.5 w-2 rounded-[1px] border border-[#E8B45C]/70 bg-gradient-to-b from-[#D5A353] to-[#7A5428] transition-transform duration-300 ${
                        switchesActive ? "-translate-y-1" : "translate-y-1"
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[5.5px] tracking-[0.14em] text-[#9E7B4E] uppercase">
                    {lbl}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {[
                { label: "STBY", lit: true },
                { label: "REC", lit: !isInputPhase },
                { label: "SCAN", lit: terminalPhase === "scanning" || isVerified },
              ].map((lamp) => (
                <div key={lamp.label} className="flex items-center gap-1">
                  <span
                    className={`h-2 w-2 rounded-full border border-black/70 transition-all duration-300 ${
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

              <div className="flex items-center gap-1 rounded-[2px] border border-[#8E622A]/40 bg-[#120D08] px-1.5 py-0.5">
                <span
                  className={`h-2 w-2 rounded-full border border-black/70 transition-all duration-300 ${
                    isVerified
                      ? "bg-[#B7F536] shadow-[0_0_9px_#B7F536]"
                      : "bg-[#21310C]"
                  }`}
                />
                <span
                  className={`font-mono text-[6.5px] font-bold tracking-[0.14em] uppercase ${
                    isVerified ? "text-[#B7F536]" : "text-[#7A6A52]"
                  }`}
                >
                  AUTH
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ==========================================================
            SELECTED TEMPORAL RESERVATION DETAILS (INTEGRATED DISPLAY)
           ========================================================== */}
        <section
          aria-label="Temporal Reservation Details"
          className="relative z-10 mt-4 rounded-[5px] border border-[#9E6E2F]/60 bg-[#0B0805] p-3.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.92),inset_0_0_18px_rgba(213,138,56,0.12)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8E622A]/35 pb-2">
            <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase">
              TEMPORAL RESERVATION DETAILS
            </span>
            <span className="font-mono text-[8.5px] font-semibold tracking-[0.14em] text-[#B7F536] uppercase">
              {terminalReadoutHeadline}
            </span>
          </div>

          <dl className="mt-2.5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="font-mono text-[8px] tracking-[0.16em] text-[#9E7B4E] uppercase">
                ARCHIVE NO.
              </dt>
              <dd className="mt-0.5 font-mono font-bold text-[#F3EBDD] tabular-nums">
                {book.archiveNumber}
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="font-mono text-[8px] tracking-[0.16em] text-[#9E7B4E] uppercase">
                SELECTED ACTIVITY
              </dt>
              <dd className="mt-0.5 font-display text-[12px] font-bold text-[#F1C977] uppercase leading-tight">
                {book.activity}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[8px] tracking-[0.16em] text-[#9E7B4E] uppercase">
                DURATION
              </dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#F3EBDD]">
                60 MINUTES
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[8px] tracking-[0.16em] text-[#9E7B4E] uppercase">
                SERVICE FEE
              </dt>
              <dd className="mt-0.5 font-mono font-bold text-[#B7F536] tabular-nums">
                {formattedFee} USD
              </dd>
            </div>
          </dl>
        </section>

        {/* ==========================================================
            INTERACTIVE NAME REGISTRATION DECK (OR LIVE TERMINAL READOUT)
           ========================================================== */}
        {isInputPhase ? (
          <form
            onSubmit={onSubmitName}
            noValidate
            className="relative z-10 mt-4 rounded-[5px] border border-[#8E622A]/50 bg-[#17100A]/90 p-4 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase sm:text-[11px]">
                CUSTOMER IDENTITY REGISTRATION
              </h2>
              <span className="inline-flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.16em] text-[#B7F536] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536]" />
                INPUT READY
              </span>
            </div>

            <p className="mt-2 font-body text-sm leading-relaxed text-[#F3EBDD]/86">
              Before we authorize your temporal reservation, we need to
              establish your identity within the TVA records.
            </p>

            <div className="mt-4">
              <label
                htmlFor="tva-visitor-full-name"
                className="block font-mono text-[10px] font-bold tracking-[0.2em] text-[#E8B45C] uppercase"
              >
                ENTER YOUR FULL NAME
              </label>

              <div className="relative mt-2">
                <input
                  ref={inputRef}
                  id="tva-visitor-full-name"
                  name="visitorFullName"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={nameInput}
                  onChange={(e) => onNameChange(e.target.value)}
                  placeholder="Enter your name as it should appear on your identity badge"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={
                    validationError
                      ? "tva-reg-error tva-reg-help"
                      : "tva-reg-help"
                  }
                  className={`w-full rounded-[4px] border bg-[#090705] px-4 py-3.5 pr-10 font-body text-base text-[#F3EBDD] shadow-[inset_0_2px_10px_rgba(0,0,0,0.9),0_0_14px_rgba(213,138,56,0.08)] placeholder:text-[#F3EBDD]/38 transition-colors focus:outline-none focus:ring-2 ${
                    validationError
                      ? "border-[#FF8A35] focus:border-[#FF8A35] focus:ring-[#FF8A35]/40"
                      : "border-[#9E6E2F]/75 focus:border-[#B7F536] focus:ring-[#B7F536]/35"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 right-3.5 h-2 w-2 -translate-y-1/2 rounded-full transition-colors ${
                    nameInput.trim().length > 0
                      ? "bg-[#B7F536] shadow-[0_0_8px_#B7F536]"
                      : "bg-[#6B441C]"
                  }`}
                />
              </div>

              <p
                id="tva-reg-help"
                className="mt-1.5 font-mono text-[9px] tracking-[0.14em] text-[#D5A353]/75 uppercase"
              >
                CREDENTIAL WILL BE IMPRINTED EXACTLY AS ENTERED
              </p>

              {validationError && (
                <p
                  id="tva-reg-error"
                  role="alert"
                  className="mt-2.5 rounded-[3px] border border-[#FF8A35]/45 bg-[#FF8A35]/12 px-3 py-2 font-mono text-[11px] tracking-[0.06em] text-[#FFB37A]"
                >
                  {validationError}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-col-reverse gap-3 border-t border-[#8E622A]/35 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onBack}
                className="group inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#D58A38]/45 bg-[#120D08] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:bg-[#D58A38]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:-translate-x-0.5"
                >
                  ←
                </span>
                <span>BACK TO ARCHIVE</span>
              </button>

              <button
                type="submit"
                className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-[4px] border-2 border-[#19140E]/55 bg-[#B7F536] px-6 py-3 font-label text-sm font-bold tracking-[0.16em] text-[#090A08] uppercase shadow-[0_4px_24px_rgba(183,245,54,0.38),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all duration-200 hover:bg-[#C6FA58] hover:shadow-[0_6px_30px_rgba(183,245,54,0.56)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
              >
                <span>REGISTER IDENTITY</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>
            </div>
          </form>
        ) : (
          /* LIVE TERMINAL FEED DISPLAY DURING CREDENTIAL GENERATION */
          <div className="relative z-10 mt-4 rounded-[5px] border border-[#8E622A]/50 bg-[#0A0805] p-3.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)] sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[10px]">
                <span className="text-[#9E7B4E]">REGISTERED SUBJECT: </span>
                <span className="font-bold text-[#B7F536]">
                  {confirmedName}
                </span>
              </div>
              <span className="font-mono text-[8.5px] tracking-[0.16em] text-[#E8B45C] uppercase">
                ARCHIVE // {book.archiveNumber}
              </span>
            </div>
          </div>
        )}

        {/* ==========================================================
            BADGE FABRICATION OUTPUT CHUTE (TYPE 25-R)
           ========================================================== */}
        <div className="relative z-10 mt-4 rounded-[4px] border border-[#C28E3E]/55 bg-gradient-to-b from-[#291D12] to-[#120D08] px-4 py-2">
          <div className="mb-1 flex items-center justify-between font-mono text-[7px] tracking-[0.18em] text-[#D5A353] uppercase">
            <span>VISITOR CREDENTIAL CHUTE // TYPE 25-R</span>
            <span>{isInputPhase ? "STANDBY" : isVerified ? "COMPLETE" : "ACTIVE"}</span>
          </div>
          <div className="relative mx-auto flex h-3.5 w-full max-w-[400px] items-center justify-between overflow-hidden rounded-[2px] border border-[#E8B45C]/50 bg-[#040302] px-2 shadow-[inset_0_3px_8px_rgba(0,0,0,0.98)]">
            <span className="h-2 w-1.5 rounded-[1px] bg-[#A87D3E]" />
            <div
              className="mx-2 h-1 flex-1 rounded-full transition-opacity duration-300"
              style={{
                opacity: isInputPhase ? 0.16 : 0.95,
                background: isVerified
                  ? "linear-gradient(90deg, transparent, rgba(183,245,54,0.85), transparent)"
                  : "linear-gradient(90deg, transparent, rgba(255,179,71,0.85), transparent)",
              }}
            />
            <span className="h-2 w-1.5 rounded-[1px] bg-[#A87D3E]" />
          </div>
        </div>
      </div>

      {/* Physical Credential Emergence Directly Out of Terminal Chute (Stages 2–3) */}
      {showSlotExtraction && (
        <div className="relative z-20 -mt-2 flex w-full justify-center px-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 z-20 h-4 w-[388px] max-w-full bg-gradient-to-b from-black/80 to-transparent"
          />
          <div className="relative w-full max-w-[388px] overflow-hidden pt-1">
            <div
              className={`transition-transform ${
                reducedMotion ? "duration-200 ease-out" : "duration-[950ms] ease-out"
              } ${
                terminalPhase === "emerging"
                  ? "translate-y-0 opacity-100"
                  : "-translate-y-[32%] opacity-95"
              }`}
            >
              <TemporalIdentityBadge
                customerName={confirmedName}
                archiveNumber={book.archiveNumber}
                phase={badgePhase}
                typedChars={typedBadgeChars}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
