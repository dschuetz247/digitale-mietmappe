## Why

The application is about to be shown to people who should see the idea, not use it for a real defect: counsel has not signed off the rule set's periods and the pilot has not opened (README, "Two things gate a real tenant"). Today a visitor lands on a pairing screen that asks for an e-mail address, the product cites statutes beside every date, and the demo case talks about a painter's appointment, so the presentation invites the misreadings it should prevent. The project owner wants the deployed application to be a demo only, under a new name, with nothing on screen that reads as legal advice.

## What Changes

- **A deployment can be demo-only.** One environment flag puts a deployment into demo-only mode. Production and dev both set it.
  - Sign-in, pairing, the home and entry screens of a paired device, reminders, and every backend endpoint become unreachable on such a deployment.
  - The full application stays in the code and in the specifications. Unsetting the flag brings it back.
  - The support chat is not offered, because the demo never calls a backend.
- **A landing page replaces sign-in on a demo-only deployment.** It shows the application's name, a short description of what the demo shows, and one action that leads to the existing disclaimer and from there into the demo case.
  - Ending the demo or declining the disclaimer returns to the landing page.
  - The demo no longer points to pairing a device, because there is no device to pair.
- **The application is called "Digitale Miet-Akte" wherever a user sees its name.** That covers the wordmark, the browser title, every interface text, the demo banner and notices, the reminder e-mail, and the exported case file's title, demo notice and file name.
  - "Mieter Buddy" stays as the project's internal name in code, repository, specifications and documents.
  - Internal identifiers, such as IndexedDB names and the case-file format marker, are unchanged, so existing working copies and files keep working.
- **No legal references in anything a user reads.**
  - **BREAKING (obligations-engine).** A rule no longer cites a statute. Its basis reads "Fiktives Regelwerk", which the specification requires to be shown instead of the statutory basis.
  - The rule notes that discuss the law are rewritten neutrally.
  - The rule set's version is bumped, because its wording is versioned (C76). The previous version, which cites statutes, is no longer bundled. A case pinned to it is refused with its version named, as the specification already provides. No such case can be reached on either deployment, since both are demo-only. The playbooks cite no law, so their wording and version are unchanged.
- **The demo case loses its trade-firm content.**
  - The painter's offered-then-cancelled appointment and the counterparty "Malerbetrieb Kaya" are deleted.
  - The landlord's reply stays, reworded without the trade firm and without a follow-up. The follow-up card it created therefore disappears, and every entry kind is still demonstrated.
- **The disclaimer is shortened.**
  - It still states everything `demo-mode` requires, each in a short sentence.
  - Its body text is set at 12 px under larger headings, and the landing description is set at 14 px.
  - `visual-design` gains an explicit exception: explanatory and legal small print may be smaller than body text, but never under 12 px. The follow-up change `status-colours-and-density` will rely on the same exception for hints and rule details.
- **Texts are drafts.** Claude drafts the landing description, the shortened disclaimer, the neutral rule notes and the reworded demo entry. The project owner makes the final wording edits in `src/lib/strings/de.ts`, `src/lib/rules/data/rule-set.json` and `src/lib/demo/fixture.ts`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `demo-mode`:
  - adds a demo-only deployment and its landing page;
  - the entry point, the disclaimer, the pairing pointer and ending the demo now refer to the landing page wherever there is no sign-in screen;
  - the disclaimer may be brief.
- `obligations-engine`: an obligation shows its rule-set version, that the rule set is fictional, and the note, instead of a statutory basis.
- `visual-design`: explanatory and legal small print may be set between 12 px and body size.
- `export-backup`: a case file is named after the application's shown name, `digitale-miet-akte-<slug>-<date>.html`, and `demo-digitale-miet-akte-…` for the demo.

## Impact

- New:
  - `src/proxy.ts`, which gates routes and endpoints when the demo-only flag is set;
  - a landing page route;
  - a shared "entry route" used by the demo's back and end actions.
- Changed:
  - `src/lib/strings/de.ts` (rename, landing texts, shortened disclaimer);
  - `src/lib/rules/data/rule-set.json` (new version replaces the previous one);
  - `src/lib/demo/fixture.ts`;
  - `src/app/demo/page.tsx` and `src/app/demo/(active)/layout.tsx`;
  - `src/components/case-workspace.tsx` (the demo's pointer to pairing).
- Deployment: Vercel environment variable `NEXT_PUBLIC_DEMO_ONLY=true` on production and preview/dev. It is build-time inlined, so a redeploy applies it.
- No data migration. Working copies and case files are unchanged. A paired case pinned to rule set `2027-03-01.3` would be refused on a full deployment until it is restarted (pre-pilot test data only).
- Record: a decision entry in `docs/mieter-buddy-master.md` and `docs/changelog-detail.md`. It amends C70's mitigation of citing the statutory basis and C75's demo entry point.
- Archive order: `aurora-glass-redesign` should be archived before this change, since both modify `visual-design`.
