import type { Entry } from "./types";

/**
 * "The original SHALL remain and both SHALL display a marker pointing
 * at the other" (journal/spec.md). There's no in-app case view in this
 * build (docs/product-brief.md §7.7: "no case list and no full in-app
 * chronology") -- the only place a case is ever rendered is the exported
 * case file, section 9's job. This is the lookup that will feed that
 * marker: computed from `correctsEntryId`, never a stored reverse
 * pointer, since entries are never updated once written (task 2.2's
 * invariant) -- the original genuinely cannot carry a link to a
 * correction that didn't exist yet when it was saved.
 */
export interface CorrectionLinks {
  /** The entry this one corrects, if it's a correction. */
  corrects: Entry | undefined;
  /** Every entry that corrects this one, oldest first. */
  correctedBy: Entry[];
}

export function getCorrectionLinks(entry: Entry, allEntriesInCase: Entry[]): CorrectionLinks {
  const corrects = entry.correctsEntryId
    ? allEntriesInCase.find((e) => e.id === entry.correctsEntryId)
    : undefined;

  const correctedBy = allEntriesInCase
    .filter((e) => e.correctsEntryId === entry.id)
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

  return { corrects, correctedBy };
}
