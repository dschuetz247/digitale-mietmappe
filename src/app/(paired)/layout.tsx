import type { ReactNode } from "react";
import { DatabaseScope } from "@/components/database-scope";
import { SessionProvider } from "@/components/session-provider";
import { WORKING_COPY_DB } from "@/lib/domain/db";

/**
 * Everything a paired device uses: sign-in, home and the entry screens.
 * Their URLs are unchanged -- a route group adds no path segment. The
 * session provider lives here rather than on the root layout, because it
 * requests the session endpoint on every page it wraps and the demo must
 * make no request to the backend at all (add-demo-mode, task 1.2). The
 * server gate itself stays on the home page, which checks the session.
 */
export default function PairedLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <DatabaseScope name={WORKING_COPY_DB}>{children}</DatabaseScope>
    </SessionProvider>
  );
}
