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

## Invite emails — manual template change required
Household-member and staff invites (`src/lib/invite-actions.ts`) use Supabase's `inviteUserByEmail`, which does **not** support the PKCE flow `/auth/callback` expects (the inviting and accepting browsers are different people, so PKCE's security model doesn't apply). Invite links need to land on `/auth/confirm` instead, using `token_hash` + `type` rather than a `code`.

**Required**: Supabase dashboard → Authentication → Email Templates → **Invite user** → change the link from the default `{{ .ConfirmationURL }}` to:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite
```

Until this is changed, clicking an invite email will fail (it'll hit the default Supabase-hosted confirmation flow instead of our app). This has **not been tested end-to-end yet** — worth sending yourself a test invite after making the template change to confirm it actually lands signed-in on the right page.

