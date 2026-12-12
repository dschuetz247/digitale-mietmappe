# Mieter Buddy — Product Brief

**Product:** an app that helps tenants in Germany document a defect in their rented home: what happened, when it was recorded, and that they acted properly. A tenant can hand the record to an adviser as one file. Shown to users as **"Digitale Miet-Akte"**. **"Mieter Buddy"** is the internal name, used in code and in this record.

**Status of this document:** this is the product record. It holds the vision, the decisions and their reasons, the constraints, the risks and the open questions. The capability specifications under `openspec/specs/` hold the binding requirements (SHALL statements and scenarios). Where this brief and a spec disagree, the spec is right and this brief must be corrected.

**Identifiers.** Decisions carry `C` numbers (C54, C70 …), risks `R`, assumptions `A`, hypotheses `D`/`F`/`V`, pilot architecture decisions `D1`–`D8`, and user stories `MVP nn`. They are kept because code comments and archived OpenSpec changes cite them. Identifiers are never reused. The "Sources" lines in archived changes under `openspec/changes/archive/` refer to working documents of an earlier repository that were not carried over; this brief replaces them.

> **Not legal advice.** Every statutory reference here is a working hypothesis. It must be checked by qualified counsel before any decision rests on it. Cost figures come from a model built on stated assumptions, not from vendor quotes: the *ratios* hold, the absolute numbers are illustrative.

---

## Contents

1. Vision and the job
2. The problem
3. Users and business model
4. Standing constraints
5. Legal framework
6. The target product
7. The pilot build
8. Scope
9. Decision log
10. Risk register
11. Assumptions and hypotheses
12. Open questions and what gates the pilot
13. Glossary

---

## 1. Vision and the job

**Vision.** Every tenant can show what actually happened in their home and that they acted properly, and is believed when it counts.

**The main job**, stated without naming any solution:

> *"If I'm dealing with a defect in my home that the other side may later deny, downplay or blame on me, help me be able to show what actually happened and that I acted properly, and be believed when it counts."*

The job carries **two burdens of proof**. *What actually happened* covers the defect. *That I acted properly* covers the tenant's own conduct: notified in time, aired the room as required, paid under reservation. In a damp dispute the second one decides: a tenant who can prove the mould but not how they aired the room still loses.

*When it counts* is far from the moment of capture, often years later, in front of an adviser, a landlord's lawyer or a judge. That gap is the whole problem. The export is therefore not a side feature: it is where the job is actually completed.

**Supporting jobs**

| Dimension | Job |
|---|---|
| Orientation | *"If I don't know what I'm supposed to do or by when, help me not lose my rights simply by not knowing."* |
| Handover | *"If I have to bring this to someone who can act on it, help me arrive ready instead of with a shoebox."* |
| Standing | *"If I'm up against someone who does this routinely and I'm doing it for the first time, help me stop feeling out of my depth."* |
| Load | *"If this is going to run for years, help me stop carrying it around in my head."* |
| Identity | *"If I have to keep living here afterwards, help me do this without becoming the difficult tenant."* |
| Accountability | *"If the people around me need to see this is being handled, help me show them it is."* |

**The adviser's job** is different and is not folded into the tenant's: *"If I'm advising far more people than my hours allow, help me spend the appointment on the advice rather than on the paperwork."*

---

## 2. The problem

- **The other side denies it.** The defect was "never reported", or the tenant's ventilation caused it. More and more often the counterparty is a company with a property-management arm and in-house legal staff: a professionalised process rather than personal hostility.
- **Tenants don't know what to record.** They find out what was missing only once it is too late to capture.
- **The evidence is scattered** across messenger, gallery, email and paper. Photos lose their timestamps along the way.
- **Records written weeks later are worth less**, and nobody says so at the time.
- **The money-critical step gets missed.** Rent paid in full before a reservation of rights was declared may not be recoverable. Reducing the rent unilaterally risks arrears and, at the extreme, the tenancy.
- **Advisers are overloaded.** A reply from a human adviser takes weeks, and half the appointment goes on sorting a shoebox.

**The failure the product exists to prevent:** tenants lose legitimate claims because their documentation does not hold up. Typical examples: photos without verifiable timestamps, defects reported by phone with no record, rent withheld without a reservation of rights.

**Alternatives a tenant already has:** a cloud folder and a spreadsheet, which store files but say nothing about what is missing or due; a general-purpose AI assistant, which answers the question the tenant knew to ask and keeps no record; messaging yourself, which gives an editable log and strips photo metadata; legal-expenses insurance; waiting for an adviser; doing nothing.

**What differentiates.** What tenants feel constantly (scattered evidence, hard letters, the effort of record-keeping) is real but barely differentiating, because a spreadsheet or an assistant covers most of it. What differentiates pays off at the *end* of a case: being believed, the record of the tenant's own conduct, easy handover, being able to stop owning the case. **The product has to earn daily use on pains that don't differentiate it, so that it can deliver on the gains that do.**

---

## 3. Users and business model

### Roles

| Role | Relationship | Value proposition |
|---|---|---|
| **Tenant**: a private tenant in Germany with a defect that is live now | Uses it, pays nothing | A record that holds up when the other side denies it, showing both what happened and that they acted properly |
| **Adviser**: a salaried adviser at a tenants' association, not a lawyer | Uses it, influences the purchase | Get through more cases with the same hours |
| **Tenants' association** | Buys, administers, reports | Four drivers: a higher success rate (untested, V5) · a new member-facing offering · **a fast reply instead of waiting weeks for adviser time** · more members at the same staff cost |

The adviser is the primary non-tenant persona, not a lawyer. Target tenants cannot afford a lawyer before a dispute escalates, and a lawyer billing by the hour experiences a badly documented case as revenue, which inverts several of the pains.

The two sides interlock. The tenant's job *"present the defect to someone who can act on it"* and the adviser's job *"assess the defect a tenant presents to me"* are the same moment seen from opposite sides. The tenant's output is the adviser's input.

### Business model: B2B2C

The association buys; tenants use the app free. Four independent arguments support this:

