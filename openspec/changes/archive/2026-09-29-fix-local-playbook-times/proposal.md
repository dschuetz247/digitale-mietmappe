## Why

A playbook's `atTimes` are local times of day, and `playbooks` says so, but the engine reads them as UTC: in Germany every recurring occurrence falls due one or two hours late, and the home screen shows an 08:00 reading as due at 10:00. "Local" has never been pinned to a zone, and the engine — a pure function with no clock read — cannot look one up itself. C80 decides that each case pins the device's time zone when it is created, as it pins its rule-set and playbook versions.

## What Changes

- **A case pins its IANA time zone at creation** — the device's own — and keeps it for the life of the case. A case without one, created before this change, reads as `Europe/Berlin`.
- **Every occurrence is computed in the case's zone.** Authored times are wall-clock times there, days are counted there, and an 08:00 reading stays at 08:00 across both daylight-saving changes.
- **Dates follow the zone too.** An obligation's due date, and a follow-up's due moment (the start of its day), are taken in the case's zone rather than in UTC.
- **A phone that changes zone does not move a running case's schedule** — the pinned zone, not the current one, governs it.
- **No migration:** no participant case exists yet; internal test cases are recreated, as they were after the version bump.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `playbooks`: "A step may recur on an authored schedule" — the local times are those of the case's pinned zone, and hold across daylight-saving changes.
- `case-management`: "Start a case for a new defect" — creation also pins the device's time zone.

## Impact

- **Code:** `src/lib/rules/engine.ts` — `scheduledDueTimes`, the day arithmetic and `dueOn`, plus follow-up due moments, take the case's zone; a small zoned-time helper alongside it (no new dependency — the platform's `Intl` time-zone data). `Case` in `src/lib/domain/types.ts` gains optional `timeZone`; case creation in `src/components/case-workspace.tsx` and the demo fixture set it. The per-occurrence derivation and the overview inherit the change through `scheduledDueTimes`.
- **Case file:** the zone travels inside the case record in the machine-readable block; readers of older files see no field and use `Europe/Berlin`.
- **Tests:** engine, occurrence, overview and home-row tests that encoded UTC times are rewritten to local times, with new daylight-saving cases.
- Sources: `docs/mieter-buddy-master.md` C80, `docs/changelog-detail.md` C80, `docs/detail-ex-10-requirements.md` §4.
