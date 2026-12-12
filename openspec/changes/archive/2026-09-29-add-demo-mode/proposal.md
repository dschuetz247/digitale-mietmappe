## Why

Nobody deciding whether Mieter Buddy is worth their address — a prospective participant, an association adviser — can see anything until they have paired a device. C75 adds a demo reached from the sign-in screen: the whole app over one fictional case, behind a disclaimer that carries the participant notice a visitor has not received. The ratified `platform-storage` requirement that sign-in precede any case has to make room for it, and the demo has to be unable to become an unannounced way of recording a real defect (R46).

## What Changes

- **A demo button on the sign-in screen**, always shown, less prominent than pairing a device.
- **A disclaimer screen before any case**, with the no-assurances content of the participant notice, the fact that the case is fictional, and that everything entered goes with the tab. Wording signed off by the project owner, legally unreviewed.
- **One fictional damp case**, dated relative to the moment it loads, with obligations derived by the real engine, entries of several kinds and one photograph.
- **A banner on every demo screen**, with a way to end the demo.
- **The demo shows a case and cannot keep one:** entries can be added, due items satisfied and follow-ups set; a case cannot be started, a file cannot be opened, the working copy cannot be forgotten, reminders are not offered.
- **It never touches the real working copy.** It uses a browser database of its own.
- **It lasts as long as the tab.** Reload keeps it; ending it deletes it; a closed tab's demo is unreachable and is deleted at the next load.
- **It never calls the backend.** No session, no address, no endpoint.
- **A demo export is heavily watermarked**, named `demo-…`, flagged in its machine-readable block, and refused by the application's reader.
- **BREAKING** against `platform-storage`'s requirement that sign-in precede any case: the demo is reachable without signing in.

## Capabilities

### New Capabilities
- `demo-mode`: reaching the demo, the disclaimer, the fictional case, its separation from the working copy, what it allows and forbids, how long it lasts, its independence from the backend, and the watermark on what it exports.

### Modified Capabilities
- `platform-storage`: sign-in still gates every case a tenant can create or open, and the demo is the one path reachable without it.
- `export-backup`: a demo file is named `demo-case-…`, carries a demo flag in its machine-readable block, and is refused by the reader.

## Impact

- **Code:** a demo route tree under `src/app/` that needs no session; the sign-in page gains the button; the working-copy database becomes selectable per page load (`src/lib/domain/db.ts` and its four importers); the case-file renderer and parser gain the watermark, the flag and the refusal; a fixture module with the photograph as a bundled JPEG; the session provider moves off the root layout so demo pages make no request to the sign-in endpoints.
- **Browser APIs:** `indexedDB.databases()` and the Web Locks API, to find and delete demo databases no live tab holds.
- **Dependencies:** builds after `propagate-c71-interface-decisions` (the banner and disclaimer are strings in its resource), `apply-one-x-visual-design` (the look) and `add-overview-heatmap` (the demo shows the overview too).
- **Risk:** R46 — a real case recorded in the demo — is what the restrictions exist for; the disclaimer's legal read remains open (master §14.1).
- Sources: `docs/mieter-buddy-master.md` C75 and R46, `docs/changelog-detail.md` C75, `docs/detail-ex-10-requirements.md` §2, MVP 33, FR-DEMO, §8–§11, `docs/detail-mvp-build-shape.md` §1, §1a, §2.1, §5.11, §5.12.
