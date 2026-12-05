"use client";

import type { IndexBook } from "../../data/indexBooks";
import type { TemporalInvoiceRecord } from "../../data/temporalInvoice";
import { TemporalRegistrationChamber } from "./TemporalRegistrationChamber";

interface CustomerIdentificationProps {
  book: IndexBook;
  reducedMotion?: boolean;
  onRegisterRecord: (fullName: string) => TemporalInvoiceRecord;
  onRegistrationComplete: (record: TemporalInvoiceRecord) => void;
  onBack: () => void;
}

export function CustomerIdentification({
  book,
  reducedMotion = false,
  onRegisterRecord,
  onRegistrationComplete,
  onBack,
}: CustomerIdentificationProps) {
  return (
    <TemporalRegistrationChamber
      book={book}
      reducedMotion={reducedMotion}
      onRegisterRecord={onRegisterRecord}
      onRegistrationComplete={onRegistrationComplete}
      onBack={onBack}
    />
  );
}
