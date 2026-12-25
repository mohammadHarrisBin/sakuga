import { withApiLogging } from "@/lib/api-log";
import { checkHealth } from "@/lib/health";
import { REQUEST_ID_HEADER } from "@/lib/request-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public readiness check: database and storage status, no secrets. */
export const GET = withApiLogging("GET /api/health", async (_request, _ctx, requestId) => {
  const report = checkHealth();
  return Response.json(
    { ...report, requestId },
    {
      status: report.status === "error" ? 503 : 200,
      headers: { "Cache-Control": "no-store", [REQUEST_ID_HEADER]: requestId },
    },
  );
});
