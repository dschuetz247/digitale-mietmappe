@AGENTS.md

## Project memory

Next.js (App Router) + TypeScript + shadcn. PostgreSQL on Supabase for
the backend's own tiny store only. Jest for tests. See
`docs/product-brief.md` §7.2 (D8) for the rationale behind each choice.

**Never persist an account or a session.** `openspec/specs/platform-storage/spec.md`
is a ratified requirement: no password, no session table, no reset
flow, no case content on the server, ever. Sign-in uses NextAuth
configured statelessly — JWT session strategy, a custom one-time-code
provider, **no database adapter**. Reaching for Supabase Auth's own
OTP flow, or NextAuth's default database-backed sessions, would
silently recreate the account this project deliberately does not have
(risk R45 in `docs/product-brief.md` §10). If a task seems to need a
persisted user/session row to work, that's a sign the task is being
misread, not a sign to add one.

**Case content never touches the server.** The backend's only state is
short-lived sign-in codes and `{email, optedIn, dailySendTime}` for
reminders (`openspec/specs/reminders/spec.md`). The working copy lives
in IndexedDB; the durable copy is the case file in the tenant's own
storage (`openspec/specs/export-backup/spec.md`).

**Before implementing a task**, read its capability spec under
`openspec/specs/` or the in-flight change's `specs/` — `tasks.md` names
the story, the spec has the SHALL requirements and scenarios that
actually define done. `docs/product-brief.md` holds the reasons behind
them.

**Interface German, record English.** Every string a tenant reads is
German in a neutral register (neither *Sie* nor *du*) and lives in
`src/lib/strings/de.ts`. Code, specs and the brief stay English.
