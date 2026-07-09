import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter, drawWitnessBlocks } from "./pdfHelpers";

export type AdvanceDirectiveData = {
  principalName: string;
  principalAddress: string;
  stateOfExecution: string;
  lifeSustainingStatement: string;
  artificialNutritionStatement: string;
  organDonationStatement: string;
};

// The fourth of five bundled documents — unlike Healthcare POA (who decides),
// this states the principal's own treatment preferences directly, so it has
// no agent selection of its own. Structured like healthcarePoaPdf.ts:
// declarations, then a Notary Acknowledgment on its own page.
export async function buildAdvanceDirectivePdf({
  data,
  documentCode,
  isDraft,
  notarizationRequired = true,
  witnessCount = 0,
}: {
  data: AdvanceDirectiveData;
  documentCode: string;
  isDraft: boolean;
  notarizationRequired?: boolean;
  witnessCount?: number;
}): Promise<Buffer> {
  const doc = new PDFDocument({ size: "LETTER", margins: MARGIN, bufferPages: true });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.font("Times-Bold").fontSize(14);
  doc.text(`Advance Directive (Living Will) of ${data.principalName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `I, ${data.principalName}, residing at ${data.principalAddress}, a resident of the ` +
      `State of ${data.stateOfExecution}, being of sound mind, willfully and voluntarily make this ` +
      `declaration to direct the course of my health care in the circumstances described below.`
  );

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Article I — Life-Sustaining Treatment");
  doc.text(data.lifeSustainingStatement);

  heading("Article II — Artificial Nutrition and Hydration");
  doc.text(data.artificialNutritionStatement);

  heading("Article III — Organ and Tissue Donation");
  doc.text(data.organDonationStatement);

  const rangeBeforeSignature = doc.bufferedPageRange();
  doc.addPage();
  const signaturePageIndex = rangeBeforeSignature.start + rangeBeforeSignature.count;

  doc.font("Times-Bold").fontSize(12).text("ACKNOWLEDGMENT");
  doc.font("Times-Roman").fontSize(12);
  doc.moveDown(0.3);
  doc.text(
    notarizationRequired
      ? `This Advance Directive must be signed by the Principal and acknowledged before a Notary ` +
          `Public to be effective${witnessCount > 0 ? `, in the presence of ${witnessCount} witness(es)` : ""}.`
      : `This Advance Directive must be signed by the Principal${witnessCount > 0 ? ` in the presence of ${witnessCount} witness(es)` : ""} to be effective.`
  );

  doc.moveDown(2);
  doc.text(
    `IN WITNESS WHEREOF, I, ${data.principalName}, have executed this Advance Directive, this ` +
      `____ day of ________________, 20____.`
  );

  doc.moveDown(2);
  doc.text("Principal signature: ______________________________");
  drawWitnessBlocks(doc, witnessCount);

  if (notarizationRequired) {
    doc.moveDown(2);
    doc.text("State of: ________________________________");
    doc.moveDown(0.5);
    doc.text("County of: ________________________________");
    doc.moveDown(1);
    doc.text(
      `On this ____ day of ________________, 20____, before me personally appeared ` +
        `${data.principalName}, known to me (or satisfactorily proven) to be the person whose name ` +
        `is subscribed to the foregoing instrument, and acknowledged that they executed the same for ` +
        `the purposes therein contained.`
    );

    doc.moveDown(2);
    doc.text("Notary Public signature: ______________________________");
    doc.moveDown(0.5);
    doc.text("My commission expires: ________________________________");
  }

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
