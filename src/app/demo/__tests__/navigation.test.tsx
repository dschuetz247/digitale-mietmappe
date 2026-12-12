import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import DemoDisclaimerPage from "@/app/demo/page";
import DemoLayout from "@/app/demo/(active)/layout";
import { de } from "@/lib/strings/de";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: jest.fn() }) }));
jest.mock("../../../lib/demo/session", () => ({
  beginDemo: jest.fn(),
  currentDemoId: () => "test-demo",
  demoDatabaseName: (id: string) => `mieter-buddy-demo-${id}`,
  holdDemoLock: () => () => {},
  endDemo: jest.fn(async () => {}),
}));
jest.mock("../../../lib/domain/db", () => ({ selectDatabase: jest.fn() }));
jest.mock("../../../lib/domain/store", () => ({ getWorkingCopySummary: jest.fn(async () => ({})) }));
jest.mock("../../../lib/demo/fixture", () => ({ loadDemoCase: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * demo-mode/spec.md (demo-only-presentation): declining the disclaimer and
 * ending the demo return to the screen the demo is entered from -- the
 * sign-in screen, or the landing page on a demo-only deployment.
 */
describe.each([
  ["the full application", undefined, "/sign-in"],
  ["a demo-only deployment", "true", "/"],
])("demo navigation on %s", (_, flag, entry) => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    if (flag === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = flag;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    push.mockClear();
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  const button = (label: string) =>
    [...container.querySelectorAll("button")].find((b) => b.textContent === label) as HTMLButtonElement;

  it(`declining the disclaimer returns to ${entry}`, () => {
    act(() => root.render(<DemoDisclaimerPage />));
    act(() => button(de.demo.disclaimer.back).click());
    expect(push).toHaveBeenCalledWith(entry);
  });

  it(`ending the demo returns to ${entry}`, async () => {
    await act(async () => root.render(<DemoLayout>case</DemoLayout>));
    await act(async () => button(de.demo.end).click());
    expect(push).toHaveBeenCalledWith(entry);
  });
});
