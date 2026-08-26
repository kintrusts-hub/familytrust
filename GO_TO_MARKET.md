# Go-to-Market — Partners, B2B, Enterprise Brainstorm

Living document. Updated as we brainstorm. Status markers: `[OPEN]` = needs a decision, `[DECIDED]` = settled. Everything below is `[OPEN]` — this is a first pass, nothing here is committed.

## 1. Where we start from

- Today KinTrusts is pure self-serve D2C: a customer finds the site, signs up, fills out a free questionnaire, pays once to unlock final documents ($49–99 Wills, $299–499 Trusts — see [[WILLS_REQUIREMENTS.md]] §13, [[TRUSTS_REQUIREMENTS.md]] §13).
- Everything below is about *additional* distribution — channels where someone else puts KinTrusts in front of a customer, instead of the customer finding us directly.
- Three shapes of partnership recur across every idea below, worth naming up front since they trade off differently:
  1. **Referral/affiliate** — partner sends traffic, gets a commission per sale. Lowest effort/risk for both sides, lowest revenue per partner.
  2. **Co-branded/embedded** — partner's members/customers use KinTrusts inside or alongside the partner's own product/site, partner gets a cut or pays a license fee. Medium effort (some UI/branding work), higher stickiness.
  3. **White-label/enterprise license** — partner's name is the only one the end customer sees; KinTrusts is the invisible engine underneath, licensed per-seat or flat-fee. Highest effort/commitment, highest revenue per partner, but concentrates risk (losing one enterprise partner hurts more than losing one affiliate).

## 2. Financial-services partners

