# Deploying Sakuga

Sakuga runs as **one Node.js server** with a persistent disk for SQLite (`data/sakuga.db`) and uploads (`data/uploads/`). Do not deploy it to a serverless platform: local video files and SQLite need a real disk. For more traffic, move uploads to Bunny Stream (below) and switch to a managed database before running more than one app instance.

The steps below use Ubuntu 24.04, systemd, and Caddy. Any Linux host with a persistent volume works the same way.

## 1. Server setup

```bash
# As root on the server (replace 203.0.113.10 with your server IP and sakuga.example.com with your domain first)
adduser --system --group --home /srv/sakuga sakuga
mkdir -p /srv/sakuga && chown sakuga:sakuga /srv/sakuga

# Node.js 22 LTS, Caddy, and build tools for better-sqlite3
apt-get update
apt-get install -y curl ca-certificates gnupg git sqlite3 build-essential python3 caddy
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# Firewall: allow SSH, HTTP and HTTPS only
ufw allow OpenSSH && ufw allow 80,443/tcp && ufw --force enable
```

Point an `A`/`AAAA` DNS record for `sakuga.example.com` at the server. Caddy will get the HTTPS certificate automatically once DNS is live and ports 80/443 are open.

## 2. Environment file

Create `/etc/sakuga.env` (owner `sakuga`, mode `600`). Never commit real keys.

```ini
NODE_ENV=production
PORT=3000
NEXT_PUBLIC_SITE_URL=https://sakuga.example.com
ALLOWED_ORIGINS=https://sakuga.example.com
# Leave empty for a real site. Set to true only for a public demo; it adds the demo banner.
DEMO_MODE=
DATABASE_PATH=/srv/sakuga/data/sakuga.db
# Use the real owner email(s); this account gets /admin access.
ADMIN_EMAILS=owner@example.com
MAX_UPLOAD_MB=300
PAYOUTS_ENABLED=false

# Video: local disk at first, Bunny Stream for production delivery
VIDEO_STORAGE=local
BUNNY_STREAM_LIBRARY_ID=
BUNNY_STREAM_API_KEY=
BUNNY_STREAM_PULL_ZONE=
BUNNY_STREAM_API_HOST=https://video.bunnycdn.com

# Payments: leave empty for test-mode checkout
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Mail: this build only ships the dev "log" adapter. Reset links go to the server log.
MAIL_PROVIDER=log
MAIL_FROM="Sakuga <no-reply@your-domain.example>"
# Placeholder support address. Replace support@sakuga.example before launch.
MAIL_REPLY_TO=support@sakuga.example
```

```bash
chown root:sakuga /etc/sakuga.env && chmod 640 /etc/sakuga.env
```

`NEXT_PUBLIC_SITE_URL` is used for canonical links, Open Graph image URLs, share links, Stripe return URLs, and `Secure` cookies (any `https://` value turns them on). `ALLOWED_ORIGINS` is a comma-separated host list (scheme is optional) for Server Actions behind a proxy. Keep both set before you build.

> **Support email placeholder:** `support@sakuga.example` is a placeholder. It is used on `/contact` through `SUPPORT_EMAIL` in `src/lib/site.ts` and in the legal pages. Replace it with a real support inbox before launch. The full list of keys, accounts, and go-live order is in [docs/STATUS.md](STATUS.md).

## 3. Build and seed

```bash
git clone <your-repo-url> /srv/sakuga/app
chown -R sakuga:sakuga /srv/sakuga
cd /srv/sakuga/app
sudo -u sakuga bash -c 'set -a; . /etc/sakuga.env; set +a; npm ci && npm run build'
sudo -u sakuga bash -c 'set -a; . /etc/sakuga.env; set +a; npm run seed'
```

