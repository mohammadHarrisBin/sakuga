"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";

function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.focus();
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    document.body.removeChild(area);
  }
  return ok;
}

export default function ShareButton({
  url,
  title,
  className = "btn btn-ghost btn-sm",
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function copyLink() {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        ok = legacyCopy(url);
      } catch {
        ok = false;
      }
    }
    setState(ok ? "copied" : "error");
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setState("idle"), 2400);
  }

  const label = state === "copied" ? "Link copied" : state === "error" ? "Copy failed" : "Share";

  return (
    <button
      type="button"
      onClick={copyLink}
      className={className}
      aria-label={state === "copied" ? `Link copied for ${title}` : `Share ${title}`}
      title="Copy a direct link to this episode"
    >
      {state === "copied" ? (
        <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
      ) : (
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span aria-live="polite">{label}</span>
    </button>
  );
}
