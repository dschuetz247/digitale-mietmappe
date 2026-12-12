The implementation is already on dschuetz247/mieter-buddy#6. Each task below is verified against it and ticked, rather than built again. Requirements are in this change's delta spec; the how is in `design.md`.

## 1. Code store

- [x] 1.1 Add `attempts` and `issued_at` to `sign_in_codes` in an additive migration with defaults, and verify the Postgres storage test lists exactly `attempts`, `code_hash`, `email`, `expires_at` and `issued_at`
- [x] 1.2 Limit each code to five attempts in both stores, spending an attempt before comparing, and verify the contract tests pass for both: the right code is refused after five wrong ones, accepted on the fifth attempt, and refused after ten simultaneous wrong ones
- [x] 1.3 Verify on Postgres that ten simultaneous wrong guesses record exactly five attempts, which shows the count holds under a parallel burst
- [x] 1.4 Refuse a new code for an address inside 60 seconds of the last, locked or not, in both stores, and verify the contract tests pass: the earlier code still works, case does not matter, only one of two simultaneous requests issues a code, and a used or expired code and other addresses are not held up

## 2. Sign-in endpoint and screen

- [x] 2.1 Answer a request refused by the cooldown exactly as a sent one, and verify in the route that it returns the same `200` without sending mail
- [x] 2.2 Count the screen's own failed attempts and, at the fifth, say the code is locked and offer a new one, and verify by entering five wrong codes on the running sign-in page
- [x] 2.3 Hold back both send buttons for 60 seconds after each request, with the seconds remaining shown, and verify on the running sign-in page that a second request cannot be made inside the minute
- [x] 2.4 Show the too-many-requests message for a `429`, and verify with a stubbed `429` response that the message appears rather than the generic send failure
- [x] 2.5 Verify no tenant-facing string added here uses *Sie* or *du*

## 3. Per-IP limit

- [ ] 3.1 Stage the firewall rule with `scripts/vercel-firewall-sign-in-rate-limit.sh` in the linked Vercel project, and verify `vercel firewall diff` shows one rate-limit rule on `POST /api/sign-in`, keyed by IP, five requests per 600 seconds
- [ ] 3.2 Publish the rule before the pilot opens, and verify against the deployment that a sixth code request from one IP within ten minutes returns `429`

## 4. Verification

- [x] 4.1 Verify CI passes on dschuetz247/mieter-buddy#6 with the Postgres half of the contract tests running, since that is the first place they run against a real database
- [x] 4.2 Run `openspec validate harden-sign-in-codes --strict` and verify it passes
