import { de } from "@/lib/strings/de";

/**
 * The header: a glass bar with the application's own mark and wordmark
 * (visual-design/spec.md, aurora-glass-redesign, "No marks of a former
 * design appear"). The mark is drawn inline, so it costs no request.
 */

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="size-7 shrink-0" fill="none">
      <defs>
        <linearGradient id="mieter-buddy-mark" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--gradient-from)" />
          <stop offset="0.5" stopColor="var(--gradient-via)" />
          <stop offset="1" stopColor="var(--gradient-to)" />
        </linearGradient>
      </defs>
      <path
        d="M5 14.5 16 5l11 9.5V26a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 5 26V14.5Z"
        stroke="url(#mieter-buddy-mark)"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <path d="M11.5 19.5h9M11.5 23h6" stroke="url(#mieter-buddy-mark)" strokeWidth="2.25" strokeLinecap="round" />
    </svg>
  );
}

export function AppHeader() {
  return (
    <header className="glass sticky top-0 z-40 w-full rounded-none border-x-0 border-t-0 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 w-full max-w-sm items-center gap-2.5 px-4">
        <Mark />
        <p className="font-heading text-lg font-bold tracking-tight">{de.meta.title}</p>
      </div>
    </header>
  );
}
