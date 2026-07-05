// Vertical-slice pipeline runner — validates TECHNICAL_SPEC.md §2 decisions:
// tagged PDF, "Page X of Y" numbering, draft watermark, per-page initial line
// (suppressed on the final signature page), and a footer document ID.
//
// Usage:
//   node src/generate.js            -> writes HTML only (no API key needed)
//   DOCRAPTOR_API_KEY=... node src/generate.js  -> also renders a PDF via DocRaptor

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { buildHtml } from "./templates/lastWill.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const plan = JSON.parse(readFileSync(join(__dirname, "data", "samplePlan.json"), "utf8"));
const rule = JSON.parse(readFileSync(join(__dirname, "rules", `${plan.state}.json`), "utf8"));

// Mirrors TECHNICAL_SPEC.md §1 document_versions.document_code (e.g. "WIL-7f3a9c2e").
const documentCode = `WIL-${randomBytes(4).toString("hex")}`;
const isDraft = true; // toggling this off is what removes the watermark at finalization (§10)

const html = buildHtml({ plan, rule, documentCode, isDraft });
const htmlPath = join(outDir, "last_will.html");
writeFileSync(htmlPath, html, "utf8");
console.log(`Wrote ${htmlPath} (open in a browser to sanity-check layout before spending an API call)`);

const apiKey = process.env.DOCRAPTOR_API_KEY;
if (!apiKey) {
  console.log("\nNo DOCRAPTOR_API_KEY set — stopping after HTML output.");
  console.log("Copy .env.example to .env, add a free test key from https://docraptor.com/, and re-run to produce a tagged PDF.");
  process.exit(0);
}

console.log("\nCalling DocRaptor...");
// NOTE: `tag` and `prince_options.pdf_profile` are DocRaptor/Prince's documented mechanism
// for requesting tagged/PDF-UA output as of this writing — verify against current DocRaptor
// API docs when you actually run this, since third-party API surfaces do change.
const response = await fetch("https://docraptor.com/docs", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    user_credentials: apiKey,
    doc: {
      document_type: "pdf",
      document_content: html,
      test: true, // free, unlimited, but DocRaptor stamps its own watermark in test mode
      tag: true,
      prince_options: {
        pdf_profile: "PDF/UA-1",
      },
    },
  }),
});

if (!response.ok) {
  const body = await response.text();
  console.error(`DocRaptor request failed: ${response.status} ${response.statusText}\n${body}`);
  process.exit(1);
}

const buffer = Buffer.from(await response.arrayBuffer());
const pdfPath = join(outDir, "last_will.pdf");
writeFileSync(pdfPath, buffer);

const hash = createHash("sha256").update(buffer).digest("hex");
console.log(`Wrote ${pdfPath}`);
console.log(`document_code: ${documentCode}`);
console.log(`pdf_hash (sha256): ${hash}`);
console.log("\nCheck: page numbering, watermark, initial line on every page except the signature page,");
console.log("and run the PDF through an accessibility/PDF-UA checker to confirm tagging actually worked.");
