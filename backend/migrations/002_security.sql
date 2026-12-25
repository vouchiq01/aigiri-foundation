-- Two-step sign-in, and sessions that can be listed and ended one by one.
alter table admin_users
  add column totp_secret text,
  add column totp_pending text,
  add column totp_step bigint not null default 0,
  add column recovery_codes jsonb not null default '[]';

create table admin_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  user_id uuid not null references admin_users(id) on delete cascade,
  ip text not null default '',
  device text not null default '',
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  confirmed_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index admin_sessions_user_idx on admin_sessions (user_id);
alter table admin_sessions enable row level security;

-- Deleted items are kept, so a mistake or an intruder cannot destroy content.
create table deleted_entries (
  id uuid primary key,
  collection text not null,
  slug text not null,
  data jsonb not null,
  deleted_by text not null default '',
  deleted_at timestamptz not null default now()
);
alter table deleted_entries enable row level security;
