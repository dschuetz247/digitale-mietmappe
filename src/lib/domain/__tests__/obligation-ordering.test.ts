import { sortObligationsForDisplay } from "@/lib/domain/obligation-ordering";
import type { Obligation } from "@/lib/domain/types";

function ob(overrides: Partial<Obligation> & Pick<Obligation, "id" | "state" | "dueAt">): Obligation {
  return {
    caseId: "case-1",
    kind: "notify_landlord",
    dueOn: overrides.dueAt.slice(0, 10),
    label: "x",
    ruleSetVersion: "v1",
    createdAt: overrides.dueAt,
    ...overrides,
  };
}

describe("sortObligationsForDisplay (task 8.1)", () => {
  it("puts elapsed first, then open, then done", () => {
    const done = ob({ id: "d", state: "done", dueAt: "2026-01-01T00:00:00.000Z" });
    const open = ob({ id: "o", state: "open", dueAt: "2026-01-02T00:00:00.000Z" });
    const elapsed = ob({ id: "e", state: "elapsed", dueAt: "2026-01-03T00:00:00.000Z" });

    const sorted = sortObligationsForDisplay([done, open, elapsed]);
    expect(sorted.map((o) => o.id)).toEqual(["e", "o", "d"]);
  });

  it("orders open obligations by due date ascending", () => {
    const later = ob({ id: "later", state: "open", dueAt: "2026-02-01T00:00:00.000Z" });
    const sooner = ob({ id: "sooner", state: "open", dueAt: "2026-01-01T00:00:00.000Z" });

    const sorted = sortObligationsForDisplay([later, sooner]);
    expect(sorted.map((o) => o.id)).toEqual(["sooner", "later"]);
  });

  it("groups dismissed with done", () => {
    const dismissed = ob({ id: "dismissed", state: "dismissed", dueAt: "2026-01-01T00:00:00.000Z" });
    const open = ob({ id: "open", state: "open", dueAt: "2026-01-02T00:00:00.000Z" });

    const sorted = sortObligationsForDisplay([dismissed, open]);
    expect(sorted.map((o) => o.id)).toEqual(["open", "dismissed"]);
  });

  it("does not mutate the input array", () => {
    const input = [ob({ id: "a", state: "done", dueAt: "2026-01-01T00:00:00.000Z" })];
    const copy = [...input];
    sortObligationsForDisplay(input);
    expect(input).toEqual(copy);
  });
});
