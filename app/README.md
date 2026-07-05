# FamilyTrust — App

Next.js implementation of the Wills v1 product described in [`../WILLS_REQUIREMENTS.md`](../WILLS_REQUIREMENTS.md), built against the stack and schema in [`../TECHNICAL_SPEC.md`](../TECHNICAL_SPEC.md) §0–§1.

**Scope of this first pass** — a vertical slice proving the stack wires together end-to-end, not the full 5-document, 50-state product:

- Auth: Supabase magic-link sign-in (`/sign-in`), session refresh via `src/proxy.ts` (Next.js 16 renamed Middleware to Proxy — see `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`).
- One wizard step (`/wizard/household`) capturing the testator's name/address into `intake_responses`. Executor, guardian, beneficiary, and the other 4 bundle documents are **not built yet** — the generation pipeline falls back to placeholder text for those fields, same as `../prototype/`.
- Document generation reuses `../prototype/`'s pipeline (DocRaptor → tagged PDF, page numbering, watermark, footer document ID) but against real Supabase data and Storage instead of a static sample file.
- Claude-powered "why do we ask this?" helper text (`/api/helper-text`), scoped to a fixed, pre-approved set of questions per `TECHNICAL_SPEC.md` §0 — not a general chat feature.
- Stripe Checkout stub (`/api/stripe/checkout`, `/api/stripe/webhook`) implementing the freemium unlock shape from `WILLS_REQUIREMENTS.md` §13. The webhook marks the order paid and the plan `finalized`, but **does not yet regenerate a watermark-free final PDF** — that depends on the full questionnaire existing first.
- Resend helper functions (`src/lib/resend.ts`) for the annual review reminder and order receipt — **not wired to a scheduler yet** (needs a Vercel Cron job or Supabase scheduled function).

All template/legal text is placeholder content, flagged `[SAMPLE]`, exactly like the prototype — real content sourcing is still gated on the counsel/vendor process in `WILLS_REQUIREMENTS.md` §3.

## Setup

1. Create a Supabase project, then run the migrations in [`../supabase/migrations/`](../supabase/migrations/) against it (via the Supabase CLI: `supabase link` then `supabase db push`, or paste them into the SQL editor in order).
2. `cp .env.example .env.local` and fill in:
   - Supabase URL/anon key/service-role key (Project Settings → API)
   - A DocRaptor test API key (same as `../prototype/README.md`)
   - An Anthropic API key
   - A Resend API key
   - Stripe secret key + webhook signing secret (from `stripe listen` locally, or the Stripe dashboard)
3. `npm install`
4. `npm run dev`

## What's genuinely unverified

- The DocRaptor `tag`/`prince_options.pdf_profile` parameters (`src/lib/docraptor.ts`) haven't been confirmed against a live DocRaptor account from this codebase — same caveat as the prototype.
- No Supabase project has actually been provisioned or migrated against yet; `npm run build` was validated with placeholder env vars, not a live database.
- Row Level Security policies (`../supabase/migrations/0001_init.sql`, `0002_storage.sql`) haven't been exercised against real requests — worth testing with two separate accounts before trusting the household-visibility boundary.