1. **B2C churn is structural.** The job ends when the dispute ends, so the better the product works, the sooner the customer leaves.
2. **The association authors the playbooks**, so the permanent editorial cost moves to it.
3. **Only the association may answer first-line substantive questions.** Most tenant support questions are *what should I record, is this enough*, and answering them is what § 3 RDG prohibits to anyone not entitled.
4. **The member benefit appreciates**, because a tenant who succeeds once returns with accumulated competence.

| Element | Decision |
|---|---|
| Licence | Annual, scaled to membership |
| Adviser seats | Metered contingent |
| First-line support | The association's advisers |
| Second-line support | The provider (software faults) |
| Provider first-line | Optional paid pack |
| Support tickets | **Not metered.** Metering would make the buyer suppress help, and the model depends on tenants recording properly |
| Statutory rule set and deadline logic | **Stay with the provider.** Same law for everyone, safety-critical, must be deterministic |
| Recording playbooks | **Go to the associations.** They are professional guidance about evidence, not statute |
| Pricing | Value-driven. Local-first storage and shared anchoring keep costs nearly flat, so costs cannot indicate a price |

**Break-even is estimated at 6–10 associations** (about €80k fixed cost against €8–15k a year per association). **B2C monthly subscriptions are structurally unsustainable:** a paying life of about four months against front-loaded support and acquisition cost does not close, and does not improve with scale.

**Non-negotiable in every model:** the case file belongs to the tenant, and stays fully exportable when a membership or subscription ends.

**Still open:** the choice between B2C and B2B2C is not formally closed (R24). The arguments above favour B2B2C; they do not close the decision. Lawyer brokerage is out permanently (§ 49b(3) BRAO, bad incentives, a two-sided marketplace).

---

## 4. Standing constraints

These bind every decision.

- **Evidentiary weight, never admissibility.** German civil procedure has no admissibility gate; documents and photographs fall under free assessment of evidence (§ 286 ZPO). The product raises the *weight* of a record against a manipulation objection. "Court-admissible" is wrong and must not appear.
- **The reservation of rights is the money-critical act, and it is declared once.** Rent reduces by operation of law once the landlord knows of the defect. The tenant's exposure is paying in full *without* declaring the payment is under reservation. A single declaration worded to cover ongoing payments carries forward, so the product prompts it once and records that it was made. Reducing the rent unilaterally is the wrong answer.
- **Tool, not adviser** (§ 3 RDG). Guidance says *what to record*, never *what the tenant is entitled to*. No reduction figure, no recommendation for the tenant's own case.
- **Append-only.** Entries are never edited or deleted; a correction is a new entry referring to the old one. The constraint on the user is what makes the record credible to a third party.
- **Two recorded times per entry:** when it happened, and when it was written down. This is what makes conduct provable, not only the defect.
- **Local-first.** Case content lives on the tenant's device and in the tenant's own file. The provider cannot read it.
- **Deterministic rule set, no model in the path.** Deadlines and statutory logic are versioned and reproducible. AI may summarise, draft and check form; it never determines a finding, a deadline or a status.
- **The system may organise; it may not conclude.** No score presented as a verdict, nothing that decides anything about a member. A case-strength signal describes the record, not the person, and must never become a triage gate.
- **Where a server is unavoidable, it holds no case content, and nothing from which case content follows.** *The server may know that someone is a user; it may not know what is wrong with their home.* This holds for requests as much as for payloads: fetching only the damp playbook would reveal the defect even with nothing stored.
- **Never persist an account or a session.** No password, no session table, no reset flow. See §7.5.
- **The pilot build is non-evidential and unassured**, and says so on screen and in every export.
- **German interface, English record.** Everything a tenant reads is German in a neutral register using neither *Sie* nor *du*. This brief, the specs and the code stay English.

---

## 5. Legal framework

### 5.1 Legal services (RDG)

The product is a **tool, not an adviser**: no reduction percentage, no individually tailored letters. Instead it offers case-law overviews and ranges (in the target product), and text blocks the tenant reviews and sends on their own responsibility, with a persistent notice that no legal advice is given. Separating observation from assessment solves the RDG problem **and** raises evidentiary value: a record that cleanly separates the two reads as more serious.

- **Marketing is where the risk sits, not the product.** "Like a lawyer, only cheaper" would be the mistake.
- **§ 7 RDG** privileges associations acting for their members, but requires qualified supervision. So in the association model every individualised statement needs release by a named human, and that release is itself a journal entry.
- **§ 201 StGB:** recording the non-public spoken word is a criminal offence. Sound *level* only, no audio, ever.
- **The rule set holds the line mechanically.** Every rule carries a `basis` (the legal concept it derives from) and a `note` (what is a product prompt rather than a statutory period). Both are shown on request. *(C84: in the deployed demo the basis reads "Fiktives Regelwerk", because a statute citation reads as legal advice to visitors who have not been told what the product is.)*

### 5.2 Personal data

A case file holds highly sensitive material: the exact home address (the subject matter itself, not metadata), payment behaviour, photos of the inside of a home, and full correspondence. In mould cases health data (Art. 9 GDPR) is **the common case, not the edge case**. Measurement and ventilation logs are **presence data**: weeks of readings show when someone is home and when they sleep. Third parties who never consented are documented systematically: the landlord, property management, caretakers, tradespeople, neighbours.

**Legal basis of a case file.** It is held to establish and exercise the tenant's claims arising from a defect: Art. 6(1)(f), and Art. 9(2)(f) for special categories. The basis exists **from the moment of the defect**, not from the moment a dispute starts, because under § 536 BGB the reduction arises by operation of law. Consequences:

- Art. 17(3)(e) exempts processing for legal claims, so third-party erasure requests should mostly fail while a claim is live.
- Minimisation still applies: roles rather than names where a name is not needed.
- Retention is purpose-bound, with an explicit end-of-purpose event.
- A landlord that is a company has no personal data of its own; only the named individuals at it do.

**Design consequence:** the least risky posture is not to hold the content at all. Local-first is partly a legal decision.

### 5.3 Who owns the output

