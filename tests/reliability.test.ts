import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import ErrorPanel from "@/components/ErrorPanel";
import { proxy } from "@/proxy";
import { withApiLogging } from "@/lib/api-log";
import { logError, sanitizeLogFields } from "@/lib/logger";
import {
  REQUEST_ID_COOKIE,
  REQUEST_ID_HEADER,
  newRequestId,
  normalizeRequestId,
  requestIdFromCookieHeader,
  requestIdFromDocumentCookie,
} from "@/lib/request-id";

describe("request ids", () => {
  it("creates valid ids and rejects unsafe incoming values", () => {
    expect(newRequestId()).toMatch(/^[A-Za-z0-9._:-]{8,80}$/);
    expect(normalizeRequestId("req-abc-12345678")).toBe("req-abc-12345678");
    expect(normalizeRequestId("short")).toBe("");
    expect(normalizeRequestId("bad id with spaces")).toBe("");
    expect(normalizeRequestId("<script>alert(1)</script>")).toBe("");
    expect(normalizeRequestId(null)).toBe("");
  });

  it("reads the request id cookie from document.cookie and Cookie headers", () => {
    const id = "req-cookie-12345678";
    expect(requestIdFromDocumentCookie(`theme=dark; ${REQUEST_ID_COOKIE}=${id}; other=1`)).toBe(id);
    expect(requestIdFromCookieHeader(`${REQUEST_ID_COOKIE}=${encodeURIComponent(id)}`)).toBe(id);
    expect(requestIdFromCookieHeader("theme=dark")).toBe("");
    expect(requestIdFromCookieHeader(null)).toBe("");
  });
});

describe("request id proxy", () => {
  it("sets the header on every request, but stores the cookie only for pages and actions", () => {
    const doc = proxy(
      new NextRequest("https://sakuga.example.com/browse", {
        headers: { "x-request-id": "req-doc-12345678", "sec-fetch-dest": "document", accept: "text/html" },
      }),
    );
    expect(doc.headers.get(REQUEST_ID_HEADER)).toBe("req-doc-12345678");
    expect(doc.cookies.get(REQUEST_ID_COOKIE)?.value).toBe("req-doc-12345678");

    // Older browsers and plain HTTP clients have no fetch metadata; Accept is the fallback.
    const fallback = proxy(new NextRequest("https://sakuga.example.com/", { headers: { accept: "text/html" } }));
    expect(fallback.headers.get(REQUEST_ID_HEADER)).toMatch(/^[A-Za-z0-9._:-]{8,80}$/);
    expect(fallback.cookies.get(REQUEST_ID_COOKIE)?.value).toBe(fallback.headers.get(REQUEST_ID_HEADER));

    // Prefetches and RSC requests get a header but must not overwrite the page cookie.
    const prefetch = proxy(
      new NextRequest("https://sakuga.example.com/browse?_rsc=abc", { headers: { "sec-fetch-dest": "empty", accept: "*/*" } }),
    );
    expect(prefetch.headers.get(REQUEST_ID_HEADER)).toBeTruthy();
    expect(prefetch.cookies.get(REQUEST_ID_COOKIE)).toBeUndefined();

    const rsc = proxy(new NextRequest("https://sakuga.example.com/browse", { headers: { rsc: "1" } }));
    expect(rsc.headers.get(REQUEST_ID_HEADER)).toBeTruthy();
    expect(rsc.cookies.get(REQUEST_ID_COOKIE)).toBeUndefined();

    const api = proxy(new NextRequest("https://sakuga.example.com/api/health", { headers: { accept: "text/html" } }));
    expect(api.headers.get(REQUEST_ID_HEADER)).toBeTruthy();
    expect(api.cookies.get(REQUEST_ID_COOKIE)).toBeUndefined();

    const action = proxy(
      new NextRequest("https://sakuga.example.com/admin", {
        method: "POST",
        headers: { "next-action": "abc", "x-request-id": "req-act-12345678", "sec-fetch-dest": "empty" },
      }),
    );
    expect(action.cookies.get(REQUEST_ID_COOKIE)?.value).toBe("req-act-12345678");
  });
});

