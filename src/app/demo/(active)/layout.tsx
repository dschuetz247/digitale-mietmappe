"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppModeProvider, DEMO_ROUTES, type AppMode } from "@/components/app-mode";
import { selectDatabase } from "@/lib/domain/db";
import { getWorkingCopySummary } from "@/lib/domain/store";
import { currentDemoId, demoDatabaseName, endDemo, holdDemoLock } from "@/lib/demo/session";
import { loadDemoCase } from "@/lib/demo/fixture";
import { entryRoute } from "@/lib/deployment";
import { de } from "@/lib/strings/de";

/**
 * Every running demo screen (demo-mode/spec.md, C75). No session provider
 * and no server gate: nothing here calls the backend. The database is the
 * tab's own demo database, named from its `sessionStorage` marker, and is
 * held by a Web Lock for the life of the page so another tab's cleanup
 * never deletes it. On first use the fictional case is loaded into it; a
 * reload finds it there. Without a marker -- a closed tab reopened, or a
 * deep link -- there is no demo, so it returns to the disclaimer.
 */
export default function DemoLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const releaseLock = useRef<() => void>(() => {});

  useEffect(() => {
    const id = currentDemoId();
    if (!id) {
      router.replace("/demo");
      return;
    }
    const name = demoDatabaseName(id);
    selectDatabase(name);
    const release = holdDemoLock(name);
    releaseLock.current = release;

    let cancelled = false;
    (async () => {
      if (!(await getWorkingCopySummary())) await loadDemoCase(new Date());
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
      // Each run releases its own lock, so a re-run (React runs effects
      // twice in development) never leaves an extra lock held.
      release();
    };
  }, [router]);

  const mode = useMemo<AppMode>(
    () => ({
      demo: true,
      routes: DEMO_ROUTES,
      endDemo: async () => {
        await endDemo(releaseLock.current);
        router.push(entryRoute());
      },
    }),
    [router],
  );

  return (
    <AppModeProvider value={mode}>
      <div
        role="region"
        aria-label={de.demo.banner}
        // Under the sticky header, and above every sheet: the demo is never mistaken for a real case.
        className="bg-status-gap/95 text-background sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-[60] flex items-center justify-between gap-2 px-4 py-2 backdrop-blur-md"
      >
        <p className="flex items-center gap-2 font-semibold">
          <FlaskConical aria-hidden="true" className="hidden size-4 shrink-0 min-[380px]:block" />
          {de.demo.banner}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="border-background text-background bg-transparent hover:bg-background/10"
          onClick={mode.endDemo}
        >
          {de.demo.end}
        </Button>
      </div>
      {ready ? children : <p className="mx-auto w-full max-w-sm px-4 py-6">{de.demo.preparing}</p>}
    </AppModeProvider>
  );
}
