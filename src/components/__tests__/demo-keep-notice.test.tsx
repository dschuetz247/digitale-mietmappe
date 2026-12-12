import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DemoKeepNotice } from "@/components/demo-keep-notice";
import { de } from "@/lib/strings/de";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * demo-mode/spec.md (demo-only-presentation), "The demo shows a case and
 * cannot keep one": the demo home says it cannot keep a case, and points to
 * pairing only where the deployment offers it.
 */
describe.each([
  ["the full application", undefined, true],
  ["a demo-only deployment", "true", false],
])("the demo's keep notice on %s", (_, flag, offersPairing) => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    if (flag === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = flag;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<DemoKeepNotice />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  it("says the demo cannot keep a case", () => {
    expect(container.textContent).toContain(de.demo.cannotKeep);
  });

  it(offersPairing ? "points to pairing a device" : "says nothing about pairing", () => {
    expect(container.textContent?.includes(de.demo.pairingHint)).toBe(offersPairing);
    if (!offersPairing) expect(container.textContent).not.toMatch(/koppel/i);
  });
});
