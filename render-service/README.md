# Render Service — WeasyPrint

Open-source replacement for DocRaptor (TECHNICAL_SPEC.md §2), using [WeasyPrint](https://weasyprint.org/) (Python, BSD-licensed) instead of a paid Prince-based API. Runs as its own container because WeasyPrint's dependencies (Pango, Cairo, GDK-PixBuf) are OS-level libraries, not something that fits inside a Node.js Vercel function.

## Verified locally (2026-07-05, via Docker)

This wasn't taken on faith — the actual app template (`prototype/output/last_will.html`, same structure as `app/src/lib/templates/lastWill.ts`) was rendered through this exact service and the output PDF was inspected with `pikepdf`:

- `/MarkInfo /Marked: true` and a real `/StructTreeRoot` are present — this is a genuinely tagged PDF, not just a claim.
- The structure tree matches the source HTML exactly: `H1`/`H2` headings, `P` paragraphs, and — importantly — a correct `Table > THead/TBody > TR` structure for the Schedule A bequests table. This matters because WeasyPrint's own GitHub issues (2482, 2726) flag tagged-table PDF/UA validation as an open problem area; it worked correctly for our specific template, but that's not a guarantee it will for every future layout.
- `/Lang: en` is set.
- Page count matched expectations (2 pages: body + signature page).
- No WeasyPrint warnings were logged during the render.

**Not verified**: full PDF/UA-1 *validity* against a conformance checker (e.g., veraPDF) — the structure is correct, but WeasyPrint's own docs are explicit that PDF/UA output isn't guaranteed to pass strict validation. Worth running through veraPDF before relying on this for anything beyond internal testing.

## Local development

```bash
docker build -t kintrusts-render-service .
docker run -d -p 8080:8080 kintrusts-render-service
curl http://localhost:8080/health
```

Point the Next.js app at it via `RENDER_SERVICE_URL=http://localhost:8080` in `app/.env.local` (already set).

## API

`POST /render` — body `{ "html": "<...>" }`, returns the PDF as `application/pdf`. If `RENDER_SERVICE_API_KEY` is set in the container's environment, requests must include `Authorization: Bearer <key>` — this endpoint does real compute work and shouldn't be left open.

`GET /health` — liveness check.

## Deployment — not done yet

This needs its own host; Vercel doesn't run long-lived Docker containers with system dependencies like this. Not yet decided which platform (Google Cloud Run, Fly.io, and Railway are the natural fits — all support deploying a Dockerfile directly and scale to zero when idle). Whichever is chosen, set `RENDER_SERVICE_API_KEY` on the deployed service and the matching value in Vercel's env vars, and point `RENDER_SERVICE_URL` at the deployed URL instead of `localhost`.
