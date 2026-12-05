import {
  INDEX_BOOKS,
  formatTemporalServiceFee,
  getBookServiceFee,
  type IndexBook,
} from "./indexBooks";

export const TVA_INVOICE_STORAGE_KEY = "tva_official_invoices_v1";
const TVA_ACTIVE_INVOICE_TAB_KEY = "tva_active_invoice_tab_v1";

export type BookingStatus = "CONFIRMED";
export type PaymentStatus = "PAYMENT PENDING";

export interface TemporalInvoiceRecord {
  sequence: number;
  invoiceNumber: string;
  bookingReference: string;
  customerName: string;
  bookId: string;
  archiveNumber: string;
  activityName: string;
  bookTitle: string;
  serviceCategory: string;
  authorizedDuration: string;
  serviceFeeUsd: number;
  additionalChargesUsd: number;
  taxRate: number;
  applicableTaxesUsd: number;
  totalAmountUsd: number;
  bookingDateIso: string;
  invoiceDateIso: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  transactionReference: string | null;
  protocolCompleted?: boolean;
}

interface PersistedInvoiceStore {
  sequenceCounter: number;
  activeInvoiceNumber: string | null;
  lastInvoiceNumber: string | null;
  records: TemporalInvoiceRecord[];
}

const EMPTY_STORE: PersistedInvoiceStore = {
  sequenceCounter: 0,
  activeInvoiceNumber: null,
  lastInvoiceNumber: null,
  records: [],
};

function readStore(): PersistedInvoiceStore {
  if (typeof window === "undefined") return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(TVA_INVOICE_STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<PersistedInvoiceStore>;
    const records = Array.isArray(parsed.records)
      ? parsed.records.filter(
          (item): item is TemporalInvoiceRecord =>
            Boolean(item) &&
            typeof item.invoiceNumber === "string" &&
            typeof item.bookingReference === "string" &&
            typeof item.customerName === "string" &&
            item.customerName.trim().length > 0 &&
            typeof item.bookId === "string" &&
            INDEX_BOOKS.some((b) => b.id === item.bookId),
        )
      : [];

    const maxSequenceInRecords = records.reduce(
      (max, rec) => (rec.sequence > max ? rec.sequence : max),
      0,
    );

    const sequenceCounter =
      typeof parsed.sequenceCounter === "number" &&
      Number.isFinite(parsed.sequenceCounter)
        ? Math.max(parsed.sequenceCounter, maxSequenceInRecords)
        : maxSequenceInRecords;

    const activeInvoiceNumber =
      typeof parsed.activeInvoiceNumber === "string" &&
      records.some((r) => r.invoiceNumber === parsed.activeInvoiceNumber)
        ? parsed.activeInvoiceNumber
        : null;

    const lastInvoiceNumber =
      typeof parsed.lastInvoiceNumber === "string" &&
      records.some((r) => r.invoiceNumber === parsed.lastInvoiceNumber)
        ? parsed.lastInvoiceNumber
        : records[records.length - 1]?.invoiceNumber ?? null;

    return {
      sequenceCounter,
      activeInvoiceNumber,
      lastInvoiceNumber,
      records,
    };
  } catch {
    return EMPTY_STORE;
  }
}

function writeStore(store: PersistedInvoiceStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TVA_INVOICE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readTabActiveInvoiceNumber(): string | null {
  if (typeof window === "undefined" || !window.sessionStorage) return null;
  try {
    return window.sessionStorage.getItem(TVA_ACTIVE_INVOICE_TAB_KEY);
  } catch {
    return null;
  }
}

function writeTabActiveInvoiceNumber(invoiceNumber: string | null): void {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  try {
    if (invoiceNumber) {
      window.sessionStorage.setItem(TVA_ACTIVE_INVOICE_TAB_KEY, invoiceNumber);
    } else {
      window.sessionStorage.removeItem(TVA_ACTIVE_INVOICE_TAB_KEY);
      window.sessionStorage.removeItem("tva_invoice_subview_tab_v1");
    }
  } catch {
    // Ignore sessionStorage access errors gracefully
  }
}

/**
 * Normalize whitespace around user input without inventing or altering name characters.
 */
export function normalizeCustomerName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, " ");
}

/**
 * Format exact USD amount cleanly with 2 decimals for formal financial tables.
 */
export function formatUsdCurrency(amountUsd: number): string {
  return `${formatTemporalServiceFee(Math.floor(amountUsd))}.${String(
    Math.round((amountUsd % 1) * 100),
  ).padStart(2, "0")}`;
}

/**
 * Format ISO timestamp into clean formal invoice date (e.g. "DEC 05, 2026").
 */
export function formatInvoiceDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).toUpperCase();
}

/**
 * Create and persist a brand-new unique official TVA invoice record for a confirmed booking.
 */
