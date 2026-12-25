import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";

export const dynamic = "force-dynamic";

export const metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default async function NotFound() {
  const user = await getCurrentUser();
  return (
    <div className="page-glow flex min-h-screen flex-col">
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <p className="font-brush text-7xl leading-none text-white/15 sm:text-9xl">404</p>
        <h1 className="mt-1 font-brush text-4xl leading-tight text-white sm:text-5xl">Lost in the static.</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/55 sm:text-base">
          This page does not exist, or the episode was unpublished or removed. Try browsing the catalog instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/browse" className="btn btn-light btn-lg">
            <Compass className="h-4 w-4" aria-hidden="true" /> Browse episodes
          </Link>
          <Link href="/" className="btn btn-ghost btn-lg">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