describe("structured logger", () => {
  it("redacts secret-like fields and keeps useful values", () => {
    const clean = sanitizeLogFields({
      requestId: "req-log-12345678",
      password: "hunter2",
      nested: { token: "abc", apiKey: "sk_live_123", note: "ok" },
      error: { message: "boom", secret: "nope" },
    });
    expect(clean.requestId).toBe("req-log-12345678");
    expect(clean.password).toBe("[redacted]");
    expect((clean.nested as Record<string, unknown>).token).toBe("[redacted]");
    expect((clean.nested as Record<string, unknown>).apiKey).toBe("[redacted]");
    expect((clean.nested as Record<string, unknown>).note).toBe("ok");
    expect((clean.error as Record<string, unknown>).secret).toBe("[redacted]");
  });

  it("writes one JSON line with the request id", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      logError("server_action.error", new Error("test failure"), { requestId: "req-json-12345678", action: "testAction" });
      expect(spy).toHaveBeenCalledTimes(1);
      const line = JSON.parse(String(spy.mock.calls[0][0])) as Record<string, unknown>;
      expect(line.level).toBe("error");
      expect(line.event).toBe("server_action.error");
      expect(line.requestId).toBe("req-json-12345678");
      expect(line.action).toBe("testAction");
      expect((line.error as Record<string, unknown>).message).toBe("test failure");
      expect(typeof line.ts).toBe("string");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("API error logging wrapper", () => {
  it("echoes the request id and sets it on successful responses", async () => {
    const handler = withApiLogging("GET /test", async (_request, _ctx, requestId) => Response.json({ ok: true, requestId }));
    const response = await handler(new Request("http://localhost/test", { headers: { [REQUEST_ID_HEADER]: "req-ok-12345678" } }), {});
    expect(response.status).toBe(200);
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe("req-ok-12345678");
    expect(await response.json()).toEqual({ ok: true, requestId: "req-ok-12345678" });
  });

  it("catches unexpected errors, returns request id JSON, and logs a structured line", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const handler = withApiLogging("POST /test", async () => {
        throw new Error("database exploded");
      });
      const response = await handler(
        new Request("http://localhost/test", { method: "POST", headers: { [REQUEST_ID_HEADER]: "req-fail-12345678" } }),
        {},
      );
      expect(response.status).toBe(500);
      expect(response.headers.get(REQUEST_ID_HEADER)).toBe("req-fail-12345678");
      const body = (await response.json()) as { error: string; requestId: string };
      expect(body.requestId).toBe("req-fail-12345678");
      expect(body.error).toMatch(/contact support/i);
      expect(body.error).toMatch(/request ID/);
      expect(body.error).not.toContain("database exploded");

      const logged = spy.mock.calls.map((call) => String(call[0]));
      const entry = logged
        .map((line) => {
          try {
            return JSON.parse(line) as Record<string, unknown>;
          } catch {
            return null;
          }
        })
        .find((item) => item && item.event === "api.unhandled_error");
      expect(entry).toBeTruthy();
      expect(entry?.requestId).toBe("req-fail-12345678");
      expect(entry?.route).toBe("POST /test");
      expect(entry?.method).toBe("POST");
      expect(entry?.path).toBe("/test");
      expect((entry?.error as Record<string, unknown>).message).toBe("database exploded");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("friendly error panel", () => {
  it("shows the request id and a way to contact support", () => {
    const html = renderToStaticMarkup(React.createElement(ErrorPanel, { requestId: "req-err-12345678", digest: "DIGEST-1", onRetry: () => {} }));
    expect(html).toContain("Request ID");
    expect(html).toContain("req-err-12345678");
    expect(html).toContain("Try again");
    expect(html).toContain('href="/contact"');
    expect(html).toContain("Contact support");
    expect(html).toContain("DIGEST-1");
    expect(html).toContain('data-testid="error-request-id"');
  });

  it("shows a clear fallback when the id is not available", () => {
    const html = renderToStaticMarkup(React.createElement(ErrorPanel, { requestId: "" }));
    expect(html).toContain("unavailable");
    expect(html).not.toContain("<button");
  });

  it("error.tsx reads the request id cookie and logs it", () => {
    const source = require("node:fs").readFileSync(require("node:path").join(process.cwd(), "src/app/error.tsx"), "utf8") as string;
    expect(source).toContain("requestIdFromDocumentCookie(document.cookie)");
    expect(source).toContain("ErrorPanel");
    expect(source).toContain("requestId");
  });
});
