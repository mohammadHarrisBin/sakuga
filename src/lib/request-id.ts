export const REQUEST_ID_HEADER = "x-request-id";
export const REQUEST_ID_COOKIE = "sakuga_request_id";

const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{8,80}$/;

/** Create a new unguessable request id. Falls back to a timestamp + random suffix. */
export function newRequestId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/** Accept an incoming id only when it is short and made of safe characters. */
export function normalizeRequestId(value: string | null | undefined): string {
  const trimmed = (value ?? "").trim();
  return REQUEST_ID_RE.test(trimmed) ? trimmed : "";
}

/** Read the request id header or make a new one. */
export function requestIdFromRequest(request: Request): string {
  return normalizeRequestId(request.headers.get(REQUEST_ID_HEADER)) || newRequestId();
}

/** Read the request id cookie from a Cookie header or document.cookie value. */
export function requestIdFromCookieHeader(cookieHeader: string | null | undefined): string {
  if (!cookieHeader) return "";
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== REQUEST_ID_COOKIE) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return normalizeRequestId(decodeURIComponent(raw));
    } catch {
      return "";
    }
  }
  return "";
}

export function requestIdFromDocumentCookie(cookie: string | null | undefined): string {
  return requestIdFromCookieHeader(cookie);
}
