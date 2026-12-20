# Luyện Kanji Pro

A web and PWA app for Vietnamese learners of Japanese: unified vocabulary and Kanji dictionary, stroke-by-stroke handwriting practice, Anki-style SRS flashcards, and JLPT N5–N1 mock exams.

[![Live](https://img.shields.io/badge/App-Luy%E1%BB%87n%20Kanji%20Pro-0f766e.svg)](https://luyenkanji.vercel.app)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_DB-3ecf8e.svg)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Vietnamese version: [README.md](./README.md)

## Active Features

### Unified Vocabulary & Kanji Search (`/search`)
- Single search bar on both the header and `/search` accepting Kanji, Hiragana, Katakana, Romaji, Sino-Vietnamese readings, and Vietnamese meanings (with or without diacritics).
- Live autocomplete grouped into **Vocabulary** and **Kanji**, with keyboard navigation (`↑`/`↓`/`Enter`).
- Hybrid lookup: instant local Japanese–Vietnamese data paired with missing entries fetched from Jisho/JMdict via `/api/dictionary`.
- Two-column desktop detail view: word details on the left (`<ruby>` furigana, audio, meanings, example sentences) and constituent Kanji cards with animated KanjiVG stroke order on the right.
- Save words straight to `/vocab` or individual Kanji to `/decks`.
- Built-in handwriting pad for looking up unfamiliar Kanji.

### Kanji Handwriting Practice (`/kanji`, `/print`)
- Three practice modes: template tracing, blind writing from memory, and freehand.
- Stroke-by-stroke checks (order, direction, shape) against KanjiVG across Easy, Normal, and Strict levels.
- `ja-JP` speech playback, stroke animation, PNG/Google Docs export, and printable A4 worksheets (`/print`).

### 2,136 Jōyō Kanji & Radicals (`/levels`, `/radicals`, `/bo-thu`, `/compare`)
- Full Jōyō Kanji list grouped by JLPT N5–N1, with static SEO prerendering for `/kanji/:slug` and `/jlpt/:level`.
- Common compounds, Sino-Vietnamese readings, Vietnamese glosses, examples, and memory hints.
- Lookup by the 214 Kangxi radicals and side-by-side comparison for look-alike characters.

### SRS Flashcards & Cloud Sync (`/decks`, `/vocab`)
- Nested folder management for both Kanji and Vocabulary decks.
- One-way and two-way cards with independent review schedules using shared Anki-style *Hard / Good / Easy* settings.
- Four vocabulary modes: SRS Flashcard, Quiz, Fill-in-the-blank, and Cloze (`{{c1::...}}`). Any Kanji inside words or examples can be clicked to inspect its strokes.
- Automatic weak-item review queue and a 365-day progress heatmap.
- Two-way Supabase sync when signed in, plus JSON and Anki `.apkg` import/export.

### JLPT Mock Exams (`/luyen-thi`, `/luyen-thi/:examId`)
- Two modes: **Full Mock Exam** (timed sections, locked after submission, single-play listening) and **Skill / Mondai Practice**.
- Offline exam downloads and attempt history.

### Streaks, Friends & Sharing (`/leaderboard`, `/shares`, `/u/:userId`, `/profile`)
- Daily study streaks in `Asia/Ho_Chi_Minh` time (stored locally when logged out).
- Friend streaks via invite links (`/invite/streak/:code`), Streak Freezes, and Web Push reminders (VAPID).
- Public sharing for Kanji and Vocabulary decks (`/share/:slug`) with likes, follows, and one-click copying to your library.

### Utilities & Chrome Extension (`/input`, `/romaji`, `/converter`, `/extension`)
- Japanese IME input, Romaji reader, kana converter, pronunciation chart (`/pronunciation`), and offline Kanji OCR via Tesseract.js.
- **Chrome Extension v3.1.0** for quick on-page Kanji/vocabulary lookup and saving directly to decks.

*Note: Arena (`/arena`) and AI Translation (`/translate`) are currently disabled in the router.*

## Tech Stack

- **Frontend / PWA:** React 19, TypeScript 5.8, Vite 8, Tailwind CSS v4, React Router v7, `lucide-react`, `vite-plugin-pwa`
- **Backend / API:** Node.js + Express 5 (`server.ts` for local dev / self-hosting), Vercel Serverless Functions (`/api/*`, 11 active functions), `web-push`
- **Storage & Auth:** Offline-first `localStorage`, Supabase (Auth, PostgreSQL RLS, Realtime)
- **Kanji & Tooling:** KanjiVG SVG, HTML5 Canvas, Tesseract.js, JSZip (`.apkg`), `@google/genai`, Web Speech API, `scripts/prerender-seo.ts`

## Local Setup

```bash
git clone https://github.com/your-username/luyen-kanji.git
cd luyen-kanji
npm install
cp .env.example .env
npm run dev        # starts at http://localhost:3000
npm run lint && npm run build
```

Without cloud credentials, local lookup, practice, and `localStorage`-backed SRS still work offline.

## Environment Variables

See `.env.example` for the full list:

- **Supabase:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
- **AI (optional):** `GEMINI_API_KEY`
- **Web Push & Cron:** `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` *(generate keys with `npx web-push generate-vapid-keys`)*
- **Security & Admin:** `ALLOWED_ORIGINS`, `ALLOWED_EXTENSION_IDS`, `ADMIN_EMAILS`, `ARENA_HMAC_SECRET`

## Supabase Migrations

Run the SQL scripts in `/docs` using the Supabase SQL Editor:

1. `supabase_decks_schema.sql` — profiles, folders, and Kanji SRS cards
2. `supabase_community_migration.sql` — shared decks, likes, and follows
3. `supabase_mistakes_heatmap_migration.sql` — review history and weak-item tracking
4. `supabase_study_streak_migration.sql` — daily study streaks
5. `supabase_google_profile_fix_migration.sql` — Google display name and avatar sync
6. `supabase_friend_streak_notifications_migration.sql` — friend streaks, freezes, notifications, and Web Push
7. `supabase_vocab_sync_migration.sql` — vocabulary folders and cards
8. `supabase_stage1_upgrade_migration.sql` — shared SRS settings, reminders, and public vocab sharing
9. `supabase_jlpt_exam_migration.sql` — JLPT mock exams and attempt history
10. `supabase_examples_migration.sql`, `supabase_mnemonics_migration.sql`, `supabase_posts_seed_migration.sql` — examples, mnemonics, and seed posts
11. `supabase_security_hardening_migration.sql` — RLS and security hardening
12. `supabase_arena_migration.sql` — *(optional, for the disabled Arena feature)*

## Data & License

- Source code: **MIT License**
- Kanji stroke paths: **KanjiVG** (CC BY-SA 3.0)
- Kanji readings & dictionary data: **KANJIDIC2 / JMdict** (EDRDG, via Jisho API)
- Example sentences: **Tatoeba Corpus** (CC BY 2.0 FR)
