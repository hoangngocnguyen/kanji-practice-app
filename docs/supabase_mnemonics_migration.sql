-- ============================================================================
-- Migration Script: Shared & Personal Kanji Mnemonic Stories
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.kanji_mnemonics (
  id uuid primary key default gen_random_uuid(),
  kanji text not null,
  story text not null,
  source text not null default 'community' check (source in ('static', 'ai', 'community')),
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null default 'Cộng đồng',
  votes_count integer not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_kanji_mnemonics_kanji_rank
  on public.kanji_mnemonics (kanji, votes_count desc, is_featured desc, created_at desc);

create table if not exists public.kanji_mnemonic_votes (
  mnemonic_id uuid not null references public.kanji_mnemonics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (mnemonic_id, user_id)
);

create index if not exists idx_kanji_mnemonic_votes_user
  on public.kanji_mnemonic_votes (user_id, mnemonic_id);

create table if not exists public.user_kanji_mnemonics (
  user_id uuid not null references auth.users(id) on delete cascade,
  kanji text not null,
  story text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kanji)
);

-- Enable Row Level Security
alter table public.kanji_mnemonics enable row level security;
alter table public.kanji_mnemonic_votes enable row level security;
alter table public.user_kanji_mnemonics enable row level security;

-- Policies for public.kanji_mnemonics
drop policy if exists "Mnemonics: public read" on public.kanji_mnemonics;
create policy "Mnemonics: public read"
  on public.kanji_mnemonics for select
  using (true);

drop policy if exists "Mnemonics: authenticated insert own" on public.kanji_mnemonics;
create policy "Mnemonics: authenticated insert own"
  on public.kanji_mnemonics for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Mnemonics: author update own" on public.kanji_mnemonics;
create policy "Mnemonics: author update own"
  on public.kanji_mnemonics for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Mnemonics: author delete own" on public.kanji_mnemonics;
create policy "Mnemonics: author delete own"
  on public.kanji_mnemonics for delete
  to authenticated
  using (auth.uid() = author_id);

-- Policies for public.kanji_mnemonic_votes
drop policy if exists "Mnemonic votes: public read" on public.kanji_mnemonic_votes;
create policy "Mnemonic votes: public read"
  on public.kanji_mnemonic_votes for select
  using (true);

drop policy if exists "Mnemonic votes: user manage own" on public.kanji_mnemonic_votes;
create policy "Mnemonic votes: user manage own"
  on public.kanji_mnemonic_votes for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policies for public.user_kanji_mnemonics
drop policy if exists "User mnemonics: owner full access" on public.user_kanji_mnemonics;
create policy "User mnemonics: owner full access"
  on public.user_kanji_mnemonics for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Explicit Grants
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on table public.kanji_mnemonics to postgres, service_role;
grant select on table public.kanji_mnemonics to anon;
grant select, insert, update, delete on table public.kanji_mnemonics to authenticated;

grant all privileges on table public.kanji_mnemonic_votes to postgres, service_role;
grant select on table public.kanji_mnemonic_votes to anon;
grant select, insert, delete on table public.kanji_mnemonic_votes to authenticated;

grant all privileges on table public.user_kanji_mnemonics to postgres, service_role;
grant select, insert, update, delete on table public.user_kanji_mnemonics to authenticated;
