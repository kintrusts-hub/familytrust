# Trusts — Requirements & Brainstorm

Living document. Updated as we brainstorm. Status markers: `[OPEN]` = needs a decision, `[DECIDED]` = settled.

## 1. Positioning
- [DECIDED] Self-help document generator for DIY consumers, all 50 US states long-term.
- [DECIDED] Trusts is a **later development phase** — engineering builds it after Wills ([[WILLS_REQUIREMENTS.md]]), reusing the Wills data model (grantor/family/asset intake). But this is a build-sequencing decision, not a launch-sequencing one: **public launch is simultaneous** for Wills and Trusts, so the product is never marketed or sold as "wills only" — see [[WILLS_REQUIREMENTS.md]] §1.
- Trusts are legally more complex than wills — higher stakes if done wrong (e.g., an unfunded trust does nothing). Product must set expectations clearly and emphasize the "funding" step (see §7).

## 2. Target Users / Personas
- [DECIDED] **Primary persona**: a homeowner (married or individual), roughly 40–65, who owns real property and wants to avoid probate and plan for incapacity.
- [DECIDED] **Secondary persona**: a parent/guardian planning for a minor or vulnerable beneficiary who needs staged or protected distributions rather than an outright inheritance at 18.
- [DECIDED] High-net-worth, multi-state property, and business-owner cases stay routed out (see §12), consistent with the Wills module's approach.
- [DECIDED] Yes — include a short "do you need a trust?" decision-support quiz up front (do you own real estate, especially in more than one state? do you want to avoid probate? do you have a beneficiary needing protected/staged distributions?). Framed the same way as the Wills UPL guardrail ([[WILLS_REQUIREMENTS.md]] §3): it presents general considerations and typical scenarios, not a personalized legal recommendation. Reduces regret-purchases; cheap relative to the rest of the build.

## 3. Legal & Compliance Considerations
- UPL risk is higher here than for wills — trust documents involve more discretionary structuring (trustee powers, distribution standards, spendthrift provisions). Must keep to templated, question-driven paths.
- State variation matters for:
  - Trust execution formalities (notarization requirements vary; some states require witnesses for trusts too).
  - Rule Against Perpetuities / trust duration limits (varies significantly by state; some states have abolished it — "dynasty trusts").
  - State income taxation of trusts (varies — relevant for irrevocable trusts).
  - Community property vs. common law property states (affects revocable living trusts for married couples).
- [DECIDED] Legal ruleset sourcing/maintenance reuses the same hybrid approach already decided for Wills ([[WILLS_REQUIREMENTS.md]] §3: licensed content library + contracted/in-house counsel sign-off + legislative-change tracking) — same vendor/counsel relationship, extended in scope to trust-specific content: Rule Against Perpetuities variation, trust-specific notarization/witness rules, and community-property vs. common-law distinctions (see §6). No separate process needed.

## 4. Trust Types Supported
- [DECIDED] **v1 = Revocable Living Trust (RLT) + matching Pour-over Will, bundled together (not sold separately).** RLT is the dominant consumer use case (probate avoidance, incapacity planning) and what every competitor leads with. The pour-over will is included automatically with every RLT purchase — offering it as optional risks a user skipping a document their plan doesn't actually work without (an RLT without a pour-over will leaves after-acquired/unfunded assets outside the trust's control).
- [DECIDED] **Spendthrift provisions**: included as an optional clause within the RLT's distribution terms (§5/§6), not a standalone product — a checkbox-level choice, nearly free to add.
- [DECIDED] **Certificate/Abstract of Trust**: included in v1 — a natural byproduct of already having the trust data, and practically necessary (banks/title companies ask for it during funding, §7).
- [DECIDED] **Expanded v1 document set**: alongside RLT + Pour-over Will + Certificate of Trust, the Trusts bundle also includes a Bill of Transfer (general assignment of personal property, §7) and the same incapacity/healthcare document set the Wills bundle offers — Healthcare Power of Attorney, Advance Directive, Durable (financial) Power of Attorney, and HIPAA Authorization. A trust addresses probate avoidance and asset management, not incapacity healthcare decisions or day-to-day financial authority while alive and well, so trust customers need these documents just as much as will customers do; generated via the same single-page wizards/generators the Wills bundle already uses (bundle-agnostic principal-identity lookup), not duplicated code. Priced accordingly — see §13.
- [DECIDED] **Deferred**: Testamentary Trust (overlaps more with the Wills module than Trusts — revisit as a future Wills extension, not Trusts v1); general Irrevocable Trusts (too tax/complexity-heavy for self-help v1); Charitable Trusts (CRT/CLT) — already out of scope (§12).
- [DECIDED] **Special/Supplemental Needs Trust — attorney-gated, not self-served.** The downside of an error (loss of SSI/Medicaid benefits) is categorically worse than a flawed will or RLT. These users are routed to an attorney referral rather than a questionnaire, mirroring how the Wills module routes out high-net-worth/complex cases (see [[WILLS_REQUIREMENTS.md]] §12).

