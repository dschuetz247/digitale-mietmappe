import { getPlaybookSteps, PLAYBOOK_VERSION, RULE_SET_VERSION, RULES } from "@/lib/rules/load";

describe("bundled rule set and playbook (task 3.1)", () => {
  it("loads and validates the rule set", () => {
    // Requirement change (demo-only-presentation): rule set 2027-03-01.4,
    // the fictional one, replaces 2027-03-01.3, which cited statutes.
    expect(RULE_SET_VERSION).toBe("2027-03-01.4");
    expect(RULES.map((r) => r.kind)).toEqual(["notify_landlord", "declare_reservation"]);
  });

  it("carries basis and note on every rule", () => {
    for (const rule of RULES) {
      expect(rule.basis.length).toBeGreaterThan(0);
      expect(rule.note.length).toBeGreaterThan(0);
    }
  });

  it("loads and validates the bundled damp playbook", () => {
    expect(PLAYBOOK_VERSION).toBe("2027-03-01.3");
    const steps = getPlaybookSteps("damp_mould");
    expect(steps).toBeDefined();
    expect(steps).toHaveLength(5);
    expect(steps?.map((s) => s.id)).toEqual([
      "dm-baseline",
      "dm-vent",
      "dm-readings",
      "dm-photo",
      "dm-heating",
    ]);
  });

  it("has no playbook for a defect type the pilot doesn't offer", () => {
    expect(getPlaybookSteps("heating")).toBeUndefined();
  });

  it("names a source wherever a hint quotes a figure (content rule, product-brief §7.4)", () => {
    const steps = getPlaybookSteps("damp_mould")!;
    const hintsWithFigures = steps.filter((s) => /\d/.test(s.hint));
    expect(hintsWithFigures.length).toBeGreaterThan(0);
    for (const step of hintsWithFigures) {
      expect(step.hint).toMatch(/Umweltbundesamt/);
    }
  });

  it("never states an entitlement or reduction figure (content rule, product-brief §7.4)", () => {
    const steps = getPlaybookSteps("damp_mould")!;
    for (const step of steps) {
      expect(step.hint).not.toMatch(/reduc|entitle|Minderung/i);
      expect(step.label).not.toMatch(/reduc|entitle|Minderung/i);
    }
  });
});
