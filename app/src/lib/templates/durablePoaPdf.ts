import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter, drawWitnessBlocks } from "./pdfHelpers";

export type DurablePoaData = {
  principalName: string;
  principalAddress: string;
  stateOfExecution: string;
  primaryAgentName: string;
  alternateAgentName: string;
  powers: string[];
  durabilityStatement: string;
};

export async function buildDurablePoaPdf({
  data,
  documentCode,
  isDraft,
  notarizationRequired = true,
  witnessCount = 0,
}: {
  data: DurablePoaData;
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
  doc.text(`Durable Power of Attorney of ${data.principalName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `I, ${data.principalName}, residing at ${data.principalAddress}, a resident of the ` +
      `State of ${data.stateOfExecution}, being of sound mind, hereby appoint the agent(s) named ` +
      `below to act on my behalf as set forth in this Durable Power of Attorney.`
  );

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Article I — Appointment of Agent");
  doc.text(
    `I appoint ${data.primaryAgentName} to serve as my Agent (attorney-in-fact). If ` +
      `${data.primaryAgentName} is unable or unwilling to serve, I appoint ${data.alternateAgentName} ` +
      `as alternate Agent.`
  );

  heading("Article II — Powers Granted");
  if (data.powers.length) {
    doc.text("I grant my Agent the power to act for me in the following matters:");
    doc.moveDown(0.3);
    for (const power of data.powers) {
      doc.text(`•  ${power}`, { indent: 12 });
    }
  } else {
    doc.text("No powers have been selected yet.");
  }

  heading("Article III — Durability");
  doc.text(data.durabilityStatement);

  const rangeBeforeSignature = doc.bufferedPageRange();
  doc.addPage();
  const signaturePageIndex = rangeBeforeSignature.start + rangeBeforeSignature.count;

  doc.font("Times-Bold").fontSize(12).text("ACKNOWLEDGMENT");
  doc.font("Times-Roman").fontSize(12);
  doc.moveDown(0.3);
  doc.text(
    notarizationRequired
      ? "This Power of Attorney must be signed by the Principal and acknowledged before a Notary " +
          `Public to be effective${witnessCount > 0 ? `, in the presence of ${witnessCount} witness(es)` : ""}.`
      : `This Power of Attorney must be signed by the Principal${witnessCount > 0 ? ` in the presence of ${witnessCount} witness(es)` : ""} to be effective.`
  );

  doc.moveDown(2);
  doc.text(
    `IN WITNESS WHEREOF, I, ${data.principalName}, have executed this Durable Power of Attorney, ` +
      `this ____ day of ________________, 20____.`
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