## 5. Core User Flow (draft)
1. Decision support: confirm trust is appropriate (optional guided "will vs. trust" questionnaire).
2. Intake: grantor(s)/settlor(s) — single or joint (married couple) trust, state of residence.
3. Trustee selection: initial trustee (often self, if revocable), successor trustee(s) in order.
4. Beneficiary designations: current beneficiaries, remainder/residuary beneficiaries, contingent beneficiaries.
5. Distribution terms: outright at death, staggered ages (e.g., 1/3 at 25/30/35), health-education-maintenance-support (HEMS) standard, discretionary distributions.
6. Special provisions: minor/disabled beneficiary protections, spendthrift clause, no-contest clause.
7. Asset schedule: list of assets intended to fund the trust (Schedule A).
8. Document generation: trust agreement + pour-over will + certificate/abstract of trust + bill of transfer, plus Healthcare POA, Advance Directive, Durable POA, and HIPAA Authorization (§4).
9. Funding instructions (critical — see §7).
10. Storage & update path.

## 6. Data Model (draft entities)
- Grantor(s)/Settlor(s) (one or joint)
- Trustee (initial) — often grantor themselves for a RLT
- Successor Trustee(s) — ordered list
- Beneficiaries — current + remainder/contingent, with distribution terms per beneficiary
- Trust name/date (e.g., "The Smith Family Trust dated [date]")
- Asset schedule (Schedule A) — real property, financial accounts, business interests, personal property
- Special provisions (spendthrift, no-contest, incapacity definition/successor trigger)
- [DECIDED] Joint trust (single trust, both spouses as co-grantors) vs. separate individual trusts per spouse: **support both.** This is genuinely state-dependent, not just a UX preference — community-property states often benefit from a single joint trust (preserves step-up-in-basis treatment), while common-law states more often favor separate trusts. The state-driven legal ruleset (§3) surfaces a state-aware default recommendation rather than presenting a neutral coin-flip, while staying informational/templated per the UPL guardrail (§2) rather than personalized advice. Reuse the Wills-style linked-household account model ([[WILLS_REQUIREMENTS.md]] §11) underneath either structure, so couples aren't re-entering shared family data twice.

## 7. Funding the Trust (major differentiator vs. wills)
- A trust only controls assets *titled in the trust's name* — this is the #1 reason DIY trusts fail in practice.
- [DECIDED] Scope of funding assistance for v1 = **documents only, no interactive tracker**:
  - Real estate: generate a deed (quitclaim/warranty, state-specific format) to transfer property into the trust, plus recording instructions (county recorder).
  - Financial accounts: instructions/letters for banks & brokerages to retitle accounts or add trust as beneficiary/TOD.
  - Personal property: general assignment of personal property document.
  - Business interests: out of scope for v1 (requires operating agreement review) — see §12.
  - Funding checklist ships as a **static document/guide** in v1, not a persisted per-asset status tracker.
- [DECIDED] The interactive "funding status" tracker (persisted per-asset checklist in the dashboard) is a genuinely valuable feature — it's the direct fix for the #1 DIY-trust failure mode — but is treated as a **near-term follow-on**, not v1: it's cheap to add later on top of the account/dashboard infrastructure the Wills module already establishes ([[WILLS_REQUIREMENTS.md]] §11), and it's better to ship the static version first and confirm users actually engage with funding guidance before investing in a stateful tracker.
- Certificate/Abstract of Trust: a shareable summary document (without full trust terms) used to prove trust existence to banks/title companies without disclosing all details. Included in v1 per §4.

## 8. Execution & Signing
- Most states require the grantor's signature notarized (especially for real-estate-holding trusts, since it may need to be recorded). Some states require witnesses for trust documents; varies.
- [DECIDED] Mirrors the Wills decision exactly: **print-and-sign only, notarized in person, no e-signature/RON** — for consistency across both modules and to avoid maintaining two different signing-policy exceptions ([[WILLS_REQUIREMENTS.md]] §7).

## 9. Storage, Security & Ongoing Maintenance
- [DECIDED] Reuses the Wills storage decision (encrypted at rest, account-gated, versioned — [[WILLS_REQUIREMENTS.md]] §8) extended to cover the trust document, asset schedule, and funding letters/deeds.
- [DECIDED] Reminders reuse the Wills pattern: a simple annual "review your documents" email plus an in-app prompt ([[WILLS_REQUIREMENTS.md]] §9). The "did you fund this new asset?" trigger is deferred along with the interactive funding tracker (§7) — it depends on that stateful tracking existing first.

## 10. Amendments & Restatements
- Revocable trusts: amendment (single provision change) vs. restatement (full replacement, same trust) vs. revocation (terminate entirely).
- Prompt on major life events (same triggers as Wills doc — divorce, births, deaths, moving states, acquiring major assets).

