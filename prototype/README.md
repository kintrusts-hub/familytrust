# Vertical-Slice Prototype

Validates the document-generation pipeline decisions in [`../TECHNICAL_SPEC.md`](../TECHNICAL_SPEC.md) §2 for one jurisdiction (Illinois) and one document type (Last Will, the "clause-assembly" template pattern) — before generalizing to all 50 states × 5 documents.

**This proves the pipeline, not the content.** Every clause in [`src/templates/lastWill.js`](src/templates/lastWill.js) is placeholder text, flagged `[SAMPLE]` inline. It has not been reviewed by counsel and must never be used as an actual will. Real content sourcing is tracked separately as the last launch-blocking dependency in [`WILLS_REQUIREMENTS.md`](../WILLS_REQUIREMENTS.md) §3 and [`TECHNICAL_SPEC.md`](../TECHNICAL_SPEC.md) §3.

## What this checks

| Requirement (TECHNICAL_SPEC.md §2) | How it's implemented here |
|---|---|
| "Page X of Y" numbering | CSS Paged Media `@page { @bottom-right { content: counter(page) " of " counter(pages); } }` |
| Per-page initial line, suppressed on the signature page | `@bottom-left` on the default `@page`, overridden on a named `@page signature` applied to the final block via `page: signature; break-before: page;` |
| Draft watermark | `@page { background-image: url(<inline SVG data URI>) }`, toggled by the `isDraft` flag in `generate.js` — this is also how §10's "watermark removed at finalization" behavior is meant to work in the real pipeline |
| Footer document ID | `document_code` generated per run, embedded in the `@bottom-left` content |
| Tagged PDF / PDF-UA | Requested via DocRaptor's `tag: true` + `prince_options.pdf_profile: "PDF/UA-1"` — **verify these exact option names against DocRaptor's current API docs before relying on them**, since this was written from documentation review, not a live-tested account |

Not yet implemented (flagged as open in `TECHNICAL_SPEC.md` §4): blank-trailing-page detection/avoidance, and the statutory-form-fill template pattern (this slice only covers clause-assembly).

## Setup

1. Node.js 18+ (uses built-in `fetch`, no npm dependencies).
2. `cp .env.example .env` and, if you want an actual PDF (not just HTML), add a free DocRaptor test API key from https://docraptor.com/.
3. `npm run generate`

Without an API key, it writes `output/last_will.html` only — open that in a browser first to sanity-check the layout before spending an API call. With a key set, it also calls DocRaptor and writes `output/last_will.pdf`.

## What to check in the output PDF

- Every page except the last shows the initial-line prompt in the footer; the last (signature) page doesn't.
- Page numbers read correctly as "Page X of Y."
- The watermark is visible but doesn't obscure text.
- Run the PDF through an accessibility/PDF-UA checker (e.g., Adobe Acrobat's built-in accessibility check, or the [PAC](https://pdfua.foundation/en/pac-download/) checker) to confirm the tagging actually took effect — DocRaptor/Prince claims tagged output, but this hasn't been independently verified from this repo yet.

Note: DocRaptor's `test: true` mode is free/unlimited but stamps its own watermark on the output — expected and fine for this validation pass. Switch to `test: false` (paid) only once you're generating real output.
