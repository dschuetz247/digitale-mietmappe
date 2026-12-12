import { isPlaybookVersionBundled, isRuleSetVersionBundled } from "@/lib/rules/load";
import { de } from "@/lib/strings/de";
import { CASE_FILE_FORMAT, CASE_FILE_FORMAT_VERSION, type CaseFileBundle } from "./types";

const caseFileRefusals = de.caseFileRefusals;

/**
 * "Refuse a file that cannot be trusted, and change nothing"
 * (export-backup/spec.md, task 9.3). Every failure here is a refusal,
 * never a partial load or a repair -- this function either returns a
 * fully-validated bundle or throws before returning anything at all,
 * so there is no code path where a caller could accidentally use a
 * half-parsed result.
 */

export class CaseFileRefusedError extends Error {}

const DATA_BLOCK_PATTERN =
  /<script[^>]*id=["']mieter-buddy-data["'][^>]*>([\s\S]*?)<\/script>/i;

export function parseCaseFileHtml(html: string): CaseFileBundle {
  const match = html.match(DATA_BLOCK_PATTERN);
  if (!match) {
    throw new CaseFileRefusedError(
      caseFileRefusals.noDataBlock,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(match[1]);
  } catch {
    throw new CaseFileRefusedError(caseFileRefusals.invalidJson);
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    (parsed as Record<string, unknown>).format !== CASE_FILE_FORMAT
  ) {
    throw new CaseFileRefusedError(
      caseFileRefusals.wrongFormat,
    );
  }

  const bundle = parsed as CaseFileBundle;

  // A demo file is refused before anything else could let it through
  // (export-backup/spec.md, demo-mode): it describes a fictional case.
  if (bundle.demo === true) {
    throw new CaseFileRefusedError(caseFileRefusals.demoFile);
  }

  if (typeof bundle.formatVersion !== "number" || bundle.formatVersion > CASE_FILE_FORMAT_VERSION) {
    throw new CaseFileRefusedError(
      caseFileRefusals.newerVersion,
    );
  }

  if (
    !bundle.case ||
    !Array.isArray(bundle.entries) ||
    !Array.isArray(bundle.attachments) ||
    !Array.isArray(bundle.obligations)
  ) {
    throw new CaseFileRefusedError(caseFileRefusals.incomplete);
  }

  if (bundle.entryCount !== bundle.entries.length) {
    throw new CaseFileRefusedError(
      caseFileRefusals.entryCountMismatch(bundle.entryCount, bundle.entries.length),
    );
  }

  // A case is only ever derived against the versions it is pinned to
  // (obligations-engine/spec.md), so one pinned to a version this
  // application does not carry cannot be opened -- refused here, naming
  // the version, rather than restored and silently re-derived.
  if (!isRuleSetVersionBundled(bundle.case.ruleSetVersion)) {
    throw new CaseFileRefusedError(
      caseFileRefusals.unsupportedRuleSetVersion(bundle.case.ruleSetVersion),
    );
  }
  if (!isPlaybookVersionBundled(bundle.case.playbookVersion)) {
    throw new CaseFileRefusedError(
      caseFileRefusals.unsupportedPlaybookVersion(bundle.case.playbookVersion),
    );
  }

  return bundle;
}
