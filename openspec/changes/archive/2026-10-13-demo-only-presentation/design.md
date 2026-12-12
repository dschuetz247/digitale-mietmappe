## Context

The motivation is in `proposal.md`. The requirements are in this change's deltas to `demo-mode`, `obligations-engine` and `visual-design`.

What exists today:

- **Routes.**
  - `src/app/(paired)/` holds sign-in, home and the entry screens. Its layout wraps them in `SessionProvider` and mounts `SupportChat`, and the home page redirects to `/sign-in` without a session.
  - `src/app/demo/` holds the disclaimer and, under `(active)`, the demo case, which uses no session.
  - `src/app/api/` has `auth`, `sign-in`, `reminders`, `reminders/send`, `reminders/unsubscribe` and `health`.
  - There is no `proxy.ts` yet. Next.js 16 renamed middleware to Proxy (`node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`).
- **Demo navigation.** The disclaimer's *Zurück* and the banner's *Demo beenden* both `router.push("/sign-in")` (`src/app/demo/page.tsx`, `src/app/demo/(active)/layout.tsx`). The demo home shows `de.demo.pairingPointer` (`src/components/case-workspace.tsx`).
- **Strings.**
  - Every user-facing string is in `src/lib/strings/de.ts`, which names "Mieter Buddy" five times: the meta title, the network notice, the disclaimer intro, the case-file demo notice, and the reminder e-mail.
  - The disclaimer is three sections of long items plus a liability paragraph.
- **Rule set.**
  - `src/lib/rules/data/rule-set.json` is version `2027-03-01.3`, the only bundled version (`src/lib/rules/load.ts` builds a one-entry list).
  - Its two rules cite § 536c BGB and §§ 536, 814 BGB. Their notes mention a statutory period, and one explains how a reservation of rights works in law.
  - The playbooks cite no law.
  - The basis is shown in the due list's rule details and in the exported case file.
- **Demo fixture.** `src/lib/demo/fixture.ts` adds two incoming messages:
  - the landlord's reply mentioning a painter, which carries a `followUpOn` and so creates the follow-up obligation;
  - the painter's cancelled appointment.

  `fixture.test.ts` requires at least one incoming message.

## Goals / Non-Goals

**Goals:**
- One build, two behaviours, chosen by configuration. The full application must keep passing its own tests unchanged.
- Gate the server side, not just the links: on a demo-only deployment no endpoint answers, even when called directly.
- Leave every internal identifier alone, so working copies and case files stay readable.

**Non-Goals:**
- Removing or rewriting the paired application, sign-in, reminders or their specs.
- Status colours, calendar colours, spacing, expanded cards and hint size. Those are `status-colours-and-density`, which relies on the small-print exception added here.
- The exported case file's other texts, which the project owner will revise separately.
- Final wording. Claude's texts are drafts, and the project owner edits them in place.

## Decisions

**One flag, `NEXT_PUBLIC_DEMO_ONLY`, read through one helper.**
- `src/lib/deployment.ts` exports `isDemoOnly()`, which returns `process.env.NEXT_PUBLIC_DEMO_ONLY === "true"`, and `entryRoute()`, which returns `"/"` on a demo-only deployment and `"/sign-in"` otherwise.
- The `NEXT_PUBLIC_` prefix makes Next inline the value at build time, so the proxy, server components and client components all read the same value without a runtime fetch.
- The cost is that changing the flag needs a redeploy. That is acceptable for a deployment-level switch.
- A server-only variable was the alternative. The client components that navigate (back, end demo) would then need it passed down from the server.

**`src/proxy.ts` gates every request when the flag is set.** When the flag is not set, it passes every request through untouched. When it is set:
- `/api/*` answers `404` with an empty JSON body before any handler runs. Nothing is sent, stored or read.
- `/` is rewritten to the landing page at `/start`. The visitor sees the root URL.
- `/start`, `/demo` and `/demo/*` pass through.
- Every other page path redirects to `/`. That covers `/sign-in`, `/entries/*` and anything the paired app has.
- The matcher excludes `_next/static`, `_next/image`, `favicon.ico` and files with an extension, so fonts and scripts load as before.

Hiding links only was the alternative. It leaves sign-in and the reminder endpoints callable by anyone who knows the URL, and the spec requires them to be unreachable.

