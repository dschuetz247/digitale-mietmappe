Requirements are in this change's deltas to `demo-mode`, `obligations-engine` and `visual-design`; the how is in `design.md`. Every task is test-first: write the test, run it and see it fail for the right reason, then implement. Where an existing test asserts a text this change rewrites, the change of requirement is stated in the test.

## 1. Demo-only switch

- [x] 1.1 Add `src/lib/deployment.ts` with `isDemoOnly()` and `entryRoute()`, and verify unit tests cover both values of `NEXT_PUBLIC_DEMO_ONLY`
- [x] 1.2 Add `src/proxy.ts` per `design.md` (endpoints 404, `/` rewritten to `/start`, `/start` and `/demo/*` pass, other pages redirect to `/`, static assets excluded, everything untouched when the flag is unset), and verify a proxy test exercises each path in both modes
- [x] 1.3 Add the landing page at `src/app/start/page.tsx` (name, 14 px description from `de.landing`, one pill to `/demo`, redirect to `/sign-in` when not demo-only), and verify a page test checks its content and that it asks for no e-mail address
- [x] 1.4 Route the disclaimer's *Zurück* and the banner's *Demo beenden* through `entryRoute()`, and verify the demo layout and disclaimer tests pass in both modes

## 2. Texts and rename

- [x] 2.1 Add a test that no string in `de` contains "Mieter Buddy"; replace every occurrence with "Digitale Miet-Akte" and add the `de.landing` texts (draft), and verify the test passes and the header and browser title read the new name
- [x] 2.2 Shorten the disclaimer into one list of short statements covering every point `demo-mode` requires plus the unchanged liability sentence, with the pairing sentence as a separate string shown only when pairing exists, body at 12 px under larger headings; verify a test checks every required point is present and the pairing sentence is absent when demo-only
- [x] 2.3 Split `de.demo.pairingPointer` into `cannotKeep` and `pairingHint`, show the hint only when not demo-only, and verify the demo home shows no pairing text when demo-only
- [x] 2.4 Give the exported file name the `digitale-miet-akte-` prefix (keeping `demo-` in front for a demo), and verify the case-file render tests, with the file-name expectation updated as a stated requirement change

## 3. No legal references

- [x] 3.1 Add a test that `rule-set.json` contains no "§" or "BGB" and that every rule's basis is "Fiktives Regelwerk"; publish rule set `2027-03-01.4` with neutral notes (draft) in place of `2027-03-01.3`, and verify the rules and obligations tests pass
- [x] 3.2 Add a render test that a demo case file contains no "§", "BGB" or "Mieter Buddy", and verify it passes against the new rule set and strings

## 4. Demo data

- [x] 4.1 Add a fixture test that no entry mentions "Maler" and that no incoming message carries a follow-up; delete the painter's entry, reword the landlord's reply without the trade firm and drop its `followUpOn`, and verify the fixture tests pass, including the one requiring an incoming message

## 5. Record and deployment

- [x] 5.1 Add a decision entry to `docs/mieter-buddy-master.md` and `docs/changelog-detail.md` (demo-only deployments, the landing page, the rename, the fictional rule set amending C70's citation, the small-print exception), and verify both name this change
- [x] 5.2 Run `npm test` and `npm run lint`, and verify both pass
- [x] 5.3 With `NEXT_PUBLIC_DEMO_ONLY=true` locally, walk the deployment at 360 px in the browser:
  - `/`, `/sign-in`, `/entries/new` and `/api/health` lead to the landing page or `404`;
  - landing → disclaimer → case → end demo → landing;
  - no request reaches an endpoint;
  - no "Mieter Buddy", "§" or "Maler" is visible;
  - an exported demo file shows the new name and "Fiktives Regelwerk".

  Then verify with the flag unset that the sign-in screen is back.
- [x] 5.4 After the project owner confirms, set `NEXT_PUBLIC_DEMO_ONLY=true` for the dev and production environments in Vercel and redeploy, and verify the dev URL's root shows the landing page
- [x] 5.5 Run `openspec validate demo-only-presentation --strict` and verify it passes
