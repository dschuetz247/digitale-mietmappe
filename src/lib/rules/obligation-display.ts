import type { Case, Obligation } from "@/lib/domain/types";
import { getPinnedPlaybookSteps, getRules, isPlaybookVersionBundled, isRuleSetVersionBundled } from "./load";

/**
 * "Every obligation records the rule-set version that produced it, and
 * SHALL display it alongside the rule's basis and note on request"
 * (obligations-engine/spec.md). basis/note live on the rule
 * definition, not copied onto every obligation row -- this is the
 * lookup "on request" means, matched by kind for the two statutory
 * rules, by playbookStepId for a playbook step's hint. A follow_up has
 * neither: it's tenant-authored, not rule-derived, so there's nothing
 * to look up.
 *
 * Looked up in the version that produced the obligation (its own
 * `ruleSetVersion`) and the case's pinned playbook -- never the newest
 * bundled one, which could cite a different basis than the date was
 * derived from. A version this application does not carry has nothing
 * to show rather than a guess.
 */
export interface ObligationRuleInfo {
  basis?: string;
  note?: string;
  hint?: string;
}

export function getObligationRuleInfo(
  obligation: Obligation,
  caseRecord: Pick<Case, "defectType" | "playbookVersion">,
): ObligationRuleInfo {
  if (obligation.kind === "notify_landlord" || obligation.kind === "declare_reservation") {
    if (!isRuleSetVersionBundled(obligation.ruleSetVersion)) return {};
    const rule = getRules(obligation.ruleSetVersion).find((r) => r.kind === obligation.kind);
    return rule ? { basis: rule.basis, note: rule.note } : {};
  }

  if (obligation.kind === "playbook_step" && obligation.playbookStepId) {
    if (!isPlaybookVersionBundled(caseRecord.playbookVersion)) return {};
    const step = getPinnedPlaybookSteps(caseRecord)?.find((s) => s.id === obligation.playbookStepId);
    return step ? { hint: step.hint } : {};
  }

  return {}; // follow_up
}
