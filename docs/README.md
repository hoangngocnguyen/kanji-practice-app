# 📚 Luyện Kanji - Tài Liệu Kiến Trúc & Cơ Chế Kỹ Thuật

Thư mục này chứa toàn bộ tài liệu kỹ thuật chi tiết giải thích cơ chế hoạt động, thuật toán, công nghệ và luồng xử lý dữ liệu cho các tính năng của ứng dụng **Luyện Kanji (Web App v3.2.0 & Chrome Extension v3.0.0)**.

---

## 📑 Danh Mục Tài Liệu Kỹ Thuật

1. [01. Cơ Chế Tra Cứu Kanji & Hoạt Ảnh Nét Vẽ SVG](./01-tra-cuu-kanji.md)
   * Thuật toán tách ký tự CJK Hán tự bằng Regex.
   * Cơ chế render nét vẽ SVG động, điều khiển tốc độ (0.5x, 1x, 2x).
   * Kỹ thuật vẽ ô lưới Mễ (米) và phát âm giọng Nhật bản địa (`ja-JP`).
   * Bộ tra cứu 11,000+ âm Hán-Việt offline.

2. [02. Cơ Chế Dịch Đoạn Văn & Ngôn Ngữ](./02-dich-va-ngon-ngu.md)
   * Tích hợp API dịch câu tự động (Google Translate API / Client Proxy).
   * Xử lý chuỗi UTF-8, mã hóa URL và phân tách đoạn văn tiếng Nhật.

3. [03. Cơ Chế Quét Ảnh OCR & Snipping Screen Capture](./03-quet-anh-ocr.md)
   * **Web App OCR**: Tiền xử lý ảnh (Grayscale, Binarization) & Nhận diện chữ Hán bằng Tesseract.js.
   * **Chrome Extension Snipping OCR**: API `chrome.tabs.captureVisibleTab`, thuật toán tính tọa độ Bounding Box, cắt Canvas viewport và trích xuất chữ Hán.

4. [04. Cơ Chế Bóc Tách Bộ Thủ & Cấu Phần 4 Tầng](./04-tach-bo-thu.md)
   * Phân tích cây DOM XML KanjiVG SVG (`kvg:element`, `kvg:position`).
   * Thuật toán phân loại vị trí bộ thủ (`hen`, `tsukuri`, `kanmuri`, `ashi`, `kamae`, `tare`, `nyo`).
   * **Mô hình tra cứu 4 tầng (4-Tier Lookup Engine)** kết hợp 214 Bộ thủ Khang Hi + CSDL 11,000+ từ Hán-Việt.

5. [05. Cơ Chế Chấm Điểm & Luyện Viết Tay (Canvas Stroke Matching)](./05-check-luyen-viet.md)
   * Bắt sự kiện Canvas Pointer/Touch trên di động và máy tính.
   * Thuật toán so sánh đường cong (Stroke Geometry Matching): Khoảng cách điểm đầu, vector hướng nét vẽ, tỷ lệ độ dài.
   * Thang điểm chính xác (0-100%) và quy trình chuyển nét tự động.

6. [06. Cơ Chế Xuất Bảng 1 Cột Tối Ưu Dán Google Docs & Word](./06-xuat-google-docs.md)
   * Chuyển đổi SVG nét vẽ sang PNG Base64 độ nét cao.
   * Tùy chọn bật/tắt linh hoạt các cột (STT, Chữ Hán, Âm đọc/Ý nghĩa, Ảnh nét vẽ).
   * Gói dữ liệu Clipboard HTML Rich-Text cho phép dán trực tiếp vào Google Docs chỉ với 1 cú nhấp.

7. [07. Cơ Chế In Ấn A4 Đa Trang & Điều Hướng Modal Trái / Phải](./07-in-an-va-dieu-huong.md)
   * Thuật toán mở cuộn CSS Paged Media (`position: static; max-height: none`), khắc phục lỗi chỉ in 1 trang hoặc nhân bản khung giao diện.
   * Quản lý trạng thái 5 cột in ấn độc lập kèm tùy chọn Chọn/Bỏ chọn tất cả.
   * Lặp lại hàng tiêu đề `thead` trên từng trang in A4 mới.
   * Điều hướng tức thì giữa các chữ Kanji trong Modal bằng phím tắt `←` / `→` và giao diện nút bấm nổi trên Desktop/Mobile.

8. [08. Cơ Chế Bộ Gõ IME Tiếng Nhật: Romaji → Hiragana → Kanji](./08-bo-go-ime-nhat-ban.md)
   * Bộ gõ Web IME tiếng Nhật chuẩn, chuyển Romaji sang Hiragana và mở menu gợi ý Kanji bằng phím `Space`/`Tab`.
   * Kiến trúc dữ liệu lai (Offline Inverted Index + Context Transliterate API) hỗ trợ từ đơn lẫn từ ghép.
   * Giao diện Popover hiển thị số thứ tự `1`-`9`, chữ Hán, Furigana, âm Hán-Việt và nghĩa tiếng Việt tóm tắt.
   * Tích hợp đồng bộ trên khung soạn thảo chính, thanh tìm kiếm nhanh và ô thêm Kanji.

9. [09. Cơ Chế Xác Thực Tài Khoản & Đồng Bộ Flashcard Chuẩn AnkiDroid](./09-xac-thuc-va-dong-bo-cloud.md)
   * Kiến trúc bảo mật Serverless Proxy (`/api/*` + `SUPABASE_SECRET_KEY`) và xác thực JWT Bearer token.
   * Schema PostgreSQL (`profiles`, `flashcard_decks`, `flashcards`), trigger tự tạo profile, soft-delete tombstones và RLS + `GRANT`.
   * Thuật toán kiểm tra 3 chiều bằng SHA-256 hash & `sync_version`, cùng Modal giải quyết xung đột (Upload / Download).
   * Luồng Guest-first, Auth Guard Modal, Avatar Header và trang Thông tin cá nhân (`/profile`).

10. [10. Bảo Mật Hệ Thống, Chống DDoS & Phân Quyền CSDL](./10-bao-mat-va-chong-ddos.md)
   * Kiến trúc phòng thủ nhiều lớp (Rate Limit theo IP/User, giới hạn tải trọng JSON, khóa AI với khách).
   * Cấu hình CORS Allowlist (tên miền web & Chrome Extension ID) và HTTP Security Headers.
   * Hướng dẫn thiết lập **Vercel Firewall / WAF**, biến môi trường (`CRON_SECRET`, `ARENA_HMAC_SECRET`, ...) và chạy SQL hardening trên Supabase.

---

*Tài liệu kỹ thuật hệ thống Luyện Kanji v3.2.0* 🚀
