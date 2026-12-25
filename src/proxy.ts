import { NextResponse, type NextRequest } from "next/server";
import { REQUEST_ID_COOKIE, REQUEST_ID_HEADER, newRequestId, normalizeRequestId } from "@/lib/request-id";

/**
 * Give every page, server action, and API request one request id.
 * The id is forwarded to the server and returned in the response header.
 * Only document loads and server actions store it in a readable cookie, so
 * background prefetches and API calls cannot overwrite the id of the page the
 * friendly error screen should show. Next.js strips its internal RSC and
 * prefetch headers before the proxy runs, so we use fetch metadata instead
 * (with an Accept: text/html fallback for older browsers and plain HTTP clients).
 */
export function proxy(request: NextRequest) {
  const requestId = normalizeRequestId(request.headers.get(REQUEST_ID_HEADER)) || newRequestId();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_ID_HEADER, requestId);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(REQUEST_ID_HEADER, requestId);

  const isServerAction = request.method === "POST" && request.headers.has("next-action");
  const destination = request.headers.get("sec-fetch-dest");
  const accept = request.headers.get("accept") ?? "";
  const isDocument = destination === "document" || (destination === null && request.method === "GET" && accept.includes("text/html"));
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  const shouldRemember = isServerAction || (isDocument && !isApi);

  if (shouldRemember) {
    response.cookies.set(REQUEST_ID_COOKIE, requestId, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      maxAge: 60 * 60,
      secure: request.nextUrl.protocol === "https:",
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|demo/).*)"],
};
