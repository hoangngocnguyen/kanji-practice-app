# Hướng dẫn Bảo mật & Chống DDoS (Luyện Kanji)

Tài liệu này mô tả các lớp bảo vệ đã tích hợp trong mã nguồn và các bước cấu hình hạ tầng **Vercel Firewall (WAF)**, **Biến môi trường**, và **Supabase SQL** để bảo vệ ứng dụng trước tấn công DDoS, lạm dụng quota Gemini AI, spam Đấu trường và truy cập trái phép.

---

## 1. Kiến trúc phòng thủ nhiều lớp đã cài đặt

1. **Chống DDoS & Giới hạn tần suất (Rate Limiting)**:
   - Mỗi endpoint (`/api/translate`, `/api/arena`, `/api/community`, `/api/posts`, `/api/profile`, `/api/mnemonics`, `/api/notifications`, `/api/sync/*`) đều áp dụng giới hạn theo IP/User với chuẩn phản hồi `429 Too Many Requests` (`Retry-After`, `X-RateLimit-*`).
   - Express server (`server.ts`) giới hạn tải trọng JSON theo từng nhóm tuyến (tối đa `128kb` mặc định, `512kb` cho community/arena, `6mb` riêng cho sync) và có ngưỡng trần toàn cục `180 req/phút` mỗi IP trên `/api/*`.
2. **Bảo vệ Gemini AI & Đấu trường (`/api/translate`, `/api/arena`)**:
   - `engine=gemini` yêu cầu đăng nhập (Bearer token hợp lệ) + giới hạn `12 req/phút` và `80 req/giờ` mỗi tài khoản; không tự động fallback từ luồng Google miễn phí sang Gemini trả phí.
   - `/api/arena` cho phép khách chơi nhưng siết tạo phòng (`6 phòng/phút`, `25 phòng/giờ` mỗi IP), cấp `X-Arena-Token` ký HMAC-SHA256 để xác thực hành động người chơi/chủ phòng, và không phát tán hash đáp án trước khi trả lời.
3. **CORS Allowlist & Security Headers**:
   - Chặn các request từ `Origin` lạ trên API (trả `403`), chỉ cho phép tên miền chính, domain preview hợp lệ và `chrome-extension://<ID>` được khai báo.
   - Bổ sung `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, và khóa `window.opener.postMessage` tại trang callback OAuth đúng `window.location.origin`.
4. **An toàn giao diện & CSDL**:
   - Làm sạch HTML Markdown và tài nguyên SVG từ bên ngoài trước khi hiển thị; thêm `rel="noopener noreferrer"` cho toàn bộ liên kết mở tab mới.
   - Ngăn chặn `CRON_SECRET` đi qua query string (chỉ nhận `Authorization: Bearer`) và kiểm tra bằng so sánh hằng thời gian.

---

## 2. Cấu hình Biến môi trường trên Vercel (Bắt buộc)

Vào **Vercel Dashboard → Project → Settings → Environment Variables** và bổ sung các biến sau (Production & Preview):

| Biến môi trường | Giá trị khuyến nghị | Mục đích |
|---|---|---|
| `CRON_SECRET` | Chuỗi ngẫu nhiên >= 32 ký tự (`openssl rand -hex 32`) | Bảo vệ endpoint cron `/api/notifications?action=cron_daily_reminders`. Nếu thiếu biến này, endpoint sẽ trả `503`. |
| `ARENA_HMAC_SECRET` | Chuỗi ngẫu nhiên >= 32 ký tự | Ký token phiên người chơi Đấu trường (`X-Arena-Token`). |
| `ALLOWED_ORIGINS` | `https://luyenkanji.vercel.app` (thêm domain riêng nếu có, ngăn cách dấu phẩy) | Giới hạn CORS cho tên miền web hợp lệ. |
| `ALLOWED_EXTENSION_IDS` | `<Chrome_Extension_ID_của_bạn>` | Cho phép Chrome Extension đã xuất gọi API đồng bộ. |
| `ADMIN_EMAILS` | `email_quan_tri_cua_ban@gmail.com` | Danh sách email dự phòng có quyền quản trị bài viết (bên cạnh `profiles.role = 'admin'`). |

---

## 3. Cấu hình Vercel Firewall / WAF (Chống DDoS ở tầng Edge)

Bộ đếm trong API Serverless chỉ giữ trạng thái trên từng instance đang chạy; để chặn DDoS lưu lượng lớn trước khi chạm vào Serverless Function (giúp tiết kiệm Invocation & Compute), hãy bật các quy tắc sau trong **Vercel Dashboard → Security → Firewall**:

1. **Bật Bot Protection & Attack Challenge Mode (khi có dấu hiệu flood)**:
   - Bật **System Bypass / Bot Management** mặc định của Vercel WAF.
   - Khi bị tấn công L7 flood, bật nhanh **Attack Challenge Mode** để yêu cầu trình duyệt giải thử thách JS trước khi vào trang.
2. **Tạo Custom Rate Limiting Rules**:
   - **Rule 1 – Bảo vệ AI Dịch (`/api/translate`)**:
     - Condition: `Request Path` starts with `/api/translate`
     - Action: `Rate Limit` — `30 requests` per `60 seconds` per `IP Address` → `Block` (hoặc `Challenge`).
   - **Rule 2 – Bảo vệ Đấu trường (`/api/arena`)**:
     - Condition: `Request Path` starts with `/api/arena` AND `Method` equals `POST`
     - Action: `Rate Limit` — `90 requests` per `60 seconds` per `IP Address` → `Block`.
   - **Rule 3 – Bảo vệ Đồng bộ & Cộng đồng (`/api/sync/*`, `/api/community`)**:
     - Condition: `Request Path` matches `^/api/(sync|community)`
     - Action: `Rate Limit` — `60 requests` per `60 seconds` per `IP Address` → `Rate Limit / Block`.
3. **Chặn Bot / User-Agent rỗng bất thường trên API ghi dữ liệu**:
   - Condition: `Request Path` starts with `/api/` AND `Method` in `POST, PUT, PATCH, DELETE` AND `User-Agent` is empty → `Deny`.

---

## 4. Chạy Script Khóa Quyền Supabase SQL

Mở **Supabase Dashboard → SQL Editor** và chạy toàn bộ nội dung tệp:

- `docs/supabase_security_hardening_migration.sql`

Script này chạy an toàn nhiều lần (idempotent) và thực hiện:
- Thu hồi quyền ghi/sửa/xóa của `anon` và `authenticated` trên bảng `public.posts`.
- Bỏ email quản trị gắn cứng khỏi RLS policy của `public.posts`, chỉ dùng `profiles.role = 'admin'`.
- Gắn trigger `protect_profiles_sensitive_columns` ngăn người dùng tự sửa `role = 'admin'` qua API Supabase trực tiếp.
- Cố định `search_path = public` cho các trigger function.
