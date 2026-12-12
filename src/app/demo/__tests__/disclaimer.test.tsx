import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import DemoDisclaimerPage from "@/app/demo/page";
import { de } from "@/lib/strings/de";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("../../../lib/demo/session", () => ({ beginDemo: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * demo-mode/spec.md (demo-only-presentation), "A disclaimer comes before
 * the case": every required statement, each may be one short sentence;
 * the pairing sentence only where pairing exists; the liability limit
 * kept. visual-design/spec.md: its body is 12 px small print under larger
 * headings. Keyed by statement, so the wording can change freely.
 */
const REQUIRED = [
  "notChecked",
  "ownPrompt",
  "notEvidence",
  "noPromise",
  "fictional",
  "staysInBrowser",
  "demoFile",
  "notForRealDefect",
] as const;

describe.each([
  ["the full application", undefined, true],
  ["a demo-only deployment", "true", false],
])("the disclaimer on %s", (_, flag, offersPairing) => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
  const t = de.demo.disclaimer;
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    if (flag === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = flag;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<DemoDisclaimerPage />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  it.each(REQUIRED)("states %s", (key) => {
    expect(t.points[key].trim()).not.toBe("");
    expect(container.textContent).toContain(t.points[key]);
  });

  it("keeps the liability limit", () => {
    expect(container.textContent).toContain(t.liability);
  });

  it(offersPairing ? "adds that a device is paired for a real defect" : "says nothing about pairing", () => {
    expect(container.textContent?.includes(t.pairing)).toBe(offersPairing);
    if (!offersPairing) expect(container.textContent).not.toMatch(/koppel/i);
  });

  it("sets its body as 12 px small print under larger headings", () => {
    const body = [...container.querySelectorAll("li, section > p")];
    expect(body.length).toBeGreaterThan(0);
    for (const el of body) expect(el.className).toMatch(/\btext-xs\b/);
    for (const h of container.querySelectorAll("h2")) expect(h.className).toMatch(/\btext-(lg|xl)\b/);
  });
});
