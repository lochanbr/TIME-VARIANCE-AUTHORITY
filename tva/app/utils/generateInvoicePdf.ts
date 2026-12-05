import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import {
  buildBookingQrPayload,
  buildInvoicePdfFilename,
  formatInvoiceDate,
  formatUsdCurrency,
  type TemporalInvoiceRecord,
} from "../data/temporalInvoice";

async function loadImageAsDataUrl(url: string): Promise<{
  dataUrl: string;
  width: number;
  height: number;
} | null> {
  try {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Unable to load ${url}`));
      img.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = loaded.naturalWidth || 400;
    canvas.height = loaded.naturalHeight || 400;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(loaded, 0, 0);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  }
}

/**
 * Generates and downloads a compact 80mm-wide continuous thermal-receipt PDF
 * sized dynamically to match exact receipt content height with zero blank space.
 */
export async function downloadOfficialInvoicePdf(
  record: TemporalInvoiceRecord,
): Promise<void> {
  const receiptW = 80;
  const marginX = 5;
  const contentW = receiptW - marginX * 2; // 70mm
  const centerX = receiptW / 2;
  const rightX = receiptW - marginX;

  // Measure wrapped text height cleanly before constructing exact-height PDF
  const measurer = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [receiptW, 240],
  });

  measurer.setFont("times", "bold");
  measurer.setFontSize(9.5);
  const nameLines = measurer.splitTextToSize(
    `Name: ${record.customerName}`,
    contentW,
  ) as string[];
  const activityLines = measurer.splitTextToSize(
    record.activityName,
    contentW,
  ) as string[];

  const logo = await loadImageAsDataUrl("/images/tva-logo.png");
  const logoH = logo ? (logo.height / logo.width) * 16 : 0;

  const qrPayload = buildBookingQrPayload(record);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 220,
    margin: 1,
    color: {
      dark: "#19140E",
      light: "#FFFFFF",
    },
  });

  // Compute compact continuous vertical height (top margin 6mm + sections + bottom margin 7mm)
  const calculatedHeight = Math.max(
    145,
    Math.ceil(
      6 +
        (logo ? logoH + 2 : 0) +
        14 + // Header titles
        25 + // Booking details
        7 +
        nameLines.length * 4.2 + // Customer
        20 +
        activityLines.length * 4.4 + // Service
        26 + // Payment summary
        64 + // TVA Authorization + stamp mark + QR + Thank You
        12, // End footer + bottom padding
    ),
  );

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [receiptW, calculatedHeight],
  });

  const warmWhite: [number, number, number] = [250, 246, 236];
  const inkDark: [number, number, number] = [25, 20, 14];
  const bronze: [number, number, number] = [122, 78, 34];
  const amberStatus: [number, number, number] = [158, 78, 18];
  const dashColor: [number, number, number] = [168, 134, 88];

  // Warm ivory receipt background
  doc.setFillColor(...warmWhite);
  doc.rect(0, 0, receiptW, calculatedHeight, "F");

  const drawDashedDivider = (yPos: number) => {
    doc.setDrawColor(...dashColor);
    doc.setLineWidth(0.22);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(marginX, yPos, rightX, yPos);
    doc.setLineDashPattern([], 0);
  };

  let y = 6;

  // ==========================================================
  // HEADER
  // ==========================================================
  if (logo) {
    const targetW = 16;
    const targetH = (logo.height / logo.width) * targetW;
    doc.addImage(logo.dataUrl, "PNG", centerX - targetW / 2, y, targetW, targetH);
    y += targetH + 3;
  }

  doc.setFont("times", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...inkDark);
  doc.text("TIME VARIANCE AUTHORITY", centerX, y, { align: "center" });
  y += 4;

  doc.setFont("courier", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...bronze);
  doc.text("TEMPORAL SERVICE DIVISION", centerX, y, { align: "center" });
  y += 4;

  doc.setFont("courier", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...inkDark);
  doc.text("OFFICIAL SERVICE RECEIPT", centerX, y, { align: "center" });
  y += 3.5;

  drawDashedDivider(y);
  y += 4.5;

  // ==========================================================
  // BOOKING DETAILS
  // ==========================================================
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("BOOKING DETAILS", marginX, y);
  y += 4;

  const kvRow = (
    label: string,
    val: string,
    options?: { highlight?: boolean; boldVal?: boolean },
  ) => {
    doc.setFont("courier", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(...bronze);
    doc.text(label, marginX, y);

    doc.setFont("courier", options?.boldVal === false ? "normal" : "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...(options?.highlight ? amberStatus : inkDark));
    doc.text(val, rightX, y, { align: "right" });
    y += 4;
  };

  kvRow("Invoice No:", record.invoiceNumber);
  kvRow("Booking Ref:", record.bookingReference);
  kvRow("Date:", formatInvoiceDate(record.invoiceDateIso), { boldVal: false });
  kvRow("Status:", record.bookingStatus, { highlight: true });

  y += 0.5;
  drawDashedDivider(y);
  y += 4.5;

  // ==========================================================
  // CUSTOMER
  // ==========================================================
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("CUSTOMER", marginX, y);
  y += 4;

  doc.setFont("times", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...inkDark);
  for (const line of nameLines) {
    doc.text(line, marginX, y);
    y += 4.2;
  }

  y += 0.5;
  drawDashedDivider(y);
  y += 4.5;

  // ==========================================================
  // SERVICE
  // ==========================================================
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("SERVICE", marginX, y);
  y += 4;

  doc.setFont("times", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...inkDark);
  for (const line of activityLines) {
    doc.text(line, marginX, y);
    y += 4.4;
  }
  y += 0.5;

  kvRow("Archive:", record.archiveNumber);
  kvRow("Duration:", "60 Minutes");
  kvRow("Service Fee:", `${formatUsdCurrency(record.serviceFeeUsd)} USD`);

  y += 0.5;
  drawDashedDivider(y);
  y += 4.5;

  // ==========================================================
  // PAYMENT SUMMARY
  // ==========================================================
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("PAYMENT SUMMARY", marginX, y);
  y += 4;

  kvRow("Additional Charges:", formatUsdCurrency(record.additionalChargesUsd), {
    boldVal: false,
  });
  kvRow("Applicable Taxes:", formatUsdCurrency(record.applicableTaxesUsd), {
    boldVal: false,
  });

  doc.setDrawColor(...dashColor);
  doc.setLineWidth(0.25);
  doc.line(marginX, y - 1.5, rightX, y - 1.5);
  y += 2.8;

  doc.setFont("courier", "bold");
  doc.setFontSize(8.8);
  doc.setTextColor(...inkDark);
  doc.text("TOTAL:", marginX, y);

  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text(`${formatUsdCurrency(record.totalAmountUsd)} USD`, rightX, y, {
    align: "right",
  });
  y += 4.5;

  kvRow("Payment Status:", record.paymentStatus, { highlight: true });

  y += 0.5;
  drawDashedDivider(y);
  y += 4.5;

  // ==========================================================
  // TVA AUTHORIZATION + QR CODE
  // ==========================================================
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("TVA AUTHORIZATION", centerX, y, { align: "center" });
  y += 4;

  // Compact Bronze Stamp Imprint Pill
  doc.setDrawColor(...bronze);
  doc.setLineWidth(0.25);
  doc.roundedRect(centerX - 24, y - 2.6, 48, 4.2, 1.8, 1.8, "S");
  doc.setFont("courier", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...amberStatus);
  doc.text("TEMPORAL ACCESS AUTHORIZED", centerX, y + 0.3, {
    align: "center",
  });
  y += 5;

  doc.setFont("times", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...inkDark);
  doc.text("TEMPORAL ACCESS GRANTED", centerX, y, { align: "center" });
  y += 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...inkDark);
  doc.text("Your next 60 minutes", centerX, y, { align: "center" });
  y += 3.5;
  doc.text("have been officially authorized.", centerX, y, {
    align: "center",
  });
  y += 3.5;

  const qrSize = 22;
  doc.addImage(qrDataUrl, "PNG", centerX - qrSize / 2, y, qrSize, qrSize);
  y += qrSize + 3;

  doc.setFont("courier", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(...bronze);
  doc.text("SCAN TO REFERENCE YOUR BOOKING", centerX, y, { align: "center" });
  y += 4.2;

  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(...bronze);
  doc.text("Thank you for choosing", centerX, y, { align: "center" });
  y += 3.5;
  doc.text("THE TIME VARIANCE AUTHORITY.", centerX, y, { align: "center" });
  y += 3.5;

  drawDashedDivider(y);
  y += 4.2;

  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...bronze);
  doc.text("END OF TEMPORAL RECORD", centerX, y, { align: "center" });

  doc.save(buildInvoicePdfFilename(record));
}
