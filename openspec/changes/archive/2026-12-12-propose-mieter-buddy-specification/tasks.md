Build order puts the safety-critical obligations engine early and the case file immediately after, because everything else depends on the case surviving. If time runs out, cut per `docs/detail-ex-10-requirements.md` §12: the follow-up date first, then restoring from a file. There is no third item — everything else is do-not-cut or load-bearing for a pilot question. Story IDs (MVP NN) refer to §5 and are not contiguous.

## 1. Project setup

- [x] 1.1 Scaffold the Next.js + TypeScript app with shadcn installed, and verify `npm run dev` serves a blank page with no console errors. **No manifest and no service worker** — this build is a plain web app (C70)
- [x] 1.2 Scaffold the backend with stub sign-in and reminder routes holding no case-content fields in their request types, and verify a health check returns 200
- [ ] 1.3 Configure a transactional email provider with SPF, DKIM and DMARC, and verify a test message reaches an inbox rather than spam — the sign-in code shares this channel, so deliverability is a build dependency rather than an operational detail
- [x] 1.4 Set up a unit test runner and verify one sample test runs, since the obligations engine and the case file are required to carry tests

## 2. Working copy

- [x] 2.1 Implement the IndexedDB schema for `Case`, `Entry`, `Attachment` and `Obligation` per §4, and verify a fresh browser profile creates it without error
- [x] 2.2 Enforce the four invariants at the store layer — entries and attachments never updated or deleted, `occurredAt <= recordedAt`, every obligation carries a non-empty `ruleSetVersion`, an attachment has a parent entry — and verify unit tests cover each
- [x] 2.3 Write the working copy after every entry without user action, and verify an entry survives a refresh and a closed tab
- [x] 2.4 Detect IndexedDB unavailability, including private browsing, and block with an explicit message rather than falling back to memory

## 3. Rule set, playbook and the obligations engine

- [x] 3.1 Author the versioned rule-set JSON (`notify_landlord`, `declare_reservation` only — the chase is gone) and define the playbook step schema, and verify both validate against their schemas
- [x] 3.2 **Write the bundled damp playbook JSON.** Do not invent the steps and do not wait for an adviser: research current published guidance on documenting a damp and mould defect in a German tenancy and draft from it (C58). §6 carries a five-step draft to start from. Two content rules bind it: recording instructions only, never an entitlement or a reduction figure; and where a hint quotes a figure, the hint names its source
- [x] 3.3 Implement the pure derivation — `(case state, rule-set version, injected today) -> obligations`, with no model, heuristic or wall-clock read inside it — and verify unit tests cover the version-pinning and basis/note scenarios
- [x] 3.4 Implement schedule-driven occurrence generation: computed from the schedule and the case, never from when one was satisfied; current plus next only; `promptAfterDays` offsetting the first. Verify tests cover a twice-daily step, a weekly step, and a day-3-then-day-10 offset
- [x] 3.5 Implement state transitions and the late fill-in window — `open -> done` via a linked entry, `open -> elapsed` when the next falls due, the reservation once per case — and verify elapsed occurrences stay visible
- [x] 3.6 Implement `follow_up` obligations from an entry's `followUpOn`, labelled with that entry's text, and verify one entry may satisfy more than one obligation
- [x] 3.7 Wire recomputation on the five triggers — case created, **case file opened**, entry added, obligation satisfied, app start — and verify an integration test exercises all five, including that opening a fortnight-old file shows what fell due meanwhile as elapsed

## 4. Sign-in

- [x] 4.1 Implement the sign-in screen: address in, six-digit code emailed, code entered **in the same tab**. No magic link, no password, no session table. Verify the `platform-storage` scenarios pass including the refusal that does not reveal whether an address is known
- [x] 4.2 Persist the pairing locally so the screen is seen once, and verify a returning tenant is not asked again
- [x] 4.3 Present the daily-reminder opt-in as a separate choice defaulting to off, and verify by inspection that signing in does not by itself register anyone for mail
- [x] 4.4 Handle no-network at sign-in with an explicit message, and verify it does not fail silently
- [x] 4.5 Configure the auth library in stateless mode — JWT session strategy, custom one-time-code provider, no database adapter — and verify by inspection and test that no user or session row is ever created in the backend's store as a result of sign-in. A persisted account or session record here is a `platform-storage` spec violation (R45), not an implementation detail

## 5. Starting and holding a case

- [x] 5.1 Implement case creation with `damp_mould` as the only selectable type, the others shown as coming later, and both versions pinned at creation. Verify MVP 01's scenarios pass
- [x] 5.2 Enforce one working copy at a time, warning before replacement and showing how far the current file is behind. Verify the `case-management` scenarios pass
- [x] 5.3 Implement "forget everything" behind a typed confirmation that states the case file is the tenant's and untouched, and verify the wording does not imply a deletion service

