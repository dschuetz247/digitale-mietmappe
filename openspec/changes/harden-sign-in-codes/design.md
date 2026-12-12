## Context

See `proposal.md` — Why. Two landed constraints shape everything below. `platform-storage` forbids an account, a session table and any case content on the server. `reminders` limits the service's store to `{email, optedIn, dailySendTime}` plus short-lived sign-in codes. Any limit therefore has to live on the code itself or outside the service.

Unlike the other in-flight changes, the implementation already exists, in dschuetz247/mieter-buddy#6. Codes are stored as an HMAC in a `sign_in_codes` table on Postgres, with an in-memory implementation of the same interface for development and tests, and one contract test suite runs against both. This design records why that implementation is shaped the way it is, so the apply phase verifies it against the spec rather than rebuilding it.

## Goals / Non-Goals

**Goals:**
- Hold the attempt limit even against parallel requests.
- Keep every refusal indistinguishable where a distinction would reveal whether an address has a code pending.
- Tell the tenant enough to recover from a lock or a wait without the server saying anything more.

**Non-Goals:**
- Stopping an attacker with many IP addresses. That needs a signal this build does not have, and is recorded as residual risk in R46.
- A cooldown that grows with each request. It would tighten both the one-inbox flood and the slow guess, but needs a count that outlives one code's row. Left for a later change if the pilot shows abuse.
- Any change to how a code is generated, hashed or expired.

## Decisions

**The attempt count and issue time are columns on the code's own row.**
Both are deleted with the code: when it is consumed, and when an expired row is cleared on the next save. That keeps the store within "short-lived sign-in codes". A separate table of attempts or requests was rejected because it would outlive the codes it describes, which is exactly the interaction history C72 and C54 argue the server must not hold. The migration is additive and gives both columns defaults, so existing rows stay valid.

**An attempt is spent before it is compared, in one statement.**
The update that increments the count only matches while the count is under the limit, and returns whether the hash matched. Postgres takes the row lock, so simultaneous attempts queue and each re-checks the count. Comparing first and counting afterwards was rejected: every request in a parallel burst would be compared against a count of zero. A matching attempt is then consumed by a separate delete, so of two simultaneous correct attempts only the one that removes the row succeeds.

**The cooldown check is part of the upsert.**
The update half of the insert only runs when the existing code has expired or was issued before the cooldown began, so two simultaneous requests for one address cannot both issue a code. The cooldown applies to a locked code too; otherwise a lock could be traded straight away for a fresh code and five new guesses.

**A request inside the cooldown answers as if it had sent a code.**
Saying "wait" would tell anyone that someone had just tried to sign in with that address. The earlier code is still valid, so nothing is lost for the tenant who made the first request.

**The application keeps its own count and countdown.**
The server's refusals give no reason, so the screen counts its own failed attempts and holds back its own request for the cooldown. Its count can diverge from the server's if someone else guesses against the same code; the tenant then sees the ordinary refusal, and a new code is always offered on the code step. That leaks nothing, because the screen only knows what it did itself.

**The per-IP limit is a rule in the hosting platform's firewall, not code.**
Vercel counts at its edge, so an over-limit request is refused before the function runs or an email is sent, and the counter is Vercel's, lasting only its window. Two alternatives were rejected. A per-IP log in the service's own store breaks the store limit above. Vercel's rate-limit SDK, called from the route, makes an extra network call per request, forwards every request header to Vercel's rate-limit endpoint, throws on an unexpected response, and needs the same dashboard rule anyway. The cost of a plain rule is that the repository cannot enforce it, so a script stages it and a person publishes it.

**The thresholds are five attempts, 60 seconds and five requests per ten minutes.**
Five attempts leave room for typos and give a 1-in-200,000 chance per code. Sixty seconds is long enough to stop a script and shorter than a tenant waiting for mail. Five requests per ten minutes covers a first request and a few resends. Ten minutes is the longest window the Hobby and Pro plans allow.

## Risks / Trade-offs

- [The firewall rule is not published, or is removed] → Only the per-address limit then stops flooding. Publishing it is item 21 in master §14.2 and a task here, and the script's diff shows exactly what it adds.
- [An attacker with many IPs] → Unmitigated in this build (R46). Each address is still limited to one code a minute.
- [About 60 codes an hour can still reach one address, and a sustained attack has roughly a 0.7% daily chance of guessing that address's code] → Accepted for the pilot. A correct guess yields no case content, and a growing cooldown is the known next step.
- [A refused request returns faster than one that sends an email] → Accepted. It reveals only that someone asked for a code for that address within the last minute.
- [Shared IPs, such as a household or a carrier's NAT, share the per-IP limit] → Five requests per ten minutes is generous for a small pilot. The refusal tells the tenant to try again in a few minutes.
- [The screen's count diverges from the server's] → The tenant sees the ordinary refusal and a new code is always on offer.

## Migration Plan

1. Apply the migration that adds `attempts` and `issued_at` to `sign_in_codes`. It is additive, with defaults, and the test harness applies every migration before the Postgres tests run.
2. Deploy the application.
3. Stage the firewall rule with `scripts/vercel-firewall-sign-in-rate-limit.sh`, review the diff, and publish it.

Rollback: disable the firewall rule; revert the application. The two columns can stay, since nothing else reads them.
