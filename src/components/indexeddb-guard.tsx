"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isIndexedDBAvailable } from "@/lib/domain/storage-availability";
import { de } from "@/lib/strings/de";

type Status = "checking" | "available" | "unavailable";

/**
 * Gates the whole app on IndexedDB actually working (task 2.4) --
 * checked once, at the root, because every screen depends on the
 * working copy. Blocks with an explicit message instead of silently
 * falling back to memory, which would break "written after every
 * entry without the tenant acting" without the tenant ever finding out
 * until the tab closes.
 *
 * The message lives in the string resource (`@/lib/strings/de`).
 */
export function IndexedDBGuard({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let cancelled = false;
    isIndexedDBAvailable().then((available) => {
      if (!cancelled) setStatus(available ? "available" : "unavailable");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return null;
  }

  if (status === "unavailable") {
    return (
      <main
        role="alert"
        className="flex flex-1 items-center justify-center p-8 text-center"
      >
        <p className="max-w-sm text-balance">{de.storageGuard.unavailable}</p>
      </main>
    );
  }

  return <>{children}</>;
}
