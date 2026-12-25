import type { CSSProperties } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, FileText, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TakedownForm from "@/components/TakedownForm";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Takedown requests",
  description: "Send a copyright or ownership takedown request for content on Sakuga.",
  path: "/takedown",
});

export default async function TakedownPage() {
  const user = await getCurrentUser();
  const style = { "--accent": "#e11d48", "--accent-2": "#8b5cf6" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2">Rights holders</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Takedown <span className="font-brush font-normal text-rose-300">requests.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55 sm:text-base">
            If someone uploaded your work to Sakuga without permission, tell us here. We review every complete request and
            remove infringing episodes while a claim is verified.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <aside className="space-y-4">
            <div className="card p-5">
              <p className="eyebrow mb-3">How it works</p>
              <ol className="space-y-4">
                {[
                  { icon: FileText, title: "Send the form", text: "Include the Sakuga link or episode title, the original work, and a clear description." },
                  { icon: Clock, title: "We review", text: "The Sakuga team checks the claim and may hide the episode while we look. Reports go to the admin queue." },
                  { icon: CheckCircle2, title: "We act", text: "Valid claims lead to removal, and the uploader cannot republish. We reply by email." },
                ].map((step, i) => (
                  <li key={step.title} className="flex items-start gap-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/12 text-rose-200 ring-1 ring-rose-300/20">
                      <step.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">{i + 1}. {step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/45">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="card p-5">
              <p className="flex items-center gap-2 text-sm font-extrabold text-white">
                <ShieldCheck className="h-4 w-4 text-rose-300" aria-hidden="true" /> Not a copyright issue?
              </p>
              <p className="mt-2 text-xs leading-relaxed text-white/50">
                For harassment, mislabeled age ratings, spam, or other community problems, use the{" "}
                <strong className="font-bold text-white/75">Report</strong> button on the episode&apos;s watch page. It goes
                to the same review team and is faster for non-copyright issues.
              </p>
              <Link href="/browse" className="mt-3 inline-flex text-xs font-bold text-rose-200 underline underline-offset-4 hover:text-white">
                Find the episode
              </Link>
            </div>

            <div className="card p-5 text-xs leading-relaxed text-white/45">
              <p className="font-extrabold text-white/70">Good-faith requirement</p>
              <p className="mt-2">
                Knowingly false claims can harm creators and may have legal consequences. Only submit a request if you own
                the work or are authorized to act for its owner. You can read the full rules in our{" "}
                <Link href="/terms" className="font-semibold text-rose-200 underline underline-offset-2 hover:text-white">Terms of Service</Link>{" "}
                and{" "}
                <Link href="/creator-agreement" className="font-semibold text-rose-200 underline underline-offset-2 hover:text-white">Creator Agreement</Link>.
              </p>
            </div>
          </aside>

          <div>
            <h2 className="mb-4 text-lg font-extrabold tracking-tight text-white">Submit a takedown request</h2>
            <TakedownForm />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
