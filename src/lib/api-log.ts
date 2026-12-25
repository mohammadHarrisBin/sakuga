import { logError, logEvent } from "./logger";
import { REQUEST_ID_HEADER, newRequestId, normalizeRequestId } from "./request-id";

type ApiHandler<Ctx> = (request: Request, ctx: Ctx, requestId: string) => Promise<Response>;

/**
 * Wrap an API route so every response carries a request id and every failure is
 * logged as one structured JSON line. Unexpected errors return a friendly JSON
 * body with the same request id instead of a stack trace.
 */
export function withApiLogging<Ctx = unknown>(route: string, handler: ApiHandler<Ctx>) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    const requestId = normalizeRequestId(request.headers.get(REQUEST_ID_HEADER)) || newRequestId();
    const started = Date.now();
    let pathname = "";
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      pathname = "";
    }
    const base = { requestId, route, method: request.method, path: pathname };

    try {
      const response = await handler(request, ctx, requestId);
      if (!response.headers.has(REQUEST_ID_HEADER)) response.headers.set(REQUEST_ID_HEADER, requestId);
      const durationMs = Date.now() - started;
      if (response.status >= 500) {
        logEvent("error", "api.response_failed", { ...base, status: response.status, durationMs });
      } else if (response.status >= 400) {
        logEvent("warn", "api.request_failed", { ...base, status: response.status, durationMs });
      }
      return response;
    } catch (error) {
      const durationMs = Date.now() - started;
      logError("api.unhandled_error", error, { ...base, durationMs });
      return Response.json(
        {
          error: "Something went wrong on our side. If this keeps happening, contact support and include this request ID.",
          requestId,
        },
        { status: 500, headers: { [REQUEST_ID_HEADER]: requestId, "Cache-Control": "no-store" } },
      );
    }
  };
}