Four commitments, to be written into the terms rather than left to default rules:

1. All rights in content and in the case file stay with the tenant, in every revenue model.
2. The operator receives **no licence** for product improvement or model training.
3. Complete export, at any time, including after a subscription or membership ends. In the association model this binds the association.
4. No retention lien on the case file for unpaid fees.

The third is the ethical core: a person mid-dispute must never be in a position where losing access to the software means losing the documentation of their case.

### 5.4 Liability

The deadline logic is **the liability centre of the product**: the feature with the highest user value carries the greatest risk. A missed deadline is pure economic loss, so contractual liability (§ 280 BGB), which standard terms can limit only narrowly in B2C (§ 309 BGB). Hence: deterministic, versioned, and visibly self-testing. Prompt injection via landlord correspondence is a foreseeable attack in an adversarial product, so failing to defend against it would be a construction defect. Professional indemnity cover is realistically required before launch.

---

## 6. The target product

The full product, of which the pilot (§7) is a deliberately narrow, non-evidential first slice.

### 6.1 Capabilities

- Photo and video capture into an append-only journal, original files unaltered with EXIF preserved, captured by addressing the camera directly (the share sheet strips EXIF).
- Measurement and event logs: temperature, humidity, ventilation, window opened or closed. Manual first, sensor and Bluetooth logger ingestion later.
- A correspondence log covering **every party in the defect chain** (landlord, property management, caretaker, tradespeople), because repair disputes turn on delay and the evidence for delay sits in the middle of the chain.
- Proposed repair dates and whether each was kept, missed or rescheduled.
- Deadline and reservation-of-rights tracking from a deterministic rule set.
- Recording playbooks per defect type, authored by associations.
- Export as a self-contained, independently verifiable evidence package.
- Revocable case sharing with an adviser; an adviser inbox with an intake completeness check, a caseload deadline monitor, an action log and colleague handover.

**Defect types:** damp and mould, heating failure, noise, water ingress or leaks, and *other*. The set is closed rather than free text, because a type selects a playbook. *Other* carries no checklist, and there is no generic fallback: a type nobody has written a playbook for records freely and prompts for nothing, and says so.

### 6.2 Evidence architecture

Evidentiary robustness is a **system property**, not a feature.

- Append-only journal with a hash chain; corrections are new entries (the reversal principle from accounting). **Everything is a journal entry.**
- Qualified eIDAS timestamps (RFC 3161) over Merkle roots, **shared across all users and hourly by default**. Only hashes leave the device.
- **The time clamp:** the device clock is worthless. The upper bound is the anchoring time; the lower bound is an unpredictable external value carried in the entry. **Evidentiary strength is a computed time window, not a boolean**, and the app shows honestly how tight it is.
- A high-entropy salt per entry, stored with the content and never in the chain, so that crypto-shredding is real.
- Evidence package as PDF/A-3 with embedded raw data, verifiable **without the app and without the operator**, by a permissively licensed open-source verifier.
- Envelope encryption with a key per defect; sharing is a key handover and is itself a journal entry. Crypto-shredding reconciles erasure with immutability.
- Concurrent writers (two tenants, phone plus tablet): per-device chains merged into one case graph. Very hard to retrofit.
- Recovery is export-and-reimport, with a recovery code held by the user and the association as second factor. The provider alone must never be able to reconstruct a key.
- Retention: an end-of-purpose event (settlement, judgment, withdrawal, remediation) starts a window, after which deletion happens by default. Working default is three years (§§ 195, 199 BGB). A dormancy path is needed, and third-party contact details are redacted at closure.

### 6.3 Architecture principles

- **Local-first is a requirement.** Capture happens in a basement with no signal. The client is the system of record; the server is notary and compute.
- **Event sourcing follows from the evidence requirement.** Everything except the journal is a disposable projection.
- **Rule evaluation is deterministic and model-free.** Same journal plus same rule-set version gives the same result, always.
- **The only thing not retrofittable is what was never captured at the time.**

What must be in place early to keep the association model possible:

1. Actors are keys: every entry records which identity produced it.
2. Release is a first-class, referenceable journal event.
3. The schema must not make organisational membership impossible.
4. Parties are first-class, with roles.

The UI is harder to retrofit than the data model.

### 6.4 AI: where to trust it and where not

Trust in an AI component should track two properties of its failure mode, not how important the output feels:

| | Reversible | Irreversible |
|---|---|---|
| **Visible** | High autonomy; the user is the check | Human confirmation, recorded |
| **Invisible** | Detective controls, monitoring | **No AI. Deterministic code only** |

A second test: can *this* user verify the output? An output the tenant could check only with the expertise they came to the app to replace counts as invisible.

**Never AI:** deadlines, status and eligibility; reduction percentages or assessment of the legal position; evidentiary strength; findings in a photo ("that's mould"); causal attribution (building defect vs. tenant behaviour); acting on extracted correspondence; anonymisation; any authorisation decision; detecting distress; deciding the scope of its own work.

**High autonomy is fine for:** summarising incoming mail with the original always alongside (the highest-leverage capability, since bureaucratic German is the real barrier); capture assistance on form only (too dark, no scale reference); text blocks and plain-language translation that the user reads and signs; candidate fields the user confirms; completeness and consistency checks that also surface what works *against* the user; search within the user's own case file.

**Under-trust is a failure too.** Gating letter summaries behind warnings would cost the users with the weakest German most, while reducing no real risk.

### 6.5 Safeguards for any model integration

- **The cut is at task level** (`SummariseLetter(Document) -> Summary`), not `complete(prompt)`. Prompts, model choice, retries and validation live in the adapter.
- **There is no code path from a model adapter to the rule engine.** Model output cannot influence a deadline, not because it is forbidden but because there is no wire. This is the load-bearing safeguard.
- Derivations are their own non-evidential type, carrying provenance: model, versions, timestamp, processing location.
- A policy gate in front of every call (consent, keys, budget). Local-first by default.
- All ingested content is hostile data, never instruction. Summaries are shown **beside** the original, never in place of it.
- Human release for anything individualised, recorded as a journal entry.
- Per-task fixture sets with acceptance criteria, adversarial cases in the regression suite, pinned model versions, a kill switch per task without an app update.
- Machine derivations are labelled or omitted in the exported package.

