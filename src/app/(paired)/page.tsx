import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CaseWorkspace } from "@/components/case-workspace";

/**
 * "It gates the deployed app" (D6) -- an unpaired device is sent to
 * sign-in. CaseWorkspace is section 5's minimal placeholder, not the
 * real home screen (section 8).
 */
export default async function Home() {
  const session = await auth();
  if (!session) {
    redirect("/sign-in");
  }
  // Suspense: the overview reads the open day from the URL (useSearchParams).
  return (
    <Suspense fallback={null}>
      <CaseWorkspace />
    </Suspense>
  );
}
