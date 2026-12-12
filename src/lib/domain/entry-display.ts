import type { Entry } from "./types";

/**
 * How late an entry was recorded, in days, when that is worth saying:
 * more than 48 hours between `occurredAt` and `recordedAt` (journal/
 * spec.md, "Show how late an entry was recorded"). The one rule both the
 * case file and the in-app entry view apply, so the two readings of an
 * entry cannot disagree.
 */
export function recordedLateByDays(entry: Pick<Entry, "occurredAt" | "recordedAt">): number | undefined {
  const diffHours =
    (new Date(entry.recordedAt).getTime() - new Date(entry.occurredAt).getTime()) / (1000 * 60 * 60);
  return diffHours > 48 ? Math.round(diffHours / 24) : undefined;
}
