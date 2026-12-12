import { NextResponse } from "next/server";

/**
 * Liveness check only — deliberately holds no case content and touches
 * no store. See platform-storage/spec.md: the backend's only jobs are
 * sign-in codes and the reminder opt-in, both under /api elsewhere.
 */
export function GET() {
  return NextResponse.json({ status: "ok" });
}
