"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";

type DemoAccount = { role: string; email: string; password: string };

export default function DemoAccounts({ accounts }: { accounts: readonly DemoAccount[] }) {
  const [filled, setFilled] = useState("");

  function fill(account: DemoAccount) {
    const setValue = (selector: string, value: string) => {
      const field = document.querySelector<HTMLInputElement>(selector);
      if (!field) return;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(field, value);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    };
    setValue("#email", account.email);
    setValue("#password", account.password);
    setFilled(account.email);
    document.querySelector<HTMLInputElement>("#password")?.focus();
  }

  return (
    <div className="mt-7 rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:p-4">
      <p className="flex items-center gap-2 px-0.5 text-xs font-extrabold uppercase tracking-[0.14em] text-white/55">
        <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> Demo accounts
      </p>
      <p className="mt-1.5 px-0.5 text-[11px] leading-relaxed text-white/40">
        Seeded for local testing. Pick an account to fill the form. Do not reuse these passwords in production.
      </p>
      <ul className="mt-3 grid gap-2">
        {accounts.map((account) => {
          const active = filled === account.email;
          return (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => fill(account)}
                aria-label={`Fill demo ${account.role} login`}
                className={`group flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-fuchsia-300/40 bg-fuchsia-500/10"
                    : "border-transparent bg-white/[0.04] hover:border-white/15 hover:bg-white/[0.07]"
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-white/80">{account.role}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10.5px] text-white/50">
                    {account.email} · {account.password}
                  </span>
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide transition ${
                    active
                      ? "bg-fuchsia-400/20 text-fuchsia-100"
                      : "bg-white/[0.06] text-white/50 group-hover:bg-white/15 group-hover:text-white"
                  }`}
                >
                  {active ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" /> Filled
                    </>
                  ) : (
                    "Use"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
