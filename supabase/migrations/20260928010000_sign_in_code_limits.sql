-- Limits on sign-in codes. Both columns belong to the code row and are
-- deleted with it, so the store still holds nothing beyond short-lived
-- codes (platform-storage/spec.md, reminders/spec.md).

-- Guesses made against this code. Past the limit it stops verifying,
-- so the million possible codes can't all be tried within the TTL.
alter table sign_in_codes
  add column if not exists attempts integer not null default 0 check (attempts >= 0);

-- When this code was issued, so another can't be requested for the
-- same address until the resend cooldown has passed.
alter table sign_in_codes
  add column if not exists issued_at timestamptz not null default now();
