-- AiGiri Foundation: initial schema. Runs on Supabase Postgres and on the embedded local database.

create table admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'editor' check (role in ('owner','editor')),
  token_version int not null default 0,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

-- One row per single-instance document: site settings, home page, donate page...
create table singletons (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Repeating content: programmes, campaigns, reviews, gallery, events...
create table entries (
  id uuid primary key default gen_random_uuid(),
  collection text not null,
  slug text not null,
  data jsonb not null,
  position int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (collection, slug)
);
create index entries_collection_idx on entries (collection, position);

-- Previous versions, so an edit can be undone from the admin.
create table revisions (
  id bigint generated always as identity primary key,
  target text not null,
  data jsonb not null,
  saved_by text,
  created_at timestamptz not null default now()
);
create index revisions_target_idx on revisions (target, id desc);

create table media (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  storage_key text,
  alt text not null default '',
  width int, height int, bytes int,
  mime text not null default 'image/webp',
  created_at timestamptz not null default now()
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  data jsonb not null,
  status text not null default 'new' check (status in ('new','in_progress','done','archived')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index submissions_type_idx on submissions (type, created_at desc);

create table donations (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  token text not null,
  amount_paise bigint not null check (amount_paise > 0),
  method text not null check (method in ('upi','razorpay','manual')),
  status text not null default 'pending' check (status in ('pending','submitted','confirmed','rejected')),
  campaign_id uuid references entries(id) on delete set null,
  donor_name text not null,
  donor_email text not null default '',
  donor_phone text not null default '',
  donor_address text not null default '',
  pan_encrypted text,
  message text not null default '',
  anonymous boolean not null default false,
  utr text,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create index donations_status_idx on donations (status, created_at desc);

create table social_accounts (
  provider text primary key check (provider in ('instagram','youtube')),
  handle text not null default '',
  external_id text not null default '',
  token_encrypted text,
  token_expires_at timestamptz,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create table social_posts (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text not null,
  kind text not null default 'image',
  caption text not null default '',
  permalink text not null,
  thumb_url text not null default '',
  hidden boolean not null default false,
  pinned boolean not null default false,
  published_at timestamptz not null default now(),
  unique (provider, external_id)
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor text not null,
  action text not null,
  target text not null default '',
  created_at timestamptz not null default now()
);

-- Only the backend talks to these tables. RLS with no policies keeps Supabase's
-- public REST API (anon key) from reading donors, admins or tokens.
alter table admin_users enable row level security;
alter table singletons enable row level security;
alter table entries enable row level security;
alter table revisions enable row level security;
alter table media enable row level security;
alter table submissions enable row level security;
alter table donations enable row level security;
alter table social_accounts enable row level security;
alter table social_posts enable row level security;
alter table audit_log enable row level security;
