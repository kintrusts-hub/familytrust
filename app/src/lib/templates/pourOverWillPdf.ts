import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter } from "./pdfHelpers";

export type PourOverWillData = {
  testatorName: string;
  testatorAddress: string;
  stateOfExecution: string;
  trustName: string;
  executorPrimaryName: string;
  executorAlternateName: string;
};

// A pour-over will is deliberately short — its only real job is to catch
// any property that never got retitled into the trust and route it there
// at death, so it skips family/guardian/beneficiary Articles entirely
// (those live in the trust itself). Names the RLT's successor trustee as
// executor here too (TRUSTS_REQUIREMENTS.md §11 notes this is common
// practice) rather than adding a separate executor-selection wizard step
// just for this document.
export async function buildPourOverWillPdf({
  data,
  documentCode,
  isDraft,
}: {
  data: PourOverWillData;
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
  doc.text(`Pour-Over Will of ${data.testatorName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `[SAMPLE] I, ${data.testatorName}, residing at ${data.testatorAddress}, a resident of the ` +
      `State of ${data.stateOfExecution}, being of sound mind and memory, do hereby declare this ` +
      `to be my Last Will and Testament, and I revoke all prior wills and codicils made by me.`
  );

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Article I — Pour-Over to Trust");
  doc.text(
    `[SAMPLE] I give, devise, and bequeath all of my property, of whatever kind and wherever ` +
      `situated, which I may own or have the right to dispose of at my death, to the Trustee of ` +
      `the ${data.trustName}, to be added to the trust property and administered and ` +
      `distributed in accordance with the terms of that trust, as it may be amended.`
  );

  heading("Article II — Appointment of Executor");
  doc.text(
    `[SAMPLE] I appoint ${data.executorPrimaryName} to serve as Executor of this Will. If ` +
      `${data.executorPrimaryName} is unable or unwilling to serve, I appoint ` +
      `${data.executorAlternateName} as alternate Executor.`
  );

  const rangeBeforeSignature = doc.bufferedPageRange();
  doc.addPage();
  const signaturePageIndex = rangeBeforeSignature.start + rangeBeforeSignature.count;

  doc.font("Times-Bold").fontSize(12).text("ATTESTATION");
  doc.font("Times-Roman").fontSize(12);
  doc.moveDown(0.3);
  doc.text(
    `[SAMPLE] We, the undersigned witnesses, each declare that the testator signed this Will in ` +
      `our presence, and that we, at the testator's request and in the testator's presence, ` +
      `sign below as witnesses.`
  );

  doc.moveDown(2);
  doc.text(
    `IN WITNESS WHEREOF, I, ${data.testatorName}, have hereunto set my hand and subscribed my ` +
      `name to this Pour-Over Will, this ____ day of ________________, 20____.`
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
