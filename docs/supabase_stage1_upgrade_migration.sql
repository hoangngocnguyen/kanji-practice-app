-- Migration: Stage 1 Learning Core & Engagement Upgrade
-- 1. Vocab Mistake Bank (user_vocab_mistakes)
-- 2. Shared SRS Config on profiles (profiles.srs_config)
-- 3. Streak Reminder Preferences on user_study_streaks
-- 4. Deck Type on public_shared_decks ('kanji' | 'vocab')

-- 1) Vocab Mistake Bank
create table if not exists public.user_vocab_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id text not null,
  word text not null,
  reading text not null default '',
  meaning text not null default '',
  han_viet text not null default '',
  mistake_count integer not null default 1 check (mistake_count >= 0),
  consecutive_correct integer not null default 0 check (consecutive_correct >= 0),
  srs_hard_count integer not null default 0 check (srs_hard_count >= 0),
  quiz_wrong_count integer not null default 0 check (quiz_wrong_count >= 0),
  fill_wrong_count integer not null default 0 check (fill_wrong_count >= 0),
  cloze_wrong_count integer not null default 0 check (cloze_wrong_count >= 0),
  is_mastered boolean not null default false,
  last_mistake_source text not null default 'srs'
    check (last_mistake_source in ('srs', 'quiz', 'fill', 'cloze')),
  last_mistake_at timestamptz not null default now(),
  mastered_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_vocab_mistakes_unique unique (user_id, card_id)
);

create index if not exists idx_user_vocab_mistakes_user_active
  on public.user_vocab_mistakes (user_id, is_mastered, mistake_count desc);

create or replace function public.update_user_vocab_mistakes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_vocab_mistakes_updated_at on public.user_vocab_mistakes;
create trigger trg_user_vocab_mistakes_updated_at
  before update on public.user_vocab_mistakes
  for each row
  execute function public.update_user_vocab_mistakes_updated_at();

alter table public.user_vocab_mistakes enable row level security;

drop policy if exists "user_vocab_mistakes_select_own" on public.user_vocab_mistakes;
create policy "user_vocab_mistakes_select_own"
  on public.user_vocab_mistakes for select
  using (auth.uid() = user_id);

drop policy if exists "user_vocab_mistakes_insert_own" on public.user_vocab_mistakes;
create policy "user_vocab_mistakes_insert_own"
  on public.user_vocab_mistakes for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_vocab_mistakes_update_own" on public.user_vocab_mistakes;
create policy "user_vocab_mistakes_update_own"
  on public.user_vocab_mistakes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_vocab_mistakes_delete_own" on public.user_vocab_mistakes;
create policy "user_vocab_mistakes_delete_own"
  on public.user_vocab_mistakes for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_vocab_mistakes to authenticated;

-- 2) Shared SRS config on profiles
alter table public.profiles
  add column if not exists srs_config jsonb;

-- 3) Streak reminder settings on user_study_streaks
alter table public.user_study_streaks
  add column if not exists reminder_enabled boolean not null default true;

alter table public.user_study_streaks
  add column if not exists reminder_hour_vn integer not null default 20
    check (reminder_hour_vn >= 0 and reminder_hour_vn <= 23);

-- 4) Deck type on public_shared_decks ('kanji' | 'vocab')
alter table public.public_shared_decks
  add column if not exists deck_type text not null default 'kanji'
    check (deck_type in ('kanji', 'vocab'));

update public.public_shared_decks
  set deck_type = 'vocab'
  where bundle->>'appName' = 'NekoKanjiVocab' and deck_type <> 'vocab';
