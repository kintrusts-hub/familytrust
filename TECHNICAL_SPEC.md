# Technical Spec — Data Schema & Document-Generation Pipeline

Living document. Originally scoped narrowly to the two things flagged as "decide once, expensive to redo" (data schema, PDF pipeline); §5 now also locks in the application stack now that we're moving to implementation. Built primarily to serve Wills v1, but shaped to be reused by Trusts per [[WILLS_REQUIREMENTS.md]] §1's compatibility requirement — entities and pipeline stages are generic to "document type," not hardcoded to the will.

Status markers: `[OPEN]` = needs a decision, `[DECIDED]` = settled.

## 0. Application Stack
- [DECIDED] **Next.js** (App Router) — frontend (questionnaire wizard, dashboard) and API routes (document generation, webhooks).
- [DECIDED] **Vercel** — hosting/deployment for the Next.js app.
- [DECIDED] **Supabase** — Postgres (the §1 schema below), Auth (accounts + household linking, [[WILLS_REQUIREMENTS.md]] §11), and Storage (encrypted document versions, [[WILLS_REQUIREMENTS.md]] §8), with Row Level Security enforcing that a user can only read their own — or their linked household's shared — data.
- [DECIDED] **Cloudflare** — DNS and WAF/bot protection (e.g., Turnstile on signup/intake) in front of Vercel. Not used for storage or compute, to avoid splitting document storage across two providers.
- [DECIDED] **Resend** — transactional email: the annual review reminder ([[WILLS_REQUIREMENTS.md]] §9), account/auth emails, and order receipts.
- [DECIDED] **Stripe** — payment processor backing the freemium unlock model ([[WILLS_REQUIREMENTS.md]] §13): a `plan`/`document` reaches `status = ready` for free, and a completed Stripe payment (`orders` table, §1) flips it to `finalized`.
- [SUPERSEDED as of 2026-07-06] ~~**Claude (Anthropic API)** — powers the plain-language "why do we ask this?" helper text~~. Replaced with static text (`app/src/lib/helper-text-content.ts`), hover-triggered, no network call. Reasoning: the prompt per `questionKey` never varied by user (no personalization, ever — same fixed input every time per the UPL guardrail below), so live per-request generation only added API cost, 1-3s latency, an Anthropic-API uptime/billing dependency (hit twice in practice: an unset key, then insufficient billing credit), and unreviewed wording that could drift between calls for legal-adjacent content. Each string was generated once, reviewed, and hardcoded instead. The UPL guardrail this content must satisfy is unchanged regardless of how it's produced ([[WILLS_REQUIREMENTS.md]] §3, [[TRUSTS_REQUIREMENTS.md]] §2): general/educational only, never a personalized recommendation, never touching clause selection or legal content generation. If a future need arises for genuinely dynamic (user-input-dependent) explanations, Claude is the natural fit to reintroduce — this reversal is about static content being generated live, not about LLMs being wrong for the job in general.
- [DECIDED] **pdfkit** (in-process, `app/src/lib/templates/lastWillPdf.ts`) — PDF rendering (§2), as of 2026-07-05. Chosen over hosting WeasyPrint to keep the app on Vercel+Supabase only, with no additional deployment target/account. See §2 for the accessibility tradeoff this accepts and what it would take to reverse it.

## 1. Data Schema

### Accounts & households
- `users` — id, email, auth credentials, state_of_residence, created_at.
- `households` — id, created_at. A household links two users (a couple) per the hybrid household model ([[WILLS_REQUIREMENTS.md]] §11).
- `household_members` — household_id, user_id. Two rows per household in the couple case; a solo user simply has no household row.

### People named in documents
- `parties` — id, owner_user_id, first_name, last_name, party_type (`individual` | `charity` | `organization`), address, phone, email, relationship_label (e.g., "spouse," "eldest daughter"), linked_user_id (nullable — set when this party is also an app user, e.g., a spouse named as executor). One normalized table rather than separate Executor/Guardian/Beneficiary tables, since the same person is frequently named in multiple roles across multiple documents.

