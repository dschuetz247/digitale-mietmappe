"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EntryForm } from "@/components/entry-form";
import { getWorkingCopySummary } from "@/lib/domain/store";
import { useAppMode } from "@/components/app-mode";

function EntriesNewInner() {
  const router = useRouter();
  const { routes } = useAppMode();
  const [caseId, setCaseId] = useState<string | "loading" | undefined>("loading");

  useEffect(() => {
    getWorkingCopySummary().then((summary) => {
      if (!summary) {
        router.replace(routes.home);
        return;
      }
      setCaseId(summary.case.id);
    });
  }, [router, routes.home]);

  if (caseId === "loading" || !caseId) return null;
  return <EntryForm caseId={caseId} />;
}

export default function EntriesNewPage() {
  return (
    <Suspense fallback={null}>
      <EntriesNewInner />
    </Suspense>
  );
}