### 6.6 Economics, in brief

- Model inference costs about **€0.50 per case**, against **€40–80 of fixed compliance and editorial cost per user per year at low volume**. The product is unsustainable at low volume and improves with scale; a runaway-inference analysis would guard the wrong flank.
- **One 15-minute support contact costs about 20× the whole AI budget for a case.** Support design is the cost strategy.
- Unbatched timestamping costs 20–70× inference; cross-user Merkle aggregation is the highest-leverage cost decision.
- **The dangerous failures are silent:** a timestamp authority outage widens every new entry's window unnoticed; a model quietly getting worse writes bad derivations for weeks. Alert on **absence** (time since last anchoring, last deadline self-test) more than on errors.

### 6.7 Ethics

- The measure of success is **defect remedy, not cases opened.** Escalation is offered only after a simple request has failed.
- **Harm asymmetry:** an error can cost the tenant their home and the operator almost nothing, so restraint is correct.
- **No confirmation machine.** More valuable: "your ventilation log actually works against you here."
- **Don't sell false security.**
- **Dual use:** establishing parity of arms is legitimate; organising superiority is not. Friction at escalation points, especially against small private landlords or sole-trader tradespeople.
- **Access equity:** plain language, translation on the device, low-end hardware, and the association channel as the route to underserved households.
- Aggregated defect data is a purpose change members do not expect, so it needs its own refusable consent, never a terms clause.

---

## 7. The pilot build

### 7.1 Purpose

A pilot. It exists to answer two questions and nothing else:

1. **Will tenants record a defect, and keep recording for months**, without visible payoff?
2. **Does the case that comes out let an association adviser work faster?**

If a feature serves neither, it is out of scope. The build is **explicitly non-evidential** (no anchoring, no tamper-evidence) and **explicitly non-commercial and unassured** (nobody pays, nothing is promised, and the dates it shows are product prompts rather than statements of law). It must say both in the UI and in the export.

**Success metrics**, read from the case files participants send in weekly (there is no telemetry):

- At least **5 of 10** tenants are still adding entries in week four.
- The median gap between an event and its record is **2 days or less**.
- In at least **4 of 5** cases, an adviser can state the defect, when the landlord was told, and what is outstanding, from the file alone.
- Stretch: the ventilation and readings record is good enough to answer a "you caused it" claim.

**Anchor principle:** if it doesn't help the tenant keep recording, help the adviser turn that record into advice, or tell us whether either happened, it is not in the pilot. Nothing in this build may claim evidentiary weight it doesn't have.

**Current state.** The pilot web app is built. Since C84 every deployment runs **demo-only** (§7.6): the full application stays in the code and the specs and returns by unsetting one flag. Nothing has been tested with real tenants; everything about adoption is still reasoning on paper.

### 7.2 Architecture decisions

| | Decision | Because |
|---|---|---|
| **D1** | A plain, mobile-first web app. **Not a PWA**: no manifest, service worker, install, offline mode or local notifications | The tenant's own file solves browser eviction more completely than installation did. Accepted costs: **no act-timed prompt reaches anyone** (only a generic daily email and what the home screen shows), and the app needs a network to load, which narrows the pilot to tenants with signal at home |
| **D2** | **Two stores, each with one job.** The *working copy* in IndexedDB, written after every entry. The *case file* in the tenant's own storage, the durable copy they own and hand over | The working copy makes the app usable; the file makes the case survive cleared browser data, eviction and a new device. Neither alone is enough |
| **D3** | **Write-back is asymmetric.** Where the browser can hold a write handle (`showSaveFilePicker`, desktop Chromium only), the file is rewritten silently after every entry. Elsewhere, including every mobile browser, the app shows **how far the file is behind** the working copy | On mobile the only write primitive is a download. That indicator is the build's thinnest point |
| **D4** | **One file format:** a single unencrypted HTML document that renders the whole case with nothing installed, JavaScript disabled and no network, and carries a machine-readable block the app reads back. **Refusal is strict:** a file that is not a case file, is truncated, malformed, from a newer version or inconsistent is refused with the reason, and nothing changes | Encryption cannot coexist with reader-independence, and a forgotten passphrase would destroy a case with no recovery behind it. A half-loaded case looks complete and destroys evidence silently |
| **D5** | **The rule set and the playbook are bundled, versioned JSON**, validated against a schema at load time. A case pins `ruleSetVersion`, `playbookVersion` and its time zone at creation | Inspectable, diffable and citable by version when a date is challenged. A malformed file fails loudly instead of producing wrong obligations |
| **D6** | **Sign-in is an emailed six-digit code, entered in the same tab. It is not an account** | A magic link opens in the default browser, which may not hold the working copy. No password, session table, reset flow or server-side case data |
| **D7** | **One backend job: sign-in codes and the reminder.** The server stores `{email, optedIn, dailySendTime}` plus short-lived sign-in codes, and sends one identical daily nudge to everyone who opted in. The nudge has its own opt-in, off by default | **No per-case schedule ever reaches the server**, so it cannot learn what is wrong with anyone's home. Deliverability (SPF, DKIM, DMARC) is a hard dependency, because the sign-in code shares the channel |
| **D8** | **Stack:** Next.js (App Router, TypeScript, React) with shadcn; Dexie over IndexedDB; PostgreSQL on Supabase for the backend's tiny store only; NextAuth with the **JWT session strategy, a custom one-time-code provider and no database adapter**; Zod for the bundled JSON; Jest for tests; Vercel for hosting | Mainstream, heavily documented technology. The auth configuration is the one non-negotiable part: Supabase Auth or NextAuth's default database sessions would persist the account D6 forbids (R45) |

### 7.3 Domain model

The exact types live in `src/lib/domain/types.ts`. The entities:

