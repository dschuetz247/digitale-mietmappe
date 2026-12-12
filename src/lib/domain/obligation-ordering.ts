import type { Obligation } from "./types";

/**
 * "Show everything due in one place: elapsed first, then open by due
 * date ascending, then done" (obligations-engine/spec.md, task 8.1).
 * `dismissed` isn't named in that sentence -- grouped with `done` here
 * since both are terminal, no-longer-actionable states; the spec's own
 * three-bucket language just predates dismissal being spelled out this
 * explicitly.
 */
export function sortObligationsForDisplay(obligations: Obligation[]): Obligation[] {
  const rank: Record<Obligation["state"], number> = {
    elapsed: 0,
    open: 1,
    done: 2,
    dismissed: 2,
  };

  return [...obligations].sort((a, b) => {
    const rankDiff = rank[a.state] - rank[b.state];
    if (rankDiff !== 0) return rankDiff;
    return a.dueAt.localeCompare(b.dueAt);
  });
}
