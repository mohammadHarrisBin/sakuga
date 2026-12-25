# Sakuga launch status

One-page owner summary. Steps and commands: `docs/DEPLOY.md`. Demo tour: `docs/DEMO.md`.

## What is built

- **Public site:** home (hero + rails), browse/search/filters, show pages, channels, creator directory, watch player, progress/continue watching, library, sharing, reports, PWA install and offline page.
- **Accounts:** email/password signup and login, sessions, single-use 30-minute password reset, admin role from `ADMIN_EMAILS`.
- **Creator Studio:** upload (MP4/MOV/M4V/WebM, max 25:00, cover), publish/draft/unpublish/edit/delete, local or Bunny Stream storage, 14-day views chart, per-episode table, sales and 88/12 split, payout details form.
- **Money:** buy-once checkout, Stripe Checkout adapter and webhook, test mode without keys, 12% fee and 88% net stored per sale.
- **Trust and safety:** reports, takedown form and queue, take-down/restore episodes, suspend/unsuspend accounts (public content hidden, libraries show a notice), admin action log.
- **SEO and sharing:** canonical URLs, Open Graph/Twitter cards, `robots.txt`, dynamic `sitemap.xml` (public pages only, suspended creators excluded), TVSeries and VideoObject JSON-LD.
- **Reliability:** `/api/health` (database + storage), request IDs, structured JSON error logs, friendly error page with request ID. No external monitoring.
- **Pages:** About ("About the platform"), Contact & support, legal templates, takedown form.

## Test-mode only or not finished

- **Payments:** without `STRIPE_SECRET_KEY`, checkout is test mode and records simulated purchases. With live keys, Stripe Checkout works, but creator payouts are **not automated** (`PAYOUTS_ENABLED=false`).
- **Mail:** only the `log` adapter exists. Reset links go to the server log (`[mail:dev]`), not email. A provider must be wired into `src/lib/mail.ts`.
- **Support email:** `support@sakuga.example` / `SUPPORT_EMAIL` in `src/lib/site.ts` is a placeholder.
- **Demo data:** seeded shows, clips, sales, and `@sakuga.test` logins are for local testing only.
- **Analytics:** first-party counts only (view on playback; watch time while playing and visible). No bot filtering.
- **Monitoring:** health endpoint and JSON logs only. No pager or error tracker.
- **Hosting:** one Node.js server with SQLite and disk uploads. Not serverless.
- **Legal:** Terms, Privacy, Creator Agreement, and Takedown are templates and need counsel review.

## Keys, accounts, and values needed

Never commit real values. Put them in `/etc/sakuga.env` (mode `600`, owner `sakuga`).

| Item | Env / value | Notes |
| --- | --- | --- |
| Server + persistent disk | — | Ubuntu 24.04, Node.js 22 LTS, Caddy, service user `sakuga`. |
| Domain + DNS | `NEXT_PUBLIC_SITE_URL`, `ALLOWED_ORIGINS` | Set both **before** `npm run build`. |
| Owner admin email(s) | `ADMIN_EMAILS` | Real inbox(es) for `/admin`. |
| Stripe account | `STRIPE_SECRET_KEY` (`sk_live_...`) | Checkout leaves test mode when set. |
| Stripe webhook | `STRIPE_WEBHOOK_SECRET` (`whsec_...`) | Endpoint `/api/webhooks/stripe`, event `checkout.session.completed`. |
| Bunny.net Stream account | `VIDEO_STORAGE=bunny`, `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_API_KEY` | Recommended for video. `BUNNY_STREAM_PULL_ZONE` optional; `BUNNY_STREAM_API_HOST` default `https://video.bunnycdn.com`. |
| Support inbox | Replace `support@sakuga.example` | Update `src/lib/site.ts`, `/contact`, legal pages, `MAIL_REPLY_TO`. |
| Mail provider account + API key | `MAIL_FROM`, `MAIL_REPLY_TO` | **Not implemented.** Add an adapter in `src/lib/mail.ts` first. |
| Payout provider (Stripe Connect or PayPal) | `PAYOUTS_ENABLED=false` | **Not implemented.** Pay manually from the ledger for now. |
| Other settings | `DATABASE_PATH=/srv/sakuga/data/sakuga.db`, `MAX_UPLOAD_MB=300` | Leave demo logins out of the live DB. |
| Legal/business | — | Business details, real contact address, counsel review. |

## Order to go live

1. **Decide:** domain, real support inbox, owner admin emails, payout plan, and Bunny Stream (recommended).
2. **Server:** create the `sakuga` user, disk, firewall, Caddy, DNS, and `/etc/sakuga.env`. Build with production env loaded. Seed demo data only if you want the demo catalog; otherwise start empty and create your real admin first.
3. **Storage:** set up Bunny Stream, set `VIDEO_STORAGE=bunny`, upload one test episode, confirm playback. Back up any local uploads.
4. **Payments:** add live Stripe keys, point the webhook at `/api/webhooks/stripe`, restart, buy one cheap episode with a real card, confirm it unlocks, appears in creator earnings, and the logs are clean.
5. **Mail:** wire a provider into `src/lib/mail.ts`, set `MAIL_FROM` / `MAIL_REPLY_TO`, test one reset email. Until then, staff copy reset links from the log.
6. **Clean accounts:** remove or replace demo `@sakuga.test` logins, set real `ADMIN_EMAILS`, replace `support@sakuga.example` and legal placeholders, review legal pages.
7. **Verify:** `/api/health` shows `"status":"ok"`; `/robots.txt` and `/sitemap.xml` list public URLs only; manifest, offline page, and `/api/og/site` work; HTTPS headers are present.
8. **Backups:** install the cron, run one backup, test a restore on a spare folder.
9. **Open:** remove unwanted demo content, share creator signup, watch JSON logs and `/api/health`. Pay creators manually until payouts are automated.

## Before accepting real money

- Stripe live keys and webhook tested with a real card.
- Real support inbox and legal pages reviewed.
- Backup and restore tested.
- `/api/health` and logs checked by the owner.