- **`Case`:** name, defect type (the pilot offers only `damp_mould`), room or location, the date the defect was noticed, state (`open`/`closed`), and the pinned `ruleSetVersion`, `playbookVersion` and IANA `timeZone` (C80). It carries a `clockInconsistent` flag, set the moment an entry's `recordedAt` precedes an existing one's (C74). One case at a time.
- **`Entry`:** one of six stored kinds (`note`, `measurement`, `ventilation`, `attachment`, `communication`, `correction`), shown to the tenant as **seven entry types named for what the tenant did** (C71): *Messung, Lüften, Foto, Eingehende Nachricht, Ausgehende Nachricht, Notiz, Korrektur*. Each entry has a tenant-supplied `occurredAt` and a system-set, immutable `recordedAt`. A communication requires a `direction` and a `counterparty`. A photo requires its `room` (C85). Any entry may carry a `followUpOn` date. A correction references the entry it corrects.
- **`Attachment`:** photos, PDFs and saved emails, inlined as base64 into the case file. Images are downscaled and re-encoded, so camera metadata is **not** preserved; the photos are documentation, not evidence.
- **`Obligation`:** a due item derived from the rule set, the playbook or a follow-up date. Kinds: `notify_landlord`, `declare_reservation`, `playbook_step`, `follow_up`. It carries `dueOn` and `dueAt` (C73: two same-day occurrences of a twice-daily step need the full instant), a state (`open`, `done`, `elapsed`, `dismissed`), and **the rule-set version that produced its date**.

**The four invariants**, enforced at the store layer in code, not by convention:

1. No `Entry` or `Attachment` is ever updated or deleted. A correction is a new entry.
2. `occurredAt <= recordedAt` for every entry.
3. Every `Obligation` has a non-empty `ruleSetVersion`.
4. An `Attachment` exists only with a parent `Entry`.

Parties and communications are not separate entities in the pilot (C70). Who was told what, and when, is a `communication` entry with an optional attached letter or email.

### 7.4 The rule set and the playbook

**A wrong date reaching a real tenant is the project's most severe risk.** Everything in this section serves that sentence.

**The engine** is a pure function of *(case state, rule-set version, injected today)*:

- **Deterministic.** Same inputs give the same obligations. No randomness, no clock read inside the derivation other than the single injected `today`.
- **No model, no AI, no heuristics in this path.** Ever.
- **Obligations keep the version that produced them**, and their `basis` and `note` are shown on request.
- **Recomputed on five triggers:** case created, case file opened, entry added, obligation satisfied, app start (C81).

**The rule set derives two obligations:**

- **Notify the landlord in writing**, three days after the case is created. The three days are a product prompt, not a statutory period; the concept behind it is notification without undue delay, § 536c BGB.
- **Declare once that rent is paid under reservation**, covering this and all further payments, three days after the landlord was notified. The wording matters: a reservation against the current month only leaves later payments unprotected.

Chasing a lapsed repair promise is no longer derived (C70). It is a **tenant-set follow-up date** on any entry, which raises a due item carrying that entry's text. This is a real reduction: delay evidence now depends on the tenant remembering to set it.

**The bundled damp playbook** has five steps. Each label is worded as an instruction to act *now*, with sourced guidance in its hint:

| Step | Cadence |
|---|---|
| Record the starting state: photograph every affected spot and note where each one is | Once, at the start |
| Air the room now, window wide open, then log how long | Daily at 08:00 and 20:00 |
| Read the thermometer and hygrometer now, and log both | Daily at 08:00 and 20:00 |
| Photograph the affected wall from several angles, with something of known size in the frame | Weekly, 18:00 |
| Note how warm the room has been kept | Weekly, from day 3 |

Rules for the schedule:

- **Prompts are schedules, not intervals, and they never drift.** Each occurrence is open from its scheduled local time until the next occurrence of the same step falls due, then locks to *elapsed*. A missed 08:00 reading does not postpone the 20:00 one, because readings taken at comparable times are what can be compared.
- Times are computed in the case's pinned time zone, across daylight-saving changes (C80).
- **Every prompt precedes the act it asks for.** It is "do this now, then log it", never "report what you did earlier". A late entry is a fallback, and the two timestamps show the delay honestly.
- **Playbook hints may carry recording guidance and published environmental guidance with its source named.** They may never carry an entitlement, a reduction figure or a legal conclusion.
- The playbook is content, not code. It was drafted from published guidance (the Umweltbundesamt figures on airing and humidity) and **still needs review by someone with domain knowledge before the pilot opens.**

### 7.5 Sign-in, and why there is no account

- A six-digit code, mailed to the address and valid for ten minutes. The device pairing persists locally, so the screen is seen once, and again only after storage loss.
- **Limits** (C82, R47):
  - five attempts per code, then the code is refused even with the right digits;
  - one new code per address per 60 seconds;
  - five code requests per IP per ten minutes, enforced by a Vercel firewall rule (`scripts/vercel-firewall-sign-in-rate-limit.sh`).
- Each limit lives where it needs no new state. The attempt count and issue time sit on the code's own row and are deleted with it; the per-IP counter forgets after its window. A refusal looks exactly like a success or an ordinary failure, so a stranger cannot learn that someone just tried that address.
- **No password, no session table, no reset flow, no case content on the server, ever.** If a task seems to need a persisted user or session row, the task is being misread. R45 records the consequence: nothing can currently be revoked when a paid membership lapses. When that matters, the answer is a thin, separate entitlement fact (e.g. a signed, time-boxed token), never an account.

### 7.6 Demo mode

