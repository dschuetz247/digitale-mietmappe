/**
 * The light behind every screen (aurora-glass-redesign, design.md): three
 * soft radial glows in the --aurora-* colours over the near-black base, and
 * a fine dark grain. Decoration only -- hidden from assistive technology
 * and never in the way of a tap.
 *
 * The glows are layered with normal compositing, never added together, so
 * no point of the background is brighter than its brightest colour,
 * --aurora-peak, the colour the contrast test lays glass over. They drift
 * only through the motion-* classes, which do nothing when the device asks
 * for reduced motion (globals.css).
 */

const glow = (colour: string) => `radial-gradient(closest-side, var(--${colour}), transparent)`;

// A dark grain: black specks only, so it can dim the light but never brighten it.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.6 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function AuroraBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="motion-aurora absolute -top-[20vh] -left-[30vw] h-[75vh] w-[110vw]"
        style={{ backgroundImage: glow("aurora-peak") }}
      />
      <div
        className="motion-aurora-reverse absolute top-[25vh] -right-[40vw] h-[70vh] w-[100vw]"
        style={{ backgroundImage: glow("aurora-cyan") }}
      />
      <div
        className="motion-aurora absolute -bottom-[25vh] -left-[20vw] h-[60vh] w-[90vw]"
        style={{ backgroundImage: glow("aurora-magenta") }}
      />
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: GRAIN }} />
    </div>
  );
}
