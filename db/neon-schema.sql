-- Run this once in the Neon SQL Editor (or adapt your existing table to match).
-- One row per saved analysis. user_id is the Base44 user id of the owner.
create table if not exists analysis_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         text not null,
  user_email      text,
  state           text not null,
  summary         text,
  recommendation  text,
  profile_impact  text,
  confidence      jsonb not null default '{}'::jsonb,
  bands           jsonb not null default '[]'::jsonb,
  scenario        text,
  patient_name    text,
  session_date    text,
  session_time    text,
  profile         jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists analysis_sessions_user_created_idx
  on analysis_sessions (user_id, created_at);