### Plans & documents
- `plans` — id, user_id, household_id (nullable), plan_type (`wills_bundle` | `trusts_bundle`), state_of_execution, status, created_at. The container for a user's overall estate plan; a household can have two linked plans (one per spouse) per the mirror-plan toggle.
- `documents` — id, plan_id, document_type (`last_will`, `durable_poa`, `healthcare_poa`, `advance_directive`, `hipaa_authorization`; later: `rlt`, `pour_over_will`, `certificate_of_trust`, `deed`, `retitling_letter`, `personal_property_assignment`), included (bool — supports the §4 opt-out step, since not every document in the default bundle is always generated), status (`not_started` | `in_progress` | `ready` | `finalized` | `signed_reported`).
- `document_party_roles` — id, document_id, party_id, role (`executor_primary`, `executor_alternate`, `guardian_primary`, `guardian_alternate`, `agent_poa_primary`, `agent_poa_alternate`, `healthcare_agent_primary`, `healthcare_agent_alternate`, `hipaa_authorized`, `trustee_successor`, ...), priority_order (int, for ordered alternates/successors).
- `bequests` — id, document_id, party_id (beneficiary), asset_description, share_type (`specific_item` | `percentage` | `residuary`), share_value.

### Document generation, versioning & tamper-evidence
- `document_versions` — id, document_id, version_number, status (`draft` | `final` | `superseded`), generated_at, pdf_storage_key, pdf_hash, answer_snapshot (jsonb — the exact data used to render this version, for audit/regeneration), document_code (e.g., `WIL-7f3a9c2e`). Directly implements the §10 watermarking/tamper-evidence decisions: `draft` versions get the visible watermark, an old version becomes `superseded` and gets stamped as such when a newer `final` exists, and `document_code` + `pdf_hash` back the footer document ID.
- `document_signing_events` — id, document_version_id, self_reported_signed_date, notes. A lightweight hook for the near-term chain-of-custody follow-on (§10) — cheap to include now even though the full timeline UI is post-v1.

### Legal ruleset (the compliance core, §3)
- `jurisdictions` — id, state_code.
- `document_type_rules` — id, jurisdiction_id, document_type, effective_start_date, effective_end_date (nullable), witness_count, notarization_required (bool), self_proving_affidavit_available (bool), statutory_form_required (bool), statutory_form_text_ref (pointer to the exact licensed/counsel-approved source text), holographic_wills_allowed (bool), minimum_age, rule_source_citation, reviewed_by, reviewed_at, status (`draft` | `approved` | `retired`).
- This table **is** the output of the hybrid vendor-content + counsel-sign-off process both requirements docs mark as launch-blocking. Versioning by effective date means a state-law change can be scheduled to activate on the correct date without a code deploy, and `document_versions.answer_snapshot` lets you tell which rule version a given generated document was produced under if a law changes later.

### Payments
- `orders` — id, user_id, plan_id, bundle_type, amount, status, paid_at. Backs the freemium unlock model (§13 of each requirements doc): a `plan`/`document` can reach `status = ready` for free, but moving to `finalized` (watermark-free) requires a paid `order`.

### Design notes
- One `parties` table shared across roles (rather than per-role tables) avoids re-entering the same person multiple times and makes "does this person appear in more than one role/document" queries trivial (useful for the review/summary screen, §11).
- `document_type_rules` is deliberately decoupled from the template/rendering layer (§2) — legal content changes shouldn't require a rendering-code change, only a new approved row.
- [OPEN] Whether `intake_responses` needs its own normalized table (per-question answers, for branching/resume logic) in addition to the `answer_snapshot` captured at generation time, or whether the in-progress questionnaire state can live entirely in application state until generation. Leaning toward a normalized table for save-and-resume (§11 requires it), with `answer_snapshot` remaining the frozen copy tied to a specific `document_version`.

## 2. PDF-Generation Pipeline

### Requirements this must satisfy (from §10 of both requirements docs)
- Tagged PDF (heading structure, reading order, alt text) for screen-reader accessibility — originally decided as v1, not deferred; **deferred as of 2026-07-05** (see §2 render-layer note) to avoid standing up a second hosted service. Revisit before relying on this for real (non-draft) documents.
- "Page X of Y" numbering on every page.
- No large blank trailing space before a new Article/Section; insert "[Remainder of this page intentionally left blank]" where needed.
- Per-page initial line (testator only) on every page except the final signature page, extended to exhibits/schedules.
- Attestation clause, witness blocks, self-proving affidavit — included conditionally per jurisdiction (§3 ruleset).
- Statutory-form documents (notably healthcare directives, some POAs) must reproduce state-prescribed text near-verbatim — a fundamentally different template pattern from the will's flexible clause-assembly language.
- Visible "DRAFT — NOT VALID UNTIL SIGNED" watermark pre-finalization; "SUPERSEDED" stamp on old versions; footer document ID (`document_code` + page count + generated date).