**The landing page lives at `src/app/start/page.tsx`, outside `(paired)`.**
- That keeps it free of `SessionProvider`, which would request the session endpoint, and of `SupportChat`.
- It renders only on a demo-only deployment. Otherwise it redirects to `/sign-in`, so the full application has no second entry screen.
- Its content is the name, a 14 px description from `de.landing`, and one pill linking to `/demo`.

**The demo's back and end actions use `entryRoute()`.** Both `router.push("/sign-in")` calls become `router.push(entryRoute())`. In the full application nothing changes.

**The pairing pointer is split in two.**
- `de.demo.pairingPointer` becomes `cannotKeep`, which the demo home shows always ("In der Demo lässt sich kein eigener Fall anlegen oder öffnen."), and `pairingHint`, shown only when `!isDemoOnly()`.
- The disclaimer's pairing sentence is held the same way, as a separate string shown only where pairing exists.

**A shorter disclaimer in one list.**
- The three sections become two: a single list of short statements covering the eight points `demo-mode` requires, and the liability sentence, which keeps its wording.
- Body text is `text-xs` (12 px) under `text-lg` headings, as allowed by the new small-print exception.
- Each statement is one string, so the project owner can reword each one without touching the layout.

**Rule set `2027-03-01.4` replaces `2027-03-01.3`.**
- The basis of both rules becomes "Fiktives Regelwerk". The notes are rewritten to say only that the period is this rule set's prompt, with no statement about the law.
- The version is bumped, not edited in place, because a case pins its rule-set version and a version's wording must not change under it (C76).
- The old version is not kept bundled, because it cites statutes, which the modified `obligations-engine` requirement forbids anywhere a user reads. Keeping it would be the alternative for old paired cases. None can be reached while both deployments are demo-only, and the existing "version not bundled" refusal covers one opened later.
- The demo fixture always pins the bundled version, so it changes with it.

**The rename is a string change only.**
- The five occurrences of "Mieter Buddy" in `de.ts` become "Digitale Miet-Akte". The wordmark and `<title>` already read `de.meta.title`.
- The export's file name gains a readable prefix (`digitale-miet-akte-…html`, with `demo-` kept in front for a demo).
- IndexedDB names, the demo marker key, the case-file format marker `mieter-buddy-case`, the embedded data element id and the SVG gradient id stay unchanged. They are never shown, and changing them would orphan existing working copies and make existing files unreadable.

**The fixture keeps one neutral incoming message.**
- The painter's entry is deleted.
- The landlord's reply loses its painter clause and its `followUpOn`, so the follow-up obligation disappears while the incoming kind stays demonstrated.

**Tests guard the content rules, not the wording.** New tests assert that:
- no string in `de` contains "Mieter Buddy";
- `rule-set.json` contains no "§" or "BGB" and every basis is "Fiktives Regelwerk";
- a rendered demo case file contains neither "§", "BGB" nor "Mieter Buddy";
- the fixture mentions no "Maler";
- the proxy's routing table holds in both modes;
- the disclaimer shows no pairing sentence when demo-only.

The project owner's later wording edits then pass as long as they keep to the rules.

## Risks / Trade-offs

- [The flag is build-time, so setting it in Vercel without a redeploy does nothing] → The deployment task redeploys both environments and checks the root URL afterwards.
- [The proxy runs before every page request] → It is a few string comparisons and makes no I/O. With the flag unset it returns at once.
- [Removing the statutory citation weakens the full application's stated mitigation against reading as legal advice (C70)] → Accepted by the project owner. The basis now says the rule set is fictional, which makes the same point more bluntly, and the decision is recorded in the decision log.
- [Dropping rule set `2027-03-01.3` refuses any paired test case pinned to it on a future full deployment] → Pre-pilot test data only. The refusal names the version, and starting a new case resolves it.
- [The project owner's wording edits could reintroduce a citation or the old name] → The content tests above fail on it.

## Migration Plan

1. Merge to `develop`.
2. Set `NEXT_PUBLIC_DEMO_ONLY=true` for the preview/development and production environments in Vercel, and redeploy dev.
3. After the `main` merge, redeploy production.

Rollback is either unsetting the variable and redeploying, or reverting the merge. No data migration is needed.
