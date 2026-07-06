import "server-only";
import PDFDocument from "pdfkit";

// Zero-infra path: builds the PDF directly inside the Next.js app with pdfkit,
// no separate render-service call. Chosen over WeasyPrint (render-service/)
// to avoid hosting a second service — see TECHNICAL_SPEC.md §2 for the
// tradeoff this accepts (no PDF/UA structure tagging; WeasyPrint remains the
// documented path back to accessible output if that's needed later).

export type DocumentTypeRule = {
  witness_count: number | null;
  self_proving_affidavit_available: boolean | null;
};

export type LastWillData = {
  testatorName: string;
  testatorAddress: string;
  stateOfExecution: string;
  familyStatement: string;
  primaryExecutorName: string;
  alternateExecutorName: string;
  primaryGuardianName: string;
  alternateGuardianName: string;
  beneficiarySummary: string;
  bequests: { assetDescription: string; beneficiary: string; share: string }[];
  // All optional — each becomes its own Article only if the user actually
  // opted in, unlike Articles I-IV, which are always present.
  petCareStatement: string | null;
  disinheritanceStatement: string | null;
  noContestStatement: string | null;
  digitalAssetsStatement: string | null;
};

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const MARGIN = { top: 72, bottom: 96, left: 72, right: 72 };

function drawWatermark(doc: PDFKit.PDFDocument) {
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

function drawFooter(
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

function drawBequestsTable(
  doc: PDFKit.PDFDocument,
  bequests: { assetDescription: string; beneficiary: string; share: string }[]
) {
  const startX = doc.page.margins.left;
  const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const col1 = usableWidth * 0.5;
  const col2 = usableWidth * 0.3;
  const col3 = usableWidth - col1 - col2;
  const cellPad = 6;
  const minRowHeight = 22;

  // Row height grows to fit whichever cell wraps to the most lines (e.g. a
  // full street address), rather than truncating with ellipsis — a will's
  // schedule of bequests has to show the complete description.
  function textHeight(text: string, width: number) {
    return doc.heightOfString(text, { width: width - cellPad * 2 });
  }

  function rowHeight(a: string, b: string, c: string, bold = false) {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(10);
    return Math.max(
      minRowHeight,
      textHeight(a, col1) + cellPad * 2,
      textHeight(b, col2) + cellPad * 2,
      textHeight(c, col3) + cellPad * 2
    );
  }

  function row(y: number, height: number, a: string, b: string, c: string, bold = false) {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(10);
    doc.rect(startX, y, col1, height).stroke();
    doc.rect(startX + col1, y, col2, height).stroke();
    doc.rect(startX + col1 + col2, y, col3, height).stroke();
    doc.text(a, startX + cellPad, y + cellPad, { width: col1 - cellPad * 2 });
    doc.text(b, startX + col1 + cellPad, y + cellPad, { width: col2 - cellPad * 2 });
    doc.text(c, startX + col1 + col2 + cellPad, y + cellPad, { width: col3 - cellPad * 2 });
  }

  let y = doc.y + 4;
  const headerHeight = rowHeight("Item", "Beneficiary", "Share", true);
  row(y, headerHeight, "Item", "Beneficiary", "Share", true);
  y += headerHeight;
  for (const b of bequests) {
    const height = rowHeight(b.assetDescription, b.beneficiary, b.share);
    if (y + height > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      y = doc.page.margins.top;
    }
    row(y, height, b.assetDescription, b.beneficiary, b.share);
    y += height;
  }
  doc.y = y + 10;
}

export async function buildLastWillPdf({
  data,
  rule,
  documentCode,
  isDraft,
}: {
  data: LastWillData;
  rule: DocumentTypeRule;
  documentCode: string;
  isDraft: boolean;
}): Promise<Buffer> {
  const doc = new PDFDocument({ size: "LETTER", margins: MARGIN, bufferPages: true });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.font("Helvetica").fontSize(9).fillColor("#b00000");
  doc.text("SAMPLE CONTENT — pipeline-validation only, not legally reviewed.");
  doc.moveDown(1);

  doc.fillColor("black").font("Times-Bold").fontSize(14);
  doc.text(`Last Will and Testament of ${data.testatorName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `[SAMPLE] I, ${data.testatorName}, residing at ${data.testatorAddress}, a resident of the ` +
      `State of ${data.stateOfExecution}, being of sound mind and memory, do hereby declare this to be ` +
      `my Last Will and Testament, and I revoke all prior wills and codicils made by me.`
  );

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Article I — Family Information");
  doc.text(`[SAMPLE] ${data.familyStatement}`);

  heading("Article II — Appointment of Executor");
  doc.text(
    `[SAMPLE] I appoint ${data.primaryExecutorName} to serve as Executor of this Will. If ` +
      `${data.primaryExecutorName} is unable or unwilling to serve, I appoint ` +
      `${data.alternateExecutorName} as alternate Executor.`
  );

  heading("Article III — Guardian of Minor Children");
  doc.text(
    `[SAMPLE] I appoint ${data.primaryGuardianName} as guardian of any minor children of mine, ` +
      `should a guardian be needed. If ${data.primaryGuardianName} is unable or unwilling to serve, ` +
      `I appoint ${data.alternateGuardianName} as alternate guardian.`
  );

  heading("Article IV — Distribution of Estate");
  doc.text(
    `[SAMPLE] I give the residue of my estate to ${data.beneficiarySummary}. ` +
      `Specific bequests are listed in Schedule A.`
  );

  let nextArticleNumber = 5;
  function optionalArticle(title: string, statement: string | null) {
    if (!statement) return;
    heading(`Article ${ROMAN_NUMERALS[nextArticleNumber - 1]} — ${title}`);
    doc.text(`[SAMPLE] ${statement}`);
    nextArticleNumber += 1;
  }

  optionalArticle("Care of Pets", data.petCareStatement);
  optionalArticle("Disinheritance", data.disinheritanceStatement);
  optionalArticle("No-Contest Clause", data.noContestStatement);
  optionalArticle("Digital Assets", data.digitalAssetsStatement);

  // Schedule A and the attestation each start on their own page — a will's
  // exhibits and signature block are conventionally kept visually separate
  // from the body, and it means adding a bequest never reflows Article text.
  doc.addPage();
  heading("Schedule A — Specific Bequests");
  drawBequestsTable(doc, data.bequests);

  const rangeBeforeSignature = doc.bufferedPageRange();
  doc.addPage();
  const signaturePageIndex = rangeBeforeSignature.start + rangeBeforeSignature.count;

  doc.font("Times-Bold").fontSize(12).text("ATTESTATION");
  doc.font("Times-Roman").fontSize(12);
  doc.moveDown(0.3);
  doc.text(
    `[SAMPLE — ${data.stateOfExecution} requires ${rule.witness_count ?? "an unspecified number of"} ` +
      `witnesses; self-proving affidavit available: ${rule.self_proving_affidavit_available ?? "unknown"}.] ` +
      `We, the undersigned witnesses, each declare that the testator signed this Will in our presence, ` +
      `and that we, at the testator's request and in the testator's presence, sign below as witnesses.`
  );

  doc.moveDown(2);
  doc.text(
    `IN WITNESS WHEREOF, I, ${data.testatorName}, have hereunto set my hand and subscribed my ` +
      `name to this Last Will and Testament, this ____ day of ________________, 20____.`
  );

  doc.moveDown(2);
  doc.text("Testator signature: ______________________________");
  doc.moveDown(2);
  doc.text("Witness 1 — Print name: ________________________________");
  doc.moveDown(0.5);
  doc.text("Signature: ______________________________");
  doc.moveDown(0.5);
  doc.text("Address: ________________________________________________________________");
  doc.moveDown(2);
  doc.text("Witness 2 — Print name: ________________________________");
  doc.moveDown(0.5);
  doc.text("Signature: ______________________________");
  doc.moveDown(0.5);
  doc.text("Address: ________________________________________________________________");

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    if (isDraft) drawWatermark(doc);
    drawFooter(doc, {
      page: i - range.start + 1,
      pageCount: range.count,
      documentCode,
      isSignaturePage: i >= signaturePageIndex,
    });
  }

  doc.end();
  return done;
}
