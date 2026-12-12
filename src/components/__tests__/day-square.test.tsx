import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DaySquare } from "@/components/overview-card";
import type { DayInfo, DayState } from "@/lib/domain/overview";
import { localDateKey } from "@/lib/domain/overview";
import { de } from "@/lib/strings/de";
import { formatDayShort } from "@/lib/strings/format";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * status-colours-and-density: each day square is a tint of its state colour
 * with a coloured edge and its symbol -- never a solid fill -- in the same
 * colours as the due items (all = done green, some = gap amber, none =
 * missed red, nothing due = faint glass). case-overview/spec.md: the symbol
 * and the accessible name still carry the state.
 */
const COLOUR: Record<Exclude<DayState, "nothingDue">, string> = {
  all: "status-done",
  some: "status-gap",
  none: "status-missed",
};
const SYMBOL: Record<DayState, string> = { all: "✓", some: "◐", none: "✗", nothingDue: "" };

describe("DaySquare", () => {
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

  const render = (state: DayState, date = "2026-09-21") => {
    const day: DayInfo = { date, inCase: true, due: [], entries: [], recorded: 0, state };
    act(() => root.render(<DaySquare day={day} onOpen={() => {}} />));
    return container.querySelector("button") as HTMLButtonElement;
  };

  it.each(["all", "some", "none"] as const)("draws %s as a tint with an edge and its symbol", (state) => {
    const square = render(state);
    const classes = square.className.split(" ");
    const colour = COLOUR[state];
    expect(classes).toEqual(expect.arrayContaining([`bg-${colour}/18`, `border-${colour}/60`, `text-${colour}`]));
    expect(classes.some((c) => /^bg-(?!.*\/)/.test(c))).toBe(false); // no solid fill
    expect(square.textContent).toBe(SYMBOL[state]);
  });

  it("draws a day with nothing due as faint glass", () => {
    const classes = render("nothingDue").className.split(" ");
    expect(classes.some((c) => /^bg-(?!.*\/)/.test(c))).toBe(false);
    expect(classes).toContain("text-muted-foreground");
  });

  it("lets only a missed day glow, as elapsed does in the list", () => {
    expect(render("none").className).toContain("glow-elapsed");
    for (const state of ["all", "some", "nothingDue"] as const) {
      expect(render(state).className).not.toContain("glow-elapsed");
    }
  });

  it("keeps the accessible name and today's ring", () => {
    const today = localDateKey(new Date());
    const square = render("all", today);
    expect(square.getAttribute("aria-label")).toBe(de.overview.dayName(formatDayShort(today), 0, 0, 0));
    expect(square.className).toContain("outline-accent");
  });
});
