## Why

The three screens agreed at C70 were named and traced but never seen. Six rounds of clickable prototyping against a seeded 68-day damp case — 174 entries — produced decisions the specifications do not yet carry, and surfaced one place where a landed requirement is right about the record and wrong about the home screen. C71 records all of it in the master and the detail documents; this change propagates it into the specifications.

## What Changes

- **The interface is German**, in a register that avoids both *Sie* and *du*, with German number and date conventions. The product record stays English. No capability says anything about interface language today.
- **Content and refusals are German too (C76).** The playbook's step labels and hints, the rule set's labels and every refusal a tenant sees are interface text. Playbook and rule-set text is recast in the neutral register in its own versioned files, and both versions are bumped before the pilot opens. Derivation runs only against a case's pinned rule-set version, and a case pinned to one the application does not carry is refused rather than re-derived.
- **Entry types are named for what the tenant did**, not for the stored kind: seven labels — Messung, Lüften, Foto, Eingehende Nachricht, Ausgehende Nachricht, Notiz, Korrektur — over the six stored kinds, which do not change. `attachment` is never shown to a tenant as *Anhang*.
- **A `communication` entry carries `direction` and `counterparty`, both required.** A message that does not say who sent it or who it went to evidences nothing. Free text in this build, with names already used in the case suggested on typing.
- **Recurring playbook steps are presented as one row per step, not one per occurrence** — the current occurrence plus a tally of the series and its gap count, occurrences behind a disclosure. Without this the home screen grows without bound: the seeded case reached 131 measurement occurrences in 68 days.
- **The elapsed rule splits by whether the obligation recurs.** A non-recurring elapsed obligation stays on the home screen indefinitely; an elapsed occurrence of a recurring step leaves the home screen once the next occurrence falls due and is counted as a gap. It is **not** marked done, and it stays visible in the step's history and in the case file. **BREAKING** against the current `obligations-engine` requirement that elapsed obligations remain visible on the home screen without qualification.
- **Unsubscribing and erasing the address is reachable from inside the application**, not only from the link in the daily mail, and is explicitly distinct from clearing the device — each states what the other leaves alone.

## Capabilities

### New Capabilities
- `interface-language`: what language the interface is in, how it addresses the tenant, and the number, date and vocabulary conventions that follow from that.

### Modified Capabilities
- `journal`: entry types presented to the tenant, and `direction` and `counterparty` required on a `communication` entry.
- `obligations-engine`: the elapsed rule split by recurrence, and obligations presented as one row per recurring step rather than one per occurrence; a case pinned to a rule-set version the application does not carry is refused rather than re-derived.
- `playbooks`: due steps presented as one row per step carrying the current occurrence and the series tally, with gaps counted rather than listed individually.
- `reminders`: unsubscribe-and-erase reachable from inside the application as well as from the mail.
- `case-management`: clearing the device and erasing the address are two distinct actions, each stating what it does not touch.

## Impact

- The base build's code exists but no participant case file does, so nothing is migrated. `Entry` gains two optional fields that are required for one kind — a validation rule rather than a schema migration.
- The case file gains `direction` and `counterparty` in both the rendered body and the machine-readable block, which `export-backup` reads back. The reader tolerates their absence, since no file predates this build.
- The home screen's obligation presentation changes shape, which affects how `playbooks` and `obligations-engine` are read together rather than either alone.
- Sources: `docs/mieter-buddy-master.md` C71 and C76, `docs/changelog-detail.md` C71 and C76, `docs/detail-ex-10-requirements.md` §4, §7, §9, `docs/detail-mvp-build-shape.md` §1, §3, §5.
