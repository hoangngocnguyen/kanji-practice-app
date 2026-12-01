-- ============================================================================
-- Migration: Unified Cloud Sync for Vocabulary Folders & Cards
-- Run this script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Hierarchical Vocab Folders (Topics) with Soft-Delete & Sync Version
create table if not exists public.vocab_folders (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id text,
  name text not null,
  description text default '',
  linked_kanji_folder_id text,
  sort_order integer not null default 0,
  sync_version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_vocab_folders_user_active
  on public.vocab_folders (user_id, deleted_at, updated_at desc);

alter table public.vocab_folders enable row level security;

drop policy if exists "Vocab folders: user owns all operations" on public.vocab_folders;
create policy "Vocab folders: user owns all operations"
  on public.vocab_folders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Vocab Cards (Vocabulary + Examples JSONB + SRS State JSONB) with Soft-Delete & Sync Version
create table if not exists public.vocab_cards (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id text not null,
  word text not null,
  reading text not null default '',
  meaning text not null default '',
  part_of_speech text default '',
  han_viet text default '',
  note text default '',
  examples jsonb not null default '[]'::jsonb,
  srs_state jsonb not null default '{}'::jsonb,
  sync_version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  foreign key (user_id, folder_id)
    references public.vocab_folders (user_id, id)
    on delete cascade
);

create index if not exists idx_vocab_cards_user_folder_active
  on public.vocab_cards (user_id, folder_id, deleted_at);

alter table public.vocab_cards enable row level security;

drop policy if exists "Vocab cards: user owns all operations" on public.vocab_cards;
create policy "Vocab cards: user owns all operations"
  on public.vocab_cards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Explicit Grants (Ensure both service_role API and authenticated clients work cleanly)
grant usage on schema public to postgres, anon, authenticated, service_role;

grant all privileges on table public.vocab_folders to postgres, service_role;
grant all privileges on table public.vocab_cards to postgres, service_role;

grant select, insert, update, delete on table public.vocab_folders to authenticated;
grant select, insert, update, delete on table public.vocab_cards to authenticated;
