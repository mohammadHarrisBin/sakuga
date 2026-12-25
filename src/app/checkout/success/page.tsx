import type { CSSProperties } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { completeStripeCheckout } from "@/lib/payments";
import { getPublishedEpisode } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";

export const dynamic = "force-dynamic";

export const metadata = { title: "Checkout complete" };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; episode?: string }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const next = `/checkout/success?session_id=${encodeURIComponent(sp.session_id ?? "")}&episode=${encodeURIComponent(sp.episode ?? "")}`;
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);

  let error = "";
  if (!sp.session_id) {
    error = "Missing Stripe session id. If you canceled checkout, you have not been charged.";
  } else {
    const result = await completeStripeCheckout(sp.session_id, user.id);
    if (result.ok) redirect(`/watch/${result.episodeId}?purchased=1`);
    if (result.reason === "not_paid") {
      error = "Stripe has not confirmed this payment yet. If you completed payment, wait a moment and reload this page.";
    } else if (result.reason === "mismatch") {
      error = "This payment belongs to a different Sakuga account. Log in with the account you used at checkout.";
    } else if (result.reason === "unsupported") {
      error = "Stripe is not configured on this deployment. Use the test-mode checkout from the episode page.";
    } else {
      error = "We could not verify that checkout session. You have not been charged by this page.";
    }
  }

  const episode = sp.episode ? getPublishedEpisode(sp.episode) : null;
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-[62vh] w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="card w-full p-7 sm:p-9">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-400/15 text-amber-200">
            <AlertCircle className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">Checkout not confirmed</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {episode && (
              <Link href={`/checkout/${episode.id}`} className="btn btn-primary">
                <Loader2 className="h-4 w-4" aria-hidden="true" /> Try checkout again
              </Link>
            )}
            <Link href="/library" className="btn btn-ghost">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Go to library
            </Link>
          </div>
          <p className="mt-5 flex items-center justify-center gap-2 text-[11px] text-white/35">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" /> Paid episodes are only unlocked after Stripe confirms payment.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
