-- The backend's entire store (design.md D7/D8, reminders/spec.md):
-- short-lived sign-in codes, and {email, optedIn, dailySendTime}.
-- No obligation, due time, schedule, defect type or case content ever
-- belongs here -- a new column is a spec question, not a schema tweak.

create table if not exists sign_in_codes (
  email text primary key check (email = lower(email)),
  -- An HMAC of the code, never the code itself: a live code is a
  -- credential for the next few minutes, and this table is visible in
  -- the Supabase dashboard and its backups.
  code_hash text not null,
  expires_at timestamptz not null
);

create table if not exists reminder_preferences (
  email text primary key check (email = lower(email)),
  opted_in boolean not null,
  daily_send_time text not null
    check (daily_send_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);

-- Supabase exposes the public schema through its REST API to anyone
-- holding the project's anon key, which is not a secret. RLS with no
-- policies closes that path. The app connects as the table owner,
-- which RLS does not restrict.
alter table sign_in_codes enable row level security;
alter table reminder_preferences enable row level security;
