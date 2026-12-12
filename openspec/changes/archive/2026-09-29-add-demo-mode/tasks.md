These tasks assume `propagate-c71-interface-decisions`, `apply-one-x-visual-design` and `add-overview-heatmap` are built first. Requirements are in `specs/demo-mode/spec.md` and the `platform-storage` and `export-backup` deltas; the how is in `design.md`.

## 1. Separating the demo from the working copy

- [x] 1.1 Replace the database singleton with an accessor chosen once per page load, switch its four importers to it, and make it throw when no layout has chosen, and verify the existing store and case-file tests pass with the working copy selected
- [x] 1.2 Move the existing routes into a route group whose layout carries the session provider and the server gate, leaving their URLs unchanged, and verify sign-in, home and the entry form behave exactly as before for a paired and an unpaired browser
- [x] 1.3 Add the demo layout under `/demo` with no session provider and no server gate, selecting a database named from a `sessionStorage` marker and holding a Web Lock named after it, and verify loading a demo page makes no request to `/api/auth/*` or `/api/reminders*`
- [x] 1.4 On every load under either layout, delete every demo database whose lock no live tab holds, doing nothing where `indexedDB.databases()` or Web Locks is unavailable, and verify a closed tab's demo database is gone after the next load while a second open tab's demo survives it

## 2. The fictional case

- [x] 2.1 Convert `docs/assets/demo-photo.webp` once to a JPEG bundled with the app, and verify it carries no EXIF, GPS or XMP data
- [x] 2.2 Write the fixture as offsets from the moment of loading — a damp case with measurements carrying gaps and one day recorded twice, ventilation, a photo entry, incoming and outgoing messages with counterparties, a note, a correction and at least one entry recorded more than 48 hours late — and verify a unit test builds a valid bundle from it for any injected now
- [x] 2.3 Load the fixture into the demo database through `restoreCaseBundle` with no obligations, then derive them with `recomputeObligations` at the injected now, and verify for three different start dates that open obligations exist and the overview shows recorded, partly recorded and missed days

## 3. The demo screens

- [x] 3.1 Add the demo button to the sign-in screen, beside and less prominent than pairing, and verify it leads to the disclaimer and nothing is stored yet
- [x] 3.2 Build the disclaimer screen from the signed-off wording in the string resource, with *Verstanden – Demo starten* and *Zurück*, and verify going back leaves no demo database and proceeding opens the demo case
- [x] 3.3 Provide a demo context from the demo layout that shows the banner with *Demo beenden* on every demo screen, and verify the home screen, entry form, day sheet and entry view each carry it
- [x] 3.4 In demo mode, replace the start-case, open-file, forget and reminder controls with the pointer to pairing, and route every navigation to the `/demo` routes, and verify none of those controls is reachable and adding a measurement satisfies its due item
- [x] 3.5 Make *Demo beenden* release the lock, delete the demo database, clear the marker and go to sign-in, and verify the database is gone and the sign-in screen is shown

## 4. The case file

- [x] 4.1 Add the optional `demo: true` to the case-file bundle and set it on demo exports, and verify a round trip of a real case is unchanged
- [x] 4.2 Render a demo file with a demo notice in the header, every section and every entry, a diagonal *DEMO – FIKTIVER FALL* layer on every printed page, and the `demo-case-` filename, and verify with a render test and a print preview — *Verified by the render test and on screen (a fixed, diagonal layer, which browsers repeat on every printed page); the test browser offered no print preview, so a printed check is still to do by hand.*
- [x] 4.3 Refuse a bundle carrying the demo flag with a message saying it is a demo file, and verify the working copy is untouched after the refusal

## 5. Verification

- [x] 5.1 Run a full demo — button, disclaimer, entries, export, end — in a browser holding a seeded working copy, and verify the working copy is byte-for-byte unchanged, the pairing is intact, and the network log shows no request to the sign-in, session or reminder endpoints
- [x] 5.2 Verify in a browser that reloading keeps the demo, closing the tab and reopening the app leaves no demo data, and a demo in a second tab is independent of the first
