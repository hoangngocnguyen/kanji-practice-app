# ⛩️ Luyện Kanji Pro – Kanji Handwriting & Integrated Vocab SRS

### *(Real-Time Stroke Correction · Vocab SRS & Inline Kanji Lookup · 2,136 Jōyō Kanji N5–N1 · Cloud Sync & Anki · Live Arena & Friend Streaks)*

[![Live App](https://img.shields.io/badge/App-Luy%E1%BB%87n%20Kanji%20Pro-0f766e.svg)](https://luyenkanji.vercel.app)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev)
[![React Router](https://img.shields.io/badge/React_Router-v7-ca4245.svg)](https://reactrouter.com)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_Realtime-3ecf8e.svg)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![KanjiVG](https://img.shields.io/badge/Data-KanjiVG%20(CC%20BY--SA%203.0)-orange.svg)](https://github.com/KanjiVG/kanjivg)

---

## 📖 Overview

**Luyện Kanji Pro** is a Japanese learning web & PWA platform combining **stroke-by-stroke Kanji handwriting practice with real-time error correction** and **Anki-style Vocabulary & Kanji SRS**. Learners can click any Kanji directly inside vocabulary words and example sentences to inspect strokes and radicals, sync decks seamlessly across devices, keep streaks with friends, and study offline.

*(Xem tài liệu tiếng Việt tại [README.md](./README.md))*

---

## 📌 Key Features

### 1. Kanji Handwriting Practice & Stroke Correction (`/kanji`)
- **3 Practice Modes:** Ghost template tracing, **Blind writing** from memory, and **Freehand** drawing.
- **Per-Stroke Scoring:** Evaluates stroke order, direction, and geometry against KanjiVG across 3 presets (*Easy, Normal, Strict*) with instant visual correction.
- **Study Exports:** Stroke-order animation, `ja-JP` speech playback, PNG/Google Docs export, and A4 printable worksheets (`/print`).

### 2. 2,136 Jōyō Kanji & Multi-Way Lookup (`/levels`, `/search`, `/radicals`, `/compare`)
- **Upgraded Level Lists:** Displays 3–4 common compound words with Kana, Sino-Vietnamese readings, Vietnamese meanings, audio, and compact example sentences across all **2,136 Jōyō Kanji** (KANJIDIC2-normalized).
- **Targeted Drills:** 4 anti-leak Quiz modes, radical pairing, compound matching, mnemonics, and confusable-Kanji training.
- **3,000+ Reverse & Canvas Search:** Look up Kanji by Sino-Vietnamese reading, meaning, On/Kun, **214 Kangxi Radicals**, or **hand-drawn canvas recognition**.

### 3. Vocabulary Decks & Inline Kanji Analysis (`/vocab`, `/vocab/:folderId`)
- **Structured Decks & Quick Import:** Multi-level folders linkable to Kanji lessons, batch/JSON import, and Anki Cloze syntax (`{{c1::...}}`).
- **4 Study Modes:** `SRS Flashcard`, `Quiz` (3 directions with locked A/B/C/D option order on reveal), `Fill-in-the-Blank`, and `Anki Cloze` (word & sentence), with audio playback for both words and example sentences.
- **Clickable Kanji Breakdown:** Reveals Sino-Vietnamese constituent chips and lets you click any Kanji inside main words or example sentences to inspect stroke order (spoiler-free until flipped or answered).

### 4. Home Dashboard, Unified SRS & Cloud Sync (`/`, `/decks`)
- **Home Command Strip:** Surfaces due cards (Kanji + Vocab), active mistakes, current streak, and a one-click **Review Now** hub.
- **Shared SRS & Mistake Bank:** Unified *Hard / Good / Easy* interval settings across Kanji and Vocab, dedicated weak-item queues, and a **365-day activity heatmap**.
- **Unified Cloud Sync & Anki:** Two-way auto-sync covering Profile, Kanji, and Vocabulary on entry/exit or manual trigger, with `.apkg` import/export and conflict resolution.

### 5. Friend Streaks, Streak Freezes & Reminders (`/leaderboard`, `/invite/streak/:code`)
- **Friend Streaks & Freezes:** Connect with up to 6 study partners (`Asia/Ho_Chi_Minh` timezone), auto-freeze missed days, rescue friends' streaks, and earn +1 Freeze every 10 consecutive study days.
- **Reminders & Web Push PWA:** Configurable in-app streak reminders, Realtime notification bell (`Supabase Realtime`), and background VAPID Web Push with daily scheduled nudges.

### 6. Live Kanji Arena & Community Sharing (`/arena`, `/shares`, `/share/:slug`)
- **Multiplayer Arena:** Create 1v1 or group rooms via 6-character invite codes using custom or JLPT question sets with live leaderboards.
- **Public Deck Sharing:** Share both **Kanji** and **Vocabulary** decks with interactive Kanji preview, likes, creator follows (`/u/:userId`), and one-click saving to personal decks.

### 7. Google Profiles, Japanese Toolkit & Chrome Extension (`/profile`, `/extension`)
- **Google OAuth & Offline PWA:** Preserves custom display names, syncs avatars, and caches KanjiVG strokes for offline study.
- **Utilities & Extension v3.1.0:** Romaji-to-Kanji IME (`/input`), image OCR (`Tesseract.js`), `/romaji` reader, AI `/translate`, `/converter`, and **Chrome Extension v3.1.0** for instant on-page Kanji/Vocab lookup and deck saving.

---

## 🛠️ Core Stack

- **Frontend & PWA:** React 19, TypeScript 5.8, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons, `vite-plugin-pwa`
- **Backend & Push:** Node.js + Express 5 (`server.ts`), Vercel Serverless Functions (`/api/*`), `web-push` (VAPID) & Vercel Cron
- **Database & Realtime:** Offline-first `localStorage` + Supabase Auth (Google OAuth/Email), PostgreSQL RLS, RPC & Realtime
- **Graphics, OCR & AI:** KanjiVG SVG, HTML5 Canvas, Tesseract.js OCR, JSZip (`.apkg`), Google `@google/genai` SDK, Web Speech API

---

## 🚀 Quick Start

### 1. Local Setup
```bash
git clone https://github.com/your-username/luyen-kanji.git
cd luyen-kanji
npm install
cp .env.example .env
npm run dev        # Start dev server on Port 3000
npm run lint && npm run build
```

### 2. Environment Variables (`.env.example`)
- **AI Translation:** `GEMINI_API_KEY`
- **Supabase (Frontend & Backend):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
- **Web Push & Cron:** `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` *(generate VAPID keys via `npx web-push generate-vapid-keys`; core study features run offline without cloud keys)*.

### 3. Supabase Database Migrations
Run the SQL scripts in `/docs` in **Supabase SQL Editor** in order:
1. `docs/supabase_decks_schema.sql` — Profiles, folders & Kanji SRS decks
2. `docs/supabase_community_migration.sql` — Public deck sharing, likes & follows
3. `docs/supabase_mistakes_heatmap_migration.sql` — Kanji Mistake Bank & study sync
4. `docs/supabase_study_streak_migration.sql` — Study streaks & daily history
5. `docs/supabase_arena_migration.sql` — 1v1 & group Kanji Arena rooms
6. `docs/supabase_google_profile_fix_migration.sql` — Google profile name & avatar sync
7. `docs/supabase_friend_streak_notifications_migration.sql` — Friend Streaks, Streak Freezes, Realtime notifications & Web Push
8. `docs/supabase_vocab_sync_migration.sql` — Vocabulary folders, cards & Cloud sync
9. `docs/supabase_stage1_upgrade_migration.sql` — Vocab Mistake Bank, shared SRS config, reminders & public Vocab sharing

---

## 📚 Credits & License

- **MIT License:** Application source code.
- **KanjiVG:** Kanji stroke-order vector dataset (CC BY-SA 3.0).
- **KANJIDIC2 / EDRDG & Tatoeba Corpus:** Modern Kanji gloss normalization and bilingual example sentences (CC BY-SA / CC BY 2.0 FR).
