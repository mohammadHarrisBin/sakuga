import Link from "next/link";
import LegalShell from "@/components/LegalShell";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Terms of Service",
  description: "The rules for watching, buying, and selling original anime on Sakuga.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      intro="These terms explain how Sakuga works for viewers and creators. Sakuga is a legal streaming platform where independent creators upload their own anime episodes and fans watch them directly from the creator."
    >
      <h2>1. Who we are and what this is</h2>
      <p>
        Sakuga (&ldquo;Sakuga&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) provides a website where creators can publish
        original anime episodes and fans can discover, watch, and buy them. This is an early MVP build. Features may change,
        and some services described below (for example payouts) are not connected yet.
      </p>
      <p>
        By creating an account, watching an episode, uploading content, or using any other part of Sakuga, you agree to
        these Terms, our <Link href="/privacy">Privacy Policy</Link>, and, if you upload content, our{" "}
        <Link href="/creator-agreement">Creator Agreement</Link>.
      </p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must give a valid email address and keep your password private. You are responsible for what happens under your account.</li>
        <li>Every account includes a creator channel. You can watch, buy, upload, or do all three with the same login.</li>
        <li>You must be at least 13 years old, or the minimum age where you live, to create an account. If you are under 18, you need permission from a parent or guardian.</li>
        <li>Tell us right away if you think someone else has accessed your account.</li>
      </ul>

      <h2>3. Watching episodes</h2>
      <ul>
        <li><strong>Free episodes</strong> are free to watch. At launch there are no ads on Sakuga.</li>
        <li><strong>Paid episodes</strong> are buy-once. When you buy one, you get a personal, non-transferable right to stream that episode through Sakuga for as long as it remains available on the platform.</li>
        <li>You may not download, copy, re-upload, resell, screen, or redistribute episodes, except where the law expressly allows it.</li>
        <li>We may remove episodes for legal reasons, moderation, or at the creator&apos;s request. If a paid episode is removed because of a creator violation or a rights dispute, we will try to make it right where practical and required by law.</li>
      </ul>

      <h2>4. Payments, pricing, and the 12% fee</h2>
      <ul>
        <li>Creators choose whether an episode is free or paid, and set their own price in US dollars. Current limits are $0.99 to $99.99 per episode.</li>
        <li>Sakuga charges a <strong>12% platform fee</strong> on each paid sale. The creator receives the other 88%, before any payment-processor or payout fees that may apply later.</li>
        <li>When no Stripe keys are configured, Sakuga runs in <strong>test mode</strong>. Test-mode checkout simulates a purchase, records the sale and creator earnings, and does not charge real money.</li>
        <li>When Stripe is connected, real payments are processed by Stripe. Sakuga does not store full card details. Prices, taxes, and currency rules may be updated before real payments go live.</li>
        <li>Payouts to creators are not connected yet. See the <Link href="/creator-agreement">Creator Agreement</Link> for details.</li>
      </ul>

      <h2>5. Content and ownership</h2>
      <p>
        Creators keep ownership of the episodes, artwork, music, and other content they upload. Sakuga does not claim
        ownership of your work. By uploading, you give Sakuga permission to host, store, transcode, display, and stream your
        content on the platform, as described in the <Link href="/creator-agreement">Creator Agreement</Link>.
      </p>
      <p>
        Sakuga does not allow uploads of copyrighted anime, fan art of protected characters, or other material that the
        uploader does not own or have permission to use. The demo shows on this site (Crimson Static, Ember Requiem, Neon
        Reverie, Heartbeat Alley) and all sample artwork and clips are original to this project.
      </p>

      <h2>6. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Upload or share content you do not have the right to upload or share.</li>
        <li>Harass, threaten, or promote hate against other people.</li>
        <li>Upload sexual content involving minors, or any content that is illegal.</li>
        <li>Try to bypass access controls, download paid videos, scrape the service, or disrupt the platform.</li>
        <li>Use Sakuga to distribute malware, spam, or misleading content.</li>
        <li>Misuse the Report or takedown tools with knowingly false claims.</li>
      </ul>

      <h2>7. Age ratings and safety</h2>
      <p>
        Creators must label each episode as <strong>All ages</strong>, <strong>13+</strong>, or <strong>18+</strong>. These
        labels help viewers decide what to watch, but they are not a guarantee of content. Parents and guardians should
        supervise younger viewers. Use the Report button on any episode page to flag content that is mislabeled or harmful.
      </p>

      <h2>8. Reporting and takedowns</h2>
      <p>
        Every published episode has a Report button for community issues. Rights holders can send a formal{" "}
        <Link href="/takedown">takedown request</Link>. We may remove content, restrict accounts, or close reports at our
        discretion. Creators cannot republish episodes that were taken down by an admin.
      </p>

      <h2>9. Suspension and termination</h2>
      <p>
        You can stop using Sakuga at any time. We may suspend or close accounts that break these Terms, create legal risk,
        or harm other users. Where reasonable, we will tell you why. Some records, such as purchase and payout history, may
        be kept where the law requires it.
      </p>

      <h2>10. Disclaimers and limitation of liability</h2>
      <p>
        Sakuga is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. This is an early build, so outages, missing
        episodes, or changes in features can happen. To the fullest extent allowed by law, Sakuga is not liable for indirect
        or consequential losses, lost profits, or lost data. Nothing in these Terms limits rights you have that cannot be
        limited by law.
      </p>

      <h2>11. Changes to these Terms</h2>
      <p>
        We may update these Terms as Sakuga grows. If we make a big change, we will post a notice on the site or email
        account holders before it takes effect. Continuing to use Sakuga after an update means you accept the new Terms.
      </p>

      <h2>12. Contact</h2>
      <p>
        Questions about these Terms? Email <strong>support@sakuga.example</strong>. This address is a placeholder for the
        demo build and must be replaced with the owner&apos;s real contact before launch.
      </p>
    </LegalShell>
  );
}
