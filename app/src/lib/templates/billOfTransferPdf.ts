import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter } from "./pdfHelpers";

export type BillOfTransferData = {
  grantorName: string;
  isJoint?: boolean;
  coGrantorName?: string;
  trustName: string;
  stateOfExecution: string;
  trusteeName: string;
  assets: string[];
};

// TRUSTS_REQUIREMENTS.md §7: the "general assignment of personal property"
// funding document — assigns tangible personal property into the trust
// without the deed-level recording formality real estate needs, so unlike
// certificateOfTrustPdf.ts this carries only a Grantor signature, no notary
// block.
export async function buildBillOfTransferPdf({
  data,
  documentCode,
  isDraft,
}: {
  data: BillOfTransferData;
  documentCode: string;
  isDraft: boolean;
}): Promise<Buffer> {
  const doc = new PDFDocument({ size: "LETTER", margins: MARGIN, bufferPages: true });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.font("Times-Bold").fontSize(14);
  doc.text("General Assignment of Personal Property (Bill of Transfer)", { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    data.isJoint
      ? `We, ${data.grantorName} and ${data.coGrantorName} (together, "Grantors"), residents of ` +
          `the State of ${data.stateOfExecution}, do hereby irrevocably transfer, convey, assign, ` +
          `and deliver to ${data.trusteeName}, as Trustee of ${data.trustName} (the "Trust"), all ` +
          `of our right, title, and interest in and to the following tangible personal property, ` +
          `to be held, administered, and distributed as part of the trust estate under the terms ` +
          `of the Trust:`
      : `I, ${data.grantorName} ("Grantor"), a resident of the State of ${data.stateOfExecution}, do ` +
          `hereby irrevocably transfer, convey, assign, and deliver to ${data.trusteeName}, as Trustee ` +
          `of ${data.trustName} (the "Trust"), all of my right, title, and interest in and to the ` +
          `following tangible personal property, to be held, administered, and distributed as part of ` +
          `the trust estate under the terms of the Trust:`
  );

  doc.moveDown(1);
  doc.font("Times-Bold").text("Property Assigned");
  doc.font("Times-Roman");
  if (data.assets.length) {
    for (const asset of data.assets) {
      doc.moveDown(0.4);
      doc.text(`•  ${asset}`);
    }
  } else {
    doc.moveDown(0.4);
    doc.text(
      data.isJoint
        ? "All tangible personal property now owned or hereafter acquired by the Grantors, " +
            "including but not limited to household furnishings, personal effects, jewelry, and " +
            "collectibles, except property titled or registered in a manner requiring a separate " +
            "instrument of transfer."
        : "All tangible personal property now owned or hereafter acquired by the Grantor, including " +
            "but not limited to household furnishings, personal effects, jewelry, and collectibles, " +
            "except property titled or registered in a manner requiring a separate instrument of " +
            "transfer."
    );
  }

  doc.moveDown(1.2);
  doc.text(
    "This assignment is made without consideration other than the estate-planning purposes of " +
      "the Trust, and is intended to fund the Trust with the property described above so that it " +
      "may be administered according to the Trust's terms without the need for probate."
  );

  doc.moveDown(2);
  doc.text(
    data.isJoint
      ? `IN WITNESS WHEREOF, We, ${data.grantorName} and ${data.coGrantorName}, have executed ` +
          `this General Assignment of Personal Property, this ____ day of ________________, 20____.`
      : `IN WITNESS WHEREOF, I, ${data.grantorName}, have executed this General Assignment of ` +
          `Personal Property, this ____ day of ________________, 20____.`
  );

  doc.moveDown(2);
  doc.text("Grantor signature: ______________________________");
  doc.moveDown(0.5);
  doc.text(`${data.grantorName}, Grantor`);
  if (data.isJoint) {
    doc.moveDown(1.5);
    doc.text("Grantor signature: ______________________________");
    doc.moveDown(0.5);
    doc.text(`${data.coGrantorName}, Grantor`);
  }

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    if (isDraft) drawWatermark(doc);
    drawFooter(doc, {
      page: i - range.start + 1,
      pageCount: range.count,
      documentCode,
      isSignaturePage: i === range.start + range.count - 1,
    });
  }

  doc.end();
  return done;
}