- **Financial advisors / wealth managers / RIAs** — advisors routinely tell clients "you need a will/trust" but aren't licensed to draft one. Referral or co-branded portal ("recommended by [Advisor Name], powered by KinTrusts"). Advisors already have the trust relationship and the trigger moment (a planning review) — probably the single easiest sell of any partner type, but each advisor individually brings low volume, so this only works at scale via **advisor networks/custodians** (e.g., partnering with a platform that already aggregates thousands of independent RIAs) rather than one-by-one outreach.
- **Banks & credit unions** — member-benefit programs are already a category credit unions buy into (see e.g. discounted insurance, identity-theft protection add-ons). Natural trigger moments: opening a new account, a mortgage closing, a large CD/retirement account. Co-branded or referral.
- **Mortgage lenders / title companies** — closing on a home is a classic "you should have a will/trust" moment (that's precisely when people first hold significant property). Could be offered as a closing-package add-on or post-closing follow-up email.
- **Insurance agents / life insurance companies** — "have you done your estate planning?" is already part of the life-insurance sales conversation. Referral commission per policyholder who buys, or bundled into a policy package.
- **Fintech apps** (budgeting, net-worth tracking, robo-advisors) — embed as a feature or a promoted CTA ("secure what you've built — create a will"). API/embed partnership shape (§5).

## 3. Employer / HR benefits (the biggest single opportunity, probably)

- **Direct enterprise licensing** — a company buys KinTrusts access as an employee benefit, either a flat per-employee-per-year fee or a bulk-seat license, similar in shape to prepaid legal plans (LegalShield-style) or an EAP (employee assistance program). Positioned during open enrollment alongside health/dental/vision.
- **Benefits platforms / brokers** — rather than selling to individual employers one at a time, integrate with the platforms that already aggregate employee benefits (payroll/HR platforms, benefits marketplaces, benefits brokers who advise mid-size companies on their annual benefits package). One integration reaches many employers at once — this is the volume lever that direct employer sales lacks.
- **Trigger-moment targeting within HR**: new-parent benefits (parental leave programs already market to this exact moment — "just had a baby, now get a will"), and separately a retirement-planning benefit for employees nearing retirement.
- This channel is B2B2C at real scale if it lands — probably worth prioritizing research on which benefits platforms/brokers are realistic to approach first.

## 4. Life-stage and life-event partners

- **Elder law referrals / senior living communities / AARP-style membership orgs** — directly overlaps the core estate-planning audience, though "elder law" often implies more complex situations than this product's target persona (see [[WILLS_REQUIREMENTS.md]] §2 — high-net-worth/complex situations are explicitly out of scope). Best fit is likely the *pre*-retirement, healthy-and-planning-ahead segment of these audiences, not the already-in-crisis segment.
- **Family law attorneys (non-estate)** — divorce finalization is a hard trigger for updating or creating a will/beneficiary designations. Referral relationship: divorce attorney's standard closing checklist includes "update your estate plan," with a KinTrusts referral link/code.
- **Accountants / CPA firms / tax prep chains** — tax season is an annual touchpoint where finances are already top of mind. Could be a referral add-on CPAs offer clients, or a seasonal co-marketing push timed to tax season.

## 5. White-label / API / embedded distribution

- **License the document-generation engine itself**, not just referral traffic — a partner's own branded product calls KinTrusts under the hood to actually produce the documents. Two sub-cases:
  - **Full white-label instance**: partner's name/branding throughout, KinTrusts invisible (e.g., "EstatePlan by [Credit Union], powered by KinTrusts" in the fine print only).
  - **Embedded widget/API**: partner's product has a "Create Your Will" button that opens a KinTrusts-powered flow (either embedded in-page or a branded redirect), without building a separate full white-label deployment.
- **Law firms wanting a DIY tier** — a firm could offer KinTrusts as the self-serve option for simple, low-complexity cases (matching this product's actual target persona) while reserving billable attorney time for genuinely complex estates. This is a plausible way to turn "attorneys" from a competitive category into a partner category, but needs real thought on how it interacts with the product's own positioning as attorney-free self-help (see [[WILLS_REQUIREMENTS.md]] §1 disclaimers) — a law firm co-branding a non-attorney-reviewed product raises its own UPL/liability questions worth a legal read before pursuing.
- **State bar associations / legal aid organizations** — some already run will-writing clinics or offer self-help resources; could power their digital tool rather than each building/buying separately. Likely slow-moving (institutional procurement) but high credibility if landed.

## 6. Affiliate / content / influencer channels

Detailed breakdown below (§6.1–§6.7) — this is the channel worth going deepest on first: cheapest to test, fastest to get real signal, and doesn't require a partnership negotiation before starting.

### 6.1 Who, specifically

Not "influencers" as a blob — five distinct tiers, each with a different recruitment motion and different economics:

- **Tier 1 — Established personal-finance creators** (YouTube/podcast, Ramsey-adjacent, FIRE community). Largest reach, most trust, but the most competitive/expensive to land — many run paid sponsorship deals rather than pure commission, so this tier may need a guaranteed flat fee up front, not just affiliate commission.
- **Tier 2 — Parenting creators** (Instagram/TikTok/blogs aimed at new parents). Direct persona match — [[WILLS_REQUIREMENTS.md]] §2's primary persona *is* a parent of minor children, so "new parents need a will" is a message this audience already expects to hear, not a hard sell.
- **Tier 3 — Comparison/aggregator content** ("best online will service 2026" roundup articles, SEO-driven personal-finance sites in the Policygenius/NerdWallet mold). These already rank for bottom-of-funnel, high-intent searches — someone reading a "best will maker" article has already decided to buy *something*, they're just picking who from. Getting listed here is plausibly higher-leverage per hour of outreach than individual creator deals.
- **Tier 4 — Niche communities with a sharper trigger**: military family pages (pre-deployment is a hard, specific will-need trigger), women's financial-independence communities, LGBTQ+ family-planning communities (who often have a genuinely distinct, higher-stakes need — securing a non-biological parent's rights — that generic "get a will" messaging undersells).
- **Tier 5 — Finance newsletters** (Morning Brew-style and smaller/local). Lower reach than Tier 1 creators individually, but often cheaper and easier to test in volume.

### 6.2 Commission structure

- Given the actual price points ($49–99 Wills, $99–299 for couples, $149–299 Trusts), a **flat fee per sale** is probably more legible to affiliates than a percentage — 25–30% of a $49 sale is ~$12–15, which reads as unimpressive next to a flat "$15 per Wills sale, $40 per Trusts sale" framing, even though the math is similar. Competitors in this space (Trust & Will and similar) reportedly run percentage-based programs in roughly that range — worth treating as directional context, not a verified number, since I don't have confirmed current figures.
- **Volume tiers** are worth considering on top of a base rate — a creator who drives real volume gets bumped to a higher rate, which gives Tier 1 creators (§6.1) a reason to prioritize this over a flat-fee-only competitor offer.
- **Cookie/attribution window matters more here than in typical affiliate marketing** — a will/trust purchase is not an impulse buy; someone might watch a video, sit on it for weeks (maybe waiting to discuss with a spouse), then come back. A short 7-day cookie would undercount real affiliate-driven sales. 30–45 days is a more honest window given the actual consideration cycle.

### 6.3 Infrastructure — build vs. buy

- This is the **first concrete blocker**, not a later detail: nothing in the current schema tracks a referral source at all (`orders`/`plans` have no referral-code column, no attribution mechanism). No affiliate program is real until this exists.
- Given Stripe is already the payment rail (see `app/src/lib/stripe.ts`, `api/stripe/checkout`), the fastest path is almost certainly a **Stripe-native affiliate tool** (Rewardful, FirstPromoter, or similar) rather than building attribution/cookie-tracking/payout logic in-house — these plug into Checkout Sessions and automatically attribute + calculate commissions off successful charges, which is exactly the event this app's webhook already listens for (`api/stripe/webhook`).
- Building in-house would mean: a `referral_code` param captured at signup, a cookie or query-param carrying it through the wizard to checkout, a new `affiliates`/`referrals` table, and manual or semi-automated payout tracking — all solvable, but redundant with what an off-the-shelf tool already does well for a one-time-purchase product like this.

### 6.4 Compliance considerations specific to affiliates

- **FTC disclosure**: every affiliate must disclose the commission relationship ("I earn a commission if you sign up"). Standard affiliate-marketing requirement, but worth taking seriously given this is a legal-adjacent, more heavily scrutinized product category.
- **No overstating what the product does**: affiliates need clear brand guidelines so a creator doesn't imply "this covers you in any situation" or otherwise blur the self-help/no-legal-advice line — directly connects to the UPL and disclaimer requirements already called out in [[WILLS_REQUIREMENTS.md]] §1/§3. An affiliate program is a new surface where that message could get diluted by someone else's marketing copy, so the guidelines need to be explicit, not assumed.

### 6.5 Creative assets to provide affiliates

- Honest, personal-story-driven talking points over hard-sell copy — for a legal product, "here's why I finally made a will" performs better with a skeptical audience than "buy now" framing.
- A comparison one-pager: KinTrusts vs. doing nothing vs. a full attorney engagement, so affiliates can position accurately instead of guessing.
- Trackable discount codes tied to each affiliate (gives the affiliate's audience an incentive *and* gives clean attribution as a fallback alongside link-based tracking).
- Short video briefs for creators who make video/UGC-style content, since that's a different production process than a blog post or newsletter mention.

### 6.6 Recruitment approach

- **Start manual, not self-serve**: hand-pick ~10–20 creators in the parenting (Tier 2) and personal-finance (Tier 1/3) niches for direct outreach first, to control brand fit and iterate on messaging before opening the door wide.
- Once messaging is validated, add a self-serve `/affiliates` signup page to scale beyond the hand-picked group.
- Prioritize getting listed in existing "best online will service" comparison content (Tier 3) alongside direct creator outreach — likely higher return per hour of effort than one-off influencer deals, since that content already captures bottom-of-funnel intent.

### 6.7 Metrics and risks

- Track affiliate-driven CAC against paid-acquisition CAC — affiliate spend is performance-based (no cost unless a sale happens), so it should structurally beat paid ads on efficiency if it's working.
- Track conversion rate *by content format* (video vs. blog vs. newsletter) — useful signal for a fairly high-consideration purchase like this, where the format that builds trust matters as much as reach.
- **Coupon/deal-site risk**: broad listing on generic coupon-aggregator sites can train an audience to always wait for a discount, eroding full-price sales over time — worth being selective rather than blanket-listing everywhere.
- **Brand-safety risk**: a legal-adjacent product promoted by a low-quality or clickbait-y creator can cost more in trust than the sales are worth — even a self-serve program probably needs a light manual approval step, not fully automatic sign-up-and-go.

- Complements, doesn't replace, the direct SEO/content marketing this product already has a foundation for (`/learn` pages: what-is-a-will, wills-vs-trusts, etc.) — worth treating affiliate content and owned content as the same top-of-funnel motion rather than separate efforts.

## 7. Partnership mechanics — open questions regardless of channel

- Referral commission structure: flat fee per sale vs. percentage of the $49–499 price points, and whether couple-pricing orders (see [[WILLS_REQUIREMENTS.md]] §13) get a different commission.
- Attribution/tracking: needs a referral-code or partner-link system before any of this is operationally real — nothing in the current schema (`orders`, `plans`) tracks a referral source today.
- Volume pricing for enterprise/white-label: per-seat vs. flat-fee vs. revenue share, and whether a large employer license implies unlimited use by employees or a capped number of documents.
- Co-branding/legal review: any partner-facing surface (referral landing page, embedded widget, white-label instance) needs the same "not legal advice" disclaimer treatment as the core product — this shouldn't get diluted or buried in a partner's branding.

## 8. Rough prioritization (first pass, not decided)

Reasoning: prioritize channels that (a) don't require building new product surface area before testing, and (b) have a short path to a real conversation, over channels that are higher-ceiling but slower/riskier to start.

1. **Affiliate/content creators** (§6) — cheapest and fastest to test; validates messaging and referral-tracking infrastructure before investing in heavier partnerships.
2. **Financial advisors / advisor networks** (§2) — high natural fit, but needs the advisor-network angle (not one-by-one) to matter at scale.
3. **Employer benefits platforms** (§3) — biggest ceiling, but the slowest to land (platform integrations, procurement cycles) — worth starting relationship-building early even though revenue is further out.
4. **White-label/API** (§5) — hold until the core product and at least one of the above channels are proven; licensing the engine to a partner raises the stakes on legal-content accuracy (see the [[GO_TO_MARKET.md]] §5 UPL note) and isn't worth taking on before the Legal Rules ruleset (`/admin/legal-rules`) has real attorney-approved coverage across states, not just draft research.

## 9. Channel Partner Program — bulk-purchase resellers (`partner.kintrusts.com`)

A distinct channel from §2–§6: instead of a partner referring individual customers for a commission, a **channel partner buys bundles in bulk at a discount, then resells or gifts them to their own customers.** Two decisions are locked in (see decision log below); everything else here is a first-pass design.

**Decision log:**
- [DECIDED] **Upfront-discount model, not a rebate**: a partner pays a discounted price *at the time they buy bulk credits* (Bronze 10%, Silver 20%, Gold 30% off retail). There is no separate commission payout after each resale — the discount *is* the partner's entire margin if they resell at full retail (and their business if they resell above/below retail, or give it away for free as a client perk). One transaction, cash upfront, zero ongoing payout/rebate bookkeeping.
- [DECIDED] **Non-exclusive territories**: any number of partners, of any tier, can operate in the same state or city. Tier is purely about volume/discount, not geographic rights. Simpler to manage and faster to grow partner count than exclusive territories, at the cost of partners not having protected local exclusivity.
- [DECIDED] **Payment by Zelle/ACH, not Stripe** — the partner wires/Zelles money directly to KinTrusts' bank account for a bulk credit purchase. No card processing, no Stripe Connect, no payout logic to build. Trade-off: since neither Zelle nor ACH give this app an API hook to confirm payment automatically, **confirming a bulk purchase is a manual admin action** (see 9.3) — genuinely less engineering than a second Stripe checkout flow, at the cost of an ongoing manual reconciliation step every time a partner buys.
- [DECIDED] **Annual re-qualification tiers** (airline-status model, not lifetime-cumulative): a partner's tier is based on units purchased **within the year**, and must be re-earned every year — falling short of a tier's threshold in a given year demotes the partner to whichever tier their actual volume that year supports, it isn't kept permanently once reached. Three tiers, no gaps between them, Gold uncapped:
  | Tier | Discount | Annual threshold |
  |---|---|---|
  | Bronze | 10% off | 1–25 units/year |
  | Silver | 20% off | 26–50 units/year |
  | Gold | 30% off | 51+ units/year |
  These thresholds came down substantially from an initial 100/200/300 draft, specifically to lower the barrier for a partner to *start* buying at all — worth treating as a first guess to revisit once there's real partner purchase data, not a permanent number (tiers are just a config value, cheap to adjust later). A fourth tier, Platinum (40% off, 101+ units/year), was cut before any partner ever reached it — once referred customers also started getting their own 10% off (§6/referral links), margin at 40% off wholesale plus a director's override commission on top got too thin to justify keeping it.
- [DECIDED] **"The year" = calendar year**, resetting every January 1st.
- [DECIDED] **Tier mechanic — set annually on Jan 1st from the prior year's volume, held all year, can only rise mid-year, never fall mid-year** (the airline-elite-status pattern):
  - On **Jan 1**, a partner's tier for the new year locks in based on **total units purchased in the year that just ended** — e.g. bought 60 units in 2026 → 2027 opens at Gold (30% off), guaranteed for the whole year regardless of how 2027 actually goes.
  - **Mid-year upgrades happen immediately**: if a partner's *current-year* purchases cross into a higher tier's range, the better price applies right away, to that purchase and everything after — no waiting for the next Jan 1.
  - **Mid-year downgrades never happen** — a partner's locked-in tier is a floor for the year, not just a starting point. A partner who opened the year at Gold keeps Gold pricing all year even if they buy nothing further; the only point a downgrade can happen is the *next* Jan 1, based on what they actually bought during the year that's ending.
  - A **brand-new partner** has no prior year to base a Jan 1 tier on, so they simply start at Bronze and can upgrade mid-year the normal way as they buy.
- [OPEN] Since reselling price is entirely the partner's own decision (see upfront-discount model above), do we want to *suggest* an MSRP to keep pricing consistent across partners, or leave it fully open? Fully open is simpler; a suggested MSRP protects against a partner underpricing in a way that looks bad next to our own direct-to-consumer pricing.

### 9.1 Architecture — final recommendation

- [DECIDED] **One Supabase project**, not two. Redeeming a credit is inherently a cross-system operation (verify the credit → mark it redeemed → mark the order paid → finalize the documents) that has to happen as a single atomic transaction to be reliable. Splitting partner data and main-app data into separate databases would turn that into a distributed-transaction problem (partial-failure risk: a credit marked redeemed with no documents ever finalized — the same bug class as the Stripe webhook signature-mismatch bug from earlier this session, but built into the architecture instead of a one-off fixable bug). Vercel already isolates *routes* at runtime regardless of this decision (a crash in one page doesn't take down another) — the database is the piece that actually needs to stay singular.
- [DECIDED] **Partner portal as a monorepo, separate Vercel deployment** — not routes bolted onto the main app, and not a fully independent/unrelated codebase either. Two deployable Next.js apps in the same repo, sharing a common package for the Supabase client/types/document logic, each with their own Vercel project. Gets the actual thing being sought (a broken partner-portal deploy can't block or risk shipping a fix to kintrusts.com) without duplicating logic that has to be kept in sync by hand every time the document engine or schema changes.
- [DECIDED] **Two email-sending subdomains via Resend's multi-domain support**: `mail.kintrusts.com` for direct customers, `mail.partner.kintrusts.com` for partner-sent invites — isolates deliverability/reputation risk between the two streams and gives a clean direct-vs-partner attribution signal, independent of the app-split decision above.
- [DECIDED] **Partner signup is its own form, on `partner.kintrusts.com`, not a variant of the main site's `/sign-up`.** Reasons: (1) it captures different data (business name/contact/phone up front, fuller company profile filled in after signup, vs. just email+password for a customer); (2) it must **not** trigger the customer-signup flow's auto-created personal `household` (`0007_auto_household_on_signup.sql`) — a partner signup instead creates/links a `channel_partners` row and a `channel_partner_members` row (owner); (3) it lands the new user on their (initially empty) credit dashboard with a profile-completion prompt, not the consumer wizard. Authentication itself still runs through the same shared Supabase project's `auth.users` either way — it's the same login system underneath, just a different form/flow feeding into it, and nothing stops the same person from also having a separate personal customer account with the same email.
- [DECIDED] **Partner accounts are auto-approved at signup — no manual vetting gate.** Zero friction, and genuinely low-risk: signing up doesn't grant anything (no credits, no purchasing power) — the only point real risk exists is issuing credits, which is already gated by manual payment confirmation regardless. A partner can self-serve fill in their profile/company details and request a bulk purchase immediately; credits simply don't appear until an admin confirms the Zelle/ACH payment landed.

### 9.2 Data model sketch

New tables (additive, no changes to existing `plans`/`orders`/`documents` schema):

- **`channel_partners`** — id, business_name, current_tier (bronze/silver/gold, cached — see below), primary state/city (informational only, given non-exclusive territories), contact info, status (pending/active/suspended).
- **`channel_partner_tier_history`** — one row per tier change: partner, year, units purchased that year, resulting tier, changed_at. Since tier is now an *annual, re-evaluated* status (not a one-time lifetime threshold), this both drives `channel_partners.current_tier` (recomputed from `partner_credit_purchases` — see below — rather than hand-maintained) and gives a paper trail for the "why was I downgraded" conversation a partner will eventually have.
- **`channel_partner_members`** — links `auth.users` to a `channel_partners` row (owner/member role) — this is what lets a partner's staff actually log in and see their dashboard.
- **`partner_credit_purchases`** — one row per bulk-buy request: partner, bundle_type, quantity, discounted unit price (determined by the partner's tier *at the time of this purchase*, not retroactively repriced later), total owed, a **unique payment reference code** (see 9.3 — this is how a manual Zelle/ACH transfer gets matched back to this specific request), status (`awaiting_payment` / `paid` / `cancelled`), confirmed_by (which admin marked it paid), confirmed_at. Year-to-date units purchased (for tier calculation) is just a sum over this table's `paid` rows for the current year — no separate counter to keep in sync.
- **`partner_credits`** — one row *per individual unit* purchased: a unique redemption code, bundle_type, status (`available` / `invited` / `redeemed` / `expired`), the exact email it was invited to (redemption is locked to that email — see decision log), and — once redeemed — which user and which plan redeemed it.

### 9.3 The three flows this actually needs

1. **Bulk purchase request + manual payment confirmation (partner → KinTrusts)**: partner dashboard has a "buy credits" flow — pick bundle type + quantity, see the tier-discounted total. On submit, this creates a `partner_credit_purchases` row (`awaiting_payment`) and shows the partner **payment instructions**: KinTrusts' Zelle handle / ACH account+routing, the exact amount, and a unique reference code they must include in the memo. The partner sends the transfer *outside the app* (no API integration exists for Zelle; ACH could technically be automated later via Plaid/Modern Treasury, but that's exactly the complexity "no Stripe" is avoiding for now). An admin checks the actual bank account, matches the incoming transfer to the reference code, and clicks "Confirm Payment Received" in the new Channel Partners admin tab — *that* action is what generates the `partner_credits` rows and credits the partner's balance. Nothing is automatic here by design; the reference code exists specifically to make manual matching fast and unambiguous instead of guessing from amount+timing alone.
2. **Distribution via email invite (partner → their customer)**: rather than partners handling raw codes/links themselves, the partner dashboard lets them enter one or more customer email addresses against their available balance. For each email, one `partner_credits` row moves from `available` → `invited` (tied to that email), and the system sends an invite email — reusing the existing Resend integration (`app/src/lib/resend.ts`) — along the lines of "[Partner Business Name] has gifted you a free Will via KinTrusts." This also naturally answers "does the partner see who redeemed it" — yes, because the partner is the one who sent it to that address in the first place, and their dashboard can show invited/redeemed status per email.
3. **Redemption (end customer → uses the invite instead of paying)**: the customer clicks their invite link, signs up/logs in, and reaches the normal "Unlock final documents" step — but instead of paying, their invited credit auto-applies (or they can enter a code manually as a fallback). This needs a new branch in `api/stripe/checkout`: if a valid, unredeemed credit exists for that user/plan's bundle type, skip Stripe entirely, mark the credit `redeemed`, mark the order paid via that credit ($0 charged), and call the same `finalizePlan` logic the Stripe webhook already uses (`api/stripe/webhook/route.ts`) — so an invited customer gets the exact same finalized, watermark-free documents as someone who paid directly.

### 9.4 New UI surfaces

- **Customer-facing** (existing consumer app): the invite-link landing experience, plus a "Have a partner code?" fallback option alongside the normal "Unlock final documents — $X" button, for anyone who got a code outside the email-invite flow.
- **Partner-facing** (`partner.kintrusts.com`): login, credit balance by bundle type, a "buy credits" request flow (shows payment instructions + reference code, then a pending state until an admin confirms), an "invite customers" composer (enter emails, send), and a list of sent invites with status (invited/redeemed).
- **Internal admin-facing**: a new "Channel Partners" tab in the *existing* `/admin` — **[BUILT]** `/admin/channel-partners` (list + filters) and `/admin/channel-partners/[id]` (detail: add a partner, record a purchase request, **confirm bulk-purchase payments received** — the one genuinely manual, recurring task this design requires — invite a customer by email, suspend/reactivate, view purchase/invite/tier history). Since partner.kintrusts.com itself doesn't exist yet, this admin tab is currently *also* standing in for the partner-portal actions (recording a partner, requesting a purchase, sending an invite) — an admin does today by hand what a partner will eventually do self-serve.

### 9.5 How a partner actually monetizes the credits they bought

The discount alone doesn't answer "why buy 100+ units upfront" — a partner needs an actual way to turn credits into their own revenue or business value, or the bulk purchase is just cash sitting idle. Different partner types (§2–§4) naturally gravitate toward different models here — this isn't one-size-fits-all:

1. **Straight resale at a markup** — the most literal reading of "reselling": buy at the tier discount, sell to their own customers at (near) full retail, keep the spread as pure profit. Works for a partner acting as a genuine local sales channel with their own distribution (e.g., a financial-wellness consultant with their own client base KinTrusts doesn't otherwise reach). This is the model most partners will assume by default, but it's actually the *weakest* incentive for most of the partner types in §2–§4 — none of them are in the business of reselling documents, so asking them to run their own checkout/pricing/collection on top of ours is friction most won't want.
2. **Bake it into an existing service fee (this is almost certainly the dominant model for most §2–§4 partners)** — instead of itemizing and charging for it, the partner folds the (already-discounted) cost into pricing they already charge for something else, and uses it as a differentiator/retention tool rather than a line-item sale:
   - A **financial advisor/RIA** includes "your Will & Trust" as part of an existing advisory retainer — not a separate sale, but a reason a client stays with that advisor instead of a competitor who doesn't offer it. The advisor's ROI is retention and deepening the relationship, not margin on the document itself.
   - A **credit union/bank** bundles it into a premium account tier's existing monthly fee, the same way many already bundle identity-theft protection or travel perks.
   - This is exactly the **employer-benefits case from §3** — the employer isn't "reselling," they're covering the cost as a line item in their existing benefits budget, and the value to them is retention/recruiting, not margin.
3. **Free gift as a customer-acquisition or loyalty expense** — this is what you originally described as "gift to their customers," and it's a strong fit for several §2 partner types: a bank offering "open a new account, get a free Will," an insurance agent including estate planning as a policy signing bonus, a mortgage lender/title company gifting it as a closing perk (§2's "closing = trigger moment" point). The partner isn't trying to make money on the credit at all — they're using an already-discounted item as cheaper, higher-value marketing spend than a generic promotional item, because what's being given away (an actual estate plan) has real ongoing value to the recipient.
4. **Membership/association dues bundling** — AARP-style membership orgs, professional/alumni associations: fold it into what members already get for their annual dues, the same category as discounted insurance or travel benefits many associations already broker. Ties to §4's elder-law/senior-org and life-event partner ideas.
5. **Tiering their own offering** — a partner with good/better/best pricing of their own (e.g., a benefits broker's Basic/Plus/Premium employer packages) uses "includes a KinTrusts Wills bundle" as the differentiator between their own tiers, driving upsell within their business rather than a standalone resale.
6. **Seasonal/campaign promotions** — a CPA firm's tax-season "file your taxes, secure your family's future" bundle, or a credit union's "Estate Planning Month" push — using credits as a limited-time hook to drive a specific campaign's engagement rather than an everyday product line.

**Rough mapping to who buys which tier**: a Gold or Platinum partner (51+, and especially 101+ units/year) is far more likely running model 2, 3, or 4 (employer benefits, membership dues, bank/insurance gifting — anyone with dozens to hundreds of customers/members/employees they touch every year) than model 1 (pure resale), since hitting that volume through one-off resale to individually-acquired customers is a much harder sell. Bronze/Silver partners (now a much lower, easier-to-reach bar — 1–50/year) are more plausibly running model 1 or a smaller-scale version of 3 (a single advisor or small firm gifting/reselling to their own, smaller client list) — and are also just as likely to be a Gold/Platinum-shaped partner (a bank, an employer) who simply hasn't ramped up volume yet, not only small independent operators.

**What this means for the product**: it's worth being upfront with prospective partners about model 2/3 (bake in / gift) as the *primary* pitch, not model 1 (resale) — "use this to make your existing offer better" is a stronger, easier yes than "become a reseller of legal documents," especially for partner types (advisors, banks, employers) who have no interest in running their own second business line.

### 9.6 Still open

- [DECIDED] **Redemption email lock**: a credit is only redeemable by an account matching the exact email it was invited to. Partners invite based on their remaining credit balance (inviting an email reserves one credit, moving it `available` → `invited`).
- [DECIDED] Tier mechanic and calendar-year reset — see decision log above.
- [DECIDED] Architecture (one Supabase project, monorepo + separate deployment, separate signup form, auto-approve) — see §9.1.
- **Code expiration** — do unredeemed/un-invited credits expire, and if so when (e.g. 12 months from purchase)?
- **Payment reconciliation risk** — since confirmation is manual, what happens if a partner claims they sent payment but the admin can't find/match it (wrong reference code, wrong amount, sent from an unexpected account)? Worth a documented fallback process, not just "hope it always matches cleanly."
- **Marketing materials for partners** — same category of need as affiliate creative assets (§6.5): one-pagers, suggested resale pricing, co-brandable landing pages.
