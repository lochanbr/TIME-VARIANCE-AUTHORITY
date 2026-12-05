import Image from "next/image";

export function InvoiceHeader() {
  return (
    <header className="text-center pb-2.5 border-b border-dashed border-[#8E622A]/55">
      <div className="mx-auto mb-1.5 inline-flex items-center justify-center rounded-[2px] border border-[#C28E3E]/35 bg-white px-1.5 py-1 print:border-[#8E622A]/40">
        <Image
          src="/images/tva-logo.png"
          alt="Time Variance Authority Logo"
          width={64}
          height={38}
          priority
          unoptimized
          className="h-6 w-auto object-contain"
        />
      </div>

      <h1 className="font-serif text-[13px] font-bold tracking-[0.08em] text-[#19140E] uppercase leading-tight">
        TIME VARIANCE AUTHORITY
      </h1>
      <p className="mt-0.5 font-mono text-[8.5px] font-semibold tracking-[0.18em] text-[#7A4E22] uppercase">
        TEMPORAL SERVICE DIVISION
      </p>
      <p className="mt-1 font-mono text-[9.5px] font-bold tracking-[0.16em] text-[#19140E] uppercase">
        OFFICIAL SERVICE RECEIPT
      </p>
    </header>
  );
}
