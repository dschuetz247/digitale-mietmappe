## Why

A photograph of a defect says little without where it was taken. *Messung* and *Lüften* already record a room, but *Foto* records only free text and its images. So an adviser reading the case file cannot reliably tell which wall a photo shows, and photos cannot be compared with the measurements taken in the same room. The project owner asked for *Foto* to collect the room the way the other two do.

## What Changes

- **A *Foto* entry records its room.**
  - The entry form shows a room field for *Foto*, in the same place and with the same label as for *Messung* and *Lüften*.
  - A new *Foto* entry cannot be saved without a room, 1–80 characters. The store refuses it with a German message that says why, as it does for a message without a counterparty.
- **Rooms already used in the case are suggested.** As the tenant types, the field offers the rooms already recorded in this case on measurements, ventilation and photos, so the same room keeps the same spelling. Any other name is accepted.
- **The room is shown wherever the photo is read:**
  - the entry view;
  - the day sheet's entry line;
  - the exported case file, in the reader's view and in the machine-readable block.
- **Older photos stay valid without a room.** Photos recorded before this change, and photos in case files exported before it, open and display as before, simply without a room.
  - Opening a file does not re-validate its entries.
  - The case-file format version is unchanged: the field is additive, and an older application reading a newer file ignores it.
- **The demo's photo gets a room.**

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `journal`: adds a requirement that a photograph records its room. It sits alongside the requirement that a communication records its counterparty, with the same structure: required on that kind, never requested on another, suggestions from the case, and a refusal that explains itself.

## Impact

- Model:
  - `src/lib/domain/types.ts`: `Entry` gains `room?: string`, used by kind `attachment` only.
  - `src/lib/domain/store.ts`: validation.
  - `src/lib/domain/refusals.ts`: new refusal code `photoRoomMissing`.
- Interface:
  - `src/components/entry-form.tsx`: the field and room suggestions.
  - `src/app/(paired)/entries/[id]/page.tsx`: the entry view.
  - `src/components/overview-card.tsx`: the day sheet line.
  - `src/lib/strings/de.ts`: the refusal and room line.
- Case file: `src/lib/case-file/render.ts` shows the room. The embedded data carries it automatically, since the bundle holds whole entries.
- Demo: `src/lib/demo/fixture.ts`.
- No migration. Existing working copies and case files are unchanged.
