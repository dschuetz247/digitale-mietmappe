import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { redirect } from "next/navigation";
import StartPage from "@/app/start/page";
import { de } from "@/lib/strings/de";

jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * demo-mode/spec.md (demo-only-presentation), "The landing page says what
 * the demo shows": the name, a few sentences, one action to the disclaimer,
 * and no e-mail address or pairing.
 */
describe("landing page", () => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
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
    jest.mocked(redirect).mockClear();
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  describe("on a demo-only deployment", () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_DEMO_ONLY = "true";
      act(() => root.render(<StartPage />));
    });

    it("names the application and says what the demo shows", () => {
      expect(container.querySelector("h1")?.textContent).toBe(de.meta.title);
      expect(container.textContent).toContain(de.landing.description);
    });

    it("offers exactly one action, and it leads to the disclaimer", () => {
      const actions = container.querySelectorAll("a, button");
      expect(actions).toHaveLength(1);
      expect(actions[0].getAttribute("href")).toBe("/demo");
      expect(actions[0].textContent).toBe(de.landing.start);
    });

    it("asks for no e-mail address and offers no pairing", () => {
      expect(container.querySelector("input, form")).toBeNull();
      expect(container.textContent).not.toMatch(/koppel/i);
      expect(redirect).not.toHaveBeenCalled();
    });

    it("sets its description as 14 px small print", () => {
      const description = [...container.querySelectorAll("p")].find(
        (p) => p.textContent === de.landing.description,
      );
      expect(description?.className).toMatch(/\btext-sm\b/);
    });
  });

  it("sends the full application to the sign-in screen", () => {
    delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    jest.mocked(redirect).mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });
    expect(() => StartPage()).toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });
});
