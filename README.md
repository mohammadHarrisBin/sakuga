![Sakuga — anime streaming for fans and creators](docs/banner.png)

# Sakuga

**Anime streaming for fans and creators.** Creators upload their own shows. Fans watch free episodes, or buy once and keep them. Creators keep 88%.

Sakuga is a working web app: a public streaming site, a creator studio, a checkout flow and safety tools. It runs on one Node.js server with SQLite and disk storage, so you can start it with no accounts or API keys.

> **Status:** working demo, not launched yet. All shows, clips, sales and logins are seed data. Checkout runs in test mode until Stripe keys are added. Creator payouts are not automated. The legal pages are drafts and need review. Details are in [Status and limits](#status-and-limits).

## Live demo on Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/mohammadHarrisBin/sakuga)

**The demo is not deployed yet.** Click **Deploy to Render** to create a free Render web service from this repo. Render reads [`render.yaml`](render.yaml), builds the site, and starts it. You need a Render account; no other accounts or keys are needed. Render then shows the public `https://….onrender.com` link in the dashboard.

What you get:

- **Demo mode on.** `DEMO_MODE=true` adds a banner to every page: "Live demo. This is a demo site. Shows, clips, sales and logins are sample data. Payments are simulated and no card is charged."
- **Demo data.** The 4 shows, 15 episodes, sample clips, seeded sales and the three demo logins below are created at every start (`npm run seed` runs before `npm start`).
- **Simulated payments.** There are no Stripe, Bunny, mail or payout keys. Checkout stays in test mode and records a simulated purchase. The admin, creator studio and library work.
- **Free plan limits.** The free service has no persistent disk. New accounts, uploads and purchases are lost when the service restarts, redeploys, or sleeps after 15 minutes without traffic. The first visit after a sleep can take about a minute. The database is re-seeded on the next start, so the demo catalog always comes back.
- **Site URL.** Render sets `RENDER_EXTERNAL_URL`; the app uses it for canonical links, the sitemap and Secure cookies when `NEXT_PUBLIC_SITE_URL` is empty.

For a server with a persistent disk and real keys, see [docs/DEPLOY.md](docs/DEPLOY.md) and [Status and limits](#status-and-limits).

## What is inside

| Part | Where it lives |
| --- | --- |
| **Website** | This repository. Next.js app with the public site, watch player, library, checkout, creator studio and admin tools. |
| **Legal drafts** | This repository, in the website: `/terms`, `/privacy`, `/creator-agreement` and `/takedown` (source in `src/app/terms/`, `src/app/privacy/`, `src/app/creator-agreement/` and `src/app/takedown/`). They are practical templates, not legal advice. |
| **Phone app** | Not in this repository yet. The phone app is a separate project. The website installs to a phone home screen as a PWA for now, with a manifest and an offline page. |

## Features

**For fans**
- Home page with a dark glass hero panel, brush-style show title, rotations between featured shows, and a scrollable "Popular clips" rail.
- Browse and search by title, show, creator or genre, with genre, free/paid and sort filters.
- Watch page with a real HTML5 player (seeking, keyboard shortcuts, fullscreen), up-next rail, share button and report dialog.
- Free episodes, or buy a paid episode once and keep it in your library. Unfinished episodes appear under Continue watching.
- Accounts with email and password, single-use password-reset links, and a library with saved and bought episodes.
- Installable PWA with an offline page. Every public page has Open Graph and Twitter cards, and show and episode pages include TVSeries and VideoObject structured data.

**For creators**
- Creator Studio with upload, draft/publish, edit and soft delete. Videos are checked for type, size and duration (25:00 max) on the device and again on the server.
- Analytics: views counted on playback, watch time counted only while the built-in player is playing, and a 14-day views chart. No third-party tracker.
- Sales ledger with the 12% platform fee and 88% creator share for each sale, plus a payout details form.

**For the owner**
- Admin page with reports, takedown requests, an episode take-down and restore flow, and an admin action log.
- User search with suspend and unsuspend. A suspended creator's channel, shows and episodes are hidden from the public site, the sitemap and fans' libraries.
- Login, signup, report, takedown and password-reset rate limits. Security headers, including a production Content Security Policy.
- `GET /api/health` for database and storage status, an `x-request-id` on every request, JSON error logs, and a friendly error page that shows the request ID.

**Money**
- Buy-once checkout: free episodes, or a one-time price from $0.99 to $99.99.
- Without Stripe keys, checkout is clearly labelled test mode and records a simulated purchase. With `STRIPE_SECRET_KEY`, it uses hosted Stripe Checkout and a verified webhook.
- The split is one function in `src/lib/pricing.ts`: `fee = round(price × 12%)`, `net = price − fee`. For example, $2.99 gives a $0.36 fee and $2.63 to the creator.

## Screenshots

Real captures of the running site with the seeded demo data. All art and characters in the demo are original vector drawings made for this project.

| Home | Browse |
| --- | --- |
| ![Home page with the glass hero panel, brush title and clip row](docs/screenshots/home.jpg) | ![Browse page with search and filters](docs/screenshots/browse.jpg) |
| **Watch page** | **Show page** |
| ![Watch page with the video player and up-next rail](docs/screenshots/watch.jpg) | ![Show page for Crimson Static](docs/screenshots/show.jpg) |
| **Creator Studio** | **Upload an episode** |
| ![Creator Studio dashboard with views, watch hours and sales](docs/screenshots/studio.jpg) | ![Upload form with free or paid pricing](docs/screenshots/upload.jpg) |
| **Checkout in test mode** | **Home on a phone screen (390 px)** |
| ![Checkout page showing the 88% creator share and test mode notice](docs/screenshots/checkout.jpg) | ![Home page at phone width](docs/screenshots/home-phone.jpg) |

The phone-width capture is the website's responsive layout, not the phone app. More captures from earlier build rounds, including admin, library, offline and contact pages, are in [`screenshots/`](screenshots/).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, custom CSS, Fontsource fonts (Manrope, Permanent Marker, Noto Sans JP) |
| Database | SQLite through `better-sqlite3`, with a small hand-written schema in `src/lib/schema.ts` |
| Auth | Email and password with bcrypt hashes, opaque session tokens stored as SHA-256 hashes, httpOnly cookies |
| Video | Local disk with access-checked streaming and HTTP range support, or Bunny Stream through `src/lib/storage.ts` |
| Payments | Stripe Checkout over REST (no SDK), or built-in test mode |
| Images and video tools | `sharp` and `ffmpeg-static` for demo art and clips, and Open Graph cards |
| Tests | Vitest |

## Run it locally

Requirements: Node.js 20 or newer (tested on Node 24) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The SQLite database is created and seeded on first use. No environment variables are needed for local demo mode.

```bash
npm run seed                 # make sure seed data exists
npm run seed -- --reset      # wipe all data and re-seed
npm test                     # unit tests
npm run typecheck            # TypeScript, no emit
npm run build && npm start   # production build and server on port 3000
```

### Demo logins

On `/login`, click a demo account card to fill the form. These accounts and passwords are for local testing only.

| Role | Email | Password | What to try |
| --- | --- | --- | --- |
| Fan | `fan@sakuga.test` | `sakuga-demo` | Library, bought episodes, test-mode checkout |
| Creator | `creator@sakuga.test` | `sakuga-demo` | Studio Vex: episodes, views chart, sales ledger |
| Owner / admin | `admin@sakuga.test` | `sakuga-admin` | `/admin`: reports, takedowns, users, action log |

Every account can also be a creator. Sign up with any email to get a user and a channel with an empty studio. Add the email to `ADMIN_EMAILS` to give it the admin role.

For a guided tour with exact clicks, see [docs/DEMO.md](docs/DEMO.md).

### Settings

Everything works with zero variables set. Copy `.env.example` to `.env.local` only when you need to change defaults.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL for canonical links, share links, Stripe returns and `Secure` cookies. Defaults to `RENDER_EXTERNAL_URL` when Render sets it, then `http://localhost:3000`. |
| `DEMO_MODE` | `true` shows the "Live demo" banner on every page and says that payments are simulated. The Render blueprint sets it. Leave empty for a normal install. |
| `ALLOWED_ORIGINS` | Extra hostnames allowed to submit forms when a proxy changes the host. |
| `DATABASE_PATH` | SQLite file path. Defaults to `./data/sakuga.db`. |
| `ADMIN_EMAILS` | Comma-separated emails that get the admin role. |
| `MAX_UPLOAD_MB` | Max video upload size. Defaults to 300 MB. |
| `VIDEO_STORAGE` | `local` (default) or `bunny`, with `BUNNY_STREAM_LIBRARY_ID` and `BUNNY_STREAM_API_KEY`. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Switch checkout from test mode to Stripe and verify the webhook. |
| `MAIL_PROVIDER` | Only `log` ships today: password-reset links go to the server log. |
| `PAYOUTS_ENABLED` | UI flag. Sending money to creators is not implemented. |

For production setup (server, HTTPS, Stripe, Bunny Stream, backups), see [docs/DEPLOY.md](docs/DEPLOY.md). For keys, accounts and the go-live order, see [docs/STATUS.md](docs/STATUS.md).

## Project structure

```text
src/
  app/
    page.tsx                 Home (hero, clips, rails)
    browse/                  Search and filters
    shows/[slug]/            Show page with episode list
    watch/[id]/              Watch page and player
    c/[slug]/, creators/     Creator channel and directory
    library/                 Saved and bought episodes
    checkout/                Checkout, success return
    studio/                  Dashboard, upload, episodes, earnings
    admin/                   Reports, takedowns, users, action log
    about/, contact/         About the platform, contact and support
    terms/, privacy/, creator-agreement/, takedown/   Legal drafts and takedown form
    robots.ts, sitemap.ts    robots.txt and dynamic public sitemap
    error.tsx                Error page with request ID
    actions.ts               Server actions
    api/                     Health, checkout, Stripe webhook, video streaming,
                             progress, views, watch time, reports, OG images, uploads
    components/              Header, hero, cards, player, dialogs, charts
  proxy.ts                   Request ID header and cookie
  lib/                       Database, auth, pricing, storage, Stripe, mail, SEO, logging
public/demo/                 Demo art, covers and sample clips (original work)
public/sw.js, offline.html   Offline support for the PWA
scripts/                     Seed script and demo art/video generators
tests/                       Vitest unit tests
docs/                        DEPLOY, DEMO, STATUS, banner and screenshots
screenshots/                 Captures from earlier build rounds
```

## Roadmap

- [ ] Phone app in this project (separate codebase today), connected to the same API.
- [ ] Automated creator payouts (Stripe Connect or PayPal). Today the ledger records the 88/12 split and payouts are manual.
- [ ] Real email delivery for password resets by adding a provider adapter in `src/lib/mail.ts`.
- [ ] Replace demo data and the placeholder support email `support@sakuga.example`, and review the legal drafts with a lawyer.
- [ ] Start the free Render demo from the button above and add its live link to this README.
- [ ] Production hosting with a domain, HTTPS, persistent disk and tested backups (see `docs/DEPLOY.md`).
- [ ] Later: subscriptions, rentals, reviews and comments, notifications, email verification, OAuth and 2FA.

## Status and limits

Sakuga is a complete demo of the product, but it is not ready to take real money yet.

- **Demo data only.** The seed contains 4 original shows, 15 episodes (13 published), demo accounts and seeded sales and views. Do not ship these accounts or passwords.
- **Payments are in test mode by default.** Test mode records simulated purchases and no card is charged. Stripe Checkout code exists, but it has not been tested with live keys in this repository.
- **No automated payouts.** Earnings show each sale, the 12% fee and the 88% share. Sending money to creators is manual and not built.
- **Mail is log-only.** Password-reset links are written to the server log, not sent by email.
- **Legal drafts need review.** Terms, Privacy, Creator Agreement and Takedown are templates. Replace `support@sakuga.example` before launch.
- **Single server.** SQLite, local uploads and rate limits assume one Node.js server with a persistent disk. Not for serverless hosting. The free Render demo works without a disk because it re-seeds on every start; do not use it for real data.
- **Simple analytics.** Views and watch time are first-party counts with no bot filtering. Bunny Stream playback is not instrumented.
- **No monitoring service.** Health checks and JSON logs only.

## License

[MIT](LICENSE) © 2026 Mohammad Harris
