"use client";

import { useEffect, useState } from "react";
import ErrorPanel from "@/components/ErrorPanel";
import { requestIdFromDocumentCookie } from "@/lib/request-id";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [requestId, setRequestId] = useState("");

  useEffect(() => {
    const id = requestIdFromDocumentCookie(document.cookie);
    setRequestId(id);
    // Structured client-side line; the same request id is in the server log.
    console.error(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: "error",
        event: "page.error",
        requestId: id || null,
        digest: error.digest ?? null,
        message: error.message,
      }),
    );
  }, [error]);

  return <ErrorPanel requestId={requestId} digest={error.digest} onRetry={reset} />;
}
