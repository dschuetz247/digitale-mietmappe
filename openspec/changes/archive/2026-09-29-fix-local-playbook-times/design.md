## Context

See `proposal.md` — Why. Requirements are in `specs/playbooks/spec.md` and `specs/case-management/spec.md`.

What exists:

- **`scheduledDueTimes`** in `src/lib/rules/engine.ts` is the one place occurrence times are computed; the engine, the per-occurrence derivation (`occurrences.ts`) and the overview all call it. It adds days with `setUTCDate` and sets authored times with `setUTCHours`.
- **One-off obligations** add their offsets the same way: `notify_landlord` is `createdAt` + 3 × 24 h, `declare_reservation` the satisfying entry's `recordedAt` + 3 × 24 h, and a follow-up falls due at `YYYY-MM-DDT00:00Z`. `dueOn` is the UTC date of `dueAt`.
- **The engine is pure** (`obligations-engine`): no clock read, no environment read. It takes `caseRecord: Pick<Case, "id" | "createdAt" | "ruleSetVersion" | "defectType">`.
- **Displays** format `dueAt` in the device's time zone (`src/lib/strings/format.ts`) and group the overview by device-local day — correct once the instants are right, for a device in the case's zone.
- **No time-zone library** is installed; the platform's `Intl` API carries the IANA database in every supported browser and in Node.

## Goals / Non-Goals

**Goals:**
- Occurrence instants that are the authored wall-clock times in the case's zone, on every day, across daylight-saving changes.
- Keep the engine pure: the zone arrives on the case record, like the pinned versions.

**Non-Goals:**
- Displaying times in the case's zone when the device is elsewhere. Displays stay device-local; a tenant who takes a Berlin case abroad sees its 08:00 reading at the local equivalent. Recorded as a trade-off.
- Changing a case's zone after creation.
- Reconciling stored occurrences with `playbooks`' "current and next" — the separate follow-up.

## Decisions

**The zone is pinned on the case as an IANA name, read through one accessor.**
`Case.timeZone?: string` is set from `Intl.DateTimeFormat().resolvedOptions().timeZone` when a case is created or replaced, and by the demo fixture. `caseTimeZone(case)` returns it, or `Europe/Berlin` when absent. The engine reads the zone only through that accessor. A UTC offset was rejected: it cannot follow daylight saving, which is the whole defect.

**Wall-clock time to instant by offset correction, with no dependency.**
A small helper converts a local date and time in a zone to an instant: take the time as if it were UTC, read the zone's offset at that guess with `Intl.DateTimeFormat(..., { timeZone }).formatToParts`, subtract it, and read the offset again at the result — a second pass settles the hours around a change. A local time that does not exist (inside the spring-forward gap) resolves to the instant after the gap; none of the bundled times (08:00, 18:00, 20:00) can fall there in any European zone. A library such as `date-fns-tz` was the alternative; the helper is about twenty lines against an API every target already ships, and the safety-critical path gains no dependency.

**Days are calendar days in the case's zone.**
Day 0 is the case's creation date in its zone; day *n* is that date plus *n* calendar days. The one-off offsets follow the same rule: "3 days after creation" is the same wall-clock time three calendar days later, so it never drifts by an hour across a clock change. A follow-up falls due at the start of its date in the case's zone, and `dueOn` is the date of `dueAt` in that zone.

**Obligation ids keep their shape.**
Ids embed `dueAt`; the corrected instants give recurring occurrences new ids. That is correct for a case derived fresh. Existing cases carry obligations keyed by the old UTC instants — see Migration Plan.

## Risks / Trade-offs

- [A case taken to another zone shows times shifted on screen] → Accepted; the schedule itself is fixed in the case's zone, which is what the spec protects. Showing the case's zone beside times is possible later if the pilot ever leaves one zone.
- [A device reports a zone the platform does not know] → `resolvedOptions().timeZone` returns a valid IANA name in supported browsers; a test asserts the accessor falls back to `Europe/Berlin` for an unusable value.
- [Existing working copies carry obligations at the old UTC instants] → Recomputing adds rows at the corrected instants beside the old ones. No participant data exists yet; see Migration Plan.
- [Tests encoded the UTC behaviour] → Rewritten against local times, with daylight-saving cases added, so the old arithmetic cannot come back unnoticed.

## Migration Plan

None for participants: the pilot has not opened, so no participant case exists. Internal test working copies and case files made before this change are recreated, as after the rule-set version bump. A case file without `timeZone` still opens and is read as `Europe/Berlin`.
