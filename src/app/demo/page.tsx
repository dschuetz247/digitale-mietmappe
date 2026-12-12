"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cardVariants } from "@/components/ui/card";
import { beginDemo } from "@/lib/demo/session";
import { entryRoute, isDemoOnly } from "@/lib/deployment";
import { de } from "@/lib/strings/de";

/**
 * The disclaimer before the demo (demo-mode/spec.md, C75): what the
 * participant notice says, for a visitor who has not received it. Nothing
 * is stored until the visitor chooses to start; going back leaves no
 * demo database behind.
 */

const t = de.demo.disclaimer;

export default function DemoDisclaimerPage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-gradient mt-2 text-3xl leading-tight font-bold">{t.title}</h1>
      <p className="text-muted-foreground">{t.intro}</p>

      {/* Small print under larger headings (visual-design/spec.md): 12 px. */}
      <section className={`${cardVariants()} flex flex-col gap-2`}>
        <h2 className="text-lg font-semibold">{t.pointsHeading}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-4">
          {Object.entries(t.points).map(([key, text]) => (
            <li key={key} className="text-xs leading-relaxed">
              {text}
              {key === "notForRealDefect" && !isDemoOnly() && <> {t.pairing}</>}
            </li>
          ))}
        </ul>
      </section>

      <section className={`${cardVariants()} flex flex-col gap-2`}>
        <h2 className="text-lg font-semibold">{t.liabilityHeading}</h2>
        <p className="text-muted-foreground text-xs leading-relaxed">{t.liability}</p>
      </section>

      <Button
        size="pill"
        onClick={() => {
          beginDemo();
          router.push("/demo/case");
        }}
      >
        {t.start}
      </Button>
      <Button variant="outline" onClick={() => router.push(entryRoute())}>
        {t.back}
      </Button>
    </main>
  );
}