- `npm run seed` creates the schema and demo data **only when the database is empty**. It is safe on every deploy.
- `npm run seed -- --reset` wipes all users, purchases, progress, analytics, reset tokens, the audit log, and reports, then re-seeds. Do not run it on a live site unless you truly want a reset. It does not delete uploaded files.
- Run the build with `/etc/sakuga.env` loaded so the Server Actions origin allowlist in `next.config.ts` is compiled with the production host.

## 4. Run with systemd

Create `/etc/systemd/system/sakuga.service`:

```ini
[Unit]
Description=Sakuga streaming site
After=network.target

[Service]
Type=simple
User=sakuga
Group=sakuga
WorkingDirectory=/srv/sakuga/app
EnvironmentFile=/etc/sakuga.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now sakuga
systemctl status sakuga --no-pager
```

Data lives in two places on the persistent disk:

- `/srv/sakuga/data/sakuga.db` (plus `-wal` / `-shm` while running)
- `/srv/sakuga/data/uploads/` (`videos/` and `covers/`)

## 5. Caddy and HTTPS

`/etc/caddy/Caddyfile`:

```caddyfile
sakuga.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

```bash
systemctl reload caddy
curl -I https://sakuga.example.com/
```

Caddy forwards `X-Forwarded-For`, which the login/signup/report/takedown rate limits use. It does not cap request bodies by default. If you put Nginx in front instead, set `client_max_body_size 320m;` and forward `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Real-IP`.

The app already sends `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and a production `Content-Security-Policy`. It does not send `X-Frame-Options` or `frame-ancestors`, so embedding in a preview panel keeps working.

## 6. Stripe checkout and webhook

1. In the Stripe Dashboard, open **Developers → API keys** and copy the secret key into `STRIPE_SECRET_KEY` (`sk_live_...` or `sk_test_...`). With the key set, checkout leaves test mode automatically.
2. Open **Developers → Webhooks → Add endpoint**.
   - Endpoint URL: `https://sakuga.example.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`
3. Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
4. Restart the service: `systemctl restart sakuga`.
5. Buy a cheap episode with a real card, confirm the purchase shows in the buyer's library and in the creator's earnings, then send a test event from the Stripe webhook page.

Purchases are recorded only after Stripe reports `payment_status=paid`, and the unique `(user_id, episode_id)` row makes retries safe. Real creator payouts are not automated yet (`PAYOUTS_ENABLED=false`).

## 7. Bunny Stream

Bunny Stream is recommended for production video so playback does not depend on your server's bandwidth.

1. Create a Stream library in Bunny.net and copy the **Library ID** and **API key**.
2. Set `VIDEO_STORAGE=bunny`, `BUNNY_STREAM_LIBRARY_ID`, and `BUNNY_STREAM_API_KEY`. Optionally set `BUNNY_STREAM_PULL_ZONE` (for direct playback URLs).
3. Restart: `systemctl restart sakuga`.
4. Upload a test episode in the Studio. New uploads go to Bunny and play through Bunny's player. Existing local and demo episodes keep working; keep `data/uploads/` backed up for them.

The upload route still checks type, magic bytes, size (`MAX_UPLOAD_MB`), and duration (25:00 max) before sending bytes to Bunny.

## 8. Password reset and mail

`/forgot-password` creates a single-use link that expires after 30 minutes. Only a SHA-256 hash of the token is stored in `password_reset_tokens`. The link uses `NEXT_PUBLIC_SITE_URL`. Requesting a new link cancels earlier unused links, and a completed reset signs the account out everywhere. Requests are rate limited to 5 per 15 minutes per IP.

This build ships one mail adapter: `MAIL_PROVIDER=log` (the default). It writes the reset link to the server log, so password reset works without any third-party account:

```bash
journalctl -u sakuga -n 200 --no-pager | grep '\[mail:dev\]'
```

To try it on the server, open `/forgot-password`, submit a real account email, then copy the link from that log line.

Mail environment variables:

- `MAIL_PROVIDER` — adapter name. Only `log` is implemented. Any other value falls back to the log adapter with a warning; no provider keys are read.
- `MAIL_FROM` — optional From value for when you add a provider (also printed in the dev log).
- `MAIL_REPLY_TO` — optional Reply-To value (also printed in the dev log).

