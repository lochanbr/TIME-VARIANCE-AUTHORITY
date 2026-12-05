import {
  formatUsdCurrency,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";

interface ServiceDetailsProps {
  record: TemporalInvoiceRecord;
}

export function ServiceDetails({ record }: ServiceDetailsProps) {
  return (
    <section
      aria-label="Service Details"
      className="border-b border-dashed border-[#8E622A]/55 pb-2.5 text-left font-mono text-[10px] leading-snug text-[#19140E]"
    >
      <h2 className="mb-1 text-[8.5px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
        SERVICE
      </h2>

      <p className="font-serif text-[12.5px] font-bold tracking-[0.01em] text-[#19140E] uppercase break-words leading-tight">
        {record.activityName}
      </p>

      <div className="mt-1.5 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#5E3B16]">Archive:</span>
          <span className="font-semibold tabular-nums">
            {record.archiveNumber}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#5E3B16]">Duration:</span>
          <span className="font-semibold">60 Minutes</span>
        </div>
        <div className="flex items-baseline justify-between gap-2 pt-0.5">
          <span className="text-[#5E3B16]">Service Fee:</span>
          <span className="font-bold tabular-nums">
            {formatUsdCurrency(record.serviceFeeUsd)} USD
          </span>
        </div>
      </div>
    </section>
  );
}