export function createConfirmedInvoiceRecord(
  book: IndexBook,
  rawCustomerName: string,
): TemporalInvoiceRecord {
  const customerName = normalizeCustomerName(rawCustomerName);
  if (!customerName) {
    throw new Error("Customer name is required to issue an official TVA invoice.");
  }

  const store = readStore();
  const now = new Date();
  const year = now.getFullYear();
  const nextSequence = store.sequenceCounter + 1;
  const seqPadded = String(nextSequence).padStart(4, "0");

  const invoiceNumber = `TVA-INV-${year}-${seqPadded}`;
  const bookingReference = `TVA-BOOK-${year}-${seqPadded}`;

  // Always derive fee dynamically from centralized pricing table
  const serviceFeeUsd = getBookServiceFee(book.id);
  const additionalChargesUsd = 0;
  const taxRate = 0;
  const applicableTaxesUsd = Number((serviceFeeUsd * taxRate).toFixed(2));
  const totalAmountUsd = Number(
    (serviceFeeUsd + additionalChargesUsd + applicableTaxesUsd).toFixed(2),
  );

  const nowIso = now.toISOString();

  const record: TemporalInvoiceRecord = {
    sequence: nextSequence,
    invoiceNumber,
    bookingReference,
    customerName,
    bookId: book.id,
    archiveNumber: book.archiveNumber,
    activityName: book.activity,
    bookTitle: book.title,
    serviceCategory: book.category,
    authorizedDuration: book.duration,
    serviceFeeUsd,
    additionalChargesUsd,
    taxRate,
    applicableTaxesUsd,
    totalAmountUsd,
    bookingDateIso: nowIso,
    invoiceDateIso: nowIso,
    bookingStatus: "CONFIRMED",
    paymentStatus: "PAYMENT PENDING",
    transactionReference: null,
    protocolCompleted: false,
  };

  const nextStore: PersistedInvoiceStore = {
    sequenceCounter: nextSequence,
    activeInvoiceNumber: invoiceNumber,
    lastInvoiceNumber: invoiceNumber,
    records: [...store.records, record],
  };

  writeStore(nextStore);
  writeTabActiveInvoiceNumber(invoiceNumber);
  return record;
}

export function loadActiveInvoiceRecord(): TemporalInvoiceRecord | null {
  const tabActive = readTabActiveInvoiceNumber();
  if (!tabActive) return null;
  const store = readStore();
  return store.records.find((r) => r.invoiceNumber === tabActive) ?? null;
}

export function loadLastInvoiceRecord(): TemporalInvoiceRecord | null {
  const store = readStore();
  if (!store.lastInvoiceNumber) return null;
  return (
    store.records.find((r) => r.invoiceNumber === store.lastInvoiceNumber) ??
    null
  );
}

export function markInvoiceProtocolCompleted(
  invoiceNumber: string,
): TemporalInvoiceRecord | null {
  const store = readStore();
  let updatedRecord: TemporalInvoiceRecord | null = null;
  const nextRecords = store.records.map((rec) => {
    if (rec.invoiceNumber !== invoiceNumber) return rec;
    updatedRecord = { ...rec, protocolCompleted: true };
    return updatedRecord;
  });

  if (!updatedRecord) return null;

  writeStore({
    ...store,
    records: nextRecords,
  });
  return updatedRecord;
}

export function setActiveInvoiceRecord(
  invoiceNumber: string | null,
): TemporalInvoiceRecord | null {
  const store = readStore();
  if (!invoiceNumber) {
    writeTabActiveInvoiceNumber(null);
    writeStore({
      ...store,
      activeInvoiceNumber: null,
    });
    return null;
  }

  const found =
    store.records.find((r) => r.invoiceNumber === invoiceNumber) ?? null;
  writeTabActiveInvoiceNumber(found ? found.invoiceNumber : null);
  writeStore({
    ...store,
    activeInvoiceNumber: found ? found.invoiceNumber : null,
    lastInvoiceNumber: found ? found.invoiceNumber : store.lastInvoiceNumber,
  });
  return found;
}

/**
 * Deterministic genuine verification payload encoded directly in the booking QR code.
 * Does not claim an external verification endpoint when client-side storage is used.
 */
export function buildBookingQrPayload(record: TemporalInvoiceRecord): string {
  return [
    "TVA // OFFICIAL TEMPORAL SERVICE RECORD",
    `BOOKING: ${record.bookingReference}`,
    `INVOICE: ${record.invoiceNumber}`,
    `CUSTOMER: ${record.customerName}`,
    `ARCHIVE: ${record.archiveNumber}`,
    `SERVICE: ${record.activityName}`,
    `FEE: ${formatUsdCurrency(record.totalAmountUsd)} USD`,
    `STATUS: ${record.bookingStatus} | ${record.paymentStatus}`,
  ].join("\n");
}

/**
 * Safely sanitize customer name for cross-OS PDF download filenames
 * while keeping exact customer name unaltered inside the invoice.
 */
export function buildInvoicePdfFilename(record: TemporalInvoiceRecord): string {
  const asciiSafe = record.customerName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const nameToken = asciiSafe.length > 0 ? asciiSafe.slice(0, 40) : "Client";
  const seqToken = String(record.sequence).padStart(4, "0");
  return `TVA-Receipt-${nameToken}-${seqToken}.pdf`;
}
