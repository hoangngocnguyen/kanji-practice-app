# Luyện Kanji Pro

Ứng dụng web & PWA học tiếng Nhật cho người Việt: tra cứu từ vựng và Kanji, luyện viết tay chấm từng nét, ôn tập SRS kiểu Anki và thi thử JLPT N5–N1.

[![Live](https://img.shields.io/badge/App-Luy%E1%BB%87n%20Kanji%20Pro-0f766e.svg)](https://luyenkanji.vercel.app)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_DB-3ecf8e.svg)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

English version: [README_en.md](./README_en.md)

## Tính năng đang hoạt động

### Tra cứu Từ vựng & Kanji (`/search`)
- Một thanh tìm kiếm dùng chung trên Header và trang `/search`, nhận Kanji, Hiragana, Katakana, Romaji, âm Hán-Việt và nghĩa tiếng Việt (có dấu hoặc không dấu).
- Gợi ý trực tiếp chia hai nhóm **Từ vựng** và **Kanji**, hỗ trợ phím mũi tên và `Enter`.
- Nguồn dữ liệu lai: kho từ ghép và nghĩa tiếng Việt cục bộ hiển thị tức thì, tự bổ sung thêm từ còn thiếu từ Jisho/JMdict qua `/api/dictionary`.
- Bố cục chi tiết 2 cột trên màn hình lớn: bên trái là từ vựng (`<ruby>` furigana, âm đọc, nghĩa, câu ví dụ, nút nghe); bên phải là các thẻ chữ Kanji cấu tạo nên từ kèm hoạt ảnh nét viết KanjiVG.
- Lưu thẳng từ vào `/vocab` hoặc lưu từng chữ Kanji vào `/decks`.
- Hỗ trợ vẽ tay tìm chữ Kanji khi không nhớ cách đọc.

### Luyện viết Kanji (`/kanji`, `/print`)
- Ba chế độ viết: tô theo nét mẫu, viết mù từ trí nhớ và viết tự do.
- Chấm theo từng nét (thứ tự, hướng vẽ, hình khối) dựa trên dữ liệu KanjiVG với ba mức độ: Dễ, Chuẩn, Khắt khe.
- Phát âm `ja-JP`, xem hoạt ảnh nét, xuất ảnh PNG, xuất sang Google Docs và in phiếu tập viết A4 (`/print`).

### Kho 2.136 Jōyō Kanji & Bộ thủ (`/levels`, `/radicals`, `/bo-thu`, `/compare`)
- Phân loại đủ 2.136 chữ Jōyō theo JLPT N5–N1 (kèm các trang chi tiết `/kanji/:slug`, `/jlpt/:level` được prerender tĩnh cho SEO).
- Hiển thị từ ghép thông dụng, âm Hán-Việt, nghĩa Việt, câu ví dụ và thẻ gợi nhớ.
- Tra cứu theo 214 bộ thủ Khang Hy và so sánh các chữ dễ nhầm cạnh nhau.

### Flashcard SRS & Đồng bộ Cloud (`/decks`, `/vocab`)
- Quản lý thư mục nhiều cấp cho cả Kanji lẫn Từ vựng.
- Thẻ 1 chiều và 2 chiều với lịch ôn độc lập, dùng chung cấu hình *Khó / Tốt / Dễ* kiểu Anki.
- Bốn chế độ ôn từ vựng: Flashcard SRS, trắc nghiệm, điền từ và Cloze (`{{c1::...}}`). Bấm trực tiếp vào chữ Kanji trong từ hoặc câu ví dụ để xem nét viết.
- Tự gom các chữ/từ hay sai vào danh sách ôn lại, kèm Heatmap theo dõi tiến độ 365 ngày.
- Đồng bộ hai chiều qua Supabase (khi đăng nhập) và hỗ trợ nhập/xuất JSON hoặc gói Anki `.apkg`.

### Luyện thi JLPT N5–N1 (`/luyen-thi`, `/luyen-thi/:examId`)
- Hai chế độ làm bài: **Thi thật** (tính giờ từng ca, khóa ca đã nộp, nghe 1 lượt) và **Luyện theo kỹ năng / Mondai**.
- Cho phép tải đề về máy để làm ngoại tuyến và lưu lại lịch sử điểm số.

### Streak, Bạn bè & Chia sẻ (`/leaderboard`, `/shares`, `/u/:userId`, `/profile`)
- Giữ chuỗi học hằng ngày theo giờ Việt Nam (khi chưa đăng nhập sẽ lưu cục bộ).
- Kết nối Streak với bạn học qua link mời (`/invite/streak/:code`), hỗ trợ Băng Streak và thông báo đẩy Web Push (VAPID).
- Chia sẻ công khai bộ thẻ Kanji hoặc Từ vựng (`/share/:slug`), thả tim, theo dõi tác giả và lưu bộ thẻ của người khác về kho.

### Tiện ích & Chrome Extension (`/input`, `/romaji`, `/converter`, `/extension`)
- Bộ gõ IME tiếng Nhật, đọc văn bản kèm Romaji, chuyển đổi bảng chữ cái, bảng phát âm (`/pronunciation`) và quét ảnh tách Kanji offline bằng Tesseract.js.
- Chrome Extension **v3.1.0** để tra nhanh Kanji/Từ vựng ngay trên trình duyệt và lưu vào bộ thẻ.

*Ghi chú: Hai mục Đấu trường (`/arena`) và Dịch AI (`/translate`) hiện đang tạm tắt trong cấu hình route.*

## Công nghệ sử dụng

- **Frontend / PWA:** React 19, TypeScript 5.8, Vite 8, Tailwind CSS v4, React Router v7, `lucide-react`, `vite-plugin-pwa`
- **Backend / API:** Node.js + Express 5 (`server.ts` cho môi trường dev/self-host), Vercel Serverless Functions (`/api/*`, hiện 11 function), `web-push`
- **Dữ liệu & Lưu trữ:** Offline-first `localStorage`, Supabase (Auth, PostgreSQL RLS, Realtime)
- **Xử lý Kanji & Công cụ:** KanjiVG SVG, HTML5 Canvas, Tesseract.js, JSZip (`.apkg`), `@google/genai`, Web Speech API, `scripts/prerender-seo.ts`

## Cài đặt local

```bash
git clone https://github.com/your-username/luyen-kanji.git
cd luyen-kanji
npm install
cp .env.example .env
npm run dev        # chạy tại http://localhost:3000
npm run lint && npm run build
```

Không có biến môi trường Cloud thì các tính năng học, tra cứu cục bộ và lưu `localStorage` vẫn dùng được bình thường.

## Biến môi trường

Xem chi tiết trong `.env.example`:

- **Supabase:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
- **AI (tùy chọn):** `GEMINI_API_KEY`
- **Web Push & Cron:** `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` *(tạo khóa bằng `npx web-push generate-vapid-keys`)*
- **Bảo mật & Quản trị:** `ALLOWED_ORIGINS`, `ALLOWED_EXTENSION_IDS`, `ADMIN_EMAILS`, `ARENA_HMAC_SECRET`

## Migration Supabase

Các tệp SQL nằm trong thư mục `/docs` (chạy trên Supabase SQL Editor):

1. `supabase_decks_schema.sql` — hồ sơ, thư mục và thẻ SRS Kanji
2. `supabase_community_migration.sql` — chia sẻ cộng đồng, lượt thích, theo dõi
3. `supabase_mistakes_heatmap_migration.sql` — lịch sử ôn tập & thẻ hay sai
4. `supabase_study_streak_migration.sql` — chuỗi ngày học
5. `supabase_google_profile_fix_migration.sql` — đồng bộ tên & ảnh đại diện Google
6. `supabase_friend_streak_notifications_migration.sql` — Streak bạn bè, Băng Streak, thông báo & Web Push
7. `supabase_vocab_sync_migration.sql` — thư mục và thẻ Từ vựng
8. `supabase_stage1_upgrade_migration.sql` — cấu hình SRS chung, nhắc học, chia sẻ bộ Từ vựng
9. `supabase_jlpt_exam_migration.sql` — đề thi thử JLPT và lịch sử làm bài
10. `supabase_examples_migration.sql`, `supabase_mnemonics_migration.sql`, `supabase_posts_seed_migration.sql` — dữ liệu ví dụ, gợi nhớ và bài viết
11. `supabase_security_hardening_migration.sql` — siết chặt quyền RLS & bảo mật
12. `supabase_arena_migration.sql` — *(tùy chọn, dành cho tính năng Đấu trường đang tạm tắt)*

## Dữ liệu & Giấy phép

- Mã nguồn: **MIT License**
- Nét vẽ Kanji: **KanjiVG** (CC BY-SA 3.0)
- Nghĩa Kanji & từ điển: **KANJIDIC2 / JMdict** (EDRDG, bổ sung qua Jisho API)
- Câu ví dụ song ngữ: **Tatoeba Corpus** (CC BY 2.0 FR)
