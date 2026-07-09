import "server-only";

// Shared across every document template (lastWillPdf.ts, durablePoaPdf.ts,
// ...) so the draft watermark and page-footer behavior can't drift between
// document types.
export const MARGIN = { top: 72, bottom: 96, left: 72, right: 72 };

export function drawWatermark(doc: PDFKit.PDFDocument) {
  const { width, height } = doc.page;
  doc.save();
  doc.opacity(0.25);
  doc.fillColor("#c80000");
  doc.fontSize(34).font("Helvetica-Bold");
  doc.rotate(-40, { origin: [width / 2, height / 2] });
  doc.text("DRAFT — NOT VALID UNTIL SIGNED", 0, height / 2 - 20, {
    width,
    align: "center",
  });
  doc.restore();
}

// Renders N "Print name / Signature / Address" witness blocks — shared by
// every template that needs witness signatures (count varies per state per
// lib/legalRules.ts, so this can't be hardcoded per document type).
export function drawWitnessBlocks(doc: PDFKit.PDFDocument, count: number) {
  for (let i = 1; i <= count; i++) {
    doc.moveDown(2);
    doc.text(`Witness ${i} — Print name: ________________________________`);
    doc.moveDown(0.5);
    doc.text("Signature: ______________________________");
    doc.moveDown(0.5);
    doc.text("Address: ________________________________________________________________");
  }
}

export function drawFooter(
  doc: PDFKit.PDFDocument,
  opts: { page: number; pageCount: number; documentCode: string; isSignaturePage: boolean }
) {
  const { width, height } = doc.page;
  // Footer sits below the content margin, in the reserved bottom strip — drop
  // the bottom margin to 0 first so pdfkit's auto-pagination (it inserts a
  // new page when text would land past page.maxY(), i.e. past the margin)
  // doesn't fire and silently swallow the footer onto a blank extra page.
  const originalBottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.save();
  doc.opacity(1);
  doc.fontSize(9).font("Helvetica").fillColor("black");
  doc.text(`Page ${opts.page} of ${opts.pageCount}`, width - MARGIN.right - 150, height - originalBottomMargin + 20, {
    width: 150,
    align: "right",
    lineBreak: false,
  });
  doc.fontSize(8).fillColor("#444444");
  const leftText = opts.isSignaturePage
    ? `Doc ID: ${opts.documentCode}`
    : `Initial: ______     Doc ID: ${opts.documentCode}`;
  doc.text(leftText, MARGIN.left, height - originalBottomMargin + 20, { width: 300, lineBreak: false });
  doc.restore();
  doc.page.margins.bottom = originalBottomMargin;
}
