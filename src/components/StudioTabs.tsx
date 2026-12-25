"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, LayoutDashboard, Upload, Wallet } from "lucide-react";

const TABS = [
  { href: "/studio", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/studio/episodes", label: "Episodes", icon: Clapperboard, exact: false },
  { href: "/studio/upload", label: "Upload", icon: Upload, exact: false },
  { href: "/studio/earnings", label: "Earnings", icon: Wallet, exact: false },
];

export default function StudioTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Creator Studio sections" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:gap-2">
      {TABS.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition sm:gap-2 sm:px-4 sm:text-[13px] ${
              active
                ? "bg-white text-[#0b0612] shadow-[0_10px_28px_-12px_rgba(255,255,255,0.55)]"
                : "border border-white/10 bg-white/[0.04] text-white/60 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <tab.icon className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
