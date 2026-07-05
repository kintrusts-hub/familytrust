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
- `app/.env.local` already has the project URL and anon/publishable key filled in (gitignored, not committed). Still missing: `SUPABASE_SERVICE_ROLE_KEY` (deliberately not retrievable via MCP — bypasses RLS — grab it from Project Settings → API → service_role secret) and the DocRaptor/Anthropic/Resend/Stripe keys.
- For **automatic migration deploys on push** going forward (so a new file in `supabase/migrations/` auto-applies when merged to `main`, mirroring what Vercel does): Project Settings → Integrations → GitHub, connect `GTG777/familytrust`, point it at `supabase/migrations/` and the `main` branch. This requires your GitHub OAuth grant, so it's a manual step — not done yet.
- Alternative to the dashboard integration: install the Supabase CLI locally (`npm i -g supabase`), `supabase login`, `supabase link --project-ref dgkqlqlrgsdpgqhsiiys`, then `supabase db push` whenever you add a new migration file. Useful for local dev (`supabase start`) regardless of which auto-deploy method you pick.

## Environment variables (`app/.env.example` → real values)
| Variable | Status |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ already in `app/.env.local` |
| `SUPABASE_SERVICE_ROLE_KEY` | Get from Supabase dashboard → familytrust → Project Settings → API |
| `NEXT_PUBLIC_SITE_URL` | ✅ set to `http://localhost:3000` for local dev; update to your Vercel URL for production env vars |
| `DOCRAPTOR_API_KEY` | Free test key from https://docraptor.com/ |
| `ANTHROPIC_API_KEY` | Anthropic Console |
| `RESEND_API_KEY` | Resend dashboard |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe dashboard (test mode keys to start; `stripe listen` gives a webhook secret for local dev) |

Remember to also add these to Vercel's Project Settings → Environment Variables — `.env.local` only affects your local machine.

## Auth model: password-based, with email-link invites/recovery
Self-serve `/sign-up` and `/sign-in` use email + password (`src/lib/auth-actions.ts`) — there is no magic-link self-serve sign-in anymore (that was the original build; it was deliberately replaced). A brand-new self-serve signup automatically gets its own household with `household_members.role = 'primary'` (see `supabase/migrations/0007_auto_household_on_signup.sql`).

Three flows still send email links, and **all three require a Supabase email-template change** before they'll work, because none of them can use the PKCE flow (there's no `/auth/callback` route anymore — it was removed since nothing generates that link format now). Instead, all three land on `/auth/confirm`, which verifies a `token_hash` + `type` pair:

| Supabase template (Authentication → Email Templates) | Change the link to | Used by |
|---|---|---|
| **Invite user** | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/set-password` | `inviteHouseholdMember` / `inviteStaffMember` (`src/lib/invite-actions.ts`) — invited household members and staff both set a password after accepting, becoming normal password-based accounts. Which page they land on after that (`/dashboard` vs `/admin`) is decided by `profiles.role`, not by the link itself. |
| **Reset Password** | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/set-password` | `requestPasswordReset` (`src/app/reset-password/actions.ts`) |
| **Confirm signup** | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/dashboard` | `signUpWithPassword` — only matters if "Confirm email" (below) is enabled |

**Also check**: Authentication → Sign In / Providers → Email → "Confirm email" toggle. If enabled, a new signup must click the Confirm-signup link before they can sign in (handled — `signUpWithPassword` shows a "check your email" message when no session comes back). If disabled, new signups are logged in immediately and that template is never used.

**None of this has been tested end-to-end yet** — the template changes above are required, not optional, before invites, password reset, or (if enabled) signup confirmation will work. Test each by: inviting a second email address, using "Forgot password" on an existing account, and a fresh signup, respectively.

**Your own account** (created before this change, via the old magic-link flow) **has no password set**. Use the "Forgot password?" link on `/sign-in` to set one — that's the same recovery flow anyone else would use, it works regardless of whether a password existed before.

