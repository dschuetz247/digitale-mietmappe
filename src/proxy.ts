import { NextResponse, type NextRequest } from "next/server";
import { isDemoOnly } from "@/lib/deployment";

/**
 * The demo-only gate (demo-mode/spec.md, demo-only-presentation, "A
 * deployment can be demo-only"). Without the flag every request passes
 * untouched. With it, only the landing page, the disclaimer and the demo
 * answer: the root shows the landing page, every other page leads there,
 * and every endpoint is not found before any handler runs -- so sign-in,
 * session and reminders cannot be reached even by calling them directly.
 */
export function proxy(request: NextRequest) {
  if (!isDemoOnly()) return NextResponse.next();

  const { pathname } = request.nextUrl;

  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return NextResponse.json({}, { status: 404 });
  }
  if (pathname === "/") {
    return NextResponse.rewrite(new URL("/start", request.url));
  }
  if (pathname === "/start" || pathname === "/demo" || pathname.startsWith("/demo/")) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  // Everything but the framework's static assets and files with an
  // extension (fonts, icons), which must keep loading on every page.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.\\w+$).*)"],
};
