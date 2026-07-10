# partner-app — Channel Partner Program

The `partner.kintrusts.com` app (GO_TO_MARKET.md §9). A separate Next.js
project from `../app` (monorepo, separate deployment — §9.1), sharing the
same Supabase project but not sharing code yet: the small amount of overlap
(pricing/tier math, the invite email) is duplicated between `../app/src/lib`
and `./src/lib` for now rather than factored into a shared package, to avoid
touching `../app`'s working deploy while this is still a first pass. Worth
revisiting once both apps are stable.

## What exists

- Partner sign-up / sign-in (creates a `channel_partners` +
  `channel_partner_members` row via the `channel_partner_business_name`
  signup-metadata key — see `supabase/migrations/0018_channel_partners.sql`).
- Dashboard: credit balance by bundle type, tier + discount, a "buy credits"
  request form (Zelle/ACH payment instructions + reference code), an "invite
  a customer" composer, and purchase/invite history.
- Everything here reuses the *admin* side already built in `../app`'s
  `/admin/channel-partners` — an admin still has to manually confirm each
  bulk payment (Zelle/ACH gives no API hook to automate that — §9.3 flow 1).

## What's still missing before this can go live

1. **No bot protection on sign-up/sign-in** — `../app` uses Cloudflare
   Turnstile on its own sign-in (`../app/src/components/turnstile.tsx`); this
   app deliberately skips it for now to keep the first pass small. Add it
   before this is publicly linked anywhere.
2. **No real Vercel project / domain yet** — this only runs locally
   (`npm run dev`, default port 3001) until someone creates a second Vercel
   project pointed at this directory and wires up `partner.kintrusts.com`
   DNS. `.vercel/repo.json` at the repo root already supports linking a
   second project to a subdirectory of the same repo without touching
   `../app`'s existing link.
3. **`mail.partner.kintrusts.com` isn't verified in Resend** — invite emails
   currently send from whatever `RESEND_FROM_ADDRESS` is set to in this app's
   own env, same as `../app`, until that subdomain is set up (§9.1).
4. **`PARTNER_PAYMENT_INSTRUCTIONS` is a placeholder** — put the real
   Zelle handle / ACH account+routing in this app's env vars before a real
   partner sees the buy-credits screen.
5. Still-open policy items from GO_TO_MARKET.md §9.6: credit expiration,
   a documented payment-reconciliation fallback, and a Partner Agreement/ToS
   (this app currently links to nothing legal at all).

## Local development

```
npm install
cp .env.example .env.local   # fill in the same Supabase project as ../app
npm run dev -- -p 3001
```
