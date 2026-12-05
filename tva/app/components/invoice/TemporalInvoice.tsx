"use client";

import { useCallback, useEffect, useState } from "react";
import {
  formatUsdCurrency,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";
import { downloadOfficialInvoicePdf } from "../../utils/generateInvoicePdf";
import { tvaAudio } from "../../utils/tvaAudioEngine";
import { BillPrintingCeremony } from "./BillPrintingCeremony";
import { InvoiceActions } from "./InvoiceActions";
import { ThermalReceiptPaper } from "./ThermalReceiptPaper";
import { TvaAuthorizationSeal } from "./TvaAuthorizationSeal";

type InvoiceSubView = "authorized" | "printing" | "bill";

const SUBVIEW_STORAGE_KEY = "tva_invoice_subview_tab_v1";

interface TemporalInvoiceProps {
  record: TemporalInvoiceRecord;
  reducedMotion: boolean;
  onReturnToTva: () => void;
  onStartTemporalSession?: () => void;
}

function readStoredSubView(invoiceNumber: string): InvoiceSubView {
  if (typeof window === "undefined" || !window.sessionStorage) {
    return "authorized";
  }
  try {
    const raw = window.sessionStorage.getItem(SUBVIEW_STORAGE_KEY);
    if (!raw) return "authorized";
    const parsed = JSON.parse(raw) as {
      invoiceNumber?: string;
      view?: InvoiceSubView;
    };
    if (
      parsed.invoiceNumber === invoiceNumber &&
      (parsed.view === "authorized" || parsed.view === "bill")
    ) {
      return parsed.view;
    }
  } catch {
    // Ignore storage read errors
  }
  return "authorized";
}

function writeStoredSubView(
  invoiceNumber: string,
  view: InvoiceSubView,
): void {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  try {
    if (view === "printing") return;
    window.sessionStorage.setItem(
      SUBVIEW_STORAGE_KEY,
      JSON.stringify({ invoiceNumber, view }),
    );
  } catch {
    // Ignore storage write errors
  }
}

export function TemporalInvoice({
  record,
  reducedMotion,
  onReturnToTva,
  onStartTemporalSession,
}: TemporalInvoiceProps) {
  const [subView, setSubView] = useState<InvoiceSubView>(() =>
    readStoredSubView(record.invoiceNumber),
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    writeStoredSubView(record.invoiceNumber, subView);
  }, [record.invoiceNumber, subView]);

  const handleStartPrintBill = useCallback(() => {
    tvaAudio.unlock();
    setSubView("printing");
  }, []);

  const handlePrintingComplete = useCallback(() => {
    writeStoredSubView(record.invoiceNumber, "bill");
    setSubView("bill");
  }, [record.invoiceNumber]);

  const handleBackToAuthorized = useCallback(() => {
    writeStoredSubView(record.invoiceNumber, "authorized");
    setSubView("authorized");
  }, [record.invoiceNumber]);

  const handleDownloadPdf = useCallback(async () => {
    setPdfError(null);
    setIsGeneratingPdf(true);
    try {
      await downloadOfficialInvoicePdf(record);
    } catch {
      setPdfError(
        "Unable to download receipt PDF automatically. Use PRINT RECEIPT to print or save as PDF.",
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [record]);

  const handlePrintInvoice = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  // ================================================================
  // VIEW 2: FUTURISTIC DOCUMENT PRINTER & STAMP ANIMATION (ON DEMAND)
  // ================================================================
  if (subView === "printing") {
    return (
      <BillPrintingCeremony
        record={record}
        reducedMotion={reducedMotion}
        onComplete={handlePrintingComplete}
      />
    );
  }

  // ================================================================
  // VIEW 1: AUTHORIZATION SUMMARY ONLY (NO BILL SHOWN YET)
  // ================================================================
  if (subView === "authorized") {
    return (
      <div
        id="tva-invoice-portal"
        className="print:hidden fixed inset-0 z-50 overflow-y-auto bg-[#080705]/96 px-4 py-8 text-[#F3EBDD] backdrop-blur-md sm:px-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 35%, rgba(213, 138, 56, 0.16) 0%, rgba(16, 12, 8, 0.78) 54%, rgba(5, 6, 8, 0.98) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center">
          <section
            aria-label="Booking Successfully Authorized"
            className="relative w-full rounded-[6px] border border-[#D58A38]/45 bg-[#110D09]/95 p-6 shadow-[0_28px_84px_rgba(0,0,0,0.88)] sm:p-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-[4px] border border-[#E8B45C]/18"
            />

            <div className="relative z-10">
              {/* Top Header + Docked Official Authorization Seal */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D58A38]/30 pb-5">
                <div>
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-[#B7F536] uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]" />
                    TVA {"//"} AUTHORIZATION COMPLETE
                  </span>
                  <h1 className="mt-1.5 font-display text-xl font-bold tracking-[0.04em] text-[#F3EBDD] uppercase sm:text-2xl">
                    BOOKING SUCCESSFULLY AUTHORIZED
                  </h1>
                </div>

                <TvaAuthorizationSeal
                  mode="badge"
                  sizeClass="h-24 w-24 shrink-0 sm:h-28 sm:w-28"
                  reducedMotion={reducedMotion}
                />
              </div>

              {/* Reservation Details */}
              <dl className="mt-5 grid grid-cols-1 gap-4 border-b border-[#D58A38]/25 pb-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    CUSTOMER NAME
                  </dt>
                  <dd className="mt-0.5 font-serif text-lg font-bold text-[#F3EBDD] break-words sm:text-xl">
                    {record.customerName}
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    SELECTED ACTIVITY
                  </dt>
                  <dd className="mt-0.5 font-display text-base font-bold text-[#E8B45C] uppercase sm:text-lg">
                    {record.activityName}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    BOOKING REFERENCE
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-bold text-[#F3EBDD] tabular-nums">
                    {record.bookingReference}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    INVOICE NUMBER
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-bold text-[#F3EBDD] tabular-nums">
                    {record.invoiceNumber}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    BOOKING STATUS
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-bold tracking-[0.12em] text-[#B7F536] uppercase">
                    {record.bookingStatus}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[9.5px] tracking-[0.18em] text-[#D58A38] uppercase">
                    SERVICE FEE ({record.paymentStatus})
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-bold text-[#F3EBDD] tabular-nums">
                    {formatUsdCurrency(record.totalAmountUsd)} USD
                  </dd>
                </div>
              </dl>

              {/* Confirmation Closing Statement */}
              <div className="mt-5">
                <p className="font-body text-sm leading-relaxed text-[#F3EBDD]/90 sm:text-[15.5px]">
                  &ldquo;Your next 60 minutes have officially been reserved.&rdquo;
                </p>
                <p className="mt-1.5 font-mono text-xs font-bold tracking-[0.22em] text-[#E8B45C] uppercase">
                  YOUR NEXT HOUR AWAITS.
                </p>
              </div>

              {/* Bottom Actions: BEGIN 60-MIN SESSION above PRINT THE BILL (matching size), then RETURN TO TVA */}
              <div className="mt-6 flex flex-col gap-3 border-t border-[#D58A38]/30 pt-5">
                {onStartTemporalSession && (
                  <button
                    type="button"
                    onClick={onStartTemporalSession}
                    className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[4px] border border-[#19140E]/40 bg-[#B7F536] px-6 py-3 font-label text-sm font-bold tracking-[0.16em] text-[#090A08] uppercase shadow-[0_4px_24px_rgba(183,245,54,0.36)] transition-all duration-200 hover:bg-[#C6FA58] hover:shadow-[0_6px_30px_rgba(183,245,54,0.54)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                  >
                    <span>BEGIN 60-MIN SESSION</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStartPrintBill}
                  className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[4px] border border-[#19140E]/40 bg-[#B7F536] px-6 py-3 font-label text-sm font-bold tracking-[0.16em] text-[#090A08] uppercase shadow-[0_4px_24px_rgba(183,245,54,0.36)] transition-all duration-200 hover:bg-[#C6FA58] hover:shadow-[0_6px_30px_rgba(183,245,54,0.54)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
                >
                  <span>PRINT THE BILL</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onReturnToTva}
                  className="group inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#D58A38]/35 bg-transparent px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.15em] text-[#E8B45C] uppercase transition-colors hover:border-[#E8B45C] hover:bg-[#D58A38]/12"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-200 group-hover:-translate-x-0.5"
                  >
                    ←
                  </span>
                  <span>RETURN TO TVA</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ================================================================
  // VIEW 3: SEPARATE BILL DISPLAY SCREEN (ONLY AFTER PRINTING ANIMATION)
  // ================================================================
  return (
    <div
      id="tva-invoice-portal"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#080705]/96 px-3 py-6 text-[#F3EBDD] backdrop-blur-md sm:px-6 sm:py-8 print:static print:inset-auto print:z-auto print:overflow-visible print:bg-white print:p-0 print:text-[#19140E] print:backdrop-blur-none"
    >
      {/* Subtle TVA golden chamber glow (Screen Only) */}
      <div
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 28%, rgba(213, 138, 56, 0.16) 0%, rgba(16, 12, 8, 0.78) 54%, rgba(5, 6, 8, 0.98) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center print:block print:max-w-none">
        {/* Compact Top Header Badge (Screen Only) */}
        <div className="print:hidden mb-4 flex items-center justify-center gap-2 rounded-[4px] border border-[#D58A38]/35 bg-[#120E09]/90 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-[#B7F536] shadow-[0_0_8px_#B7F536]" />
          <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E8B45C] uppercase">
            TVA {"//"} OFFICIAL BILL RECEIPT
          </span>
        </div>

        {/* Dedicated Separate 80mm Printed Physical Bill */}
        <ThermalReceiptPaper
          id="tva-printable-invoice"
          record={record}
          stamped
        />

        {/* PDF Error Notice (Screen Only) */}
        {pdfError && (
          <p
            role="status"
            className="print:hidden mt-3 w-full max-w-[460px] rounded-[4px] border border-[#FF8A35]/40 bg-[#1B1209] px-4 py-2 text-center font-mono text-xs text-[#FFB37A]"
          >
            {pdfError}
          </p>
        )}

        {/* Bill Action Buttons (Equal Width & Height) */}
        <InvoiceActions
          isGeneratingPdf={isGeneratingPdf}
          onDownloadPdf={handleDownloadPdf}
          onPrintInvoice={handlePrintInvoice}
          onAuthorizationSummary={handleBackToAuthorized}
        />
      </div>
    </div>
  );
}