- **What it is (C75).** Demo mode is reached from a button without signing in, through a disclaimer screen. It shows the whole app over one fictional, relative-dated damp case. Its one photo is an **AI-generated exemplary image** of a water stain (`docs/assets/demo-photo.svg`, rendered by `scripts/generate-demo-photo.mjs`), marked as such in the picture itself.
- **What it can do.** Entries can be added; a new case cannot be started, a file cannot be opened, reminders are not offered.
- **How it is kept apart.** It runs in its own browser database, never touching a real working copy. It is unreachable once its tab is gone, and deleted at the next load. Every screen and every exported file is marked as demo, and the app refuses to open a demo file.
- **The disclaimer** restates the participant notice's no-assurances content. It must not claim that no liability exists at all (a blanket exclusion is unenforceable under § 309 Nr. 7 BGB); it limits liability to intent and gross negligence. The wording is **legally unreviewed**.
- **Demo-only deployments (C84).** A build-time flag, `NEXT_PUBLIC_DEMO_ONLY`, set on production and dev, makes a deployment demo-only: a landing page leads to the disclaimer, and sign-in, pairing, reminders and every endpoint are unreachable (a proxy answers them as not found). Every name a user sees, including the exported file's name, is "Digitale Miet-Akte".

### 7.7 Interface language and visual design

- **German throughout, in a neutral register.** Imperative and nominal constructions (*Mangel schriftlich melden*, *Fallakte exportieren*). *Du* sits badly beside the language of the reservation of rights; *Sie* lengthens every string at a 360 px minimum viewport.
- **"User-facing" includes content and refusals** (C76): playbook labels and hints, rule labels, every validation message a tenant can see. Changing that content bumps the playbook or rule-set version.
- **Every user-facing string lives in one resource file** (`src/lib/strings/de.ts`), readable on its own by a proofreader, never assembled from fragments at runtime.
- German conventions: decimal comma, `TT.MM.JJJJ`, 24-hour times.
- **Visual design: *Aurora Glass*** (C83), an own design: a near-black base, a slow violet and cyan light behind frosted-glass surfaces, a glowing primary action, Space Grotesk headings over Inter.
  - Dark only. Text meets WCAG 2.2 AA, including on glass over the brightest point of the background light.
  - Meaning is never carried by colour alone (the overview heatmap uses symbols as well).
  - Decorative motion stops under reduced motion.
  - Fonts are self-hosted, and no presentational request leaves the application's origin.
  - The exported case file keeps its own light, printable styling.
- **Three screens:** sign-in, home (the overview heatmap of recorded, partly recorded and missed days, with due items and actions) and the entry form, plus read-only views of one day and one entry reached from the heatmap (C78). There is no case list and no full in-app chronology; the file is the full view.

### 7.8 Technical constraints and edge cases

- Mobile-first, 360 px minimum viewport, usable one-handed while standing in front of a defect.
- The working copy should stay under 200 MB, with a warning at 150 MB. A save that would exceed the quota fails atomically and says what could be removed.
- An attachment over 25 MB is refused before processing. A case file approaching 50 MB triggers a warning naming the largest entries.
- No IndexedDB, or private browsing: blocked with an explicit message; data is never silently held in memory.
- `occurredAt` in the future is rejected. `occurredAt` before the defect was noticed is permitted with a neutral note.
- Opening a file while unsaved entries exist: warn, show both entry counts and dates, and let the tenant choose.
- Loss of both the file and the browser storage loses the case. This is disclosed in writing before enrolment.
- The obligations engine and the case file must have unit tests: they are the two places a silent error causes real harm.

---

## 8. Scope

### 8.1 Pilot stories (27)

Sign in with an emailed code (MVP 30) · start and name a case (01) · open a saved case file and carry on (31) · add an entry (03) · set when something happened, separately from when it is recorded (04) · attach a photo or PDF (05) · record who was told what, and when (07) · add an incoming letter or email (08) · record a letter sent and when it was received (09) · record a temperature and humidity reading (10) · log ventilation (11) · see what to record, in order (12) · be prompted while a case is open (14) · record which rule-set version produced each date (15) · be prompted to notify the landlord (16) · be prompted once to declare the reservation (17) · see everything due in one place (18) · *adviser:* see both timestamps on every entry (19) · *adviser:* see which deadlines have elapsed (20) · save the case as a single self-contained file (21) · *adviser:* open the file without installing anything (22) · restore a case from a file (24) · be told when the file is behind (25) · set a follow-up date (28) · have the file kept current automatically where the browser allows (32) · *visitor:* try the app on a sample case (33) · see at a glance which days are recorded and missed, and open any day (34).

**Do not cut:** the two timestamps (04), version stamping (15), the one-off reservation prompt (17), readings and ventilation (10, 11), and the recurring playbook steps. They are, in order: the safety net on the most severe risk, the measurement that answers question 1, the point where money is actually lost, and the conduct record that gives a tenant a reason to open the app in week three.

### 8.2 Deferred: in the product, not in the pilot

Anchoring and verification · case sharing, adviser accounts and the adviser workspace · AI of any kind (needs the policy gate and human release) · sensor ingestion (presence data, needs its own consent design) · case-law reduction ranges and the arrears warning band (nearest the RDG line) · multi-device and shared tenancies · playbook authoring and publication by associations (target: AI-drafted, adviser-released, with no case content in the prompt) · defect types other than damp · installable app, offline mode, local notifications · telemetry · parties as first-class entities · the case list · the automatic chase prompt · encryption of the case file.

### 8.3 Never, in any build

| Excluded | Ground |
|---|---|
| Stored audio of the spoken word; sound level only | § 201 StGB |
| Concrete rent-reduction percentages; individually tailored legal letters | § 3 RDG |
| Lawyer brokerage, referral or success fees | § 49b(3) BRAO |
| An operator that can read user content | Local-first: "cannot" beats "will not" |
| AI determining deadlines, status, eligibility or findings in a photo | Invisible, irreversible failure modes |
| User content used for training or product improvement | Ownership commitment 2 |
| A retention lien on the case file | Ownership commitment 4 |

---

## 9. Decision log

The decisions cited from code, specs and archived changes, newest first. Each was carried into the specs through an OpenSpec change. The full list began in the predecessor record; identifiers below C50 are not reproduced here.