To send real email, add a provider call inside `sendPasswordResetEmail()` in `src/lib/mail.ts`. Until then, do not set provider secrets: they are not used.

## 9. Admin access and account controls

Add owner emails to `ADMIN_EMAILS` as a comma-separated list, then restart the service. The matching user gets the admin role at next login, or immediately with `npm run seed` if the account already exists. The demo `admin@sakuga.test` account only exists in the seeded demo database; remove or change its password before opening registration to the public (or start from a fresh database with `--reset` plus your real admin email).

The `/admin` page has a user list with search, role, joined date, episode count, and paid purchase count. **Suspend** signs the account out everywhere, blocks login and checkout, and shows an unavailable page on `/c/<slug>`. It also hides the creator's shows and episodes from home, browse, search, show pages, watch pages (direct links return 404), the sitemap, and fans' libraries (with a notice); unsuspend restores them. Admin accounts cannot be suspended. Every suspend/unsuspend and episode take-down/restore is written to the admin action log.

## 10. Backups and restore

SQLite runs in WAL mode. Use the online backup command, not a raw `cp`, and back up uploads in the same run.

```bash
mkdir -p /var/backups/sakuga
cat > /usr/local/bin/sakuga-backup <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
stamp=$(date +%F-%H%M)
dest=/var/backups/sakuga
sqlite3 /srv/sakuga/data/sakuga.db ".backup '$dest/sakuga-$stamp.db'"
tar czf "$dest/uploads-$stamp.tgz" -C /srv/sakuga/data uploads
find "$dest" -type f -mtime +14 -delete
EOF
chmod +x /usr/local/bin/sakuga-backup
/usr/local/bin/sakuga-backup
# Daily at 03:15 (run as root via sudo crontab -e)
# 15 3 * * * /usr/local/bin/sakuga-backup
```

Copy `/var/backups/sakuga` to storage on another machine or provider. To restore:

```bash
systemctl stop sakuga
cp /var/backups/sakuga/sakuga-<stamp>.db /srv/sakuga/data/sakuga.db
rm -f /srv/sakuga/data/sakuga.db-wal /srv/sakuga/data/sakuga.db-shm
tar xzf /var/backups/sakuga/uploads-<stamp>.tgz -C /srv/sakuga/data
chown -R sakuga:sakuga /srv/sakuga/data
systemctl start sakuga
```

Test a restore once before launch.

## 11. Deploy checklist

```bash
# New release
cd /srv/sakuga/app && git pull
sudo -u sakuga bash -c 'set -a; . /etc/sakuga.env; set +a; npm ci && npm run build'
systemctl restart sakuga
curl -sI https://sakuga.example.com/ | grep -iE 'content-security|strict-transport|x-content-type'
curl -s  https://sakuga.example.com/manifest.webmanifest | head -c 200
curl -sI https://sakuga.example.com/api/og/site | head -n 5
curl -s  https://sakuga.example.com/api/health
curl -s  https://sakuga.example.com/robots.txt
curl -s  https://sakuga.example.com/sitemap.xml | head -c 400
```

- Demo accounts (`fan@sakuga.test`, `creator@sakuga.test`, `admin@sakuga.test`) are for local testing only. Create real accounts and change `ADMIN_EMAILS` before launch.
- `/srv/sakuga/data` and `/var/backups/sakuga` must not live on an ephemeral disk.
- Rate limits are stored in SQLite and cover login, signup, report, takedown, and password reset requests. Single instance only.
- Set `MAIL_PROVIDER=log` (or wire a provider in `src/lib/mail.ts`) before launch, and test one reset email. Read reset links with `journalctl -u sakuga | grep '\[mail:dev\]'`.
- Creator analytics count a view when playback starts and watch time only while the player is playing. Bot traffic or repeated plays are not filtered beyond that; review the numbers before using them for payouts or reporting.
- Replace the placeholder support email `support@sakuga.example` (in `src/lib/site.ts`, `/contact`, legal pages, and `MAIL_REPLY_TO`) and have counsel review the legal pages before taking real payments.

