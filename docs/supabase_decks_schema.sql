-- ============================================================================
-- Supabase Schema for Luyện Kanji (Profiles, Flashcard Sync & Public Sharing)
-- Run this script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. User Profiles & Global Sync Metadata
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  avatar_url text,
  sync_version bigint not null default 0,
  data_hash text not null default '',
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles: user can view own profile" on public.profiles;
create policy "Profiles: user can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles: user can insert own profile" on public.profiles;
create policy "Profiles: user can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Profiles: user can update own profile" on public.profiles;
create policy "Profiles: user can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row when a new user registers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  resolved_name text;
  resolved_avatar text;
begin
  resolved_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Người học Kanji'
    ),
    60
  );

  resolved_avatar := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data->>'avatar_url',
        new.raw_user_meta_data->>'picture',
        ''
      )
    ),
    ''
  );
  if resolved_avatar is not null and resolved_avatar !~* '^https?://' then
    resolved_avatar := null;
  end if;

  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    resolved_name,
    left(resolved_avatar, 500)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Hierarchical Flashcard Decks (Study Folders) with Soft-Delete & Sync Version
create table if not exists public.flashcard_decks (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id text,
  name text not null,
  description text default '',
  sort_order integer not null default 0,
  is_public boolean not null default false,
  share_slug text,
  sync_version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_flashcard_decks_user_active
  on public.flashcard_decks (user_id, deleted_at, updated_at desc);

alter table public.flashcard_decks enable row level security;

drop policy if exists "Decks: user owns all operations" on public.flashcard_decks;
create policy "Decks: user owns all operations"
  on public.flashcard_decks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Flashcards (Kanji Items + SRS State + Compound Words) with Soft-Delete & Sync Version
create table if not exists public.flashcards (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id text not null,
  kanji text not null,
  han_viet text not null default '',
  on_readings jsonb not null default '[]'::jsonb,
  kun_readings jsonb not null default '[]'::jsonb,
  meanings jsonb not null default '[]'::jsonb,
  stroke_count integer,
  srs_state jsonb not null default '{}'::jsonb,
  compound_words jsonb not null default '[]'::jsonb,
  sync_version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  foreign key (user_id, deck_id)
    references public.flashcard_decks (user_id, id)
    on delete cascade
);

create index if not exists idx_flashcards_user_deck_active
  on public.flashcards (user_id, deck_id, deleted_at);

alter table public.flashcards enable row level security;

drop policy if exists "Flashcards: user owns all operations" on public.flashcards;
create policy "Flashcards: user owns all operations"
  on public.flashcards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3b. Flashcard Example Sentences (linked to Kanji or Compound Word cards)
create table if not exists public.flashcard_examples (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id text not null,
  target_type text not null check (target_type in ('kanji', 'compound')),
  compound_word_id text,
  target_text text not null default '',
  sentence_jp text not null,
  sentence_kana text not null default '',
  sentence_vi text not null,
  sort_order integer not null default 0,
  sync_version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  foreign key (user_id, flashcard_id)
    references public.flashcards (user_id, id)
    on delete cascade
);

create index if not exists idx_flashcard_examples_user_card_active
  on public.flashcard_examples (user_id, flashcard_id, deleted_at, sort_order);

create index if not exists idx_flashcard_examples_user_compound_active
  on public.flashcard_examples (user_id, compound_word_id, deleted_at);

alter table public.flashcard_examples enable row level security;

drop policy if exists "Examples: user owns all operations" on public.flashcard_examples;
create policy "Examples: user owns all operations"
  on public.flashcard_examples for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Publicly shared decks for community learning
create table if not exists public.public_shared_decks (
  slug text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Thành viên',
  title text not null,
  description text default '',
  kanji_count integer not null default 0,
  likes_count integer not null default 0,
  downloads_count integer not null default 0,
  bundle jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.public_shared_decks
  add column if not exists likes_count integer not null default 0,
  add column if not exists downloads_count integer not null default 0;

create index if not exists idx_public_shared_decks_owner
  on public.public_shared_decks (owner_id, updated_at desc);

alter table public.public_shared_decks enable row level security;

drop policy if exists "Anyone can view public shared decks" on public.public_shared_decks;
create policy "Anyone can view public shared decks"
  on public.public_shared_decks
  for select
  using (true);

drop policy if exists "Owners can insert public shared decks" on public.public_shared_decks;
create policy "Owners can insert public shared decks"
  on public.public_shared_decks
  for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can update their public shared decks" on public.public_shared_decks;
create policy "Owners can update their public shared decks"
  on public.public_shared_decks
  for update
  using (auth.uid() = owner_id);

drop policy if exists "Owners can delete their public shared decks" on public.public_shared_decks;
create policy "Owners can delete their public shared decks"
  on public.public_shared_decks
  for delete
  using (auth.uid() = owner_id);

-- 5. Shared Deck Likes (tracks who liked each shared deck)
create table if not exists public.shared_deck_likes (
  deck_slug text not null references public.public_shared_decks(slug) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deck_slug, user_id)
);

create index if not exists idx_shared_deck_likes_slug_time
  on public.shared_deck_likes (deck_slug, created_at desc);

create index if not exists idx_shared_deck_likes_user
  on public.shared_deck_likes (user_id, created_at desc);

alter table public.shared_deck_likes enable row level security;

drop policy if exists "Anyone can view shared deck likes" on public.shared_deck_likes;
create policy "Anyone can view shared deck likes"
  on public.shared_deck_likes
  for select
  using (true);

drop policy if exists "Authenticated users can like shared decks" on public.shared_deck_likes;
create policy "Authenticated users can like shared decks"
  on public.shared_deck_likes
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can unlike their own shared deck likes" on public.shared_deck_likes;
create policy "Users can unlike their own shared deck likes"
  on public.shared_deck_likes
  for delete
  using (auth.uid() = user_id);

-- 6. User Follows (Follower / Following graph)
create table if not exists public.user_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint user_follows_no_self check (follower_id <> following_id)
);

