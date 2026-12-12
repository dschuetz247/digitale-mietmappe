Requirements are in `specs/playbooks/spec.md` and `specs/case-management/spec.md`; the how is in `design.md`.

## 1. The zone on the case

- [x] 1.1 Add optional `timeZone` (IANA name) to `Case` and a `caseTimeZone` accessor returning it or `Europe/Berlin`, and verify a unit test for a set zone, a missing one and an unusable value
- [x] 1.2 Pin the device's zone when a case is created or replaced and in the demo fixture, and verify a created case carries `Intl.DateTimeFormat().resolvedOptions().timeZone` and a restored case file keeps the zone it was saved with

## 2. Local time in the engine

- [x] 2.1 Add a helper converting a wall-clock date and time in a zone to an instant, and verify unit tests for Berlin in winter and summer, on both change days, and for a time inside the spring-forward gap
- [x] 2.2 Compute `scheduledDueTimes` in the case's zone — day 0 the creation date there, days as calendar days, authored times as wall-clock times — and verify an 08:00/20:00 step falls due at 08:00 and 20:00 Berlin time on the days either side of both clock changes, and a weekly 18:00 step keeps its weekday and time
- [x] 2.3 Compute the one-off offsets, follow-up due moments and `dueOn` in the case's zone, and verify `notify_landlord` falls due three calendar days after creation at the same wall-clock time across a clock change, and a follow-up falls due at the start of its date in the zone
- [x] 2.4 Verify that a case pinned to `Europe/Berlin`, derived with the test process set to another zone, produces the same instants, so the device's current zone never reaches the engine

## 3. Callers and tests

- [x] 3.1 Rewrite the engine, occurrence, overview and home-row tests that encoded UTC instants to local times, and verify the whole suite passes
- [x] 3.2 Walk through the app in a browser, and verify a new case's 08:00 reading shows as due at 08:00, the overview puts it on the right day, and the demo case shows its readings at 08:00 and 20:00
