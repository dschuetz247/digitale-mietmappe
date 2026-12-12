import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Badge } from "@/components/ui/badge";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * visual-design/spec.md: a state is carried by its word; colour, weight,
 * an icon and glow only reinforce it, and elapsed is the most prominent --
 * with motion or without (aurora-glass-redesign, "Decorative motion is
 * optional").
 */
describe("Badge", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (variant: "elapsed" | "open" | "done" | "dismissed" | "gap", word: string) => {
    act(() => root.render(<Badge variant={variant}>{word}</Badge>));
    return container.querySelector("[data-slot=badge]") as HTMLElement;
  };

  it.each(["elapsed", "open", "done", "dismissed", "gap"] as const)(
    "%s reads as its word alone, with any icon hidden",
    (variant) => {
      const badge = render(variant, "Wort");
      expect(badge.textContent).toBe("Wort");
      expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    },
  );

  it("makes elapsed the only filled and glowing state, even without motion", () => {
    const elapsed = render("elapsed", "überfällig");
    expect(elapsed.className).toMatch(/\bbg-status-elapsed\b/);
    expect(elapsed.className).toContain("glow-elapsed");
    for (const other of ["open", "done", "dismissed", "gap"] as const) {
      const badge = render(other, "x");
      expect(badge.className).not.toContain("glow-");
      expect(badge.className).not.toMatch(/\bbg-status-[\w-]+(?!\/)\b(?!\/)/);
    }
  });

  it("draws open, done and gap in their own colour as an 18 % tint (status-colours-and-density)", () => {
    for (const [variant, colour] of [
      ["open", "status-open"],
      ["done", "status-done"],
      ["gap", "status-gap"],
    ] as const) {
      const classes = render(variant, "x").className.split(" ");
      expect(classes).toEqual(expect.arrayContaining([`text-${colour}`, `bg-${colour}/18`]));
    }
  });

  it("draws dismissed in the muted colour, never the done green", () => {
    const badge = render("dismissed", "verworfen");
    expect(badge.className).toContain("text-muted-foreground");
    expect(badge.className).not.toContain("status-done");
  });

  it("pulses elapsed only through the reduced-motion-aware class", () => {
    const pulse = render("elapsed", "überfällig").querySelector(".motion-glow-pulse");
    expect(pulse).not.toBeNull();
    expect(pulse?.getAttribute("aria-hidden")).toBe("true");
  });
});
