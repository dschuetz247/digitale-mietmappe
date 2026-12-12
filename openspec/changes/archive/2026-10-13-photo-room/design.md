## Context

The motivation is in `proposal.md`. The requirement is in `specs/journal/spec.md`.

What exists today:

- **Model.** `Entry` (`src/lib/domain/types.ts`) nests a room inside `measurement` and `ventilation`. Kind `attachment` (*Foto*) has `text` and `attachmentIds` only.
- **Validation.** `validateNewEntry` (`src/lib/domain/store.ts`) runs on `addEntry` only. It throws `InvariantViolationError` with a `RefusalCode` (`src/lib/domain/refusals.ts`), and the form shows the German text at `de.refusals[code]`. A communication without a counterparty is refused this way (`counterpartyMissing`), and the form also marks the field.
- **Restore.** `restoreCaseBundle` writes a file's entries with `bulkAdd`, without validation. `parseCaseFileHtml` refuses only a `formatVersion` above `CASE_FILE_FORMAT_VERSION` (1).
- **Form** (`src/components/entry-form.tsx`):
  - Separate room inputs for *Messung* (`measurementRoom`) and *Lüften* (`ventilationRoom`).
  - The counterparty field suggests names already used in the case through a `<datalist>` built from `existingEntries`.
  - The *Foto* file field sits below the type-specific fields.
- **Display.**
  - The entry view (`src/app/(paired)/entries/[id]/page.tsx`) and the case file (`src/lib/case-file/render.ts`) show a structured line for measurement and ventilation through `de.caseFile.measurement(room, …)` and `de.caseFile.ventilation(room, …)`.
  - The day sheet (`overview-card.tsx`, `EntryLink`) shows `de.overview.entryItem(time, type, opening)`.
- **Demo.** The fixture's one photo (step `dm-photo`) has no room. Its text already names the place, "Nordwand hinter dem Kleiderschrank".

## Goals / Non-Goals

**Goals:**
- Follow the counterparty pattern exactly: required on its kind, enforced in the store, an explaining refusal, suggestions from the case.
- No format bump and no migration. Old photos keep working.

**Non-Goals:**
- Making the existing measurement and ventilation rooms store-validated. They keep their current form-level `required`. Tightening them would be a separate change.
- Normalising room spellings, or a fixed room list.
- Rooms on *Notiz* or on messages.

## Decisions

**A top-level `room?: string`, used only by kind `attachment`.**
- `Entry` gains `room?: string`, commented "kind 'attachment' only; required on new entries, 1–80 chars". That mirrors how `counterparty` sits at the top level for `communication`.
- A nested `photo: { room }` object was the alternative. It would read more like `measurement` and `ventilation`, but adds a wrapper with a single field.
- Optional in the type, because older entries don't have it.

**Enforced on `addEntry`, never on restore.**
- `validateNewEntry` gains a check: for kind `attachment`, `room` trimmed must be 1–80 characters, or it throws `photoRoomMissing`.
- `restoreCaseBundle` stays unvalidated, so a file from before this change opens.
- `CASE_FILE_FORMAT_VERSION` stays 1, because the field is additive. An older application opening a newer file stores the extra field and ignores it.

**The form reuses the room field position and adds one suggestion list.**
- For *Foto*, a room input labelled `de.entryForm.roomLabel` appears in the type-specific block, above the file field. The form state gains `photoRoom`.
- The form already keeps what was typed when the type changes, and the photo room is no different.
- A `knownRooms` memo collects rooms from `existingEntries` (`measurement.room`, `ventilation.room`, `room`), deduplicated and sorted with `localeCompare(…, "de")`. A single `<datalist id="known-rooms">` serves all three room inputs.
- On `photoRoomMissing` the form marks the field (`aria-invalid`), focuses it and shows the refusal text, exactly as for the counterparty.

**Display through one new string.**
- `de.caseFile.photoRoom(room)` reads "Raum: …". The case file renders it as the entry's structured line, as for a measurement. The entry view shows the same line.
- In the day sheet, the type part becomes "Foto · Schlafzimmer" through `de.overview.typeInRoom(type, room)`. `entryItem` itself is unchanged.
- Nothing renders when `room` is absent, so an old photo looks exactly as before.

**The demo photo is in "Schlafzimmer", like its measurements and airing.** The text stays unchanged; the project owner's text pass may shorten it.

**Tests come first and stay at the content level:**
- **store:** a photo without a room, or with a blank or 81-character room, is refused with `photoRoomMissing`; with a room it is saved; a restored bundle with a roomless photo is accepted.
- **form:** the field appears for *Foto* only; known rooms are offered; the refusal marks and focuses the field.
- **render:** the room line appears for a photo with a room and is absent without one.
- **strings:** the refusal and room line are German and use neither *Sie* nor *du* (the existing check covers this).
- **fixture:** the demo photo has a room.

## Risks / Trade-offs

- [Two spellings of one room, e.g. "Schlafzimmer" and "Schlafzi."] → Suggestions from the case make reusing a room the easiest path. Variant spellings are accepted, as they are for counterparties.
- [A playbook step that pre-fills *Foto* (step `dm-photo`) now needs one more field before saving] → Intended. The step's own hint already asks to note where the photo was taken.
- [An older application version could export a newer working copy and drop nothing, but its form would not ask for a room] → Only one application version is deployed at a time, so this has no practical effect.

## Migration Plan

None. The change ships with the next deployment. Existing entries and files are unchanged, and rollback is a revert.
