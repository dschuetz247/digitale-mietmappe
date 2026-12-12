/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import {
  getRedirectUrl,
  getRewrittenUrl,
  isRewrite,
  unstable_doesMiddlewareMatch,
} from "next/experimental/testing/server";
import { config, proxy } from "@/proxy";

/**
 * demo-mode/spec.md (demo-only-presentation), "A deployment can be
 * demo-only": on such a deployment only the landing page, the disclaimer
 * and the demo answer; every other page leads to the landing page and every
 * endpoint is not found. Without the flag nothing is touched.
 */

const BASE = "https://example.test";
const request = (path: string, method = "GET") => new NextRequest(`${BASE}${path}`, { method });
const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

describe("proxy", () => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  describe("on a demo-only deployment", () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_DEMO_ONLY = "true";
    });

    it("shows the landing page at the root, keeping the root URL", () => {
      const response = proxy(request("/"));
      expect(isRewrite(response)).toBe(true);
      expect(getRewrittenUrl(response)).toBe(`${BASE}/start`);
    });

    it.each(["/start", "/demo", "/demo/case", "/demo/entries/new", "/demo/entries/abc"])(
      "lets %s through",
      (path) => {
        expect(passes(proxy(request(path)))).toBe(true);
      },
    );

    it.each(["/sign-in", "/entries/new", "/entries/abc", "/anything-else", "/demonstration"])(
      "sends %s to the landing page",
      (path) => {
        expect(getRedirectUrl(proxy(request(path)))).toBe(`${BASE}/`);
      },
    );

    it.each([
      ["/api/sign-in", "POST"],
      ["/api/auth/session", "GET"],
      ["/api/reminders", "POST"],
      ["/api/reminders/send", "POST"],
      ["/api/reminders/unsubscribe", "GET"],
      ["/api/health", "GET"],
    ])("answers %s (%s) as not found", async (path, method) => {
      const response = proxy(request(path, method));
      expect(response.status).toBe(404);
      expect(passes(response)).toBe(false);
    });
  });

  describe("on the full application", () => {
    beforeEach(() => {
      delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    });

    it.each(["/", "/sign-in", "/entries/new", "/demo", "/start", "/api/sign-in", "/api/health"])(
      "leaves %s untouched",
      (path) => {
        expect(passes(proxy(request(path)))).toBe(true);
      },
    );
  });

  describe("matcher", () => {
    it.each(["/", "/sign-in", "/demo/case", "/api/sign-in", "/api/auth/session"])("runs on %s", (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    });

    it.each(["/_next/static/chunks/app.js", "/_next/image?url=x", "/favicon.ico", "/_next/static/media/font.woff2"])(
      "skips the static asset %s",
      (url) => {
        expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
      },
    );
  });
});
