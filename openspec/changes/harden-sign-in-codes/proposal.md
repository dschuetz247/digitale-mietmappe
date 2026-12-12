## Why

A six-digit code that survives any number of wrong guesses can be found by trying all million inside its ten minutes, and an endpoint that mails a code to any address on every request can flood strangers' inboxes. The flooding matters more: the sign-in code and the daily nudge share one channel, so a sending domain that spam filters learn to distrust locks every tenant out. C75 records the limits that close both gaps and why each sits where it needs no new state. This change carries them into the specification, which today requires only that a code that does not work be refused without revealing whether the address is known.

## What Changes

- **A code allows five attempts.** After the fifth it is refused even when correct, until a new code replaces it. Simultaneous attempts count the same as sequential ones.
- **One new code per address per 60 seconds.** A request inside that window sends nothing, answers exactly as if a code had been sent, and leaves the earlier code valid. The window applies to a locked code too, so a lock cannot be reset straight away.
- **Five code requests per client IP per ten minutes**, across all addresses, so one client cannot mail a code to each of many strangers.
- **No refusal reveals whether an address is known.** A locked code fails exactly like an invalid one; a request inside the 60 seconds looks like success. Only the per-IP refusal says what happened, because it depends on the caller alone.
- **The application tells the tenant what the server will not.** It counts its own failed attempts and says the code is locked at the fifth, and holds back its own request for 60 seconds rather than let one be silently ignored.
- **The limits add no state beyond the short-lived code.** What they need is kept with the code and discarded with it; the service keeps no record of client IPs or past requests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-storage`: adds a requirement limiting how sign-in codes can be guessed and requested. The existing sign-in requirement is unchanged.

## Impact

- Already implemented in dschuetz247/mieter-buddy#6: the attempt count and issue time on each stored code (one additive migration with defaults), both code stores, the code-request endpoint, and the sign-in screen.
- The per-IP limit is configuration of the hosting platform, not of this repository. A script in the repository stages it; until it is published, the per-address limit is the only protection against flooding.
- `reminders` needs no change. It still stores only `{email, optedIn, dailySendTime}` plus short-lived sign-in codes, and still offers to resend a code, now once the 60 seconds have passed.
- Sources: `docs/mieter-buddy-master.md` C75 and R46, `docs/changelog-detail.md` C75, `docs/detail-ex-10-requirements.md` FR-AUTH.7–9 and §8–§11, `docs/detail-mvp-build-shape.md` §1 and §2.2.
