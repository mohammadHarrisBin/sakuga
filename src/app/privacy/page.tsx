import Link from "next/link";
import LegalShell from "@/components/LegalShell";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "How Sakuga handles account, purchase, upload, and watch data.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      intro="This policy explains what Sakuga collects, why we collect it, and how we protect it. We try to keep it short and plain."
    >
      <h2>1. What we collect</h2>
      <ul>
        <li><strong>Account data:</strong> your email address, display name, password (stored only as a bcrypt hash), account role, and sign-up date.</li>
        <li><strong>Channel data:</strong> your channel name, channel slug, bio, colors, payout method, and payout details you choose to save.</li>
        <li><strong>Activity data:</strong> episodes you save to your library, creators you follow, purchases, and your viewing counts.</li>
        <li><strong>Creator content:</strong> episode titles, descriptions, genres, age ratings, prices, cover images, video files, and their technical metadata (such as duration).</li>
        <li><strong>Safety data:</strong> reports you send, takedown requests (including your name, email, and claim details), and moderation actions.</li>
        <li><strong>Session data:</strong> a random session token. We store only a hash of it on our servers, in an httpOnly cookie in your browser.</li>
      </ul>

      <h2>2. How we use data</h2>
      <ul>
        <li>To create and secure your account, log you in, and keep your library, follows, and purchases.</li>
        <li>To run the creator studio: store uploads, show episodes, calculate the 12% fee and your 88% share, and record test-mode or Stripe sales.</li>
        <li>To review reports and takedown requests and keep the platform safe.</li>
        <li>To count views and show basic creator stats such as total views and sales.</li>
        <li>To reply to you when you contact us.</li>
      </ul>
      <p>We do not sell your personal data. At launch there are no advertising networks or third-party trackers on Sakuga.</p>

      <h2>3. Cookies</h2>
      <p>
        Sakuga uses one essential cookie, <strong>sakuga_session</strong>, to keep you logged in. It is httpOnly, same-site,
        and lasts up to 30 days. We do not use advertising or analytics cookies in this build.
      </p>

      <h2>4. Payments</h2>
      <p>
        When Stripe is configured, checkout is handled by Stripe on its hosted payment page. Sakuga does not receive or store
        full card numbers. We receive confirmation that payment succeeded and the amount paid. When Stripe is not
        configured, Sakuga runs in test mode: the test card values shown on the checkout page are fixed examples and are
        not sent anywhere. The simulated purchase and its accounting records are stored in our database.
      </p>

      <h2>5. Video and image storage</h2>
      <p>
        Uploaded videos are stored using the storage adapter configured for this deployment. In local mode, files stay on
        the server&apos;s disk and are delivered only through an access-checked streaming route. In Bunny Stream mode, video
        files and playback are handled by Bunny.net under its own privacy and security terms. Uploaded cover images are
        stored on the server and served from a public URL so episode cards can load. Demo key art and clips ship with the
        application as static files.
      </p>

      <h2>6. Who can see what</h2>
      <ul>
        <li>Your display name, channel name, bio, published shows, and episode details are public.</li>
        <li>Your email address, password hash, payout details, and saved library are not shown publicly.</li>
        <li>Creators can see the buyer&apos;s display name and the amounts for sales of their own episodes. Admins can see reports, takedown claims, and the moderation queue.</li>
        <li>Reports and takedown requests are visible to admins. Reports may be sent without logging in.</li>
      </ul>

      <h2>7. Security and retention</h2>
      <p>
        Passwords are hashed with bcrypt. Session tokens are random and stored as hashes. Paid video streams require a
        signed-in buyer, the creator, or an admin. No system is perfectly secure, so use a unique password. We keep account
        and purchase records while your account is active and as long as needed for legal, accounting, and safety reasons.
      </p>

      <h2>8. Your choices and rights</h2>
      <p>
        You can update your library and follows at any time, and creators can edit, unpublish, or delete their episodes.
        Depending on where you live, you may have the right to access, correct, export, or delete your personal data, or to
        object to certain processing. Email us and we will respond as required by law. Some purchase and moderation records
        may be kept where we have a legal obligation or legitimate need.
      </p>

      <h2>9. Children</h2>
      <p>
        Sakuga is not directed to children under 13. We do not knowingly collect personal data from children under 13. If
        you believe a child has created an account, contact us and we will delete it. Episodes rated 13+ or 18+ are
        intended for older viewers and are labeled by their creators.
      </p>

      <h2>10. Changes and contact</h2>
      <p>
        We may update this policy as the platform changes. Material changes will be posted on this page with a new date.
        For privacy questions or requests, email <strong>support@sakuga.example</strong>. This address is a placeholder for
        the demo build and must be replaced before launch. See also our <Link href="/terms">Terms of Service</Link>.
      </p>
    </LegalShell>
  );
}
