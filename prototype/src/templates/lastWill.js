// Vertical-slice template for the "clause-assembly" pattern (TECHNICAL_SPEC.md §2).
// ALL body text here is placeholder/sample content for pipeline validation only —
// it is NOT legally reviewed and must never be treated as real will language.
// Real content sourcing is tracked separately (WILLS_REQUIREMENTS.md §3, TECHNICAL_SPEC.md §3).

function watermarkDataUri(text) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
      <text x="300" y="300" font-family="Helvetica, Arial, sans-serif" font-size="34"
            fill="rgb(200,0,0)" fill-opacity="0.25" text-anchor="middle"
            transform="rotate(-40 300 300)">${text}</text>
    </svg>`.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildHtml({ plan, rule, documentCode, isDraft }) {
  const { testator, executors, guardians, beneficiaries, bequests } = plan;
  const primaryExecutor = executors.find((e) => e.role === "executor_primary");
  const altExecutor = executors.find((e) => e.role === "executor_alternate");
  const primaryGuardian = guardians[0];

  const watermarkRule = isDraft
    ? `background-image: url("${watermarkDataUri("DRAFT — NOT VALID UNTIL SIGNED")}");
       background-repeat: no-repeat;
       background-position: center;
       background-size: 70%;`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Last Will and Testament of ${testator.fullName}</title>
<style>
  @page {
    size: letter;
    margin: 1in 1in 1.3in 1in;
    ${watermarkRule}
    @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; font-family: sans-serif; }
    @bottom-left { content: "Initial: ______     Doc ID: ${documentCode}"; font-size: 8pt; font-family: sans-serif; color: #444; }
  }
  /* Named page for the final signature/attestation page: same watermark + page count,
     but no initial-line prompt, since testators don't initial the page they fully sign. */
  @page signature {
    size: letter;
    margin: 1in 1in 1.3in 1in;
    ${watermarkRule}
    @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; font-family: sans-serif; }
    @bottom-left { content: "Doc ID: ${documentCode}"; font-size: 8pt; font-family: sans-serif; color: #444; }
  }
  body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.5; }
  h1 { text-align: center; font-size: 14pt; letter-spacing: 0.05em; }
  h2 { font-size: 12pt; text-transform: uppercase; margin-top: 1.6em; }
  table { width: 100%; border-collapse: collapse; margin-top: 1em; }
  td, th { border: 1px solid #999; padding: 6px 8px; text-align: left; font-size: 11pt; }
  .signature-page { page: signature; break-before: page; }
  .sig-line { margin-top: 2.5em; }
  .sample-flag { color: #b00; font-size: 9pt; }
</style>
</head>
<body>
  <p class="sample-flag">SAMPLE CONTENT — pipeline-validation prototype only, not legally reviewed.</p>

  <h1>Last Will and Testament of ${testator.fullName}</h1>

  <p>[SAMPLE] I, ${testator.fullName}, residing at ${testator.address}, a resident of the
  State of Illinois, being of sound mind and memory, do hereby declare this to be my Last
  Will and Testament, and I revoke all prior wills and codicils made by me.</p>

  <h2>Article I — Family Information</h2>
  <p>[SAMPLE] This Article identifies my family for purposes of this Will.</p>

  <h2>Article II — Appointment of Executor</h2>
  <p>[SAMPLE] I appoint ${primaryExecutor ? primaryExecutor.name : "[none named]"} to serve as
  Executor of this Will. If ${primaryExecutor ? primaryExecutor.name : "my primary Executor"}
  is unable or unwilling to serve, I appoint ${altExecutor ? altExecutor.name : "[none named]"}
  as alternate Executor.</p>

  <h2>Article III — Guardian of Minor Children</h2>
  <p>[SAMPLE] I appoint ${primaryGuardian ? primaryGuardian.name : "[none named]"} as guardian
  of any minor children of mine, should a guardian be needed.</p>

  <h2>Article IV — Distribution of Estate</h2>
  <p>[SAMPLE] I give the residue of my estate to
  ${beneficiaries.map((b) => `${b.name} (${b.shareValue})`).join(", ")}.
  Specific bequests are listed in Schedule A.</p>

  <h2>Schedule A — Specific Bequests</h2>
  <table>
    <thead><tr><th>Item</th><th>Beneficiary</th></tr></thead>
    <tbody>
      ${bequests
        .map((b) => `<tr><td>${b.assetDescription}</td><td>${b.beneficiary}</td></tr>`)
        .join("\n      ")}
    </tbody>
  </table>

  <div class="signature-page">
    <h2>Attestation</h2>
    <p>[SAMPLE — Illinois requires ${rule.witness_count} witnesses; self-proving affidavit
    available: ${rule.self_proving_affidavit_available}.] We, the undersigned witnesses,
    each declare that the testator signed this Will in our presence, and that we, at the
    testator's request and in the testator's presence, sign below as witnesses.</p>

    <p class="sig-line">Testator signature: ______________________________ Date: ____________</p>
    <p class="sig-line">Witness 1 signature: _____________________________ Address: ____________________</p>
    <p class="sig-line">Witness 2 signature: _____________________________ Address: ____________________</p>
  </div>
</body>
</html>`;
}
