## Context

This is a greenfield build: no application code exists yet. See `proposal.md` for why this change exists. Two constraints shape every decision below and are not repeated per-decision:

- **Capacity**: one person, ~110 hours over two months, in 2–3 hour sessions, no prior experience in the chosen stack. Realistic construction time is ~70–80 hours after documentation overhead.
- **Purpose**: this build answers two pilot questions — will tenants keep recording for months, and does the resulting case help an adviser work faster — and is explicitly non-evidential, non-commercial and unassured.

The domain model, rule-set format and functional requirements are specified in `docs/detail-ex-10-requirements.md` v2.0 and treated as decided inputs, not re-derived here.

## Goals / Non-Goals

**Goals:**
- Ship a mobile-first web app where the durable copy of a case is a file the tenant owns, in storage the provider cannot reach.
- Make the obligations engine deterministic and auditable by rule-set version, since a wrong date is the project's most severe risk — and since C70 it is carried without counsel sign-off.
- Keep the backend small enough that "no case content on the server" holds against inference, not merely against payloads.

**Non-Goals:**
- Evidentiary strength of any kind.
- Offline operation, installation, or notifications of any kind raised by the device.
- Telemetry.
- Multi-device or multi-writer support, accounts, or anything the tenant could log into from a second device and find their data.
- Any AI-assisted feature. Native apps.

## Decisions

### D1. A plain web app, not a PWA
No manifest, no service worker, no install, no offline, **no local notifications**. The installable PWA existed to stop the browser evicting the case; the case now lives in a file the tenant owns, which addresses eviction more completely than installation did.

**The consequence is larger than the saving and is accepted knowingly.** C54 established that act-timed prompts must be raised on the device, because a server that knows when to remind you knows what is wrong with your home. With no service worker there is no device channel at all, so **act-timed prompting is gone** — what remains is an undifferentiated daily email and whatever the home screen shows when the tenant opens it. D2, whether prompting works, is no longer answerable by this pilot.

**The app also cannot load without a network.** A tenant with no signal at the defect cannot start or reload it. This narrows the pilot to tenants with usable signal at home.

*Alternative considered*: keep a minimal service worker for the app shell only, buying back offline loading for roughly two hours' work. Rejected for now as scope, and recorded because it is the cheapest thing that would restore the one property the PWA had that this build actually needs.

### D2. Two stores, each with one job
The **working copy** lives in IndexedDB and is written after every entry without the tenant acting, so nothing is lost mid-session or between sessions. The **case file** lives in the tenant's own storage and is the durable, portable copy — the artefact handed to an adviser. Neither alone is sufficient: the working copy makes the app usable, the file makes the case survive.

### D3. Write-back is asymmetric, and the specification says so
`showSaveFilePicker` is desktop-Chromium only — not Safari on any platform, not Firefox, **and not Chrome for Android**. Where a write handle can be held, the file is written back silently after every entry. Where it cannot, which is every mobile browser, the only write primitive is a download, and saving after every entry would produce a new file per entry with the tenant guessing which is newest.

So on mobile the app keeps the working copy current and **shows how far the file is behind it**, in entries and in time. That indicator is the only thing standing between a tenant and a stale copy, which makes it the thinnest point in the build.

*Alternative considered*: desktop-Chromium only, which would make write-back uniform. Rejected — the product is used standing in front of a defect.

### D4. One file format, unencrypted, readable and re-importable
A single HTML document renders the whole case for a reader with nothing installed, JavaScript disabled and no network, and carries a machine-readable block the app reads back. It replaces the former handover export, encrypted backup and re-import path.

**Encryption was required at C55 and is dropped at C70**, because it cannot coexist with reader-independence: encrypt the file and the adviser needs JavaScript and a passphrase; encrypt only the embedded block and the readable body still carries the case in plaintext. Reader-independence is what pilot question 2 depends on. And a forgotten passphrase would destroy a case with no recovery service behind it.

**Refusal is strict.** A file missing its format marker, written by a newer version, malformed, truncated, or whose entry count disagrees with its contents is refused with the reason and nothing changes. The app never partially loads and never repairs — a half-loaded case looks complete and destroys evidence silently.

### D5. The rule set and the playbook are bundled versioned JSON
Both must be inspectable, diffable and citable by version when a date is later challenged. `Case.ruleSetVersion` and `Case.playbookVersion` are pinned at creation and survive app updates. The engine is a pure function of `(case state, rule-set version, injected today)` — no wall-clock read inside the derivation, no network, no model.

The rule set derives **two** obligations: notification and the one-off reservation. The chase of a lapsed repair promise was derived until C70 and is now a tenant-set follow-up date on any entry, which is a reduction rather than a simplification: the delay evidence depends on the tenant remembering.

### D6. Sign-in is an emailed code, and is not an account
The tenant gives an address and enters a six-digit code **in the same browser tab**. Not a magic link: a link opens in the device's default browser, which may not be the one holding the working copy, and the tenant would arrive authenticated in an app with no case.

No password, no session table, no reset flow, no recovery, no case content on the server. It gates the deployed app — the job C65's enrolment code did — and verifies the address the reminders need anyway. The address is collected to sign in, which is a different purpose from being emailed a nudge, so the nudge keeps its own opt-in defaulting to off.