## 12. Free demo on Render

For a public demo that needs no keys, use the Render Blueprint in [`render.yaml`](../render.yaml). Click **Deploy to Render**:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/mohammadHarrisBin/sakuga)

The Blueprint creates one free Node web service named `sakuga` (branch `main`, region `oregon`):

- Build: `npm ci && npm run build`
- Start: `npm run seed && npm start` (`start` listens on `$PORT`)
- Health check: `/api/health`
- Env: `NODE_VERSION=22`, `DEMO_MODE=true`, `VIDEO_STORAGE=local`, `MAIL_PROVIDER=log`, `PAYOUTS_ENABLED=false`

How the demo behaves:

- **It says it is a demo.** `DEMO_MODE=true` shows a banner on every page: the site is a demo, all data is sample data, and payments are simulated. Checkout also stays in test mode because no Stripe keys exist.
- **Demo data at every start.** `npm run seed` creates the schema and demo data when the database is empty, then `npm start` serves the site.
- **Nothing persists.** Free Render web services have an ephemeral filesystem and sleep after 15 minutes without traffic. New accounts, uploads, purchases and admin changes are lost on restart, redeploy or sleep; the demo catalog is re-seeded next time. The first request after a sleep takes about a minute.
- **URL.** Render sets `RENDER_EXTERNAL_URL`, which the app uses for canonical links, the sitemap and Secure cookies when `NEXT_PUBLIC_SITE_URL` is empty. Set `NEXT_PUBLIC_SITE_URL` only when you use a custom domain.
- **No secrets in the repo.** The Blueprint sets no keys. Do not add Stripe, Bunny, mail or payout keys to this free demo; add them in the Render dashboard only when you move to a paid service with a persistent disk, or use the server setup above.

To start the Blueprint from the dashboard instead of the button: **New → Blueprint → connect `mohammadHarrisBin/sakuga` → branch `main` → Apply**.

## 13. Health, logs, SEO, and contact

- **Health check:** `curl -s https://sakuga.example.com/api/health` returns JSON with `status` (`ok`, `degraded`, or `error`), `checks.db`, `checks.storage`, and a `requestId`. It returns HTTP 503 when the database check fails. It never returns keys and does not contact Bunny or Stripe. Use it from any uptime checker you choose; no external monitoring is built in.
- **Request IDs and error logs:** `src/proxy.ts` gives every page, server action, and API request an `x-request-id` header. Page loads and server actions also store it in the `sakuga_request_id` cookie; background prefetches and API calls do not overwrite it. API routes and server actions write one JSON line per failure to stdout/stderr (captured by journald):

```bash
journalctl -u sakuga -o cat | grep 'api.unhandled_error' | tail -n 20
journalctl -u sakuga -o cat | grep '<request-id-from-error-page>'
```

  Each line includes `ts`, `level`, `event`, `requestId`, and fields such as `route`, `method`, `status`, or `action`. Passwords, tokens, secrets, keys, and cookies are redacted. The friendly error page shows the request id so you can grep for it. No external error tracker is used.
- **SEO files:** `/robots.txt` blocks `/admin`, `/studio`, `/library`, `/checkout`, `/api/`, and auth pages, and points to `/sitemap.xml`. The sitemap is built per request and lists only public, published pages (home, browse, creators, about, contact, published shows and episodes, and channels with published episodes). Suspended creators' pages are excluded and come back after unsuspend. Show and episode pages include TVSeries and VideoObject JSON-LD.
- **Contact and support:** `/contact` shows the support email from `SUPPORT_EMAIL` in `src/lib/site.ts`. The current value `support@sakuga.example` is a **placeholder**; replace it before launch. The footer links to `/contact`.
