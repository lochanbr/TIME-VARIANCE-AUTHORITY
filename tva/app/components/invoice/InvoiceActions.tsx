"use client";

interface InvoiceActionsProps {
  isGeneratingPdf: boolean;
  onDownloadPdf: () => void;
  onPrintInvoice: () => void;
  onAuthorizationSummary: () => void;
}

export function InvoiceActions({
  isGeneratingPdf,
  onDownloadPdf,
  onPrintInvoice,
  onAuthorizationSummary,
}: InvoiceActionsProps) {
  return (
    <div
      aria-label="Receipt Actions"
      className="print:hidden mt-6 grid w-full max-w-[780px] grid-cols-1 gap-3 sm:grid-cols-3"
    >
      {/* Primary Button: Download Receipt PDF */}
      <button
        type="button"
        onClick={onDownloadPdf}
        disabled={isGeneratingPdf}
        className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#19140E]/40 bg-[#B7F536] px-4 py-3 text-center font-label text-xs font-bold tracking-[0.13em] text-[#090A08] uppercase shadow-[0_4px_22px_rgba(183,245,54,0.34)] transition-all duration-200 hover:bg-[#C6FA58] hover:shadow-[0_6px_28px_rgba(183,245,54,0.52)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
      >
        <span>
          {isGeneratingPdf ? "PREPARING 80MM PDF..." : "DOWNLOAD RECEIPT"}
        </span>
        <span
          aria-hidden="true"
          className="inline-block shrink-0 transition-transform duration-200 group-hover:translate-y-0.5"
        >
          ↓
        </span>
      </button>

      {/* Secondary Button: Print Native 80mm Receipt */}
      <button
        type="button"
        onClick={onPrintInvoice}
        className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#D58A38]/60 bg-[#1B140C] px-4 py-3 text-center font-label text-xs font-bold tracking-[0.13em] text-[#F4D284] uppercase shadow-[0_4px_16px_rgba(0,0,0,0.45)] transition-all duration-200 hover:border-[#E8B45C] hover:bg-[#281D11] hover:text-[#FFF0CE] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
      >
        <span>PRINT RECEIPT</span>
        <span
          aria-hidden="true"
          className="inline-block shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        >
          ↗
        </span>
      </button>

      {/* Third Button: Back to Authorization Summary Page */}
      <button
        type="button"
        onClick={onAuthorizationSummary}
        className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#D58A38]/45 bg-[#120E09] px-4 py-3 text-center font-label text-xs font-bold tracking-[0.13em] text-[#E8B45C] uppercase shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-all duration-200 hover:border-[#E8B45C] hover:bg-[#D58A38]/14 hover:text-[#FFF0CE] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B45C]"
      >
        <span
          aria-hidden="true"
          className="inline-block shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
        >
          ←
        </span>
        <span>AUTHORIZATION SUMMARY</span>
      </button>
    </div>
  );
}
