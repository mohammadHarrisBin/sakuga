"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Scale } from "lucide-react";

export default function TakedownForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!success || !successRef.current) return;
    successRef.current.scrollIntoView({ block: "center" });
    successRef.current.focus({ preventScroll: true });
  }, [success]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      contentUrl: String(fd.get("contentUrl") ?? ""),
      workTitle: String(fd.get("workTitle") ?? ""),
      description: String(fd.get("description") ?? ""),
      goodFaith: fd.get("goodFaith") === "on",
    };
    try {
      const res = await fetch("/api/takedowns", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not send your request.");
      setSuccess(data.message || "Takedown request received.");
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div ref={successRef} tabIndex={-1} className="card p-6 text-center outline-none sm:p-8" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold text-white">Request received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/60">{success}</p>
        <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-white/40">
          Keep the details of your request. If the work is removed, the uploader may be told why. You can send a
          follow-up from the same email address.
        </p>
        <button type="button" className="btn btn-ghost mt-5" onClick={() => setSuccess("")}>
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <Scale className="mt-0.5 h-5 w-5 shrink-0 text-fuchsia-300" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-white/55">
          Use this form for copyright or ownership claims. For community issues (harassment, misleading content), use the
          Report button on the episode page instead.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="td-name" className="label">
            Your full name
          </label>
          <input id="td-name" name="name" className="field" required minLength={2} maxLength={120} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="td-email" className="label">
            Email
          </label>
          <input id="td-email" name="email" type="email" className="field" required autoComplete="email" placeholder="you@example.com" />
        </div>
      </div>

      <div>
        <label htmlFor="td-content" className="label">
          Sakuga link or episode title
        </label>
        <input
          id="td-content"
          name="contentUrl"
          className="field"
          required
          maxLength={500}
          placeholder="https://sakuga.example/watch/ep_... or the episode title"
        />
      </div>

      <div>
        <label htmlFor="td-work" className="label">
          The work that was copied
        </label>
        <input
          id="td-work"
          name="workTitle"
          className="field"
          required
          maxLength={200}
          placeholder="Title, creator or rights holder, and where your original work is published"
        />
      </div>

      <div>
        <label htmlFor="td-description" className="label">
          Describe the infringement
        </label>
        <textarea
          id="td-description"
          name="description"
          className="field min-h-32 resize-y"
          required
          minLength={20}
          maxLength={4000}
          placeholder="What was copied? Which scenes, characters, or artwork? Add links or timestamps if they help."
        />
        <p className="hint">At least 20 characters. Be specific so we can review quickly.</p>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-white/65">
        <input
          type="checkbox"
          name="goodFaith"
          required
          className="mt-0.5 h-4 w-4 shrink-0 accent-fuchsia-500"
        />
        <span>
          I own the work, or I am authorized to act for its owner. I believe in good faith that the use on Sakuga is not
          authorized. I understand that false claims can have legal consequences.
        </span>
      </label>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full sm:w-auto">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Scale className="h-4 w-4" aria-hidden="true" />}
        {busy ? "Sending request…" : "Submit takedown request"}
      </button>
    </form>
  );
}
