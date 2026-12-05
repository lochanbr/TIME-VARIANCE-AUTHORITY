import QRCode from "qrcode";
import { useMemo } from "react";
import {
  buildBookingQrPayload,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";
import { CustomerDetails } from "./CustomerDetails";
import { InvoiceHeader } from "./InvoiceHeader";
import { PaymentSummary } from "./PaymentSummary";
import { ServiceDetails } from "./ServiceDetails";

interface ThermalReceiptPaperProps {
  record: TemporalInvoiceRecord;
  stamped?: boolean;
  id?: string;
  compactForStage?: boolean;
}

function buildQrSvgPath(payload: string): {
  size: number;
  pathData: string;
} {
  const qr = QRCode.create(payload, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const segments: string[] = [];

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (qr.modules.get(row, col)) {
        segments.push(`M${col + 1} ${row + 1}h1v1h-1z`);
      }
    }
  }

  return {
    size: size + 2,
    pathData: segments.join(""),
  };
}

export function ThermalReceiptPaper({
  record,
  stamped = true,
  id,
  compactForStage = false,
}: ThermalReceiptPaperProps) {
  const qrData = useMemo(() => {
    return buildQrSvgPath(buildBookingQrPayload(record));
  }, [record]);

  return (
    <article
      id={id}
      aria-label={`Official TVA Service Receipt ${record.invoiceNumber} for ${record.customerName}`}
      className={`relative w-full max-w-[332px] rounded-[3px] border border-[#C28E3E]/60 bg-[#FAF6EC] text-[#19140E] shadow-[0_24px_64px_rgba(0,0,0,0.86),0_0_26px_rgba(213,138,56,0.14)] print:w-[74mm] print:max-w-[74mm] print:rounded-none print:border-0 print:bg-white print:px-2 print:py-1.5 print:shadow-none ${
        compactForStage ? "px-3.5 py-3" : "px-4 py-4"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 15%, rgba(213,138,56,0.05) 0%, transparent 55%), linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(232,216,184,0.12) 100%)",
      }}
    >
      <div className="space-y-2.5 print:space-y-2">
        <InvoiceHeader />
        <CustomerDetails record={record} />
        <ServiceDetails record={record} />
        <PaymentSummary record={record} />

        {/* TVA AUTHORIZATION + PERMANENT STAMP IMPRINT + QR */}
        <section
          aria-label="TVA Authorization"
          className="border-b border-dashed border-[#8E622A]/55 pb-2.5 text-center"
        >
          <h2 className="font-mono text-[8.5px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
            TVA AUTHORIZATION
          </h2>

          {/* Official Authorization Stamp Imprint (never overlaps name, fee, or QR) */}
          <div
            className={`mx-auto mt-1.5 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 transition-all duration-300 ${
              stamped
                ? "scale-100 border-[#8E531E]/85 bg-[#F4E7CE]/75 opacity-100 shadow-[inset_0_0_6px_rgba(194,142,62,0.22)]"
                : "scale-90 border-transparent opacity-0"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#B55415]"
            />
            <span className="font-mono text-[7.5px] font-bold tracking-[0.16em] text-[#7A4315] uppercase">
              TEMPORAL ACCESS AUTHORIZED
            </span>
          </div>

          <p className="mt-1.5 font-serif text-[12px] font-bold tracking-[0.04em] text-[#19140E] uppercase">
            TEMPORAL ACCESS GRANTED
          </p>
          <p className="mt-0.5 font-body text-[10.5px] leading-snug text-[#261E16]">
            Your next 60 minutes
            <br />
            have been officially authorized.
          </p>

          {/* Genuine Booking Verification QR Code */}
          <div className="mx-auto my-2 inline-flex flex-col items-center rounded-[2px] border border-[#DFCBA8] bg-white p-1.5 print:border-[#B69B72]">
            <svg
              role="img"
              aria-label={`Booking verification QR code for ${record.bookingReference}`}
              viewBox={`0 0 ${qrData.size} ${qrData.size}`}
              className="h-[74px] w-[74px]"
              shapeRendering="crispEdges"
            >
              <rect width={qrData.size} height={qrData.size} fill="#FFFFFF" />
              <path d={qrData.pathData} fill="#19140E" />
            </svg>
            <span className="mt-1 font-mono text-[7px] font-semibold tracking-[0.12em] text-[#6B441C] uppercase">
              SCAN TO REFERENCE YOUR BOOKING
            </span>
          </div>

          <p className="font-serif text-[10px] italic leading-snug text-[#5E3B16]">
            Thank you for choosing
            <br />
            THE TIME VARIANCE AUTHORITY.
          </p>
        </section>

        {/* END OF TEMPORAL RECORD */}
        <footer className="pt-0.5 text-center">
          <p className="font-mono text-[8.5px] font-bold tracking-[0.18em] text-[#7A4E22] uppercase">
            END OF TEMPORAL RECORD
          </p>
        </footer>
      </div>
    </article>
  );
}
