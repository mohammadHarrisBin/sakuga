# Sakuga owner walkthrough

A short tour of the demo site. Use a desktop browser for the admin and creator steps. Everything here works offline on your machine (no paid services needed).

## 1. Start clean

From the project folder:

```bash
npm install
npm run seed -- --reset      # demo data, logins, purchases, 14 days of views
npm run dev                  # or: npm run build && npm run start
```

Open **http://localhost:3000**. Reset the seed at any time with `npm run seed -- --reset`. To test offline mode and install, use the production build (`npm run build && npm run start`).

## 2. Demo logins

All three accounts exist after seeding. On `/login`, click a demo account card to fill the form, then click **Log in**.

| Role | Email | Password |
| --- | --- | --- |
| Fan | `fan@sakuga.test` | `sakuga-demo` |
| Creator (Aria Vex / Studio Vex) | `creator@sakuga.test` | `sakuga-demo` |
| Owner / admin | `admin@sakuga.test` | `sakuga-admin` |

## 3. Hero and browse (not logged in)

1. On the home page, look at the hero. It rotates through four featured shows. Click a dot under the title or **Pause featured slideshow** to control it. With the OS "reduce motion" setting on, rotation stops.
2. Click **Watch free episode** on the hero to open *The Static Awakens*.
3. Click **Browse** in the top bar. Type `neon` in **Search**, pick a **Genre**, set **Price** to **Free only**, and click **Apply**. Click **Clear all filters** to reset.
4. Click a show card (for example *Crimson Static*) to open its show page and episode list.

## 4. Watch and progress (log in as Fan first)

1. Log in as the fan. Open **Crimson Static → The Static Awakens** (`/watch/ep_cs_1`).
2. Click the player to play. Use **Space** for play/pause, **← / →** to seek 5 seconds, **M** to mute, **F** for fullscreen. Pause after a few seconds.
3. Leave the page. The home page and **Library** now show **Continue watching** with a progress bar. Click the card to resume.
4. Click **Add to library** on a free episode. It appears under **Library → On your watchlist**.

## 5. Checkout in test mode (Fan)

1. As the fan, open a paid episode, for example **Crimson Static → Echoes in Violet** (`/watch/ep_cs_3`) or **Neon Cathedral** (`/watch/ep_cs_2`).
2. Click **Buy for $1.99** (or **Log in to buy** if signed out). On the checkout page, test mode is active because no Stripe keys are set.
3. Click **Pay $1.99 in test mode**. The page returns to the episode, unlocks play, and shows "You own this episode". The episode appears under **Library → Episodes you own**. No card is charged.
4. Real payments: add `STRIPE_SECRET_KEY` (and the other keys in `.env.example`). See `docs/DEPLOY.md`.

## 6. Creator Studio: upload and earnings (Creator)

1. Log in as the creator. Click **Studio** in the top bar (or open `/studio`).
2. The page shows four cards: **Total views**, **Watch hours**, **Paid sales**, and **Revenue after 12% cut**, then the 14-day views chart, recent sales, and the episode performance table sorted by views. Open **Earnings** for sales, fees, and payouts.
3. Click **Upload an episode**. Fill **Title**, **Description**, pick **Genre** and **Age rating**, choose the show **Crimson Static**, choose **Free** or **Paid** (for paid, enter a price between $0.99 and $99.99 and see your 88% share), and keep **Publish now**.
4. Under **Video & cover**, upload a video and a cover image. Episodes are limited to **25:00**; a longer video is rejected on your device and again on the server. For a quick test you can use `/tmp/test-video.mp4` and `/tmp/test-cover.png` if present (a few seconds long). Otherwise use any short MP4.
5. Click **Upload & publish**. Your episode appears on Browse, your channel, and your episode list. Open **All episodes** to unpublish, edit, or delete it.
6. To see the limit message, try a video longer than 26 minutes. The form shows: "Episodes can be at most 25:00."

## 7. Report an episode (Fan)

1. Log in as the fan and open any published episode, for example `/watch/ep_nr_1`.
2. Click **Report**, choose a **Reason**, add **Details** (required for "Other"), and click **Send report**. Close the dialog when it says "Report received".

## 8. Takedown and admin moderation (Owner / admin)

1. Log out, then log in as the owner. Click the **Admin** shield in the top bar (or open `/admin`).
2. **Takedown:** open `/takedown` (also in the footer). Fill **Name**, **Email**, **Sakuga link or episode title**, **The work that was copied**, and **Describe the infringement** (20+ characters). Tick the good-faith checkbox and click **Submit takedown request**. Back on `/admin`, the request appears under **Takedown requests**; click **Mark resolved** or **Reject request**.
3. **Takedown an episode:** in **Open reports**, find the report you filed. Click **Take down episode**. The episode is removed for the public (a direct watch link shows "Not found"), its creator sees "Taken down by admin", and the action is listed under **Admin action log**. Click **Restore episode** to undo it.
4. **Suspend a creator:** under **Users**, search `Aria` and click **Suspend Aria Vex**. Studio Vex's shows and episodes disappear from home, browse, search, show pages, and watch pages (direct links return "Not found"). The creator is signed out and cannot log in.
5. As the fan, open **Library**: saved and owned Studio Vex episodes are hidden with a clear notice and a count. Open **Unsuspend Aria Vex** in `/admin`; everything comes back for the fan and the public.

## 9. Password reset (log out first)

1. Open `/login`, click **Forgot password?**, enter `fan@sakuga.test`, and click **Send reset link**.
2. Mail is in demo mode, so the link is written to the server log instead of sent. In the terminal running the server, run `grep '\[mail:dev\]' <server log>` (for `npm run dev`, the link prints in that terminal). Copy the `http://localhost:3000/reset-password?token=...` link.
3. Open it, enter a new password (8+ characters) twice, and click **Save new password**. You are signed out everywhere and can log in with the new password. The link works once, for 30 minutes. Run `npm run seed -- --reset` to restore the demo passwords.

## 10. Phone install and offline page

1. In Chrome or Edge, open the menu and choose **Install Sakuga** (or "Add to Home screen" on a phone). The icon and name come from the PWA manifest.
2. After one visit, open the installed app. Turn the network off and reload: previously opened pages still load from cache, and a new page shows the **"You are offline"** page with **Go to home**, **Open browse**, and **Try again**.

## 11. Good to know

- Seed data: 4 shows, 15 episodes, 3 demo logins plus three other seeded creators; paid purchases and 14 days of views are included.
- Do not use the demo passwords in production.
- Tests and checks: `npx tsc --noEmit`, `npm test`, `npm run build`.
- Deployment and real keys: see `docs/DEPLOY.md`.
