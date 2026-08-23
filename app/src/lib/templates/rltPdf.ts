import "server-only";
import PDFDocument from "pdfkit";
import { MARGIN, drawWatermark, drawFooter, drawWitnessBlocks } from "./pdfHelpers";

export type RltData = {
  grantorName: string;
  grantorAddress: string;
  // A joint trust names both spouses as co-grantors in this one
  // instrument. isJoint gates the joint-specific clauses below;
  // coGrantorName/coGrantorAddress are only populated when isJoint is true.
  isJoint?: boolean;
  coGrantorName?: string;
  coGrantorAddress?: string;
  stateOfExecution: string;
  trustName: string;
  initialTrusteeName: string;
  successorTrusteePrimaryName: string;
  successorTrusteeAlternateName: string;
  beneficiarySummary: string;
  bequests: { assetDescription: string; beneficiary: string; share: string }[];
  distributionStatement: string;
  spendthriftStatement: string | null;
  noContestStatement: string | null;
  assets: string[];
};

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export async function buildRltPdf({
  data,
  documentCode,
  isDraft,
  notarizationRequired = true,
  witnessCount = 0,
}: {
  data: RltData;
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
  doc.text(data.trustName, { align: "center" });
  doc.moveDown(1);

  doc.font("Times-Roman").fontSize(12).lineGap(4);
  if (data.isJoint) {
    doc.text(
      `This Declaration of Trust is made by ${data.grantorName}, residing at ` +
        `${data.grantorAddress}, and ${data.coGrantorName}, residing at ${data.coGrantorAddress}, ` +
        `both residents of the State of ${data.stateOfExecution} (together, the "Grantors"), who ` +
        `hereby jointly declare that the Grantors hold the property described in Schedule A, and ` +
        `such additional property as may later be added, in trust, to be held, administered, and ` +
        `distributed as provided in this instrument.`
    );
  } else {
    doc.text(
      `This Declaration of Trust is made by ${data.grantorName}, residing at ` +
        `${data.grantorAddress}, a resident of the State of ${data.stateOfExecution} (the ` +
        `"Grantor"), who hereby declares that the Grantor holds the property described in ` +
        `Schedule A, and such additional property as may later be added, in trust, to be held, ` +
        `administered, and distributed as provided in this instrument.`
    );
  }

  function heading(text: string) {
    doc.moveDown(1.2);
    doc.font("Times-Bold").fontSize(12).text(text.toUpperCase());
    doc.font("Times-Roman").fontSize(12);
    doc.moveDown(0.3);
  }

  heading("Article I — Trust Name and Revocability");
  if (data.isJoint) {
    doc.text(
      `This trust shall be known as the "${data.trustName}." This trust is revocable. While ` +
        `both Grantors are living, either Grantor acting alone may amend or revoke this trust, ` +
        `in whole or in part, as to that Grantor's contributed property, and both Grantors ` +
        `acting together may amend or revoke this trust as to any of its property. Upon the ` +
        `death of the first Grantor to die, this trust becomes irrevocable as to the deceased ` +
        `Grantor's share of the trust property, and the surviving Grantor retains the right to ` +
        `amend or revoke this trust as to the surviving Grantor's own share during the ` +
        `surviving Grantor's remaining lifetime, as further provided in Article IV.`
    );
  } else {
    doc.text(
      `This trust shall be known as the "${data.trustName}." This trust is revocable, ` +
        `and the Grantor reserves the right to amend or revoke it, in whole or in part, at any ` +
        `time during the Grantor's lifetime.`
    );
  }

  heading("Article II — Trustee");
  doc.text(
    `${data.initialTrusteeName} shall serve as the initial Trustee of this trust. Upon ` +
      `the initial Trustee's death, resignation, or incapacity, ${data.successorTrusteePrimaryName} ` +
      `shall serve as Successor Trustee. If ${data.successorTrusteePrimaryName} is unable or ` +
      `unwilling to serve, ${data.successorTrusteeAlternateName} shall serve as Successor Trustee.`
  );

  heading("Article III — Distribution of Trust Property");
  if (data.isJoint) {
    doc.text(
      `Upon the death of the surviving Grantor, the Trustee shall distribute the residue of ` +
        `the trust property to ${data.beneficiarySummary}. ${data.distributionStatement} ` +
        `Specific distributions are listed in Schedule B.`
    );
  } else {
    doc.text(
      `Upon the Grantor's death, the Trustee shall distribute the residue of the trust ` +
        `property to ${data.beneficiarySummary}. ${data.distributionStatement} Specific ` +
        `distributions are listed in Schedule B.`
    );
  }

  if (data.isJoint) {
    heading("Article IV — Administration Upon Death of a Grantor");
    doc.text(
      `Upon the death of the first Grantor to die, the Trustee shall divide the trust property ` +
        `into two shares reflecting each Grantor's respective contribution to the trust, unless ` +
        `the Grantors' contributions cannot be readily determined, in which case the trust ` +
        `property shall be treated as held equally by the Grantors. The deceased Grantor's share ` +
        `becomes irrevocable and shall be administered and, upon the surviving Grantor's later ` +
        `death, distributed as provided in Article III. The surviving Grantor's share continues ` +
        `to be held, amended, and revoked as the surviving Grantor's separate trust property ` +
        `during the surviving Grantor's remaining lifetime, and upon the surviving Grantor's ` +
        `death shall likewise be administered and distributed as provided in Article III.`
    );
  }

  let nextArticleNumber = data.isJoint ? 5 : 4;
  function optionalArticle(title: string, statement: string | null) {
    if (!statement) return;
    heading(`Article ${ROMAN_NUMERALS[nextArticleNumber - 1]} — ${title}`);
    doc.text(statement);
    nextArticleNumber += 1;
  }
  optionalArticle("Spendthrift Provision", data.spendthriftStatement);
  optionalArticle("No-Contest Clause", data.noContestStatement);

  doc.addPage();
  heading("Schedule A — Trust Assets");
  if (data.assets.length) {
    for (const asset of data.assets) {
      doc.text(`•  ${asset}`, { indent: 12 });
    }
  } else {
    doc.text("No assets have been listed yet.");
  }

  heading("Schedule B — Specific Distributions");
  if (data.bequests.length) {
    for (const b of data.bequests) {
      doc.text(`•  ${b.assetDescription} → ${b.beneficiary} (${b.share})`, { indent: 12 });
    }
  } else {
    doc.text("No specific distributions have been listed yet.");
  }

  const rangeBeforeSignature = doc.bufferedPageRange();
  doc.addPage();
  const signaturePageIndex = rangeBeforeSignature.start + rangeBeforeSignature.count;

  const grantorOrGrantors = data.isJoint ? "Grantors" : "Grantor";

  doc.font("Times-Bold").fontSize(12).text("ACKNOWLEDGMENT");
  doc.font("Times-Roman").fontSize(12);
  doc.moveDown(0.3);
  doc.text(
    notarizationRequired
      ? `This trust instrument must be signed by the ${grantorOrGrantors} and acknowledged before a Notary Public ` +
          `to be effective${witnessCount > 0 ? `, in the presence of ${witnessCount} witness(es)` : ""}.`
      : `This trust instrument must be signed by the ${grantorOrGrantors}${witnessCount > 0 ? ` in the presence of ${witnessCount} witness(es)` : ""} to be effective.`
  );

  doc.moveDown(2);
  doc.text(
    data.isJoint
      ? `IN WITNESS WHEREOF, We, ${data.grantorName} and ${data.coGrantorName}, have executed ` +
          `this Declaration of Trust, this ____ day of ________________, 20____.`
      : `IN WITNESS WHEREOF, I, ${data.grantorName}, have executed this Declaration of Trust, this ` +
          `____ day of ________________, 20____.`
  );

  doc.moveDown(2);
  doc.text("Grantor signature: ______________________________");
  if (data.isJoint) {
    doc.moveDown(1);
    doc.text("Grantor signature: ______________________________");
  }
  drawWitnessBlocks(doc, witnessCount);

  if (notarizationRequired) {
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
