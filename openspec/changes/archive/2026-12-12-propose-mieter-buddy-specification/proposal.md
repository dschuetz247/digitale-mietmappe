## Why

The product concept, legal framework and business model for Mieter Buddy are fully designed (`docs/mieter-buddy-master.md`) and a complete MVP requirements pass exists (`docs/detail-ex-10-requirements.md`, v2.0) — but none of it has been captured as OpenSpec capability specs that match what will actually be built. The project's capacity is a bounded, thin two months (~110 hours, one person). This change turns the decided MVP requirements into the project's spec baseline so implementation can start from `tasks.md` rather than from a requirements narrative.

The MVP is a pilot, not the target product. It exists to answer exactly two questions — will tenants keep recording a defect for months without visible payoff, and does the resulting case let an association adviser work faster — and it is explicitly **non-evidential**: no cryptographic anchoring, no tamper-evidence, downscaled images with no preserved metadata. Since C70 it is also explicitly **non-commercial and unassured**: no counsel has checked the dates it shows, and participants are told so in writing before they enrol.

## What Changes

- Establish the OpenSpec capability specs for Mieter Buddy, scoped to the 25 MVP pilot stories in `docs/detail-ex-10-requirements.md` §5, covering: starting and holding one case at a time, the append-only journal with two timestamps, attachments chosen from the device, room readings and ventilation as validated numbers, the bundled damp playbook, the deterministic obligations engine, the case file that is both readable and re-importable, sign-in by emailed code, and the two-store arrangement that keeps a working copy in the browser and the durable copy in the tenant's own storage.
- Add a design document recording the pilot's architecture decisions: a plain web app rather than a PWA, two stores with different jobs, one unencrypted file format serving both the adviser and the application, write-back only where the browser supports it, sign-in without accounts, and a single-job backend.
- Add an implementation task list sequencing the 25 stories into buildable phases within the ~70–80 hour construction budget implied by `docs/mieter-buddy-master.md` §0.2.

**Out of scope** (deferred deliberately, not silently dropped — see `docs/detail-ex-10-requirements.md` §3): hash-chain/Merkle anchoring and verification, key management and crypto-shredding, case sharing and adviser accounts/workspace, any AI-assisted feature, sensor ingestion, rent-reduction ranges or termination-warning guidance, multi-device or shared-tenancy support, a native mobile app, playbook authoring and publication, and every defect type but damp and mould.

**Removed at C70**, and listed separately because they were previously in scope:

- **The installable PWA**, and with it offline operation and **local notifications**. The case file solves storage eviction more completely than installation did. The cost is that no act-timed prompt reaches anyone, so the pilot can say whether tenants keep recording but not whether prompting is what makes them.
- **Telemetry, outright.** Question 1 is answered instead by asking participants to send their case file, which carries every entry with both timestamps.
- **Parties and communications as entities.** Who was told what is a free-text entry with an optional PDF.
- **The case list and the in-app case view.** One case at a time; the tenant's file picker is the list and the rendered file is the view.
- **The automatic chase prompt**, replaced by a tenant-set follow-up date on any entry.
- **Encryption of the case file**, which cannot coexist with reader-independence in one document.
- **Counsel sign-off as a precondition**, replaced by non-commercial operation and written disclosure.

## Capabilities

- `case-management`: start a case, hold exactly one as the working copy, and forget it — without claiming to delete the tenant's own file.
- `journal`: append-only entries with two immutable timestamps, one free-text field serving every kind, corrections as new entries, and an optional follow-up date.
- `evidence-capture`: images and PDFs chosen from the device, downscaled and capped, with a permanent non-evidential notice.
- `measurements`: temperature, humidity and ventilation as validated numbers rather than prose, because the series is what an expert reads.
- `playbooks`: the bundled damp playbook, pinned per case, with recurring steps that wait on the home screen rather than notifying.
- `obligations-engine`: two derived rules, playbook steps and tenant-set follow-ups, from a versioned deterministic rule set — no model, no heuristics, no randomness.
- `export-backup`: the case file — one unencrypted HTML document that an adviser reads and the application restores from, with refusal rules that never partially load.
- `platform-storage`: sign-in by emailed code, the working copy, write-back where the browser allows it, the behind-by indicator everywhere else, and honest statements about needing a network.
- `reminders`: one backend job — the sign-in code and one identical opt-in daily nudge, holding no per-case schedule.

## Impact

- **New system**: a mobile-first web application with the working copy in IndexedDB, the durable case file in the tenant's own storage, and one small backend service exposing sign-in and reminder endpoints.
- **New data**: the domain model in `docs/detail-ex-10-requirements.md` §4 — `Case`, `Entry`, `Attachment`, `Obligation` — and two versioned JSON files bundled with the application, the rule set and the damp playbook.
- **Preconditions.** One remains: the bundled damp playbook's steps need review by someone with domain knowledge before the first participant is recruited. §6 carries a sourced five-step draft, so the reviewer corrects rather than composes. It blocks the pilot, not the build. Counsel sign-off is no longer a precondition — the pilot runs without it and says so.