| ID | Decision |
|---|---|
| **C85** | A photo entry records its room, required on new photos and suggested from the rooms already used. Older photos stay valid; the case-file format is unchanged |
| **C84** | Deployments become demo-only behind `NEXT_PUBLIC_DEMO_ONLY`; the user-facing name becomes "Digitale Miet-Akte"; a rule's basis reads "Fiktives Regelwerk" in the demo (rule set `2027-03-01.4`) |
| **C83** | The *Aurora Glass* design replaces the earlier adopted template look; text on glass held to AA over the brightest background point; decorative motion stops under reduced motion |
| **C82** | Sign-in limits: five attempts per code, one code per address per 60 s, five requests per IP per ten minutes in the firewall. No refusal says which limit refused it |
| **C81** | Two missing recompute triggers wired: opening a case file, and app start |
| **C80** | A case pins the device's IANA time zone at creation; playbook times are computed in it across daylight-saving changes. Cases without it read as `Europe/Berlin` |
| **C79** | Secondary text contrast measured and held to WCAG AA |
| **C78** | Overview heatmap on the home screen: one square per day, recorded / partly / missed by symbol and colour, tappable into a read-only day and entry view. Missed days offer no late record from there |
| **C77** | First visual design adopted (superseded by C83) |
| **C76** | "German interface" covers content and refusals too: playbook and rule labels, hints and validation messages move to German in the neutral register |
| **C75** | Demo mode, reachable without signing in, in its own database, unable to start a case or open a file, marked everywhere |
| **C74** | Working-copy size warning, atomic failure on quota exceeded, and the clock-skew flag implemented |
| **C73** | `Obligation.dueAt` added to tell apart same-day occurrences of a twice-daily step |
| **C72** | Finding: nothing can be revoked when a paid membership lapses, because there is no account (R45) |
| **C71** | Interface settled through clickable prototyping: German in a neutral register, one string resource file, seven entry types named for what the tenant did, `direction` and `counterparty` required on messages |
| **C70** | Pilot re-scoped: plain web app, case file in the tenant's own storage as one unencrypted readable-and-re-importable HTML file, three screens, emailed-code sign-in, telemetry cut, parties cut, chase replaced by a tenant-set follow-up, counsel sign-off replaced by written disclosure in a non-commercial, unassured pilot |
| **C56** | The damp playbook ships bundled with the build; the pilot accepts damp cases only; no playbook endpoint exists |
| **C54** | Act-timed prompts belong on the device; the server keeps only one undifferentiated daily nudge, because a per-case send schedule would reveal the defect |

---

## 10. Risk register

The rows that bear on the current build, plus the strategic ones that gate a real launch. Impact and likelihood are residual, i.e. after the mitigations already designed in.

| ID | Risk | Mitigation | Status |
|---|---|---|---|
| — | **A wrong date reaches a real tenant.** Irreversible harm, the most severe risk | Deterministic engine, version-stamped dates, `basis` and `note` visible, unit tests. Counsel sign-off replaced by written disclosure in the pilot | Accepted for the pilot |
| — | **The file goes stale on mobile**, then browser storage loss destroys the newer entries | The "file is behind" indicator; native write-back where available | The build's thinnest point |
| — | **No signal at the defect**: cannot record at the moment of the act | None; narrows the pilot | Accepted |
| — | **No act-timed prompt reaches anyone** | None; the daily email is undifferentiated by design | Accepted |
| — | **Sign-in mail lands in spam**, locking the tenant out | Transactional provider with SPF, DKIM and DMARC; resend; contact address on the screen | Open until the provider is set up |
| R1 | Classified as an unauthorised legal service | Tool framing, no figures, named human release later, legally reviewed marketing | Open |
| R2 | Art. 14 GDPR towards counterparties is not practically satisfiable | Local-first: the operator never becomes controller of content | Unresolved |
| R4 | Deadline logic fails silently and a claim becomes time-barred | Deterministic versioned engine; visible self-test; absence-based alerting; indemnity cover | Open |
| R5 | Evidence package rejected because the chain cannot be verified | Open format, permissively licensed verifier, external audit before launch | Open (target product) |
| R6 | Health data without a clean basis, e.g. a doctor's letter pasted as free text | Dedicated entry type, key and consent in the target product | Designed |
| R7 | Prompt injection via counterparty correspondence | Inputs are data; nothing extracted reaches the rule engine; summary beside the original | Designed |
| R9 | Measurement logs are presence data | Aggregate rather than keep raw streams; retention limits; tell the user plainly | Open |
| R18 | Key or identity loss locks the user out of their own file | Identity separate from device keys; off-device recovery; the export as safety net | Open |
| R24 | The open B2C/B2B2C choice bleeds into positioning | A decision trigger with a date | Open |
| R27 | Silent model quality drift after a provider update | Pinned versions, fixture gates, provenance for recall | Open (target product) |
| R29 | Timestamp authority outage widens time windows unnoticed | Two independent qualified authorities; alert on absence of anchoring | Open (target product) |
| R32 | B2C unit economics do not close | Annual prepayment or dormant tier; model cost per cohort | Open |
| R34 | Support cost per user exceeds revenue | Self-service flows, in-app explanation, help corpus | Open |
| R35 | The product reaches the tenants who need it least | Plain language, translation, low-end hardware, the association channel | Open |
| R45 | No mechanism to withdraw service on non-payment, since there is no account | When R24 resolves toward paid: a thin entitlement token, never an account | Open, not live while non-commercial |
| R46 | A real case is recorded in the demo | No new case or file in the demo, disclaimer, banner, fictional case, watermarked exports refused by the reader | Open (disclaimer unreviewed) |
| R47 | Sign-in abused to flood inboxes or guess codes | C82's three limits. Residual: many IPs at once | Partial, **until the firewall rule is published** |

---

## 11. Assumptions and hypotheses

### 11.1 Pilot assumptions

If any of these is false, the pilot's conclusions do not hold:

1. Participants have a defect that is live *now*, not a historical one.
2. Participants have usable mobile signal where they record.
3. Participants will keep a file in their own storage and can find it again.
4. Advisers will read an exported HTML file and give an opinion on it.
5. A three-day notification prompt and a one-off reservation prompt are sound as prompts, and a reservation worded to cover ongoing payments carries forward. **Knowingly unverified**: the pilot runs without counsel sign-off and says so.
6. Asking participants to send their file weekly is enough to answer question 1 without telemetry.

