import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * The shared surfaces of aurora-glass-redesign (design.md): a card is glass
 * unless it sits inside glass, where it is solid so blur never stacks; the
 * primary action stays at least 44 CSS px high (visual-design/spec.md).
 */
describe("Card", () => {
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

  const card = () => container.querySelector("[data-slot=card]") as HTMLElement;

  it("is glass by default", () => {
    act(() => root.render(<Card>x</Card>));
    expect(card().classList.contains("glass")).toBe(true);
    expect(card().classList.contains("glass-solid")).toBe(false);
  });

  it("is solid when nested in glass", () => {
    act(() => root.render(<Card variant="solid">x</Card>));
    expect(card().classList.contains("glass-solid")).toBe(true);
    expect(card().classList.contains("glass")).toBe(false);
  });
});

describe("button sizes", () => {
  it("keeps the primary pill at least 44 CSS px high", () => {
    expect(buttonVariants({ size: "pill" }).split(" ")).toContain("h-11");
  });

  it("gives every other control a target of at least 24 CSS px", () => {
    // Tailwind's h-6 / size-6 is 24 px; nothing smaller is offered.
    for (const size of ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const) {
      const classes = buttonVariants({ size }).split(" ");
      const height = classes.map((c) => /^(?:h|size)-(\d+(?:\.\d+)?)$/.exec(c)?.[1]).find(Boolean);
      expect(Number(height)).toBeGreaterThanOrEqual(6);
    }
  });
});
