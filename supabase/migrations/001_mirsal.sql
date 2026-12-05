-- Mirsal 3D — Supabase migration 001
-- Run this in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is idempotent: safe to run twice.
--
-- SECURITY MODEL
-- - RLS is enabled on EVERY table and NO public policies are created.
--   That means anon/authenticated roles can read/write NOTHING by default
--   (default deny). This is intentional.
-- - ALL access goes through the server API (server/db.mjs) using the
--   SERVICE-ROLE key, which bypasses RLS. The browser never talks to
--   Supabase directly and never sees any key.
-- - Letter bodies are stored ENCRYPTED (AES-256-GCM): the `ciphertext`
--   column holds base64 ciphertext, `encryption_meta` holds {iv, auth_tag,
--   alg, v}. Only operational fields (slug, status, unlock_at, read_once)
--   are readable in plaintext. The encryption key lives ONLY in the
--   Vercel/server env var MIRSAL_ENCRYPTION_KEY — never in this repo.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- letters: one row per sealed letter. Content is ciphertext, never plaintext.
-- ---------------------------------------------------------------------------
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  -- App-side letter id (e.g. "letter-1733..."), used by DELETE / updates.
  letter_id text not null,
  -- Public link token (long random slug, e.g. mirsal-Ab3x...). Unguessable.
  slug text not null unique,
  -- sha256(slug): lets the server look a letter up by token hash without
  -- ever storing the raw token anywhere else.
  access_token_hash text not null,
  -- Null until accounts exist. When accounts arrive, set to the sender's
  -- auth user id and add an owner policy; until then letters are anonymous.
  owner_id text,
  ciphertext text not null,
  encryption_meta jsonb not null default '{"alg":"aes-256-gcm","v":1}'::jsonb,
  is_anonymous boolean not null default true,
  unlock_at timestamptz,
  read_once boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'opened', 'consumed', 'expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists letters_slug_idx on public.letters (slug);
create index if not exists letters_token_hash_idx on public.letters (access_token_hash);
create index if not exists letters_letter_id_idx on public.letters (letter_id);
create index if not exists letters_status_idx on public.letters (status);
create index if not exists letters_created_idx on public.letters (created_at desc);

alter table public.letters enable row level security;
-- No policies on purpose: default deny for anon/authenticated.
-- Service role (server API only) bypasses RLS.

comment on table public.letters is
  'Sealed letters. Body is AES-256-GCM ciphertext; only operational fields are plaintext. Access via server API with service-role key only.';

-- ---------------------------------------------------------------------------
-- audio_attachments: voice notes / music attached to a letter.
-- Files themselves live in Supabase Storage (private bucket); this table
-- only stores the path + metadata. No audio bytes in the database.
-- ---------------------------------------------------------------------------
create table if not exists public.audio_attachments (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  storage_path text not null,
  mime_type text,
  duration_sec integer,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create index if not exists audio_attachments_letter_idx
  on public.audio_attachments (letter_id);

alter table public.audio_attachments enable row level security;
-- No policies on purpose: default deny; server API only.

-- ---------------------------------------------------------------------------
-- read_events: anonymous open/read telemetry (sender insights).
-- client_fingerprint_hash is sha256(ip + user-agent) — no IP, no UA,
-- no personal data is ever stored here.
-- ---------------------------------------------------------------------------
create table if not exists public.read_events (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  event_type text not null,
  client_fingerprint_hash text,
  occurred_at timestamptz not null default now()
);

create index if not exists read_events_letter_idx on public.read_events (letter_id);
create index if not exists read_events_type_idx on public.read_events (event_type);

alter table public.read_events enable row level security;
-- No policies on purpose: default deny; server API only.

-- ---------------------------------------------------------------------------
-- access_grants: hashed access tokens for letters (future: sender
-- management links, revocation). Only the HASH is stored — never the
-- raw token, so a database leak alone cannot open any letter.
-- ---------------------------------------------------------------------------
create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  token_hash text not null,
  scope text not null default 'read' check (scope in ('read', 'manage')),
  revoked boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists access_grants_letter_idx on public.access_grants (letter_id);
create index if not exists access_grants_token_idx on public.access_grants (token_hash);

alter table public.access_grants enable row level security;
-- No policies on purpose: default deny; server API only.
