import { headers } from "next/headers";
import { logError } from "./logger";
import { REQUEST_ID_HEADER, newRequestId, normalizeRequestId } from "./request-id";

/** Next.js uses thrown errors with these digests for redirect() and notFound(). */
function isNextControlFlow(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  if (typeof digest !== "string") return false;
  return digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND" || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK");
}

export async function currentRequestId(): Promise<string> {
  try {
    const list = await headers();
    return normalizeRequestId(list.get(REQUEST_ID_HEADER)) || newRequestId();
  } catch {
    return newRequestId();
  }
}

/**
 * Run a server action with the request id from the proxy. Unexpected errors are
 * logged as one JSON line with the same id, then rethrown so Next.js shows the
 * friendly error page.
 */
export async function runServerAction<T>(action: string, fn: (requestId: string) => Promise<T>): Promise<T> {
  const requestId = await currentRequestId();
  try {
    return await fn(requestId);
  } catch (error) {
    if (isNextControlFlow(error)) throw error;
    logError("server_action.error", error, { requestId, action });
    throw error;
  }
}
