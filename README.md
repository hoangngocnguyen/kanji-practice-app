# ⛩️ Luyện Kanji Pro – Luyện Viết Kanji & Ôn Từ Vựng SRS

### *(Chấm Lỗi Từng Nét · Ôn Từ Vựng & Tra Kanji Nội Tuyến · 2.136 Jōyō Kanji N5–N1 · Đồng Bộ Cloud & Anki · Đấu Trường & Streak Bạn Bè)*

[![Trang chủ](https://img.shields.io/badge/App-Luy%E1%BB%87n%20Kanji%20Pro-0f766e.svg)](https://luyenkanji.vercel.app)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev)
[![React Router](https://img.shields.io/badge/React_Router-v7-ca4245.svg)](https://reactrouter.com)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_Realtime-3ecf8e.svg)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![KanjiVG](https://img.shields.io/badge/Data-KanjiVG%20(CC%20BY--SA%203.0)-orange.svg)](https://github.com/KanjiVG/kanjivg)

---

## 📖 Giới Thiệu

**Luyện Kanji Pro** là nền tảng học tiếng Nhật dành cho người Việt, kết hợp **luyện viết tay Kanji sửa lỗi từng nét** và **ôn tập Từ vựng – Kanji theo SRS chuẩn Anki**. Ứng dụng hỗ trợ học liên thông hai chiều (bấm tra từng chữ Kanji ngay trong từ vựng và câu ví dụ), đồng bộ Cloud đa thiết bị, duy trì Streak cùng bạn bè và hoạt động mượt mà ở chế độ PWA ngoại tuyến.

*(Read the English version at [README_en.md](./README_en.md))*

---

## 📌 Tính Năng Chính

### 1. Luyện Viết Kanji & Sửa Lỗi Từng Nét (`/kanji`)
- **3 chế độ thực hành:** Tập tô theo nét mẫu, **Viết mù** từ trí nhớ và **Viết tự do**.
- **Chấm điểm theo từng nét:** Đối chiếu hướng vẽ, thứ tự nét và hình khối chuẩn KanjiVG qua 3 mức độ (*Dễ, Chuẩn, Khắt khe*) để chỉ lỗi ngay trên ô viết.
- **Tiện ích luyện tập:** Hoạt ảnh thứ tự nét, phát âm `ja-JP`, xuất PNG/Google Docs và in phiếu tập viết A4 (`/print`).

### 2. Kho 2.136 Jōyō Kanji & Tra Cứu Đa Chiều (`/levels`, `/search`, `/radicals`, `/compare`)
- **Danh sách theo cấp độ nâng cấp:** Hiển thị sẵn 3–4 từ ghép thông dụng kèm Kana, âm Hán-Việt, nghĩa Việt, phát âm và câu ví dụ thu gọn cho toàn bộ **2.136 chữ Jōyō** (chuẩn KANJIDIC2).
- **Luyện tập bổ trợ:** 4 dạng Quiz chống lộ đáp án, ghép bộ thủ, nối từ ghép, thẻ *Mnemonic* và cặp chữ dễ nhầm lẫn.
- **Tra cứu 3.000+ Kanji:** Tìm theo âm Hán-Việt, nghĩa Việt, On/Kun, **214 bộ thủ Khang Hy** hoặc **vẽ tay trực tiếp** để nhận diện chữ chưa biết.

### 3. Kho Từ Vựng & Tra Kanji Nội Tuyến (`/vocab`, `/vocab/:folderId`)
- **Tổ chức & Nhập liệu nhanh:** Thư mục nhiều tầng liên kết với bài Kanji cùng chủ đề; nhập nhanh từ vựng, JSON và câu ví dụ Cloze kiểu Anki (`{{c1::...}}`).
- **4 chế độ ôn tập:** `Flashcard SRS`, `Quiz` (3 chiều, giữ cố định thứ tự A/B/C/D khi hiện đáp án), `Điền chỗ trống` và `Cloze Anki` (che chữ trong từ & trong câu), kèm phát âm cả từ lẫn câu ví dụ.
- **Tách & tra từng chữ Kanji:** Hiển thị dải phân tích Hán-Việt và cho phép bấm vào từng chữ Kanji trong từ chính lẫn câu ví dụ (chỉ mở gợi ý sau khi lật thẻ hoặc trả lời).

### 4. Dashboard Trang Chủ, SRS Chung & Đồng Bộ Cloud (`/`, `/decks`)
- **Bảng điều khiển Trang chủ:** Tóm tắt thẻ Kanji & Từ vựng đến hạn, số lượng lỗi hay sai, Streak hiện tại và nút **Ôn ngay** một chạm.
- **Lộ trình SRS & Kho lỗi sai (*Mistake Bank*):** Dùng chung cấu hình mốc *Khó / Tốt / Dễ* cho cả Kanji và Từ vựng; tự động gom từ/chữ hay sai để ôn tập trung và theo dõi qua **Heatmap 365 ngày**.
- **Đồng bộ Cloud gộp & Anki:** Tự động đồng bộ hai chiều cả Hồ sơ, Kanji và Từ vựng khi vào/rời trang hoặc bấm nút; hỗ trợ nhập/xuất gói `.apkg` và giải quyết xung đột.

### 5. Streak Bạn Bè, Băng Streak & Nhắc Học (`/leaderboard`, `/invite/streak/:code`)
- **Streak Bạn Bè & Băng Streak:** Kết nối tối đa 6 bạn học, giữ chuỗi theo giờ Việt Nam; hỗ trợ tự đóng băng ngày lỡ học, dùng Băng cứu chuỗi cho bạn và tự hồi Băng sau mỗi 10 ngày học liên tục.
- **Nhắc học & Web Push PWA:** Bật nhắc học giữ Streak ngay trong ứng dụng, chuông thông báo Realtime (`Supabase Realtime`) và đẩy thông báo nền VAPID kèm lịch nhắc hằng ngày.

### 6. Đấu Trường Kanji & Cộng Đồng Chia Sẻ (`/arena`, `/shares`, `/share/:slug`)
- **Đấu trường trực tuyến:** Tạo phòng 1v1 hoặc phòng nhóm bằng mã mời 6 ký tự từ bộ thẻ cá nhân hoặc cấp độ JLPT, chấm điểm trực tiếp và bảng xếp hạng.
- **Chia sẻ bộ thẻ:** Xuất bản công khai cả bộ **Kanji** lẫn bộ **Từ vựng**, xem trước (có bấm tra Kanji), thả tim, theo dõi tác giả (`/u/:userId`) và lưu về kho cá nhân.

### 7. Hồ Sơ Google, Tiện Ích Tiếng Nhật & Chrome Extension (`/profile`, `/extension`)
- **Tài khoản Google & PWA Offline:** Đồng bộ ảnh đại diện, giữ tên hiển thị tự đặt và lưu đệm SVG ngoại tuyến để học không cần mạng.
- **Bộ công cụ & Extension v3.1.0:** Bộ gõ IME (`/input`), quét ảnh OCR (`Tesseract.js`), đọc song song (`/romaji`), dịch câu AI (`/translate`), chuyển đổi (`/converter`) và **Chrome Extension v3.1.0** tra nhanh Kanji/Từ vựng kèm lưu thẳng vào bộ thẻ.

---

## 🛠️ Công Nghệ Cốt Lõi

- **Giao diện & PWA:** React 19, TypeScript 5.8, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons, `vite-plugin-pwa`
- **Backend & Thông báo:** Node.js + Express 5 (`server.ts`), Vercel Serverless Functions (`/api/*`), `web-push` (VAPID) & Vercel Cron
- **Lưu trữ & Realtime:** Offline-first `localStorage` + Supabase Auth (Google OAuth/Email), PostgreSQL RLS, RPC & Realtime
- **Xử lý Kanji & AI:** KanjiVG SVG, HTML5 Canvas, Tesseract.js OCR, JSZip (`.apkg`), Google `@google/genai` SDK, Web Speech API

---

## 🚀 Cài Đặt Nhanh

### 1. Chạy Local
```bash
git clone https://github.com/your-username/luyen-kanji.git
cd luyen-kanji
npm install
cp .env.example .env
npm run dev        # Khởi chạy dev server tại Port 3000
npm run lint && npm run build
```

### 2. Biến Môi Trường (`.env.example`)
- **AI Dịch & Gợi ý:** `GEMINI_API_KEY`
- **Supabase (Frontend & Backend):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
- **Web Push & Cron:** `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` *(tạo khóa VAPID bằng `npx web-push generate-vapid-keys`; khi chưa cấu hình Cloud, app vẫn chạy đầy đủ ngoại tuyến)*.

### 3. Khởi Tạo Cơ Sở Dữ Liệu Supabase
Chạy lần lượt các tệp SQL trong `/docs` tại **Supabase SQL Editor**:
1. `docs/supabase_decks_schema.sql` — Hồ sơ, thư mục & thẻ SRS Kanji
2. `docs/supabase_community_migration.sql` — Bộ thẻ cộng đồng, lượt thích & theo dõi
3. `docs/supabase_mistakes_heatmap_migration.sql` — Mistake Bank Kanji & đồng bộ dữ liệu học
4. `docs/supabase_study_streak_migration.sql` — Streak cá nhân & lịch sử ngày học
5. `docs/supabase_arena_migration.sql` — Đấu trường Kanji 1v1 & phòng nhóm
6. `docs/supabase_google_profile_fix_migration.sql` — Chuẩn hóa tên & ảnh đại diện Google
7. `docs/supabase_friend_streak_notifications_migration.sql` — Streak bạn bè, Băng Streak, thông báo Realtime & Web Push
8. `docs/supabase_vocab_sync_migration.sql` — Thư mục, thẻ Từ vựng & đồng bộ Cloud
9. `docs/supabase_stage1_upgrade_migration.sql` — Mistake Bank Từ vựng, cấu hình SRS chung, nhắc học & chia sẻ bộ Từ vựng

---

## 📚 Bản Quyền & Nguồn Dữ Liệu

- **MIT License:** Mã nguồn ứng dụng.
- **KanjiVG:** Dữ liệu nét vẽ chữ Hán (CC BY-SA 3.0).
- **KANJIDIC2 / EDRDG & Tatoeba Corpus:** Dữ liệu nghĩa chữ Hán hiện đại và câu ví dụ song ngữ (CC BY-SA / CC BY 2.0 FR).
