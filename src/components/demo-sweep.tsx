"use client";

import { useEffect } from "react";
import { sweepClosedDemos } from "@/lib/demo/session";

/**
 * On every load, paired or demo, deletes the databases of demos whose tab
 * has closed (demo-mode/spec.md: "deleted the next time the application
 * loads in that browser"). Renders nothing.
 */
export function DemoSweep() {
  useEffect(() => {
    sweepClosedDemos().catch(() => {});
  }, []);
  return null;
}
