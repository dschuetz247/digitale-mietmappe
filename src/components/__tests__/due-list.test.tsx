import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DueList } from "@/components/due-list";
import type { HomeRow } from "@/lib/domain/home-rows";
import type { Case, Obligation } from "@/lib/domain/types";

/**
 * home-and-attachment-ui-polish, playbooks/spec.md: every due card
 * starts closed, the hint and the controls that act on a step are only
 * in the open card -- hint first -- and nothing about which card was
 * open survives the home screen being shown again.
 */

const mockPush = jest.fn();
let mockRows: HomeRow[] = [];

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("../../lib/domain/store", () => ({
  listObligationsForCase: jest.fn(async () => []),
  listEntriesForCase: jest.fn(async () => []),
  dismissObligation: jest.fn(),
}));
jest.mock("../../lib/domain/home-rows", () => ({ buildHomeRows: () => mockRows }));
jest.mock("../../lib/rules/load", () => ({ getPinnedPlaybookSteps: () => [] }));
jest.mock("../../lib/rules/obligation-display", () => ({
  getObligationRuleInfo: (o: Obligation) =>
    o.kind === "notify_landlord" ? { hint: "Den Mangel schriftlich anzeigen.", basis: "§ 536c BGB" } : {},
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const STEP_HINT = "Jetzt messen, nicht später aus dem Gedächtnis.";
const NOTIFY_HINT = "Den Mangel schriftlich anzeigen.";

function obligation(overrides: Partial<Obligation>): Obligation {
  return {
    id: "o",
    caseId: "c1",
    kind: "notify_landlord",
    dueOn: "2026-10-08",
    dueAt: "2026-10-08T10:00:00.000Z",
    label: "Vermieter benachrichtigen",
    state: "open",
    ruleSetVersion: "1",
    createdAt: "2026-10-01T10:00:00.000Z",
    ...overrides,
  };
}

const ROWS: HomeRow[] = [
  { kind: "obligation", obligation: obligation({ id: "o1" }) },
  {
    kind: "step",
    step: { id: "s1", label: "Raumklima messen", hint: STEP_HINT } as never,
    current: obligation({ id: "o2", kind: "playbook_step", label: "Raumklima messen", playbookStepId: "s1" }),
    tally: { recorded: 3, gaps: 1, expected: 4 },
    history: [],
  },
];

const caseRecord = { id: "c1", createdAt: "2026-10-01T10:00:00.000Z" } as Case;

describe("DueList cards", () => {
  let container: HTMLDivElement;
  let root: Root;

  async function render() {
    root = createRoot(container);
    await act(async () => root.render(<DueList caseRecord={caseRecord} />));
  }

  function button(text: string): HTMLButtonElement {
    const found = [...container.querySelectorAll("button")].find((b) => b.textContent?.includes(text));
    if (!found) throw new Error(`no button containing "${text}"`);
    return found;
  }

  const toggle = (label: string) => button(label);
  const click = (el: HTMLElement) => act(() => el.click());
  const text = () => container.textContent ?? "";

  beforeEach(() => {
    mockRows = ROWS;
    mockPush.mockClear();
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("starts with every card closed, showing what is due but no hint and no actions", async () => {
    await render();

    for (const label of ["Vermieter benachrichtigen", "Raumklima messen"]) {
      expect(toggle(label).getAttribute("aria-expanded")).toBe("false");
    }
    expect(text()).toContain("offen");
    expect(text()).toContain("fällig am");
    expect(text()).toContain("erfasst 3 von 4 · 1 Lücke");

    expect(text()).not.toContain(STEP_HINT);
    expect(text()).not.toContain(NOTIFY_HINT);
    expect(text()).not.toContain("Erledigen");
    expect(text()).not.toContain("Trifft nicht zu");
  });

  it("shows the hint, then the actions, once a card is opened", async () => {
    await render();
    click(toggle("Raumklima messen"));

    expect(toggle("Raumklima messen").getAttribute("aria-expanded")).toBe("true");
    const hint = [...container.querySelectorAll("p")].find((p) => p.textContent === STEP_HINT);
    expect(hint).toBeDefined();
    const act_ = button("Erledigen");
    expect(hint!.compareDocumentPosition(act_) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(text()).toContain("Trifft nicht zu");
  });

  it("records a step from the open card, opening the entry form for it", async () => {
    await render();
    click(toggle("Raumklima messen"));
    click(button("Erledigen"));

    expect(mockPush).toHaveBeenCalledWith("/entries/new?obligationId=o2");
  });

  it("lets two cards be open at once", async () => {
    await render();
    click(toggle("Raumklima messen"));
    click(toggle("Vermieter benachrichtigen"));

    expect(text()).toContain(STEP_HINT);
    expect(text()).toContain(NOTIFY_HINT);
  });

  it("closes a card's dismiss panel with it, and forgets the reason typed", async () => {
    await render();
    click(toggle("Raumklima messen"));
    click(button("Trifft nicht zu"));
    const input = container.querySelector<HTMLInputElement>("#reason-o2")!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "Kein Hygrometer");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

    click(toggle("Raumklima messen"));
    click(toggle("Raumklima messen"));

    expect(container.querySelector("#reason-o2")).toBeNull();
    click(button("Trifft nicht zu"));
    expect(container.querySelector<HTMLInputElement>("#reason-o2")!.value).toBe("");
  });

  it("shows every card closed again when the home screen is shown again", async () => {
    await render();
    click(toggle("Raumklima messen"));
    expect(text()).toContain(STEP_HINT);

    act(() => root.unmount());
    await render();

    expect(toggle("Raumklima messen").getAttribute("aria-expanded")).toBe("false");
    expect(text()).not.toContain(STEP_HINT);
  });

  // status-colours-and-density: an open card shows everything at once; only
  // the history keeps its own toggle.
  it("shows the rule details as soon as a card is opened, without a further press", async () => {
    await render();
    click(toggle("Vermieter benachrichtigen"));

    expect(text()).toContain("Regelwerk-Version: 1");
    expect(text()).toContain("Grundlage: § 536c BGB"); // the mocked rule info, shown as given
    expect([...container.querySelectorAll("button")].some((b) => b.textContent === "Grundlage anzeigen")).toBe(false);
  });

  it("still keeps the history behind its own toggle", async () => {
    await render();
    click(toggle("Raumklima messen"));

    const history = button("Verlauf anzeigen");
    expect(history.getAttribute("aria-expanded")).toBe("false");
  });

  it("sets the hint and rule details as 12 px small print under a larger heading", async () => {
    await render();
    click(toggle("Raumklima messen"));

    const hint = [...container.querySelectorAll("p")].find((p) => p.textContent === STEP_HINT)!;
    expect(hint.className).toMatch(/\btext-xs\b/);
    const details = [...container.querySelectorAll("p")].find((p) => p.textContent?.startsWith("Regelwerk-Version"))!;
    expect(details.closest("div")!.className).toMatch(/\btext-xs\b/);
    const heading = [...container.querySelectorAll("span")].find((s) => s.textContent === "Raumklima messen")!;
    expect(heading.className).toMatch(/\btext-lg\b/);
  });
});