### Architecture (draft)
1. **Template layer** — per (document_type × jurisdiction), pulling clause text from the counsel-approved content library keyed off `document_type_rules`. Two distinct template patterns are needed, not one:
   - **Clause-assembly pattern** (will, durable POA): compose from a library of data-driven clauses/sections based on the user's answers and jurisdiction rules.
   - **Statutory-form-fill pattern** (healthcare directive, and any POA with a prescribed form in a given state): start from the state's mandated form text and substitute only the variable/blank fields — content structure is not supposed to be reflowed or reworded.
   - [OPEN] Confirm this two-pattern split covers all five v1 document types once the licensed content library's actual format is known — may need a third pattern if a document type mixes both within one state.
2. **Data layer** — merges `plans`/`documents`/`parties`/`bequests`/role data into the selected template.
3. **Render layer** — intermediate markup (HTML/CSS) rendered to PDF. Generic HTML-to-PDF renderers (headless-Chromium print-to-PDF, wkhtmltopdf) confirmed to *not* produce reliably tagged PDFs — ruled out.
   - **DocRaptor** (SaaS, Prince engine) was the original choice for the vertical-slice prototype — lowest commitment to validate the pipeline shape before any financial commitment. Documented as tagged/PDF-UA-capable, but never independently verified beyond the vendor's own claims.
   - **[DECIDED] Switched to WeasyPrint** (Python, BSD-licensed, self-hosted container — `render-service/`) after DocRaptor's cost became a concrete blocker. Unlike the DocRaptor evaluation, this was **directly verified, not taken on documentation alone**: the actual will template was rendered through a local Docker build and the output PDF inspected with `pikepdf`. Confirmed: `/MarkInfo /Marked true`, a real `/StructTreeRoot`, correct `H1`/`H2`/`P` tags matching the source HTML, `/Lang: en`, and — notably — a correct `Table > THead/TBody > TR` structure for the Schedule A bequests table, which matters because WeasyPrint's own GitHub issues (2482, 2726) flag tagged-table PDF/UA validation as an open problem area in general. It worked for this specific template; that's not a blanket guarantee for every future layout. Full PDF/UA conformance-checker validation (e.g., veraPDF) is still outstanding — see `render-service/README.md`.
   - Trade-off accepted knowingly: WeasyPrint needs its own hosted container (system dependencies — Pango, Cairo, GDK-PixBuf — don't fit a Node.js Vercel function), adding a deployment target not previously in the stack (§0). Deployment platform not yet chosen (Cloud Run / Fly.io / Railway are the candidates).
   - **Prince (PrinceXML)**, **PDFreactor**, and **iText 7 + pdfHTML** remain documented fallback options if WeasyPrint's accessibility output proves insufficient at scale — see prior evaluation notes preserved in git history.
   - Sources: [WeasyPrint PDF/UA support](https://doc.courtbouillon.org/weasyprint/stable/common_use_cases.html), [WeasyPrint tagged-table issue #2726](https://github.com/Kozea/WeasyPrint/issues/2726), [WeasyPrint PDF/UA issue #2482](https://github.com/Kozea/WeasyPrint/issues/2482).
   - **[DECIDED] Deferred WeasyPrint, switched to pdfkit (2026-07-05)** — explicit tradeoff: dropped the tagged-PDF/accessibility requirement above in exchange for zero additional hosting (no new deployment target, no Docker, no third-party host/vendor beyond the existing Vercel+Supabase stack). `render-service/` (WeasyPrint container) is left in place, unused by the app, as the documented path back to accessible output — re-wire `generateDraft()` in `app/src/app/wizard/household/actions.ts` to call `renderPdf()`/`buildLastWillHtml()` (both still present in `app/src/lib/`) instead of `buildLastWillPdf()` if/when accessibility tagging becomes a hard requirement again, and pick a host for `render-service/` at that point (Cloud Run / Fly.io / Railway, per the prior evaluation). pdfkit output has no `/StructTreeRoot`/`/MarkInfo` — it is not screen-reader accessible, and per-template layout (headings, Schedule A table, signature page, footer) is hand-built and hand-maintained rather than generated from HTML/CSS.
4. **Post-process layer** — page-count-aware footer injection (if not native to the renderer), watermark/supersede stamping as a PDF overlay pass, hash computation over final bytes for `document_versions.pdf_hash`.
5. **Storage layer** — encrypted at rest, written to `document_versions.pdf_storage_key`, versioned per §1.

### Known implementation nuances to design around
- Blank-trailing-page detection requires either a render-check-refill-rerender loop, or a template layer smart enough to estimate page breaks before final render — worth prototyping early since it affects the template engine choice.
- Page numbering with a "Page X of Y" format requires knowing total page count before the first page renders — most mature PDF tooling supports this via a two-pass or deferred-field mechanism; confirm whichever renderer is chosen supports it natively rather than requiring a custom two-pass hack.
- The statutory-form-fill pattern (item 1 above) implies the content library's statutory-form text needs to be stored/versioned in a way that's distinguishable from the clause library — flag this to whoever runs the legal-content sourcing (§4), since it affects what "legal content" needs to be licensed/delivered in what format.

## 3. Legal Content Sourcing Strategy (refines [[WILLS_REQUIREMENTS.md]] §3)
- [DECIDED] **Build our own document-generation engine and content pipeline** (this tech spec), rather than licensing a white-label full-service platform. Confirmed after discovering that white-label options exist (U.S. Legal Wills, LawDepot, Do Your Own Will offer complete branded platforms as a buy-vs-build alternative to everything in this spec) — build was chosen to preserve the specific product decisions already locked into the requirements docs (tamper-evident IDs, the hybrid household model, guaranteed PDF accessibility, the specific watermark/supersede behavior), which a white-label platform's fixed feature set likely wouldn't expose as extension points.
- [DECIDED] **Dual-source content strategy**, aligned with the two template patterns in §2:
  - **Statutory-form-fill documents** (healthcare directives, and any state-prescribed POA forms): source directly from primary law — confirmed that multiple states (e.g., North Carolina, Illinois, Minnesota) publish their statutory form text as public-domain government documents. For this category, the real work is collecting and counsel-verifying all 50 states' published forms, not paying a content vendor to license them.
  - **Clause-assembly documents** (will, durable POA, HIPAA authorization): still requires a licensed legal-content/forms library or direct legal drafting, per the hybrid approach in [[WILLS_REQUIREMENTS.md]] §3, since no single public template exists for the more flexible, discretionary clauses these documents need.
  - Sources: [state health care power of attorney statutes survey](https://ltcombudsman.org/uploads/files/issues/state-health-care-power-of-attorney-statutes.pdf), [Illinois statutory short form power of attorney for health care](https://www.illinois.gov/services/service.poa-health-care.html), [North Carolina statutory form health care power of attorney](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_32A/GS_32A-25.1.pdf).
- Whichever content vendor is engaged for the clause-assembly category, evaluate whether their delivery format is compatible with the clause-assembly template pattern (§2) without heavy transformation — this affects both cost and integration time.

## 4. Open Questions Log
- Normalized `intake_responses` table vs. app-state-only in-progress answers (see §1 design notes).
- Confirm the two-pattern (clause-assembly vs. statutory-form-fill) template split is sufficient once the actual legal-content vendor/format is known.
- Blank-trailing-page handling approach (render-check-refill-rerender vs. estimation) — needs a prototype, not just a design decision on paper.
- Selecting and engaging the specific licensed-content vendor/counsel for the clause-assembly category (will, durable POA, HIPAA authorization) — the remaining, largely non-technical, launch-blocking dependency.
- Where to deploy `render-service/` (Cloud Run / Fly.io / Railway) — needs a live URL before the production app can generate real PDFs.
- Run the WeasyPrint output through a PDF/UA conformance checker (veraPDF) — structure is confirmed correct, but not yet validated against the formal spec.