## 6. The entry form

- [x] 6.1 Implement the single entry form with a kind selector, the two-timestamp field rejecting future `occurredAt`, and the free-text field available to every kind. Verify MVP 03 and MVP 04's scenarios pass
- [x] 6.2 Implement structured measurement and ventilation fields with range validation (−20–60°C, 0–100%, 1–240 min) as numbers rather than free text, and verify MVP 10 and 11's scenarios pass
- [x] 6.3 Implement the optional follow-up date raising a due item labelled with the entry's text, and verify a promised repair and a tenant-set deadline behave identically
- [x] 6.4 Implement corrections: an entry picker over the case's entries, `correctsEntryId`, and a two-way marker. Verify a correction-of-a-correction chain
- [x] 6.5 Pre-fill the kind and link the entry when the form is opened from a due item, and verify saving satisfies that occurrence

## 7. Attachments

- [x] 7.1 Implement attaching images and PDFs from the device with no camera permission requested, the 2000px/JPEG-0.85 downscale, and the 25MB rejection. Verify MVP 05's scenarios pass
- [x] 7.2 Implement the permanent non-evidential notice wherever an attachment is added and in every case file, and verify it cannot be dismissed permanently
- [x] 7.3 Implement the 50MB case-file warning naming the largest entries, and verify it fires before the file is generated

## 8. Home — what's due

- [x] 8.1 Implement the due list: elapsed first, then open by date, then done, each with label, due date and rule-set version, with `basis` and `note` available. Verify MVP 12, 14, 16, 17 and 18's scenarios pass
- [x] 8.2 Implement step dismissal with a recorded reason, stopping the series for a recurring step, and verify the negative "ticked with nothing behind it" case is refused

## 9. The case file

- [x] 9.1 Implement the case file writer: self-contained HTML, attachments inline as base64, both timestamps and late markers on every entry, obligations split elapsed/outstanding with version, basis and note, and all three notices. Verify MVP 19, 20, 21 and 22's scenarios pass including opening it with JavaScript disabled and no network
- [x] 9.2 Implement the embedded machine-readable block — `format`, `formatVersion`, `ruleSetVersion`, `playbookVersion`, `entryCount`, case — and verify a saved file restores exactly as at save time
- [x] 9.3 Implement strict refusal on open: no marker, newer `formatVersion`, malformed, truncated, or entry count disagreeing. Verify each refuses with a reason and leaves the working copy untouched, and that nothing partially loads
- [x] 9.4 Implement the choice when opening would replace a working copy, showing both entry counts and dates. Verify nothing is ever merged silently

## 10. Keeping the file current

- [x] 10.1 Implement native write-back where `showSaveFilePicker` is available, silently after every entry, and verify on desktop Chromium that the file updates without user action
- [x] 10.2 Implement the behind-by indicator everywhere else — entries and elapsed time — and verify on a mobile browser that three entries over two days are reported as such until saved. **Do not attempt a background scheduler**: the API is desktop-Chromium only and there is no service worker in this build

## 11. Reminders backend

- [x] 11.1 Implement the daily sender: one identical message to every opted-in participant at their chosen time, invariant to whether anything is outstanding. Verify two participants with very different cases receive byte-identical bodies
- [x] 11.2 Implement one-click unsubscribe deleting the stored address without preventing sign-in, and verify the `reminders` scenario passes
- [x] 11.3 Verify by inspection and test that the service stores only `{email, optedIn, dailySendTime}` plus short-lived codes, and that no obligation, due time, schedule or defect type reaches it

## 12. Pilot readiness

- [x] 12.1 Bring unit test coverage on the obligations engine and the case file reader and writer to every acceptance scenario in §8 for those areas, and verify the suite passes
- [x] 12.2 Work through the edge-case table in §10 and verify each has an automated or documented manual test
- [ ] 12.3 Run an end-to-end walkthrough of all 25 stories on a real mobile device and on desktop Chromium — sign in, start a case, record entries against due steps, attach a photo and a PDF, save the file, open it in a second browser with JavaScript disabled, reload it into the app — and verify each step matches its spec
- [ ] 12.4 Have someone with domain knowledge review and sign off the bundled damp playbook written in 3.2. **Blocking the pilot, not the build**
- [ ] 12.5 Write the participant notice and verify it states plainly: no counsel has checked the dates; the three-day prompt is the product's invention; the record is not evidence; nothing is promised; the case file is the tenant's to keep and to delete; the app needs a network; and a cleared browser leaves the file as the only copy
- [ ] 12.6 Confirm recruitment is narrowed to damp cases, and to tenants with usable mobile signal at home, and verify the participant-facing material says so
- [ ] 12.7 Agree with participants how their case file reaches the pilot for analysis, since telemetry is cut and the file is now the measurement instrument
