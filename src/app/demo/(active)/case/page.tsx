"use client";

import { Suspense } from "react";
import { CaseWorkspace } from "@/components/case-workspace";

/** The demo's home screen -- the same one a paired device sees, in demo mode. */
export default function DemoCasePage() {
  return (
    <Suspense fallback={null}>
      <CaseWorkspace />
    </Suspense>
  );
}