create index if not exists idx_user_follows_follower
  on public.user_follows (follower_id, created_at desc);

create index if not exists idx_user_follows_following
  on public.user_follows (following_id, created_at desc);

alter table public.user_follows enable row level security;

drop policy if exists "Anyone can view user follows" on public.user_follows;
create policy "Anyone can view user follows"
  on public.user_follows
  for select
  using (true);

drop policy if exists "Authenticated users can follow others" on public.user_follows;
create policy "Authenticated users can follow others"
  on public.user_follows
  for insert
  with check (auth.uid() = follower_id and follower_id <> following_id);

drop policy if exists "Users can unfollow others" on public.user_follows;
create policy "Users can unfollow others"
  on public.user_follows
  for delete
  using (auth.uid() = follower_id);

-- 7. RPC for safe atomic download counter
create or replace function public.increment_shared_deck_downloads(deck_slug text)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  next_count integer;
begin
  update public.public_shared_decks
  set downloads_count = coalesce(downloads_count, 0) + 1
  where slug = deck_slug
  returning downloads_count into next_count;

  return coalesce(next_count, 0);
end;
$$;

-- 3c. Hierarchical Vocab Folders & Cards (Unified Sync with Kanji)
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

-- ============================================================================
-- 8. Explicit Table & Schema Grants (Fix "permission denied for table ...")
-- ============================================================================
grant usage on schema public to postgres, anon, authenticated, service_role;

grant all privileges on table public.profiles to postgres, service_role;
grant all privileges on table public.flashcard_decks to postgres, service_role;
grant all privileges on table public.flashcards to postgres, service_role;
grant all privileges on table public.flashcard_examples to postgres, service_role;
grant all privileges on table public.vocab_folders to postgres, service_role;
grant all privileges on table public.vocab_cards to postgres, service_role;
grant all privileges on table public.public_shared_decks to postgres, service_role;
grant all privileges on table public.shared_deck_likes to postgres, service_role;
grant all privileges on table public.user_follows to postgres, service_role;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.flashcard_decks to authenticated;
grant select, insert, update, delete on table public.flashcards to authenticated;
grant select, insert, update, delete on table public.flashcard_examples to authenticated;
grant select, insert, update, delete on table public.vocab_folders to authenticated;
grant select, insert, update, delete on table public.vocab_cards to authenticated;
grant select, insert, update, delete on table public.public_shared_decks to authenticated;
grant select on table public.public_shared_decks to anon;
grant select, insert, delete on table public.shared_deck_likes to authenticated;
grant select on table public.shared_deck_likes to anon;
grant select, insert, delete on table public.user_follows to authenticated;
grant select on table public.user_follows to anon;
grant execute on function public.increment_shared_deck_downloads(text) to anon, authenticated, service_role;
