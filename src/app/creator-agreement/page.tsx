import Link from "next/link";
import LegalShell from "@/components/LegalShell";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Creator Agreement",
  description: "Terms for creators who upload and sell original episodes on Sakuga.",
  path: "/creator-agreement",
});

export default function CreatorAgreementPage() {
  return (
    <LegalShell
      eyebrow="For creators"
      title="Creator Agreement"
      intro="This agreement covers what you upload to Sakuga, how you get paid, and what we expect from each other. The short version: only upload what you own, set your own price, and keep 88% of paid sales."
    >
      <h2>1. Your account and channel</h2>
      <p>
        Every Sakuga account includes a creator channel and access to Creator Studio. You are responsible for your uploads
        and for keeping your login secure. You must be old enough to enter a binding contract in your country. If you
        upload on behalf of a studio or circle, you confirm that you are allowed to act for it.
      </p>

      <h2>2. Only upload what you own</h2>
      <p>This is the most important rule. When you upload an episode or cover, you promise that:</p>
      <ul>
        <li>You created the episode, or you have written permission from everyone who owns it.</li>
        <li>You own or have the right to use everything inside it: characters, animation, music, voices, sound effects, fonts, logos, and cover art.</li>
        <li>You are not uploading another studio&apos;s anime, a fan animation of someone else&apos;s copyrighted characters, a re-upload of a TV episode, or anything else you do not have rights to publish.</li>
        <li>Your episode does not break any law or anyone else&apos;s rights, including privacy and publicity rights.</li>
      </ul>
      <p>
        Sakuga may ask for proof of ownership during a dispute. If you cannot show that you own the content, we may remove
        it.
      </p>

      <h2>3. Your ownership and the permission you give Sakuga</h2>
      <p>
        You keep all ownership of your work. This agreement does not transfer your copyright to Sakuga. You give Sakuga a
        worldwide, non-exclusive, royalty-free license to host, store, transcode, copy, display, stream, and promote your
        uploaded episodes and covers on Sakuga and in Sakuga&apos;s own promotional materials, for as long as you keep them
        on the platform and for a reasonable time after removal for backups and records. This license ends when your content
        is removed from active use, except where the law requires us to keep records.
      </p>
      <p>
        You can publish the same episode on other platforms. Sakuga is non-exclusive. You cannot, however, re-upload other
        people&apos;s work here.
      </p>

      <h2>4. Episode requirements</h2>
      <ul>
        <li><strong>Length:</strong> each episode must be 25 minutes (1,500 seconds) or shorter. We check the duration on your device and again on our server.</li>
        <li><strong>Formats:</strong> MP4, MOV, M4V, or WebM. File size is limited by the deployment&apos;s configured limit (300 MB by default; see <span className="font-mono text-xs">MAX_UPLOAD_MB</span>).</li>
        <li><strong>Details:</strong> each upload needs a title, description, genre, cover image (JPG, PNG, or WebP, up to 8 MB), age rating, and a show.</li>
        <li><strong>Age rating:</strong> choose All ages, 13+, or 18+ honestly. Mislabeling can lead to removal.</li>
        <li><strong>Samples:</strong> the seeded demo episodes use short sample clips. Real episodes you upload should be complete episodes.</li>
      </ul>

      <h2>5. Pricing and your 88% share</h2>
      <ul>
        <li>You decide if an episode is <strong>free</strong> or <strong>paid</strong>. Free episodes are free for everyone at launch; there are no ads.</li>
        <li>Paid episodes are <strong>buy-once</strong>. Fans pay your price once and keep access in their library. Current allowed prices are $0.99 to $99.99 in USD.</li>
        <li>Sakuga keeps a <strong>12% platform fee</strong> on each paid sale. You receive the remaining <strong>88%</strong>. Example: on a $2.99 sale, Sakuga keeps $0.36 and you earn $2.63.</li>
        <li>We may adjust prices only to fix obvious errors, and we will not change the price of a completed purchase.</li>
        <li>Sales are recorded when checkout completes. In test mode (no Stripe keys configured), sales are simulated and no real money is charged or owed.</li>
        <li>Sakuga does not guarantee any sales or income.</li>
      </ul>

      <h2>6. Payouts are coming soon</h2>
      <p>
        Cashouts are not connected in this build. Your earnings balance is tracked in Creator Studio, and you can store your
        preferred payout method and details now. When payouts launch (for example through Stripe or PayPal), we may need to
        verify your identity, tax information, and bank or wallet details before sending money. Nothing on the earnings
        page is a promise that a cashout can be made today.
      </p>

      <h2>7. Moderation and takedowns</h2>
      <ul>
        <li>Anyone can report an episode. Rights holders can send a formal <Link href="/takedown">takedown request</Link>.</li>
        <li>Admins review reports and takedown requests and can remove an episode. A removed episode is hidden from viewers, its player is blocked, and you cannot edit or republish it.</li>
        <li>You can unpublish or delete your own episodes at any time. Deleting removes the video file from active storage.</li>
        <li>If you delete or unpublish an episode that fans already paid for, buyers may lose access. We may treat repeated deletion of paid episodes as a breach of this agreement.</li>
        <li>Repeated copyright violations or harmful uploads can lead to suspension or closure of your account.</li>
      </ul>

      <h2>8. Copyright claims and disputes</h2>
      <p>
        If someone claims your upload infringes their rights, we may contact you, hide the episode while we review, or take
        it down. If you believe a takedown was a mistake, reply to our email with details and proof of ownership. If we
        receive repeated valid claims about your uploads, we will remove the content and may close your account.
      </p>

      <h2>9. Taxes and records</h2>
      <p>
        You are responsible for any taxes on your earnings. Sakuga keeps records of paid sales, fees, and net amounts shown
        in Creator Studio. Before real payouts start, we may ask for the information needed to report and process payments.
      </p>

      <h2>10. Ending this agreement</h2>
      <p>
        You can stop using Creator Studio at any time. This agreement ends when your account is closed, but sections about
        ownership, takedowns, payments already earned, and legal records survive. We may update this agreement as Sakuga
        grows and will give notice of material changes.
      </p>

      <h2>11. Contact</h2>
      <p>
        Questions about this agreement? Email <strong>support@sakuga.example</strong>. This address is a placeholder for the
        demo build and must be replaced before launch. See also our <Link href="/terms">Terms of Service</Link> and{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </LegalShell>
  );
}
