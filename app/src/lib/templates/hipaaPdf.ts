import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter } from "./pdfHelpers";

export type HipaaAuthData = {
  patientName: string;
  patientAddress: string;
  stateOfExecution: string;
  authorizedPersons: { name: string; relationship: string }[];
};

// Deliberately simpler than lastWillPdf/durablePoaPdf: a HIPAA authorization
// is just a release naming who may receive protected health information —
// no agent/durability logic, and (unlike the will or POA) no witnesses or
// notarization are typically required, just the patient's signature and
// date. Left as a single flowing document rather than forced page breaks;
// pdfkit paginates automatically if the authorized-persons list is long.
export async function buildHipaaPdf({
  data,
  documentCode,
  isDraft,
}: {
  data: HipaaAuthData;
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
  doc.text(`HIPAA Authorization of ${data.patientName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `[SAMPLE] I, ${data.patientName}, residing at ${data.patientAddress}, a resident of the State ` +
      `of ${data.stateOfExecution}, authorize the individual(s) named below to receive, inspect, ` +
      `and obtain copies of my protected health information, as defined under the Health Insurance ` +
      `Portability and Accountability Act (HIPAA, 45 CFR Parts 160 and 164), from any physician, ` +
      `hospital, or other health care provider.`
  );

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Authorized Individuals");
  if (data.authorizedPersons.length) {
    for (const person of data.authorizedPersons) {
      const label = person.relationship ? `${person.name} (${person.relationship})` : person.name;
      doc.text(`•  ${label}`, { indent: 12 });
    }
  } else {
    doc.text("[SAMPLE] No individuals have been named yet.");
  }

  heading("Scope");
  doc.text(
    "[SAMPLE] This authorization applies to my complete medical record, including records related " +
      "to physical and mental health treatment, unless I have specified otherwise in writing. This " +
      "authorization remains in effect until I revoke it in writing."
  );

  doc.moveDown(2);
  doc.text(
    `Signed this ____ day of ________________, 20____, by ${data.patientName} or their authorized ` +
      `personal representative.`
  );
  doc.moveDown(2);
  doc.text("Patient (or personal representative) signature: ______________________________");

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    if (isDraft) drawWatermark(doc);
    drawFooter(doc, {
      page: i - range.start + 1,
      pageCount: range.count,
      documentCode,
      isSignaturePage: true,
    });
  }

  doc.end();
  return done;
}