### D7. One backend job
The service holds `{email, optedIn, dailySendTime}` and short-lived sign-in codes, and sends the code and one identical daily nudge. **No per-case schedule ever reaches it**, so it cannot learn what is wrong with anyone's home. Telemetry was cut at C70, and the enrolment endpoint was absorbed into sign-in.

**Deliverability is a hard dependency.** The code and the nudge share a channel, so mail in spam does not lose a reminder — it locks the tenant out. SPF, DKIM and DMARC on a transactional provider are part of the build.

### D8. Recommended stack
Next.js (TypeScript, React) for the frontend, with shadcn for UI components; both editable, mainstream and heavily documented, which the capacity constraint above makes a legitimate primary selection criterion. Next.js's own API routes host the one backend job from D7 — sign-in codes and the reminder endpoint — so no second service needs to be built or hosted.

PostgreSQL, hosted on Supabase, for the backend's own tiny store — the two fields D7 already names (`{email, optedIn, dailySendTime}`) plus short-lived sign-in codes, and nothing else. This is a recommendation for *where that store lives*, not a change to what it may hold: D7's constraint that no per-case schedule ever reaches it stands regardless of database choice.

The working copy (D2) uses Dexie as the IndexedDB wrapper on the client — versioned schema declarations and a promise-based API over the raw IndexedDB API, for the same mainstream/well-documented reason as everything else in this section. This was part of the original stack recommendation and is restated here after being dropped by accident in an earlier revision of this section.

Sign-in itself uses NextAuth, but only one specific configuration satisfies D6: the JWT session strategy, a custom email/one-time-code provider, and **no database adapter** — nothing persisted server-side beyond the short-lived code itself. This is the one place in this section that is not a style preference: Supabase's own auth product, or NextAuth's default database-backed session, both persist a user/session record on every sign-in — exactly the account D6 and `platform-storage`'s ratified spec forbid. Recorded as risk R45 in the product record after this gap surfaced.

Docker runs Supabase's local development stack (`supabase start`) so the app is built and tested against a local database rather than the hosted pilot instance. Jest is the test runner referenced throughout §12. Zod validates the bundled rule-set and playbook JSON against a schema at load time (§6) — a malformed bundled file fails the build rather than producing wrong obligations at runtime, which matters given §6's own framing of a wrong date as the project's most severe risk.

Rationale for the frontend/tooling half is unchanged: capacity forces "popularity of the stack" to be a legitimate primary selection criterion, since AI-assisted development is markedly stronger on mainstream, heavily documented technologies. Aside from the auth configuration above, this remains a recommendation, not a requirement of the specs.

## Risks / Trade-offs

- **A wrong date reaches a real tenant** → the most severe risk, and since C70 it is carried with three mitigations rather than four: a deterministic engine, version-stamped dates, and `basis` and `note` visible on every obligation. Counsel sign-off is replaced by **disclosure rather than assurance** — participants are told in writing, before enrolling, that nobody has checked the dates against the law.
- **The file goes stale on mobile** → entries recorded but not durable; browser storage loss then destroys them. Mitigated by D3's indicator and by native write-back where available. The build's thinnest point.
- **Sign-in mail lands in spam** → the tenant cannot get in at all. Mitigated by a transactional provider with SPF/DKIM/DMARC, a resend, and a contact address on the sign-in screen.
- **No signal at the defect** → cannot record at the moment of the act, which is the behaviour the product exists to create. Unmitigated; narrows the pilot.
- **No act-timed prompt reaches anyone** → D2 cannot be answered. Unmitigated and deliberate.
- **The chase depends on the tenant setting it** → delay evidence is missed where they forget. A deliberate reduction at C70.
- **25 stories against ~70–80 build hours** → `docs/detail-ex-10-requirements.md` §12 gives a two-item cut list: the follow-up date, then restoring from a file. There is no third.

## Migration Plan

Not applicable — there is no prior version of this system. `tasks.md` sequences the build so that stopping after any completed phase leaves something demonstrable.

## Open Questions

One precondition remains, and it gates the pilot rather than the build: the bundled damp playbook's steps need a domain reviewer. §6 carries a sourced draft so the reviewer corrects rather than composes.

**A transactional email provider and a domain to send from are not yet chosen** — this gates completing task 1.3 rather than the rest of the build (sections 2 onward don't touch email), but it does gate the pilot: D7 and `reminders/spec.md` both treat deliverability as a hard dependency, since the sign-in code and the daily nudge share one channel and mail landing in spam locks a tenant out entirely, not just a lost reminder. `src/lib/email.ts` is scaffolded against Resend as a reasonable default, but that and the sending domain are the project owner's choice, not an implementation detail — task 1.3 stays unchecked in `tasks.md` until a provider is chosen, a domain is verified with SPF/DKIM/DMARC configured, and a real test message is confirmed reaching an inbox.

Counsel sign-off is no longer an open question — it was dropped at C70, and the assumption it would have tested (that a reservation worded to carry forward does carry forward) is now recorded as knowingly unverified.
