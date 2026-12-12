import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cardVariants } from "@/components/ui/card";
import { isDemoOnly } from "@/lib/deployment";
import { de } from "@/lib/strings/de";

/**
 * The landing page of a demo-only deployment (demo-mode/spec.md,
 * demo-only-presentation): the name, what the demo shows, and one way in
 * -- to the disclaimer, never straight to a case. Outside the paired route
 * group, so it requests no session and shows no support chat. The full
 * application has no landing page and sends a visitor to sign-in.
 */
export default function StartPage() {
  if (!isDemoOnly()) redirect("/sign-in");

  const t = de.landing;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-gradient mt-4 text-4xl leading-tight font-bold">{de.meta.title}</h1>
      <div className={`${cardVariants()} flex flex-col gap-4`}>
        <p className="font-heading text-lg leading-snug font-semibold">{t.tagline}</p>
        {/* Small print under the tagline (visual-design/spec.md): 14 px. */}
        <p className="text-muted-foreground text-sm">{t.description}</p>
        <Link href="/demo" className={buttonVariants({ size: "pill" })}>
          {t.start}
        </Link>
      </div>
    </main>
  );
}
