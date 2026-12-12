import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AuroraBackground } from "@/components/aurora-background";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * The background light (aurora-glass-redesign, design.md). It is decoration
 * only: hidden from assistive technology, never in the way of a tap, and
 * drawn only in the --aurora-* colours that the contrast test holds at or
 * below --aurora-peak.
 */
describe("AuroraBackground", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<AuroraBackground />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const layer = () => container.firstElementChild as HTMLElement;

  it("is hidden from assistive technology and lets taps through", () => {
    expect(layer().getAttribute("aria-hidden")).toBe("true");
    expect(layer().className).toContain("pointer-events-none");
    expect(layer().className).toContain("fixed");
  });

  it("holds nothing a tenant can focus or read", () => {
    expect(layer().querySelector("a, button, input, select, textarea, [tabindex]")).toBeNull();
    expect(layer().textContent).toBe("");
  });

  it("draws its light only in the aurora colours, without additive blending", () => {
    const html = layer().outerHTML;
    const colours = [...html.matchAll(/var\(--([\w-]+)\)/g)].map((m) => m[1]);
    expect(colours.length).toBeGreaterThan(0);
    for (const c of colours) expect(c).toMatch(/^aurora-/);
    expect(html).not.toMatch(/mix-blend|#[0-9a-f]{3,6}\b|rgb\(/i);
  });

  it("moves only through the reduced-motion-aware classes", () => {
    const moving = [...layer().querySelectorAll("[class*='motion-']")];
    expect(moving.length).toBeGreaterThan(0);
    for (const el of moving) expect(el.className).not.toMatch(/\banimate-/);
  });
});
