## Context

See `proposal.md` — Why. Requirements are in `specs/demo-mode/spec.md` and the `platform-storage` and `export-backup` deltas.

What exists that the demo has to work around:

- **The gate is on the server.** `src/app/page.tsx` calls `auth()` and redirects to `/sign-in` without a session. NextAuth's JWT cookie always carries an expiry, so no session can be scoped to a tab (`docs/detail-mvp-build-shape.md` §5.12).
- **The session provider is on the root layout.** `src/app/layout.tsx` wraps every page in NextAuth's `SessionProvider`, which requests `/api/auth/session` on mount — so any page, a demo page included, calls a sign-in endpoint today.
- **The database is a module singleton.** `src/lib/domain/db.ts` exports one `db = new MieterBuddyDB()` named `mieter-buddy`; the class already takes a name. `store.ts`, `file-link.ts`, `storage-budget.ts` and `case-file-size.ts` import the singleton directly.
- **The entry form is its own route** (`/entries/new`), which finds its case through `getWorkingCopySummary()` and redirects to `/` if there is none — which, for a visitor without a session, is a redirect to sign-in.
- **The case file** is rendered by `src/lib/case-file/render.ts` with inline styles, named by `case-<slug>-<date>`, and parsed by `src/lib/case-file/parse.ts`, which refuses on format, version, shape and entry count. `restoreCaseBundle` in the store persists a bundle as-is.
- **The disclaimer wording** is signed off and recorded in `docs/detail-mvp-build-shape.md` §1a, to move into the string resource.

## Goals / Non-Goals

**Goals:**
- A demo that is the real application — same components, same engine, same store rules — reading and writing a different database.
- Make it structurally impossible for a demo page to write the working copy, rather than relying on each component to check.

**Non-Goals:**
- A demo of pairing or reminders. Those need the backend, which the demo never calls.
- Keeping a demo beyond its tab, sharing one between tabs, or converting a demo into a real case.
- Any server-side rate limiting or analytics of demo use.

## Decisions

**A separate route tree without a session, not a flag on the existing routes.**
The demo lives under `/demo`: the disclaimer at `/demo`, the case at `/demo/case`, the entry form at `/demo/entries/new`, and the overview's entry view under `/demo/entries/[id]`. None calls `auth()`. The existing routes move into a route group whose layout carries the session provider and the server gate; the demo's layout carries neither. The alternative — the same routes, with the page deciding demo or real on the client — fails at the first step: the server redirects to sign-in before any client code runs. Moving the session provider also removes the `/api/auth/session` request the demo would otherwise make.

**The database is chosen once per page load, by the layout, and the store reads it through an accessor.**
`db.ts` exposes `getDb()`, set once by the layout: the working copy's `mieter-buddy` under the paired layout, `mieter-buddy-demo-<id>` under the demo layout. The four importers switch from the singleton to the accessor; nothing else changes, so every invariant the store enforces holds in the demo too. Calling `getDb()` before a layout has chosen throws, rather than defaulting to either database. The alternative — passing a database into every store function — touches every call site in the app for the same guarantee.

**The demo's identity is a `sessionStorage` marker; liveness is a Web Lock.**
Starting the demo writes a random id to `sessionStorage`, which the browser discards with the tab, and the demo layout holds a Web Lock named after its database for the life of the page; the browser releases it when the tab closes. On every load, under either layout, the app lists databases with `indexedDB.databases()` and deletes every `mieter-buddy-demo-*` whose lock no live tab holds. That is what lets two tabs coexist: a load in tab B sees tab A's lock and leaves A's demo alone. The alternative, deleting any demo database not named in this tab's marker, deletes every other open tab's demo. A heartbeat in `localStorage` was also weighed; locks release exactly when the tab goes, without timers or a staleness threshold to tune.

**The fixture is offsets, loaded through the store and re-derived.**
A TypeScript module describes the case, entries and one attachment with times as offsets from the moment of loading — day and time of day for each entry, plus a recording lag, some over 48 hours so the late marker shows. The loader builds a bundle from it, persists it through `restoreCaseBundle` with no obligations, then runs `recomputeObligations` with the injected now, so obligations come from the engine exactly as for a real case. The measurement series is written with deliberate gaps and one day recorded twice, so the overview shows all three day states and the per-occurrence matching is visible. The photograph ships as a JPEG converted once from `docs/assets/demo-photo.webp` and bundled with the app, because every image attachment is a JPEG after downscaling.

**The watermark is in the renderer, keyed on the bundle's flag.**
`CaseFileBundle` gains an optional `demo: true`. When set, the renderer adds a demo notice to the header, every section and every entry, a repeated diagonal *DEMO – FIKTIVER FALL* layer that prints on every page, and the `demo-` filename prefix. The parser refuses a bundle with the flag before any other check that could pass. The alternative of a distinct `format` marker for demo files would make older readers refuse too, but no older reader exists before the pilot, and the flag is what the requirements documents specify.

**The demo layout supplies the demo's differences as context, not as forks.**
A demo context tells the home screen and the entry form they are in demo mode: the banner renders, the start-case, open-file, forget and reminder controls are replaced by the pointer to pairing, and navigation targets the `/demo` routes. The components are the same ones the paired app uses.

**Ending the demo deletes first, then navigates.**
*Demo beenden* releases the lock, deletes the demo database, clears the marker and goes to `/sign-in`. If deletion is blocked by another connection, the next load's sweep deletes it.

## Risks / Trade-offs

- [A demo page writes the working copy through a path that bypasses the accessor] → The singleton export is removed, so only `getDb()` exists; a test runs a full demo — start, add entries, export, end — against a seeded working copy and asserts the working copy is byte-for-byte unchanged.
- [`indexedDB.databases()` or Web Locks unavailable in an older browser] → Both are in current Chrome, Safari and Firefox. Where either is missing, the sweep deletes nothing rather than guessing, and the demo is at worst left on disk until a capable load — never deleted while in use.
- [A visitor records a real defect in the demo (R46)] → No case can be started or opened, the disclaimer says it is not for a real defect, the banner is on every screen, and the data goes with the tab. Residual and accepted.
- [The disclaimer's liability wording is legally unreviewed] → Recorded in master §14.1; it must be read before the demo is linked publicly. Nothing in this change depends on its exact wording, which lives in the string resource.
- [A restored browser session brings a demo back] → Accepted and documented; the browser, not the app, decided the tab was never closed.
- [Moving the existing routes into a route group breaks a URL] → Route groups do not change URLs; the paired routes keep their paths.

## Migration Plan

None for data: no stored field changes for real cases, and `demo` is optional in the case-file block, so every existing file reads as before. Rolling back removes the demo routes and the button; any demo database left on disk is inert and removed by the browser's own storage clearing.

## Open Questions

- **The disclaimer's legal read** — tracked in the master, not blocking the build, and does not change the specs or the approach.
