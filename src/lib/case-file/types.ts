import type { Attachment, Case, Entry, Obligation } from "@/lib/domain/types";

/**
 * "The case file carries a machine-readable block recording format,
 * formatVersion, ruleSetVersion, playbookVersion, entryCount and the
 * case itself" (export-backup/spec.md). `case` is the Case record;
 * entries/attachments/obligations sit alongside it, since "the case
 * itself" restoring "exactly as at save time" (task 9.2) needs the
 * whole bundle, not just the Case row.
 */
export const CASE_FILE_FORMAT = "mieter-buddy-case";
export const CASE_FILE_FORMAT_VERSION = 1;

export interface CaseFileBundle {
  format: typeof CASE_FILE_FORMAT;
  formatVersion: number;
  ruleSetVersion: string;
  playbookVersion: string;
  entryCount: number;
  case: Case;
  entries: Entry[];
  attachments: Attachment[];
  obligations: Obligation[];
  /**
   * Set on a file exported from the demo (demo-mode, C75). The reader
   * refuses any file carrying it, so a fictional case can never be opened
   * -- or passed off -- as a real one. Absent on every real case file.
   */
  demo?: true;
}
