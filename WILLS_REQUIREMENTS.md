# Wills — Requirements & Brainstorm

Living document. Updated as we brainstorm. Status markers: `[OPEN]` = needs a decision, `[DECIDED]` = settled.

## 1. Positioning
- [DECIDED] Self-help document generator for DIY consumers (not an attorney-provided/reviewed service), similar in spirit to LegalZoom / Trust & Will.
- [DECIDED] Target jurisdiction: all 50 US states, from v1 launch (no phased state rollout). The state-by-state legal ruleset (§3) is therefore a v1 requirement, not a later enhancement.
- [DECIDED] **Development order vs. launch timing are different things.** Engineering builds Wills first, then Trusts ([[TRUSTS_REQUIREMENTS.md]]), sequentially — the data model stays compatible so Trusts can reuse grantor/family/asset intake data (§6), and Trusts' own requirements gathering treats itself as "phase 2" in that build sense. But the **public launch is simultaneous**: the product doesn't go live to customers until both modules are ready, so marketing/domain/brand decisions should assume both are present from day one, not a wills-only launch followed by a later trusts announcement.
- Clear disclaimers required: "this is not legal advice, no attorney-client relationship formed."

## 2. Target Users / Personas
- [DECIDED] **Primary persona**: a partnered/married adult, roughly 30–55, with minor or young-adult children, who has never had an estate plan and is prompted to finally get one by a life event (new child, aging parents, a health scare, a friend's story). Drives tone (reassuring, not intimidating), pacing (not exhaustive), and price sensitivity assumptions (middle-income, likely comparison-shopping against other self-help providers).
- [DECIDED] **Secondary persona**: a single adult without children wanting basic protection plus the healthcare documents (POA, directive) — a simpler, shorter path through the same bundle.
- [DECIDED] High-net-worth individuals and other complex situations are explicitly routed out (see §12 Out of Scope) rather than designed for.

## 3. Legal & Compliance Considerations
- Unauthorized Practice of Law (UPL) risk: rules vary by state; product must stay "self-help software," not customized legal advice. Interview questions should map to document templates, not discretionary legal judgment.
- Each state has different requirements for a will to be valid:
  - Minimum age of testator (usually 18, some states allow younger if married/military).
  - Testamentary capacity language.
  - Number of witnesses (almost all states require 2; a few nuances).
  - Witness disqualification rules (interested witnesses).
  - Notarization requirements (not required for validity in most states, but needed for "self-proving affidavit").
  - Self-proving affidavit availability/format (avoids witnesses testifying in probate).
  - Holographic (handwritten, unwitnessed) wills — legal in some states, not others.
  - Oral (nuncupative) wills — rare, some states, narrow circumstances.
- Must track a state-by-state legal ruleset (data-driven, not hardcoded per template) so document language and execution instructions adapt to the user's state.
- [DECIDED] Legal ruleset sourcing/maintenance = **hybrid**: license a base legal-content/forms library to move faster than building from scratch, but require contracted/in-house counsel to review and sign off on every state's ruleset before it ships (pure vendor licensing with no independent review is treated as an unacceptable liability gap). Pair with a legislative-change tracking subscription so specific states get re-reviewed when their laws actually change, rather than blind periodic re-review of all 50. This is treated as launch-blocking, not a nice-to-have — the product cannot ship 50-state coverage without it. Still open: exact vendor/counsel selection, versioning/sign-off workflow, and how already-generated user documents are handled when an underlying rule changes (see also §10 chain-of-custody follow-on).

## 4. Document Types Supported
- [DECIDED] v1 ships a full bundle, not just the will:
  - Last Will and Testament (core)
  - Durable Power of Attorney (financial)
  - Healthcare Power of Attorney / Healthcare Proxy
  - Advance Healthcare Directive / Living Will
  - HIPAA Authorization
  - Guardianship designation for minor children (typically embedded in the will, not standalone)
  - [DECIDED] Digital assets/executor authorization = **RUFADAA-compliant authorization clauses embedded directly in the Will and the Durable POA** (not a standalone 6th document) — this is the legally correct mechanism in the states that have adopted RUFADAA (nearly all), and is treated as part of the §3 per-state legal content work rather than new scope. A separate secure "digital asset inventory" tool (a vault listing accounts/access instructions for the executor) is real but **deferred to a later phase** — it's a distinct feature with its own encryption/access-control engineering, and account credentials must never be embedded in the generated legal PDF itself since a will becomes a public record at probate.
- [OPEN] Pour-over will (used alongside a revocable living trust) — deferred until the Trusts module ships ([[TRUSTS_REQUIREMENTS.md]]), since it depends on a trust existing.
- Each companion document has its own state-by-state execution/validity rules (witness counts, notarization requirements differ from the will's — e.g., healthcare directives often have their own statutory form in many states). This multiplies the §3 legal ruleset: it's now one ruleset per document type × 50 states, not just one for the will.
- [DECIDED] Intake model = **hybrid**: default flow produces the full 5-document bundle, but an early "choose your documents" step lets a user deselect ones they don't need (e.g., they already have a hospital-provided advance directive), with only relevant questions shown afterward. Chosen over a hardcoded always-all-5 flow because the deselection branching is much cheaper to design into the wizard now than to retrofit later; also chosen over a fully a-la-carte model to keep the default path simple. Ties to pricing (§13).

## 5. Core User Flow (draft)
1. Intake: marital status, children (incl. minors), state of residence, assets overview (high level, not full inventory).
2. Executor selection (primary + alternates).
3. Guardian selection for minor children (primary + alternates), if applicable.
4. Beneficiary designations & distribution of estate (specific bequests + residuary estate).
5. Special provisions (pet care, disinheritance, no-contest clause, digital assets).
6. Document generation (state-specific language).
7. Execution instructions: witnesses required, notarization optional/required, signing ceremony guidance.
8. Storage/download, plus guidance on physical original storage (courts generally require the original, not a copy).
9. Update path: amend via codicil, or regenerate/revoke-and-replace.

## 6. Data Model (draft entities)
- Testator (name, address, state of domicile, marital status, DOB)
- Executor(s) — primary/alternate, relationship, contact
- Guardian(s) for minors — primary/alternate
- Beneficiaries — individuals, charities, contingent/residuary
- Specific bequests (item/asset → beneficiary)
- Witnesses (not stored as PII necessarily, but flow needs to instruct on requirements)
- Special instructions (funeral wishes, pet care, digital assets, no-contest clause)

## 7. Execution & Signing
- [DECIDED] v1 = print-and-sign only, for every state and every document type. No e-signature, no remote online notarization (RON), even in states that would legally permit e-wills. Uniform flow: generate PDF → print → sign in person per that state's + that document's requirements.
- Print + signing instructions must be crystal clear and state-specific per document (who needs to be in the room, notary or not, self-proving affidavit or not). With the full bundle (§4), the app must give separate, correct signing instructions for the will, POA, healthcare directive, and HIPAA authorization — these often differ from each other even within the same state.
- [OPEN] Revisit e-wills/RON as a post-v1 enhancement once print-and-sign flow is proven.

## 8. Storage, Security & Original Documents
- [DECIDED] Yes — the app stores the finalized PDF and its full version history, encrypted at rest, behind account authentication. This isn't optional given what's already been decided elsewhere: §10's version tracking, §9's update flows, and §11's household linking and account dashboard all require documents to be persisted server-side; not storing them would just mean rebuilding this later. Treat this data with the same handling rigor as financial PII (build toward SOC 2-type controls even if formal certification isn't a v1 requirement).
- Guidance to user: courts typically need the *original signed* document, so digital storage is a convenience/backup, not a legal substitute.
- [DECIDED] Physical storage guidance = copy only, no service. Instruct users to keep the signed original in a fireproof/waterproof safe or a safe deposit box, and give a copy to their executor (or attorney, if one is later involved). Building an actual physical-document vault/registry service is out of scope for v1 — this is guidance copy in the signing-instructions flow (§10/§11), not a new feature.

## 9. Updates & Revocation
- Codicil support (minor amendments) vs. full restatement (new will revoking prior).
- Prompt users to review after major life events (marriage, divorce, birth, death of executor/beneficiary, move to new state).
- [DECIDED] v1 reminders = a simple annual "review your documents" email, plus an in-app prompt on next login. True life-event *detection* (marriage, a move, a nominee's death) isn't feasible without external data sources the app doesn't have — deferred; the time-based nudge is the v1 substitute.

## 10. Generated Document Layout & Formatting
Because these are print-and-sign legal documents (§7), the *output* layout is itself a legal-risk surface, not just a styling choice.
- Standard legal-document conventions to follow:
  - Letter size (8.5"×11"), ~1" margins, serif body font (e.g., Times New Roman 12pt), single-sided printing.
  - Title/caption at top: "LAST WILL AND TESTAMENT OF [FULL LEGAL NAME]", numbered Articles/Sections (e.g., "ARTICLE I — FAMILY INFORMATION").
  - **Every page numbered "Page X of Y"** — critical for wills specifically, since courts scrutinize whether all pages presented at probate are the ones originally executed; missing page numbers invite claims of page substitution/fraud.
  - No large blank areas at the bottom of a page before a new Article — prevents later insertion of fraudulent text. Content should flow continuously.
  - Signature block: testator's full legal name, signature line, date, city/state of signing.
  - Attestation clause immediately before witness signatures (standard "we, the undersigned witnesses..." language, state-specific wording).
  - Witness signature blocks: name (printed), signature, address, sometimes occupation — count and format per that state's rule (§3).
  - Self-proving affidavit: separate page/exhibit, only included for states where it's available (§3), with correct state-specific notarial language.
  - [DECIDED] **Initial every page, applied uniformly across all 50 states.** Testator initials only (witnesses just sign the attestation page/final signature block, per common convention) — a small "Initial: ____" line in the bottom margin of every page except the final signature page. This is a best-practice safeguard, not a statutory requirement in any state, so it's safe to apply everywhere without state-conditional logic. Implementation notes:
    - Extend the same initial-line treatment to exhibits/schedules (e.g., Schedule A bequest lists) — they're just as vulnerable to substitution as the main body. The self-proving affidavit page doesn't strictly need it but gets one anyway for consistency.
    - Accommodate **signature/initial by mark** (an X or similar, with witnessed attestation) for testators who can't produce a legible signature — mirror whatever mark-signing support exists for the main signature block.
    - Signing-instruction copy must frame this as recommended protection, not a legal requirement ("we recommend initialing each page as extra protection against pages being lost or swapped — this isn't required by law") — must not read as if a missed initial invalidates the document.
    - Avoid large trailing blank space before a new Article/Section; if a page break leaves a mostly-empty page, insert "[Remainder of this page intentionally left blank]" to close the gap rather than relying on layout compaction alone.
    - Signing instructions should also recommend a specific binding method (e.g., single staple, top-left corner; avoid paperclips that can shed pages) — a low-cost complement to initialing against the same substitution risk.
- Statutory-form documents: several companion documents (§4) — especially Healthcare Directives/Proxies and some POAs — have a **prescribed statutory form** in many states that must be reproduced essentially verbatim (not just "similar content") for legal validity. This is a distinct content-authoring requirement from the will's more flexible template language, and needs its own per-state verified source text.
- Exhibits/Schedules: specific-bequest lists, asset schedules, etc. should be separate lettered exhibits (Schedule A, B...) referenced by the main document, not inline, so they're easy to amend without touching the core document.
- [DECIDED] **Draft watermarking & tamper-evidence — v1 scope confirmed:**
  - **v1:** (1) visible diagonal "DRAFT — NOT VALID UNTIL SIGNED" watermark on any PDF viewed/downloaded before final generation, removed only once the user confirms completion; (2) automatic "SUPERSEDED — SEE LATER VERSION" stamp applied if an older generated version is ever re-downloaded after a newer final version exists for the same document, piggybacking on the version tracking already needed for §9 amendments/restatements; (3) a footer document ID on every page (`Document ID • Page X of Y • Generated [date]`), tied server-side to a stored hash of the answer set and rendered PDF, mainly for support/audit use and so an executor can confirm a digital copy matches what was generated.
  - **Near-term follow-on (post-v1, once dashboard exists):** a chain-of-custody/version-history view in the user's dashboard (draft created → edited → finalized → downloaded → self-reported signed date) — cheap to add on top of the event logging v1 already needs, and directly mitigates the "which original is current" risk that matters a lot for wills (an old, revoked will accidentally being probated).
  - **Deferred, not in near-term roadmap:** photo verification (user photographs signed pages, app OCRs/compares against stored final version) — real value but meaningful OCR-reliability and liability risk; and a public QR/lookup-code verification page — adds a privacy question and isn't valuable until the chain-of-custody data above exists to verify against.
  - **Disclaimer requirement:** all of the above proves what the *app* generated — it cannot prove nothing happened to the *physical* pages after printing. Must be stated plainly wherever the ID/verification feature is surfaced, so it isn't read as tamper-*proofing* the physical original (§8 already establishes the original, not the digital copy, is legally primary).
- [DECIDED] PDF accessibility (tagged PDF for screen readers) ships in v1, not deferred. Tagging (heading structure, reading order, alt text) is cheap to require now as a criterion when selecting the PDF-generation tooling/library, but expensive to retrofit onto an already-built document pipeline later — so it's decided before the pipeline is built rather than left as a post-launch enhancement. Reading order needs actual verification with a screen reader given the signature blocks/footers/multi-column elements in these documents, not just automated tag-checking.

## 11. App UI / Questionnaire Layout
- [DECIDED] Primary form factor: **fully responsive from v1**, not desktop-only — modern frameworks make this cheap relative to a desktop-only build, and many users will start intake on a phone. Add an explicit handoff moment at the print/sign step (§7) nudging the user toward a desktop + printer, or offering an "email me this link" bridge to continue there later.
- Wizard-style multi-step questionnaire, not a single long form:
  - Persistent progress indicator (e.g., step X of N, or section-based: "Family → Executor → Guardians → Beneficiaries → Special Provisions → Review").
  - Save-and-resume — estate planning intake is sensitive/effortful; users will not finish in one sitting.
  - Plain-language helper text/tooltips next to legally-loaded questions ("Why do we ask this?"), without straying into personalized legal advice (§3 UPL risk) — helper text should explain general concepts, not recommend a choice.
  - Back navigation that lets users jump to and edit any earlier answer without losing later answers (avoid a strictly linear "start over to fix page 2" pattern).
- Review/summary screen before final generation: a plain-English recap of all answers ("Your executor: Jane Doe. Your guardians for minor children: ..."), so users can catch mistakes before generating legal documents.
- Since v1 ships 5 documents at once (§4), the UI must make clear these are related-but-separate documents — likely a dashboard/checklist view per document showing status (not started / in progress / ready to print / signed) rather than one monolithic "your will" screen.
- [DECIDED] Household/couple mode: **hybrid "household" model**. Each spouse keeps their own separate login/account (each still gets their own individual will/POA/directive — legally these should never be one shared "joint will"). The two accounts can link as a household:
  - Shared data (kids' names/DOBs, home address, commonly-agreed guardian nominees) is entered once and pulled into both spouses' questionnaires, avoiding redundant entry and reducing the risk of the two spouses accidentally naming inconsistent guardians for the same children.
  - Each spouse's document-specific answers (their own executor choice, specific bequests, beneficiaries) remain private to their own account by default — not auto-visible to the other spouse — preserving room for legitimate cases where spouses don't want everything shared (e.g., prior-marriage bequests).
  - Optional "mirror my spouse's plan" toggle pre-fills one spouse's draft from the other's answers as an editable starting point, rather than forcing full duplication.
  - Single "family plan" checkout for a couple regardless of how much data they choose to share.
  - Keep the existing self-help/no-attorney-client-relationship disclaimer (§1) explicit that the app prepares each spouse's documents individually — it is not acting as joint counsel for the couple, avoiding the conflict-of-interest ambiguity that comes with true joint representation.
  - Rejected alternatives: fully separate sessions (too much redundant/inconsistent data entry) and fully joint/shared sessions (no privacy boundary, and closer to a "joint representation" posture the product isn't set up to support).
- Post-generation experience: a distinct "how to finalize" screen per document (state-specific signing checklist from §7) — this is arguably as important as the document itself, since an unsigned/improperly-witnessed document is legally worthless.
- Accessibility: this product skews toward an older user demographic (people writing wills) — prioritize larger default font sizes, high contrast, WCAG-conformant forms, and avoid UI patterns (tiny tap targets, short auto-advancing timers) that disadvantage that audience.
- [DECIDED] Account/dashboard model: **yes, a basic dashboard ships in v1** — it's the natural home for the document-status view already described above, the stored PDFs and version history (§8), and household linking (§11), all of which already require an account to exist once those decisions were made. Scope it to a status/download/re-download view plus an entry point into the "update after a life event" flow (§9); the richer chain-of-custody timeline stays a near-term follow-on per §10, not a v1 build.

## 12. Out of Scope (v1 candidate)
- Complex estate tax planning, high-net-worth strategies.
- Contested/disputed estate scenarios.
- International assets / non-US domiciled testators.
- Business succession planning.

## 13. Monetization & Business Model
- [DECIDED] Pricing model for v1 = **freemium intake + one-time bundle fee at final download**. Users complete the entire questionnaire for free and see a watermarked preview (§10); payment is required only to unlock the final, watermark-free, signing-ready documents. Chosen over subscription billing because it doesn't require building retention/recurring-billing infrastructure before there's evidence people want the product; chosen over a paywall-at-start because free-to-complete maximizes conversion (sunk-cost effect from time already invested). A subscription tier (storage, update reminders tied to §9) is an explicit candidate to revisit post-launch once there's retention data to justify it, not a v1 build.
- [DECIDED] Attorney-review is **not part of v1**, deferred entirely. Recall §1 already sets "self-help software" as the default posture; a review/consultation upsell would additionally require a network of attorneys licensed per state (UPL constraints, §3), which is a significant operational build disproportionate to a product that hasn't yet validated demand. Revisit once the core self-help product has users and revenue.

## 14. Open Questions Log
- [DECIDED] Launch scope: all 50 states at once (no phased rollout).
- [DECIDED] v1 product = Wills only (Trusts deferred to later phase).
- [DECIDED] v1 document bundle = Will + Durable POA + Healthcare POA/Proxy + Advance Directive + HIPAA Authorization.
- [DECIDED] v1 execution = print-and-sign only, no e-wills/RON.
- [DECIDED] Household/couple UX = hybrid household model (linked accounts, shared family data, private per-spouse document answers, optional mirror-plan toggle) — see §11.
- [DECIDED] Pricing = freemium intake + one-time bundle fee at download; subscription tier deferred — see §13.
- [DECIDED] Attorney-review upsell deferred entirely (not in v1) — see §13.
- [DECIDED] Legal ruleset sourcing/verification = hybrid licensed library + counsel sign-off + legislative tracking, treated as launch-blocking — see §3.
- [DECIDED] Digital assets = RUFADAA clauses embedded in Will + Durable POA for v1; separate secure digital-asset vault deferred — see §4.
- [DECIDED] Intake = hybrid (default full bundle, early opt-out step to deselect documents) — see §4.
- [DECIDED] Initial every page (testator only), applied uniformly across all states, framed as recommended-not-required — see §10.
- [DECIDED] Draft watermarking + superseded-copy stamping + footer document ID ship in v1; chain-of-custody dashboard view is a near-term follow-on; photo verification and public QR lookup are deferred — see §10.
- [DECIDED] PDF accessibility (tagged PDF) ships in v1 — see §10.
- [DECIDED] Primary/secondary personas — see §2.
- [DECIDED] Document/version storage, encryption, and physical-original guidance — see §8.
- [DECIDED] Proactive review reminders = annual email + in-app prompt — see §9.
- [DECIDED] Fully responsive form factor with a desktop/printer handoff moment — see §11.
- [DECIDED] Basic account/dashboard ships in v1 — see §11.
- Remaining genuinely open, and expected to be resolved *during* development rather than blocking its start: exact vendor/counsel selection and versioning/sign-off workflow for the legal ruleset (§3); pour-over will (blocked on the Trusts module, §4); e-wills/RON reconsideration (explicitly post-v1, §7).

## 15. Value Proposition & Development-Readiness Summary
**Value proposition (draft):** Gives DIY consumers in any of the 50 US states a fast, affordable way to produce a complete estate-planning document set — a Last Will and Testament, Durable Power of Attorney, Healthcare Power of Attorney, Advance Healthcare Directive, and HIPAA Authorization — without hiring an attorney. A plain-language, guided questionnaire handles all the state-specific legal complexity behind the scenes (execution rules, statutory forms, witness/notary requirements) and produces print-ready documents with built-in anti-fraud safeguards (page initialing, tamper-evident IDs, draft watermarking) plus clear, state-specific signing instructions. Free to complete; the user pays only to unlock the final signing-ready documents.
- This is a starting positioning statement, not finished marketing copy — competitive differentiation against named incumbents deliberately isn't asserted here, since that requires real market/competitive research rather than assumptions made during requirements gathering.

**Development-readiness checklist** — status of each area needed to start building v1:
- Positioning & jurisdiction (§1): decided.
- Target personas (§2): decided.
- Legal ruleset sourcing/compliance approach (§3): decided at the process level; vendor/counsel selection is an execution detail, not a blocker to starting.
- Document bundle & digital-asset handling (§4): decided.
- Core user flow (§5) and data model (§6): drafted; will naturally get refined once wireframing/schema work starts, not a blocker.
- Execution/signing model (§7): decided.
- Storage, security, and physical-original guidance (§8): decided.
- Updates, revocation, and reminders (§9): decided.
- Generated document layout, formatting, and tamper-evidence (§10): decided.
- App UI/questionnaire layout, household model, accessibility (§11): decided.
- Out-of-scope boundaries (§12): decided.
- Monetization model (§13): decided.
- **Net assessment: the Wills module is development-ready.** The one item that could still block a specific milestone (not the start of development) is finalizing the actual legal-content vendor/counsel relationship (§3) before the first state's document templates can be legally verified — everything else is either decided or safe to refine in parallel with engineering work.
