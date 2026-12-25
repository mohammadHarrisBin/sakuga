import fsp from "node:fs/promises";
import { withApiLogging } from "@/lib/api-log";
import { coverContentType, coverFilePath } from "@/lib/covers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ name: string }> };

export const GET = withApiLogging<Ctx>("GET /api/covers/[name]", async (_request, ctx) => {
  const { name } = await ctx.params;
  const file = coverFilePath(name);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const data = await fsp.readFile(file);
    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": coverContentType(name),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": String(data.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
});
