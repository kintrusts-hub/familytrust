# Infra Setup

How this project's GitHub / Vercel / Supabase pieces are wired together, and what's left to click through manually (OAuth grants can't be completed by an agent).

## GitHub — done
- Private repo: https://github.com/GTG777/familytrust
- Single repo at the project root (docs, `prototype/`, `supabase/`, `app/`) — not split per package. `app/` no longer has its own nested `.git`.
- `main` is pushed and tracked — regular `git push` / VS Code's Source Control panel works with no further setup.

## Vercel — manual step required
Vercel's "deploy automatically on push" behavior comes from its native GitHub App integration, which requires an OAuth grant only you can complete:
1. https://vercel.com/new → **Import Git Repository** → select `GTG777/familytrust`.
2. **Root Directory**: set to `app` (this is a monorepo; Vercel builds only the Next.js app).
3. Framework preset should auto-detect as Next.js.
4. Add the environment variables from `app/.env.example` (see below for where each value comes from) under Project Settings → Environment Variables.
5. Deploy. From then on, every push to `main` deploys to production, and every PR gets a preview deployment automatically.

## Supabase — project + migrations done, GitHub integration still manual
- Project: `familytrust` (ref `dgkqlqlrgsdpgqhsiiys`, region `us-east-1`, `https://dgkqlqlrgsdpgqhsiiys.supabase.co`), created via the Supabase MCP server at $10/month per your org's plan.
- Both migrations in `supabase/migrations/` are applied and live (verified via MCP `apply_migration`, not the CLI).
- `app/.env.local` already has the project URL and anon/publishable key filled in (gitignored, not committed), plus the service role key and Resend SMTP wiring (see below). Still missing: `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`. `RENDER_SERVICE_URL`/`RENDER_SERVICE_API_KEY` and `ANTHROPIC_API_KEY` are no longer needed — see the Render Service section below and TECHNICAL_SPEC.md §0.
- For **automatic migration deploys on push** going forward (so a new file in `supabase/migrations/` auto-applies when merged to `main`, mirroring what Vercel does): Project Settings → Integrations → GitHub, connect `GTG777/familytrust`, point it at `supabase/migrations/` and the `main` branch. This requires your GitHub OAuth grant, so it's a manual step — not done yet.
- Alternative to the dashboard integration: install the Supabase CLI locally (`npm i -g supabase`), `supabase login`, `supabase link --project-ref dgkqlqlrgsdpgqhsiiys`, then `supabase db push` whenever you add a new migration file. Useful for local dev (`supabase start`) regardless of which auto-deploy method you pick.

## Environment variables (`app/.env.example` → real values)
| Variable | Status |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | ✅ in `app/.env.local` |
| `NEXT_PUBLIC_SITE_URL` | ✅ set to `https://kintrusts.com` |
| `RENDER_SERVICE_URL`, `RENDER_SERVICE_API_KEY` | **Not used** — PDF generation is now done in-process with pdfkit (`app/src/lib/templates/lastWillPdf.ts`), no separate service or env vars needed. See the Render Service section below for why, and how to re-enable it. |
| `ANTHROPIC_API_KEY` | **Not used** — field "why do we ask this?" tooltips are static text (`app/src/lib/helper-text-content.ts`) instead of live Claude calls, since the prompt never varied per user. See TECHNICAL_SPEC.md §0. |
| `RESEND_API_KEY`, `RESEND_FROM_ADDRESS` | ✅ sending domain `mail.kintrusts.com` verified in Resend; `RESEND_FROM_ADDRESS` set to `noreply@mail.kintrusts.com` in `app/.env.local`. `RESEND_API_KEY` itself still needs adding (it currently only lives in Supabase's SMTP settings, not in the app's own env). |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | ✅ `STRIPE_SECRET_KEY` (test mode) in `app/.env.local`. Webhook endpoint `we_1TrBCiGZOTQ7cP3ESL1gJTzf` created via the Stripe API, pointed at `https://kintrusts.com/api/stripe/webhook`, subscribed to `checkout.session.completed`. **Still needed: add both values to Vercel's Production env vars** — the webhook's real signing secret (not a local `stripe listen` secret) is required there for payments to finalize orders. Still test mode; switch to live keys + a live-mode webhook endpoint before accepting real payments. |

Remember to also add these to Vercel's Project Settings → Environment Variables — `.env.local` only affects your local machine.

## Render Service (WeasyPrint) — deferred, not currently used
`render-service/` replaced DocRaptor with a self-hosted WeasyPrint container (verified working — see `render-service/README.md` for what was actually tested, including the caveats), producing tagged/accessible (PDF/UA-1) PDFs. It needed its own hosted container (Cloud Run / Fly.io / Railway), which was ruled out as of 2026-07-05 to avoid adding a deployment target beyond Vercel+Supabase (see `TECHNICAL_SPEC.md` §2). The app now generates PDFs in-process with pdfkit instead — no accessibility tagging, no separate host.

`render-service/` is left in the repo, unused, as the path back to accessible output. To re-enable it: point `app/src/app/wizard/household/actions.ts`'s `generateDraft()` at `renderPdf()`/`buildLastWillHtml()` (both still in `app/src/lib/`) instead of `buildLastWillPdf()`, then pick a host, deploy the Dockerfile, set `RENDER_SERVICE_API_KEY` on it, and set `RENDER_SERVICE_URL` in Vercel.

## Auth model: password-based, with email-link invites/recovery
Self-serve `/sign-up` and `/sign-in` use email + password (`src/lib/auth-actions.ts`) — there is no magic-link self-serve sign-in anymore (that was the original build; it was deliberately replaced). A brand-new self-serve signup automatically gets its own household with `household_members.role = 'primary'` (see `supabase/migrations/0007_auto_household_on_signup.sql`).

Three flows still send email links, and **all three require a Supabase email-template change** before they'll work, because none of them can use the PKCE flow (there's no `/auth/callback` route anymore — it was removed since nothing generates that link format now). Instead, all three land on `/auth/confirm`, which verifies a `token_hash` + `type` pair.

