import ruleSetJson from "./data/rule-set.json";
import playbooksJson from "./data/playbooks.json";
import {
  PlaybookFileSchema,
  RuleSetFileSchema,
  type PlaybookFile,
  type PlaybookStep,
  type Rule,
  type RuleSetFile,
} from "./schema";
import type { Case, DefectType } from "@/lib/domain/types";

/**
 * Validated once, at module load, and thrown on failure -- a rule set
 * or playbook that doesn't validate against its schema is not a
 * degraded-but-usable state (docs/product-brief.md §7.4:
 * "a wrong date reaching a real tenant is the project's most severe
 * risk"). Task 3.1's "verify both validate against their schemas" is
 * this parse call; a malformed bundled file fails the build/boot
 * rather than producing wrong obligations at runtime.
 *
 * Every bundled version is held by its version string, not only the
 * newest (C76, task 1.6 of propagate-c71-interface-decisions): a case
 * is derived only against the version it is pinned to, and
 * obligations-engine/spec.md forbids re-deriving it against a newer
 * one. Only one version of each file is bundled before the pilot opens;
 * a later wording change adds a file here rather than replacing one.
 */
const RULE_SET_FILES: RuleSetFile[] = [RuleSetFileSchema.parse(ruleSetJson)];
const PLAYBOOK_FILES: PlaybookFile[] = [PlaybookFileSchema.parse(playbooksJson)];

const ruleSetsByVersion = new Map(RULE_SET_FILES.map((f) => [f.version, f]));
const playbooksByVersion = new Map(PLAYBOOK_FILES.map((f) => [f.version, f]));

/** The versions a newly created case is pinned to. */
export const RULE_SET_VERSION = RULE_SET_FILES.at(-1)!.version;
export const PLAYBOOK_VERSION = PLAYBOOK_FILES.at(-1)!.version;

/** The current rule set's rules -- for a pinned case use `getRules`. */
export const RULES = ruleSetsByVersion.get(RULE_SET_VERSION)!.rules;

export class UnsupportedVersionError extends Error {
  constructor(
    readonly which: "ruleSet" | "playbook",
    readonly version: string,
  ) {
    super(
      which === "ruleSet"
        ? `Rule-set version "${version}" is not bundled with this application`
        : `Playbook version "${version}" is not bundled with this application`,
    );
  }
}

export function isRuleSetVersionBundled(version: string): boolean {
  return ruleSetsByVersion.has(version);
}

export function isPlaybookVersionBundled(version: string): boolean {
  return playbooksByVersion.has(version);
}

/**
 * Throws UnsupportedVersionError naming the first pinned version this
 * application does not carry. The one check every path that derives,
 * opens or displays a pinned case goes through.
 */
export function assertPinnedVersionsBundled(
  caseRecord: Pick<Case, "ruleSetVersion" | "playbookVersion">,
): void {
  if (!isRuleSetVersionBundled(caseRecord.ruleSetVersion)) {
    throw new UnsupportedVersionError("ruleSet", caseRecord.ruleSetVersion);
  }
  if (!isPlaybookVersionBundled(caseRecord.playbookVersion)) {
    throw new UnsupportedVersionError("playbook", caseRecord.playbookVersion);
  }
}

export function getRules(ruleSetVersion: string): Rule[] {
  const file = ruleSetsByVersion.get(ruleSetVersion);
  if (!file) throw new UnsupportedVersionError("ruleSet", ruleSetVersion);
  return file.rules;
}

/**
 * The steps of the playbook a case is pinned to. `undefined` means the
 * pinned playbook has no steps for this defect type -- not an unknown
 * version, which throws.
 */
export function getPinnedPlaybookSteps(
  caseRecord: Pick<Case, "playbookVersion" | "defectType">,
): PlaybookStep[] | undefined {
  const file = playbooksByVersion.get(caseRecord.playbookVersion);
  if (!file) throw new UnsupportedVersionError("playbook", caseRecord.playbookVersion);
  return file.playbooks[caseRecord.defectType];
}

/** The current playbook's steps -- for a pinned case use `getPinnedPlaybookSteps`. */
export function getPlaybookSteps(defectType: DefectType): PlaybookStep[] | undefined {
  return playbooksByVersion.get(PLAYBOOK_VERSION)!.playbooks[defectType];
}
