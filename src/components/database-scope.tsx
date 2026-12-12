"use client";

import type { ReactNode } from "react";
import { selectDatabase } from "@/lib/domain/db";

/**
 * Chooses the database for every screen beneath it (add-demo-mode,
 * task 1.1). Selecting happens during render, before any child's effect
 * can reach the store, and selecting the database already chosen is a
 * no-op, so re-renders cost nothing.
 */
export function DatabaseScope({ name, children }: { name: string; children: ReactNode }) {
  if (typeof window !== "undefined") selectDatabase(name);
  return <>{children}</>;
}