**`/auth/confirm` verifies on click, not on load.** It's a page with a "Confirm & continue" button (`page.tsx` + `actions.ts`), not a GET route handler. This is deliberate: Supabase one-time tokens are single-use, and email link scanners (Gmail especially) pre-fetch the URL to scan it, which would consume the token before the real user clicks — leaving them on a dead `/sign-in?error=auth`. Scanners don't submit the form, so the token survives until the human clicks. The email-template URLs below are unchanged; only the server behavior at that path changed. Applies to both apps (`app/` and `partner-app/`).

| Supabase template (Authentication → Email Templates) | Change the link to | Used by |
|---|---|---|
| **Invite user** | `{{ .RedirectTo }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/set-password` | `inviteHouseholdMember` / `inviteStaffMember` (`src/lib/invite-actions.ts`) — invited household members and staff both set a password after accepting, becoming normal password-based accounts. Which page they land on after that (`/dashboard` vs `/admin`) is decided by `profiles.role`, not by the link itself. |
| **Reset Password** | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/set-password` | `requestPasswordReset` (`src/app/reset-password/actions.ts`) |
| **Confirm signup** | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/dashboard` | `signUpWithPassword` — only matters if "Confirm email" (below) is enabled |

**Invite user uses `{{ .RedirectTo }}`, not `{{ .SiteURL }}`** — the only one of the three, because it's the only invite type sent from *two* apps sharing this one Supabase project. `{{ .RedirectTo }}` falls back to `{{ .SiteURL }}` when a caller doesn't pass a `redirectTo` option, so `inviteHouseholdMember`/`inviteStaffMember`/`inviteAttorney` (none of which pass it) are unaffected. `inviteDirector` (`app/src/app/admin/directors/actions.ts`) and `inviteTeamPartner` (`partner-app/src/app/dashboard/actions.ts`) both pass `redirectTo: "https://partner.kintrusts.com"`, so a director/team-partner invite lands on the partner portal's own `/auth/confirm` + `/set-password` instead of this app's. Also requires `https://partner.kintrusts.com/**` added to Authentication → URL Configuration → Redirect URLs — Supabase silently ignores an unlisted `redirectTo` and falls back to Site URL otherwise.

**Also check**: Authentication → Sign In / Providers → Email → "Confirm email" toggle. If enabled, a new signup must click the Confirm-signup link before they can sign in (handled — `signUpWithPassword` shows a "check your email" message when no session comes back). If disabled, new signups are logged in immediately and that template is never used.

**Password reset confirmed working end-to-end** (custom domain → Resend SMTP → Supabase → branded email → token_hash confirm → password set → role-based redirect). **Invite and fresh-signup flows still untested** — try inviting a second email address and a fresh `/sign-up` to confirm those two templates work the same way.

**Your own account** (created before this change, via the old magic-link flow) **has no password set**. Use the "Forgot password?" link on `/sign-in` to set one — that's the same recovery flow anyone else would use, it works regardless of whether a password existed before.