### 11.2 Hypotheses

Nothing has been tested yet.

| # | We believe that… |
|---|---|
| **D1** | Associations will adopt a provider-supplied tool for their advisers |
| **D2** | Tenants will record defects when they occur and keep doing so for months without visible payoff. **The riskiest hypothesis**, because every association value driver routes through it |
| D4 | Advisers will work from a tenant-produced file rather than re-interviewing |
| D5 | Tenants will accept that entries cannot be edited or deleted |
| **D6** | "What to record" is useful without being told what one is entitled to |
| F4 | A web app can capture photos with metadata intact. **Expected to be false**, which is why the pilot is non-evidential |
| **F5** | Deadline logic can be a versioned deterministic rule set that a non-lawyer maintains with periodic counsel review |
| **V1** | Associations will pay an annual licence scaled to membership |
| V2 | The licence costs less than the adviser hours it releases |
| **V5** | Better-documented cases produce measurably better outcomes |
| V7 | A well-documented dispute ends sooner, and more often without a lawyer |

**Test cards for the top six.** Small samples, so a pass is directional evidence, not proof:

| # | Test | Correct when |
|---|---|---|
| D1 | Interview 8 advisers and managers across 5 associations with a clickable mock | ≥ 3 of 5 name a decision owner and agree to a scoped pilot; ≤ 1 would build their own |
| D2 | Four-week study with 10 tenants who have a live defect | Median recording lag ≤ 2 days, and ≥ 5 of 10 still recording in week 4 |
| D6 | Two-week concierge test with 8 tenants; decline every entitlement question | ≥ 6 of 8 continue after a decline, and ≤ 1 abandons over it |
| V1 | Price conversation with the same 5 associations | ≥ 3 of 5 name a figure at or above break-even; none rejects the per-member basis |
| V5 | Retrospective over ~40 closed cases; classify record quality *before* revealing the outcome | The good-record band is ≥ 20 points above the poor-record band |
| F5 | Encode notification, the reservation and one recurring prompt; counsel reviews | ≤ 12 hours, ≤ 3 corrections, none structural |

D1 and V1 share the same associations and run as one round. D2 and D6 share tenant recruitment. **The riskiest assumptions are the cheapest to test:** they need conversations, not code.

---

## 12. Open questions and what gates the pilot

### 12.1 Before real tenants use it

| Item | Where it stands |
|---|---|
| **Transactional email** with SPF, DKIM and DMARC, and a test message confirmed reaching an inbox rather than spam | Provider and sending domain not yet chosen; `src/lib/email.ts` is scaffolded against Resend |
| **Publish the per-IP sign-in rate limit** in the Vercel firewall (`scripts/vercel-firewall-sign-in-rate-limit.sh`, then `vercel firewall publish`) | Tracked by the active OpenSpec change `harden-sign-in-codes`. Until published, flooding protection rests on the per-address limit alone |
| **End-to-end walkthrough** of all pilot stories on a real mobile device and on desktop Chromium | Not done |
| **Domain review of the damp playbook** | Not done. Blocks the pilot, not the build |
| **Participant notice** stating plainly that: nobody has checked the dates against the law; the three-day prompt is the product's invention; the record is not evidence; the file is theirs to keep and delete; one device only; a network is needed; cleared browser data leaves the file as the only copy | Not written |
| **Recruitment** narrowed to damp cases and to tenants with usable mobile signal at home, with participant-facing material saying so | Not done |
| **How case files reach the pilot for analysis**, agreed with participants, since telemetry is cut and the file is the measurement instrument | Not agreed |
| **Proofreading the German** by someone not reading the code | No reviewer named |
| **Legal read of the demo disclaimer**, before the demo is linked anywhere public | Not done |
| **Leaving demo-only mode**: unset `NEXT_PUBLIC_DEMO_ONLY` on the deployment that runs the pilot | After all of the above |

### 12.2 Open product questions

- **B2C vs B2B2C (R24)**: not formally closed.
- **Identity and multi-writer model**: two tenants, several devices, append-only. The most expensive retrofit.
- **Backup**: the gain "nothing is lost if my phone is" has only the tenant's own file behind it. Any further design must not break the confidentiality claim.
- **Are commercial tenants in scope?** Unanswered. No household exemption would apply to them.
- **Does holding tenant data make the association a controller?** (R14)
- **Will associations accept a provider-supplied tool at all?** (D1, untested)
- **Who writes playbook content** once associations author their own.
- **End-of-purpose event and retention window** for a closed case.
- **Does a per-case party list reopen the removal of parties (C70)?** Re-read that reasoning before a form field reverses it.
- **Security scope:** tampering with the local journal by the tenant themselves, and forgery of an exported package outside the app. Both bear on the evidential claim and are not yet in the register.
- **Is the cooperative-landlord segment in scope**, served by the orientation job alone?

---

## 13. Glossary

| Term | Meaning |
|---|---|
| **Fallakte** | The exported case file: one HTML document, readable without the app and re-importable into it |
| **Arbeitskopie** / working copy | The case in this browser's IndexedDB, written after every entry |
| **Mangel** | The defect |
| **Vorbehalt** | The reservation of rights: rent paid under reservation of a later retroactive reduction |
| **Gegenstelle** / counterparty | The party a message was exchanged with: landlord, property management, caretaker, trade firm |
| **Eintragsart** | Entry type, as the tenant sees it |
| **Messreihe** | A series of readings |
| **Lücke** | A gap: a missed occurrence in the record |
| **Playbook** | Per-defect-type recording guidance: what to record, when and how. Never what one is entitled to |
| **Rule set** | The versioned, deterministic statutory prompts (notification, reservation), each with a `basis` and a `note` |
| **Obligation** | A due item derived from the rule set, the playbook or a follow-up date, stamped with the rule-set version that produced it |
| **Occurrence** | One scheduled instance of a recurring playbook step; open until the next one falls due, then elapsed |
| **Adviser** | A salaried adviser at a tenants' association, not a lawyer |
| **Non-evidential** | Organised, but not tamper-evident or provable. The pilot build says this about itself |
