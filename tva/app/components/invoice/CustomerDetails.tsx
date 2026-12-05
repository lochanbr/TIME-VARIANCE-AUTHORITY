import {
  formatInvoiceDate,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";

interface CustomerDetailsProps {
  record: TemporalInvoiceRecord;
}

export function CustomerDetails({ record }: CustomerDetailsProps) {
  return (
    <div className="space-y-2.5">
      {/* BOOKING DETAILS */}
      <section
        aria-label="Booking Details"
        className="border-b border-dashed border-[#8E622A]/55 pb-2.5 text-left font-mono text-[10px] leading-snug text-[#19140E]"
      >
        <h2 className="mb-1 text-[8.5px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
          BOOKING DETAILS
        </h2>
        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#5E3B16]">Invoice No:</span>
            <span className="font-bold tabular-nums">{record.invoiceNumber}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#5E3B16]">Booking Ref:</span>
            <span className="font-bold tabular-nums">
              {record.bookingReference}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#5E3B16]">Date:</span>
            <span className="font-semibold tabular-nums">
              {formatInvoiceDate(record.invoiceDateIso)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#5E3B16]">Status:</span>
            <span className="font-bold tracking-[0.08em] text-[#9E4E12] uppercase">
              {record.bookingStatus}
            </span>
          </div>
        </div>
      </section>

      {/* CUSTOMER */}
      <section
        aria-label="Customer"
        className="border-b border-dashed border-[#8E622A]/55 pb-2.5 text-left font-mono text-[10px] leading-snug text-[#19140E]"
      >
        <h2 className="mb-1 text-[8.5px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
          CUSTOMER
        </h2>
        <p className="break-words">
          <span className="text-[#5E3B16]">Name: </span>
          <span className="font-serif text-[12px] font-bold text-[#19140E]">
            {record.customerName}
          </span>
        </p>
      </section>
    </div>
  );
}
