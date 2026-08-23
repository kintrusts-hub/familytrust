import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter } from "./pdfHelpers";

export type CertificateOfTrustData = {
  grantorName: string;
  isJoint?: boolean;
  coGrantorName?: string;
  trustName: string;
  stateOfExecution: string;
  trusteeName: string;
};

// TRUSTS_REQUIREMENTS.md §7: a shareable summary used to prove the trust
// exists to banks/title companies during funding, without disclosing full
// beneficiary/distribution terms — deliberately short, single page, no
// witnesses/attestation block of its own (it just restates facts already
// established and notarized in the trust instrument itself).
export async function buildCertificateOfTrustPdf({
  data,
  documentCode,
  isDraft,
}: {
  data: CertificateOfTrustData;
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
  doc.text(`Certificate of Trust for ${data.trustName}`, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  doc.text(
    `The undersigned certifies the following regarding the trust known as ` +
      `${data.trustName} (the "Trust"), a resident of the State of ${data.stateOfExecution}:`
  );

  function numbered(n: number, text: string) {
    doc.moveDown(0.8);
    doc.text(`${n}. ${text}`);
  }

  numbered(
    1,
    data.isJoint
      ? `The Trust was established by ${data.grantorName} and ${data.coGrantorName} as Grantors.`
      : `The Trust was established by ${data.grantorName} as Grantor.`
  );
  numbered(
    2,
    data.isJoint
      ? "The Trust is currently revocable. While both Grantors are living, either Grantor " +
          "acting alone may amend or revoke the Trust as to that Grantor's contributed " +
          "property, and both Grantors acting together may amend or revoke the Trust as to any " +
          "of its property. The Trust becomes irrevocable as to a deceased Grantor's share upon " +
          "that Grantor's death."
      : "The Trust is currently revocable and may be amended or revoked by the Grantor " +
          "at any time during the Grantor's lifetime."
  );
  numbered(3, `The currently acting Trustee is: ${data.trusteeName}.`);
  numbered(
    4,
    "The Trustee has full power to buy, sell, mortgage, lease, and manage real and " +
      "personal property held in the Trust; to open, maintain, and close bank and brokerage " +
      "accounts in the name of the Trust; and to execute any instrument necessary to accomplish " +
      "the foregoing."
  );
  numbered(
    5,
    "This Certificate is provided in lieu of a complete copy of the Trust instrument, and may " +
      "be relied upon by any third party dealing with the Trustee, without disclosing the " +
      "Trust's full dispositive terms. Requirements for what a certificate of trust must " +
      "contain vary by state."
  );

  doc.moveDown(2);
  doc.text(
    data.isJoint
      ? `IN WITNESS WHEREOF, We, ${data.grantorName} and ${data.coGrantorName}, have executed ` +
          `this Certificate of Trust, this ____ day of ________________, 20____.`
      : `IN WITNESS WHEREOF, I, ${data.grantorName}, have executed this Certificate of Trust, this ` +
          `____ day of ________________, 20____.`
  );

  doc.moveDown(2);
  doc.text("Grantor/Trustee signature: ______________________________");
  if (data.isJoint) {
    doc.moveDown(1);
    doc.text("Grantor/Trustee signature: ______________________________");
  }

  doc.moveDown(2);
  doc.text("State of: ________________________________");
  doc.moveDown(0.5);
  doc.text("County of: ________________________________");
  doc.moveDown(1);
  doc.text(
    data.isJoint
      ? `On this ____ day of ________________, 20____, before me personally appeared ` +
          `${data.grantorName} and ${data.coGrantorName}, known to me (or satisfactorily ` +
          `proven) to be the persons whose names are subscribed to the foregoing instrument, ` +
          `and acknowledged that they executed the same for the purposes therein contained.`
      : `On this ____ day of ________________, 20____, before me personally appeared ` +
          `${data.grantorName}, known to me (or satisfactorily proven) to be the person whose name ` +
          `is subscribed to the foregoing instrument, and acknowledged that they executed the same ` +
          `for the purposes therein contained.`
  );

  doc.moveDown(2);
  doc.text("Notary Public signature: ______________________________");
  doc.moveDown(0.5);
  doc.text("My commission expires: ________________________________");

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
