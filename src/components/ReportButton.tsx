"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { REPORT_REASONS } from "@/lib/site";

export default function ReportButton({
  episodeId,
  episodeTitle,
  loggedIn,
}: {
  episodeId: string;
  episodeTitle: string;
  loggedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      const target =
        dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        dialogRef.current?.querySelector<HTMLElement>("select, textarea, button");
      target?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [open]);

  function close() {
    setOpen(false);
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/episodes/${encodeURIComponent(episodeId)}/report`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ episodeId, reason, details, email }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not send the report.");
      setSuccess(data.message || "Report received. Our team will review this episode.");
      setDetails("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSuccess("");
          setError("");
        }}
        className="btn btn-ghost btn-sm text-white/70 hover:text-white"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        Report
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          aria-describedby="report-dialog-desc"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/12 bg-[#0f091b] p-6 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)] outline-none"
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close report dialog"
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {success ? (
              <div className="py-4 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 id="report-dialog-title" className="mt-4 text-xl font-extrabold text-white">
                  Report received
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{success}</p>
                <button type="button" onClick={close} autoFocus className="btn btn-primary mt-6 w-full">
                  Close
                </button>
              </div>
            ) : (
              <>
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-300">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 id="report-dialog-title" className="text-xl font-extrabold tracking-tight text-white">
                  Report this episode
                </h2>
                <p id="report-dialog-desc" className="mt-1.5 text-sm text-white/50">
                  {episodeTitle}. Tell us what is wrong. Reports go to the Sakuga review team.
                </p>

                <form onSubmit={submit} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="report-reason" className="label">
                      Reason
                    </label>
                    <select
                      id="report-reason"
                      data-autofocus
                      className="field"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                    >
                      {REPORT_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="report-details" className="label">
                      Details {reason === "Other" ? "(required)" : "(optional)"}
                    </label>
                    <textarea
                      id="report-details"
                      className="field min-h-24 resize-y"
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      maxLength={2000}
                      placeholder="What should we look at? Add links or timestamps if they help."
                      required={reason === "Other"}
                    />
                  </div>
                  {!loggedIn && (
                    <div>
                      <label htmlFor="report-email" className="label">
                        Your email (optional)
                      </label>
                      <input
                        id="report-email"
                        type="email"
                        className="field"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                      <p className="hint">We only use this if we need to ask a follow-up question.</p>
                    </div>
                  )}
                  {error && (
                    <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                      {error}
                    </p>
                  )}
                  <button type="submit" disabled={busy} className="btn btn-primary w-full">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Flag className="h-4 w-4" aria-hidden="true" />}
                    {busy ? "Sending…" : "Send report"}
                  </button>
                  <p className="text-center text-[11px] leading-relaxed text-white/35">
                    False reports can lead to account limits. For copyright claims, use the{" "}
                    <a href="/takedown" className="underline underline-offset-2 hover:text-white/60">
                      takedown request form
                    </a>
                    .
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
