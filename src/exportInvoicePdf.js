import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

/**
 * Safe base name for the downloaded file (no path separators / reserved chars).
 */
export function safeInvoiceFileBase(number) {
  const raw = String(number ?? "").trim();
  const s = raw.length ? raw : "Invoice";
  return s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").slice(0, 120);
}

/**
 * Builds a PDF from the invoice DOM and triggers download — no browser print dialog.
 * Renders with html2canvas, scales to the page width, and splits across A4 pages when needed.
 *
 * @param {HTMLElement} element — usually `#invoice-preview`
 * @param {{ invoiceNumber: string }} opts
 */
export async function exportInvoicePdf(element, { invoiceNumber }) {
  const base = safeInvoiceFileBase(invoiceNumber);
  const filename = `${base}.pdf`;

  const prev = {
    boxShadow: element.style.boxShadow,
    borderRadius: element.style.borderRadius,
    border: element.style.border,
    overflow: element.style.overflow,
  };
  element.style.boxShadow = "none";
  element.style.borderRadius = "0";
  element.style.border = "1px solid #e2e8f0";
  element.style.overflow = "visible";

  let canvas;
  try {
    canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: "#ffffff",
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
    });
  } finally {
    element.style.boxShadow = prev.boxShadow;
    element.style.borderRadius = prev.borderRadius;
    element.style.border = prev.border;
    element.style.overflow = prev.overflow;
  }

  const imgData = canvas.toDataURL("image/png", 1.0);

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  pdf.setDocumentProperties({
    title: base,
    subject: "",
    author: "",
    keywords: "",
    creator: "",
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginMm = 10;
  const usableW = pageWidth - 2 * marginMm;
  const usableH = pageHeight - 2 * marginMm;

  const imgW_px = canvas.width;
  const imgH_px = canvas.height;

  const pdfImgW = usableW;
  const pdfImgH = (imgH_px * pdfImgW) / imgW_px;

  let heightLeft = pdfImgH;
  let y = marginMm;

  pdf.addImage(imgData, "PNG", marginMm, y, pdfImgW, pdfImgH);
  heightLeft -= usableH;

  while (heightLeft > 0.5) {
    y = marginMm - (pdfImgH - heightLeft);
    pdf.addPage();
    pdf.addImage(imgData, "PNG", marginMm, y, pdfImgW, pdfImgH);
    heightLeft -= usableH;
  }

  pdf.save(filename);
}
