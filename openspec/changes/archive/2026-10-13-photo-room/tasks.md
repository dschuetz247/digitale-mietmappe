The requirement is in `specs/journal/spec.md`; the how is in `design.md`. Every task is test-first: write the test, run it and see it fail for the right reason, then implement.

## 1. Model and store

- [x] 1.1 Add store tests: a new *Foto* entry without a room, with a blank room or with an 81-character room is refused with `photoRoomMissing`; with "Schlafzimmer" it is saved with that room; a restored bundle holding a roomless photo is accepted. Run them and verify they fail for the right reason
- [x] 1.2 Add `room?: string` to `Entry`, the `photoRoomMissing` refusal code and its German text in `de.refusals` (explaining that a photo without a room cannot be matched to the wall it shows), and the check in `validateNewEntry`, and verify the store tests and the string-resource tests pass

## 2. Entry form

- [x] 2.1 Add form tests: the room field appears for *Foto* only and keeps its value across type changes; rooms already used in the case (measurement, ventilation, photo) are offered; saving a *Foto* without a room marks and focuses the field and shows the refusal. Implement the field, `photoRoom` state, the shared `known-rooms` datalist and the refusal handling, and verify the form tests and `entry-form-files.test.tsx` pass

## 3. Display

- [x] 3.1 Add a render test that a photo with a room shows `de.caseFile.photoRoom(room)` in the reader's view and carries `room` in the data block, and that a photo without one shows no room line; implement it in `render.ts`, and verify the case-file tests pass
- [x] 3.2 Show the room line in the entry view and `Foto · <room>` in the day sheet through `de.overview.typeInRoom`, nothing when absent, and verify in the browser with the demo photo

## 4. Demo, record and verification

- [x] 4.1 Add a fixture test that the demo photo has a room; give it "Schlafzimmer", and verify the fixture tests pass
- [x] 4.2 Add a decision entry to `docs/mieter-buddy-master.md` and `docs/changelog-detail.md`, and verify both name this change
- [x] 4.3 Run `npm test` and `npm run lint`, and verify both pass
- [x] 4.4 Walk the demo at 360 px in the browser: add a *Foto* without a room (refused, field marked), with a suggested room (saved), and verify the room shows in the entry view, the day sheet and an exported demo file
- [x] 4.5 Run `openspec validate photo-room --strict` and verify it passes
