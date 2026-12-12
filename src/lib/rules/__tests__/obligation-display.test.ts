import { getObligationRuleInfo } from "@/lib/rules/obligation-display";
import { PLAYBOOK_VERSION, RULE_SET_VERSION } from "@/lib/rules/load";
import type { Obligation } from "@/lib/domain/types";

function ob(overrides: Partial<Obligation> & Pick<Obligation, "id" | "kind">): Obligation {
  return {
    caseId: "case-1",
    dueOn: "2026-01-01",
    dueAt: "2026-01-01T00:00:00.000Z",
    label: "x",
    state: "open",
    ruleSetVersion: RULE_SET_VERSION,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const CASE = { defectType: "damp_mould" as const, playbookVersion: PLAYBOOK_VERSION };

describe("getObligationRuleInfo (task 8.1: basis and note on request)", () => {
  it("looks up basis and note for notify_landlord", () => {
    const info = getObligationRuleInfo(ob({ id: "o1", kind: "notify_landlord" }), CASE);
    // Requirement change (demo-only-presentation): the basis names the
    // fictional rule set instead of citing a statute.
    expect(info.basis).toBe("Fiktives Regelwerk");
    expect(info.note).toBeTruthy();
  });

  it("looks up basis and note for declare_reservation", () => {
    const info = getObligationRuleInfo(ob({ id: "o2", kind: "declare_reservation" }), CASE);
    expect(info.basis).toBe("Fiktives Regelwerk"); // requirement change, as above
  });

  it("looks up a playbook step's hint", () => {
    const info = getObligationRuleInfo(
      ob({ id: "o3", kind: "playbook_step", playbookStepId: "dm-vent" }),
      CASE,
    );
    expect(info.hint).toMatch(/Umweltbundesamt/);
    expect(info.basis).toBeUndefined();
  });

  it("has nothing to show for a follow_up (tenant-authored, not rule-derived)", () => {
    const info = getObligationRuleInfo(
      ob({ id: "o4", kind: "follow_up", sourceEntryId: "e1" }),
      CASE,
    );
    expect(info).toEqual({});
  });
});

describe("getObligationRuleInfo against a version this application does not carry", () => {
  it("shows nothing rather than citing the bundled rule set's basis", () => {
    const info = getObligationRuleInfo(
      ob({ id: "o5", kind: "notify_landlord", ruleSetVersion: "2000-01-01.1" }),
      CASE,
    );
    expect(info).toEqual({});
  });
});