## 11. Relationship to Wills Module
- Every RLT package should generate a matching pour-over will — shared data (executor ≈ often same as successor trustee, guardian nominations still live in the will, not the trust).
- Consider shared intake data between Wills and Trusts flows to avoid asking the user the same questions twice (family info, state, etc.).

## 12. Out of Scope (v1 candidate)
- Complex irrevocable trusts for estate tax minimization (ILITs, GRATs, QPRTs, dynasty trusts).
- Charitable trusts.
- Business succession / closely-held business interests funding.
- Multi-state real property funding at launch (may start with single-state real estate funding support).

## 13. Monetization & Business Model
- [DECIDED] Sold as a **separate bundle from Wills**, not automatically included, but cross-sold aggressively at natural moments — a Wills customer who indicates they own real estate gets prompted toward the trust decision-quiz (§2); a trust customer gets the pour-over will bundled in automatically (§4).
- [DECIDED] Same freemium pattern as Wills for consistency: free intake, pay to unlock final signing-ready documents ([[WILLS_REQUIREMENTS.md]] §13).
- [DECIDED] Priced **higher than the Wills bundle** — deed drafting and recording instructions carry real per-state legal complexity and liability that the will bundle doesn't; priced at $300 single / $500 couple (or joint trust) to also reflect the expanded document set (§4), nearly triple the Wills bundle's document count.
- [DECIDED] Combined discount offered if a household purchases both the Wills and Trusts bundles.

## 14. Open Questions Log
- [DECIDED] Trust types in v1: RLT + pour-over will (bundled), spendthrift clause option, Certificate/Abstract of Trust. Testamentary trust, general irrevocable trusts, and charitable trusts deferred. Special needs trusts attorney-gated. See §4.
- [DECIDED] Funding assistance = documents only in v1 (deed, retitling letters, personal property assignment, static checklist); interactive per-asset tracker is a near-term follow-on. See §7.
- [DECIDED] Special needs trusts are attorney-gated, not self-served. See §4.
- [DECIDED] Joint trust vs. separate trusts per spouse: support both, with a state-aware default recommendation. See §6.
- [DECIDED] Pricing: separate bundle from Wills, cross-sold, freemium unlock model, priced higher than Wills, combined-purchase discount. See §13.
- Remaining genuinely open, expected to resolve during development rather than blocking its start: exact real-estate deed template variations and county-recording instruction sourcing per state; whether the decision-support quiz (§2) needs its own dedicated legal-content review pass distinct from the document-generation ruleset.

## 15. Value Proposition & Development-Readiness Summary
**Value proposition (draft):** Gives DIY consumers who own real property — or who need to protect a minor or vulnerable beneficiary with staged/protected distributions — a way to avoid probate and plan for incapacity by creating a Revocable Living Trust. Unlike a document-only offering, the bundle includes what's actually needed to make the trust work: a matching pour-over will, a Certificate of Trust, and the funding documents (deeds with recording instructions, account-retitling letters, personal-property assignment) that get assets titled into the trust's name — addressing the #1 reason DIY trusts fail. Cross-sold to Wills customers who show signs of needing it (e.g., real estate ownership), priced to reflect the added per-state legal complexity of real property transfers.
- As with the Wills value proposition, this is a starting positioning statement, not finished marketing copy — competitive differentiation against named incumbents isn't asserted here without real market research.

**Development-readiness checklist** — status of each area needed to start building:
- Positioning & phasing (§1): decided — built as phase 2 after Wills, but launched to the public simultaneously with Wills, not staggered.
- Target personas & decision support (§2): decided.
- Legal ruleset sourcing/compliance approach (§3): decided — reuses the Wills vendor/counsel relationship, extended in scope.
- Trust types & bundling (§4): decided.
- Core user flow (§5) and data model incl. joint-trust handling (§6): drafted/decided at the structural level; will get refined during wireframing/schema work, not a blocker.
- Funding scope (§7): decided — documents only in v1, tracker deferred.
- Execution/signing model (§8): decided.
- Storage, security, and reminders (§9): decided.
- Amendments & restatements (§10): drafted, reuses Wills-equivalent patterns.
- Relationship to Wills module (§11): decided at the principle level (bundled pour-over will, shared intake data).
- Out-of-scope boundaries (§12): decided.
- Monetization model (§13): decided.
- **Net assessment: the Trusts module is requirements-ready, but engineering intentionally doesn't start on it until the Wills module ships — this affects the build schedule only, since the public launch includes both modules together, not Wills alone.** Nearly every piece of shared infrastructure it depends on — the account/dashboard, encrypted document storage and versioning, the household-linking model, and the legal-ruleset vendor/counsel relationship — is being built and validated by Wills first (per §1). Starting Trusts engineering before that infrastructure is proven would risk duplicating or reworking it. The one Trusts-specific dependency to line up before development begins is extending the legal-content vendor/counsel engagement (§3) to cover trust-specific and real-estate-deed content, alongside its Wills-specific work.
