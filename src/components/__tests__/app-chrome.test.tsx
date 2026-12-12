import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AppHeader } from "@/components/app-chrome";
import { de } from "@/lib/strings/de";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * visual-design/spec.md (aurora-glass-redesign), "No marks of a former
 * design appear": the header carries the application's own mark and name,
 * and no image from anywhere else.
 */
describe("AppHeader", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<AppHeader />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("names the application", () => {
    expect(container.querySelector("header")?.textContent).toBe(de.meta.title);
  });

  it("credits no former design, since none is used any more", () => {
    // The One X credit requirement was removed with the template's look.
    expect(JSON.stringify(de)).not.toMatch(/One X/);
    expect(de).not.toHaveProperty("credit");
  });

  it("draws its own mark inline, hidden from assistive technology, and loads no image", () => {
    const mark = container.querySelector("header svg");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("img, image, [src]")).toBeNull();
  });
});
