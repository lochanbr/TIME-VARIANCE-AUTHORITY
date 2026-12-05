import {
  formatUsdCurrency,
  type TemporalInvoiceRecord,
} from "../../data/temporalInvoice";

interface PaymentSummaryProps {
  record: TemporalInvoiceRecord;
}

export function PaymentSummary({ record }: PaymentSummaryProps) {
  return (
    <section
      aria-label="Payment Summary"
      className="border-b border-dashed border-[#8E622A]/55 pb-2.5 text-left font-mono text-[10px] leading-snug text-[#19140E]"
    >
      <h2 className="mb-1 text-[8.5px] font-bold tracking-[0.2em] text-[#7A4E22] uppercase">
        PAYMENT SUMMARY
      </h2>

      <div className="space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#5E3B16]">Additional Charges:</span>
          <span className="tabular-nums">
            {formatUsdCurrency(record.additionalChargesUsd)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#5E3B16]">Applicable Taxes:</span>
          <span className="tabular-nums">
            {formatUsdCurrency(record.applicableTaxesUsd)}
          </span>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-2 border-t border-solid border-[#8E622A]/45 pt-1.5">
          <span className="text-[11px] font-bold tracking-[0.1em] text-[#19140E] uppercase">
            TOTAL:
          </span>
          <span className="font-serif text-[14px] font-bold text-[#19140E] tabular-nums">
            {formatUsdCurrency(record.totalAmountUsd)} USD
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-0.5">
          <span className="text-[#5E3B16]">Payment Status:</span>
          <span className="font-bold tracking-[0.06em] text-[#9E4E12] uppercase">
            {record.paymentStatus}
          </span>
        </div>
      </div>
    </section>
  );
}
