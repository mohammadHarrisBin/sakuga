"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, LayoutDashboard, LogOut, Menu, Shield, X } from "lucide-react";
import Logo from "./Logo";
import { NAV_LINKS } from "@/lib/site";
import { logoutAction } from "@/app/actions";
import { initials } from "@/lib/utils";
import type { HeaderUser } from "@/lib/header-user";

export default function Header({
  user,
  variant = "page",
}: {
  user: HeaderUser;
  variant?: "page" | "hero";
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const firstLink = menuRef.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !toggleRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const skipLink = (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-black focus:shadow-xl"
    >
      Skip to main content
    </a>
  );

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
      {NAV_LINKS.map((link) => {
        const active = isActive(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
              active ? "text-white" : "text-white/60 hover:text-white"
            }`}
          >
            {link.label}
            {active && (
              <span
                className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full"
                style={{ background: "linear-gradient(90deg, var(--accent, #e879f9), var(--accent-2, #a78bfa))" }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="hidden items-center gap-2 lg:flex">
      {user ? (
        <>
          <Link
            href="/library"
            className={`rounded-full px-3 py-2 text-[13px] font-semibold transition-colors ${
              isActive("/library") ? "text-white" : "text-white/60 hover:text-white"
            }`}
          >
            Library
          </Link>
          {user.role === "admin" && (
            <Link
              href="/admin"
              aria-label="Admin"
              title="Admin"
              className={`rounded-full p-2 transition-colors ${
                isActive("/admin") ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
              }`}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          <Link href="/studio" className="btn btn-ghost btn-sm">
            Studio
          </Link>
          <Link
            href="/studio"
            aria-label={`Account: ${user.displayName}`}
            title={user.displayName}
            className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-extrabold text-white ring-2 ring-white/15 transition hover:ring-white/40"
          >
            {initials(user.displayName)}
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Log out"
              title="Log out"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/55 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </>
      ) : (
        <>
          <Link href="/login" className="rounded-full px-3.5 py-2 text-[13px] font-semibold text-white/70 transition hover:text-white">
            Log in
          </Link>
          <Link href="/signup" className="btn btn-light btn-sm">
            Join Sakuga
          </Link>
        </>
      )}
    </div>
  );

  const mobileMenu = open ? (
    <div
      ref={menuRef}
      id="mobile-nav"
      className="absolute inset-x-0 top-full z-50 mx-4 mt-2 rounded-2xl border border-white/12 bg-[#0d0718]/95 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl lg:hidden"
    >
      <nav aria-label="Mobile navigation" className="flex flex-col">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            aria-current={isActive(link.href) ? "page" : undefined}
            className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
              isActive(link.href) ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        ))}
        <div className="my-2 h-px bg-white/10" />
        {user ? (
          <>
            <Link
              href="/library"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/75 hover:bg-white/5 hover:text-white"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" /> Library
            </Link>
            <Link
              href="/studio"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/75 hover:bg-white/5 hover:text-white"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Creator Studio
            </Link>
            {user.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/75 hover:bg-white/5 hover:text-white"
              >
                <Shield className="h-4 w-4" aria-hidden="true" /> Admin
              </Link>
            )}
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/5 px-4 py-3">
              <span className="truncate text-xs font-semibold text-white/65">Signed in as {user.displayName}</span>
              <form action={logoutAction}>
                <button type="submit" className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300 hover:text-rose-200">
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Log out
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2 p-1 pt-2">
            <Link href="/login" onClick={() => setOpen(false)} className="btn btn-ghost">
              Log in
            </Link>
            <Link href="/signup" onClick={() => setOpen(false)} className="btn btn-light">
              Join Sakuga
            </Link>
          </div>
        )}
      </nav>
    </div>
  ) : null;

  const bar = (
    <div className="relative flex items-center justify-between gap-3">
      <Logo />
      <div className="flex items-center gap-2">
        {nav}
        {account}
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/12 bg-white/5 text-white transition hover:bg-white/10 lg:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
      {mobileMenu}
    </div>
  );

  if (variant === "hero") {
    return (
      <div className="relative z-30">
        {skipLink}
        {bar}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#07040d]/80 backdrop-blur-xl">
      {skipLink}
      <div className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6 lg:px-8">{bar}</div>
    </header>
  );
}
