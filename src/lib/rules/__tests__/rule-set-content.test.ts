import ruleSetJson from "@/lib/rules/data/rule-set.json";
import { RULES } from "@/lib/rules/load";

/**
 * obligations-engine/spec.md (demo-only-presentation), "Every obligation
 * records the rule-set version that produced it": a rule's basis says the
 * rule set is fictional and cites no legal source, and nothing in a rule
 * says what the tenant is entitled to. Checks the content rule, not the
 * wording, so the notes can be reworded freely.
 */
const LEGAL_SOURCE = /§|\bBGB\b|Gesetz|gesetzlich|Gericht|Urteil|Rechtsprechung|Anspruch/i;

describe("the bundled rule set", () => {
  it("calls every rule's basis a fictional rule set", () => {
    for (const rule of RULES) expect(rule.basis).toBe("Fiktives Regelwerk");
  });

  it("cites no legal source anywhere a reader sees it", () => {
    const text = ruleSetJson.rules.flatMap((r) => [r.label, r.basis, r.note]);
    expect(text.filter((s) => LEGAL_SOURCE.test(s))).toEqual([]);
  });
});
