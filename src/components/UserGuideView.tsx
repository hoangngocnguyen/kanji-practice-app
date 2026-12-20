import React, { useState } from 'react';
import {
  BookOpen,
  Keyboard,
  PenTool,
  Languages,
  ArrowLeftRight,
  Bookmark,
  Printer,
  History,
  ChevronRight,
  Layers,
  RotateCcw,
  Camera,
  Play,
  Grid,
  Chrome,
  Scissors,
  FolderKanban,
  MousePointerClick,
  ListPlus,
  Download,
  Cloud,
  UserCheck,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface UserGuideViewProps {
  onOpenScanner?: () => void;
}

type GuideTabKey =
  | 'decks'
  | 'account'
  | 'input'
  | 'strokes'
  | 'romaji'
  // [DISABLED] | 'translate'
  | 'converter'
  | 'radicals'
  | 'extension'
  | 'history'
  | 'export';

export const UserGuideView: React.FC<UserGuideViewProps> = ({ onOpenScanner }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<GuideTabKey>('decks');

  const tabs: { id: GuideTabKey; label: string; icon: React.ReactNode }[] = [
    {
      id: 'decks',
      label: 'Bộ thẻ & Ôn tập SRS',
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'account',
      label: 'Tài khoản & Đồng bộ',
      icon: <Cloud className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'input',
      label: 'Nhập & Kanji IME',
      icon: <Keyboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'strokes',
      label: 'Nét viết & Luyện vẽ',
      icon: <PenTool className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'romaji',
      label: 'Phiên âm Romaji',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    /* [DISABLED]
    {
      id: 'translate',
      label: 'Dịch câu song ngữ',
      icon: <Languages className="w-4 h-4 shrink-0" />,
    },
    */
    {
      id: 'converter',
      label: 'Chuyển Romaji ⇄ Kana',
      icon: <ArrowLeftRight className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'radicals',
      label: '214 Bộ thủ Khang Hy',
      icon: <Bookmark className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'extension',
      label: 'Chrome Extension',
      icon: <Chrome className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'history',
      label: 'Lịch sử ngoại tuyến',
      icon: <History className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'export',
      label: 'In A4 & Google Docs',
      icon: <Printer className="w-4 h-4 shrink-0" />,
    },
  ];

  const activeIndex = tabs.findIndex((t) => t.id === activeTab) + 1;

  return (
    <div className="w-full animate-in fade-in duration-150">
      {/* Main Split Card: Left Navigation Sidebar + Right Content */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden flex flex-col lg:flex-row min-h-[540px]">
        {/* Left Navigation Sidebar */}
        <aside className="lg:w-64 shrink-0 bg-slate-50/80 dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-700/80 p-3">
          <div className="px-2.5 pb-2.5 mb-2 border-b border-slate-200/70 dark:border-slate-700/80 hidden lg:block">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Danh mục hướng dẫn
            </h2>
          </div>

          <nav
            aria-label="Mục hướng dẫn sử dụng"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1"
          >
            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}>
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  <span className="hidden lg:inline text-[10px] tabular-nums text-slate-400">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Tab Content Panel */}
        <div className="flex-1 p-4 sm:p-6 text-slate-700 dark:text-slate-200 min-w-0">
          {/* TAB: BỘ THẺ & ÔN TẬP SRS */}
          {activeTab === 'decks' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Quản lý Bộ thẻ kiểu Google Drive &amp; Ôn tập Flashcard SRS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/decks')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Bộ thẻ <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <MousePointerClick className="w-4 h-4 text-teal-600" />
                    Thao tác thư mục như Google Drive
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trên máy tính: <strong>Click 1 lần</strong> để chọn, <strong>Double-click / Enter</strong> để mở bài học, bấm <strong>F2</strong> đổi tên ngay trên dòng, <strong>Chuột phải</strong> mở menu ngữ cảnh, <strong>Kéo-thả</strong> để di chuyển thư mục và dùng phím mũi tên / <strong>Del</strong> để điều hướng nhanh. Trên điện thoại: chạm 1 lần để mở.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Download className="w-4 h-4 text-teal-600" />
                    Tạo cả cấu trúc &amp; Xuất/Nhập toàn bộ
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trong hộp thoại <strong>Thư mục mới</strong>, chọn tab <strong>Tạo cả cấu trúc</strong> để tạo nhanh hàng loạt thư mục cha–con bằng thụt đầu dòng hoặc dấu <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono">/</code>. Nút <strong>Xuất toàn bộ</strong> cạnh <strong>Nhập JSON</strong> giúp sao lưu toàn bộ cây thư mục chỉ với 1 file.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ListPlus className="w-4 h-4 text-emerald-600" />
                    Nhập hàng loạt Kanji &amp; Từ ghép (Text / AI JSON)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Dùng nút <strong>Nhập hàng loạt</strong> trong bài học để nhập nhanh theo cú pháp <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">Kanji | TừGhép:CáchĐọc:HánViệt:Nghĩa</code> hoặc dán <strong>JSON tối giản</strong> (có sẵn nút tải file mẫu &amp; sao chép Prompt AI; nghĩa Kanji được tự tra cứu). Bấm vào từng chữ Kanji để mở Modal <strong>Xem chi tiết</strong>, sửa hoặc nhập thêm từ ghép.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-teal-600" />
                    Ôn tập Flashcard SRS tập trung
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Phiên ôn tập mở dưới dạng <strong>Modal toàn màn hình</strong> khóa cuộn nền giúp bạn tập trung 100% vào thẻ ở chính giữa. Hỗ trợ lật thẻ bằng <strong>Space</strong>, chuyển thẻ bằng phím <strong>← / →</strong>, và chấm điểm SRS 3 mức <strong>1 (Khó) · 2 (Tốt) · 3 (Dễ)</strong> tùy chỉnh theo chuẩn Anki.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TÀI KHOẢN & ĐỒNG BỘ CLOUD */}
          {activeTab === 'account' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Tài khoản cá nhân &amp; Đồng bộ Cloud chuẩn AnkiDroid
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Mở trang Hồ sơ <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <UserCheck className="w-4 h-4 text-teal-600" />
                    Chế độ Khách (Guest) &amp; Đăng nhập
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bạn luôn có thể học và lưu bộ thẻ offline ngay lập tức mà không bị ép đăng nhập. Khi cần đồng bộ nhiều thiết bị, bấm nút <strong>Đăng nhập</strong> ở bên trái nút <em>In tập viết</em> trên Header để đăng nhập hoặc đăng ký tài khoản (kèm <strong>Tên hiển thị</strong>).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    Avatar &amp; Trang Thông tin cá nhân
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sau khi đăng nhập, góc phải Header (ngay bên trái nút Cài đặt) sẽ hiển thị <strong>Avatar hình tròn</strong> của bạn. Nhấn vào Avatar để mở trang <strong>Thông tin cá nhân</strong>, đổi tên hiển thị, xem tiến độ đồng bộ hoặc đăng xuất.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Cloud className="w-4 h-4 text-emerald-600" />
                    Đồng bộ 2 chiều tự động
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tại trang <strong>Bộ thẻ</strong> hoặc <strong>Hồ sơ</strong>, bấm <strong>Đồng bộ Cloud</strong> để đối chiếu phiên bản và mã băm nội dung với máy chủ. Nếu chỉ một bên có thay đổi, hệ thống tự động hợp nhất và ghi nhận các thẻ/thư mục đã xóa để không bị hồi sinh trên máy khác.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <RefreshCw className="w-4 h-4 text-teal-600" />
                    Giải quyết xung đột kiểu AnkiDroid
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Khi phát hiện cả máy hiện tại và Cloud đều có thay đổi khác nhau, hệ thống sẽ dừng ghi đè và bật <strong>Modal Giải quyết xung đột</strong> hiển thị đối chiếu số lượng thẻ của cả 2 bên để bạn chủ động chọn <strong>Tải lên Cloud (Upload)</strong> hoặc <strong>Tải về máy (Download)</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: NHẬP VĂN BẢN & BỘ GÕ IME */}
          {activeTab === 'input' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Nhập văn bản tiếng Nhật &amp; Bộ gõ Romaji IME
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/input')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Nhập <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Keyboard className="w-4 h-4 text-teal-600" />
                    Bộ gõ Kanji IME trực tiếp (Space / Tab)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bật chế độ <strong>漢 Kanji IME</strong> ngay trên khung nhập để gõ Romaji tự nhiên (như <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">nihon</code>, <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">gakusei</code>). Nhấn phím <strong>Space</strong> hoặc <strong>Tab</strong> để chọn gợi ý Hán tự chuẩn xác mà không cần cài thêm bàn phím tiếng Nhật.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Languages className="w-4 h-4 text-teal-600" />
                    Gõ Hiragana &amp; Katakana tự động
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Chọn chế độ <strong>あ Hiragana</strong> hoặc <strong>ア Katakana</strong> để ký tự Romaji được chuyển sang Kana ngay trong lúc gõ (ví dụ gõ <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">sakura</code> thành <span className="font-japanese font-bold text-teal-800 dark:text-teal-300">さくら</span>).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Camera className="w-4 h-4 text-emerald-600" />
                    Quét ảnh OCR nhận diện chữ Hán
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Nhấp nút <strong>Chọn ảnh / Dán ảnh</strong> để tải ảnh chụp sách báo, bảng hiệu hoặc dán ảnh từ clipboard (<code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono">Ctrl + V</code>). Hệ thống sẽ tự động quét và trích xuất chữ Kanji.
                  </p>
                  {onOpenScanner && (
                    <button
                      type="button"
                      onClick={onOpenScanner}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Mở trình quét ảnh OCR ngay <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ArrowLeftRight className="w-4 h-4 text-teal-600" />
                    Nhận diện &amp; Chuyển đổi từ Latinh
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Khi dán đoạn văn bản có xen kẽ từ phiên âm Romaji, hộp thông báo thông minh sẽ xuất hiện gợi ý bạn chuyển đổi nhanh sang Hiragana hoặc Katakana chỉ với 1 cú nhấp.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: NÉT VIẾT & LUYỆN VẼ */}
          {activeTab === 'strokes' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Nét viết Kanji, ảnh động SVG &amp; Luyện viết tay
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/kanji')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Nét viết <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Play className="w-4 h-4 text-emerald-600" />
                    Hoạt ảnh thứ tự nét vẽ (Stroke Animation)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Mỗi chữ Kanji trong văn bản được hiển thị kèm ảnh nét động SVG chuẩn KanjiVG. Bạn có thể nhấn xem từng nét, phát lại hoặc điều chỉnh tốc độ vẽ.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Grid className="w-4 h-4 text-teal-600" />
                    Lưới căn tỷ lệ ô Mễ (米)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bật công tắc <strong>+ Ô lưới</strong> để hiển thị các đường tâm và đường chéo mễ tự, hỗ trợ căn chỉnh bố cục chữ Hán cân đối chuẩn thư pháp.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <PenTool className="w-4 h-4 text-teal-600" />
                    Bảng luyện viết tay trên Canvas
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bấm vào biểu tượng <strong>Phóng to / Luyện viết</strong> trên từng chữ để mở cửa sổ phóng to. Bạn có thể dùng chuột hoặc bút cảm ứng vẽ đè lên nét mờ để rèn nét viết.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <BookOpen className="w-4 h-4 text-teal-600" />
                    Từ điển Hán-Việt, Onyomi &amp; Kunyomi
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Cung cấp đầy đủ âm Hán-Việt in hoa, giải nghĩa tiếng Việt, cách đọc âm On/Kun và phát âm bản xứ bằng giọng đọc chuẩn.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PHIÊN ÂM ROMAJI */}
          {activeTab === 'romaji' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Phiên âm Romaji xen dòng song song
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/romaji')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Romaji <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Bố cục đối chiếu từng câu song song
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trang <strong>Phiên âm Romaji</strong> được thiết kế theo cấu trúc xen dòng sạch sẽ: Dòng trên là câu tiếng Nhật gốc, dòng dưới là phiên âm Romaji chuẩn Hepburn với khoảng cách từ ngữ rõ ràng.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Nghe phát âm từng câu &amp; Sao chép
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Mỗi dòng có sẵn nút <strong>Nghe giọng đọc</strong> tiếng Nhật tự nhiên và nút <strong>Sao chép câu</strong> giúp bạn dễ dàng luyện đọc và lưu vào tài liệu cá nhân.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* [DISABLED] TAB: DỊCH CÂU SONG NGỮ
          {activeTab === 'translate' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Dịch câu song ngữ Nhật - Việt
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/translate')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Dịch câu <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Tách câu thông minh &amp; Dịch nghĩa chuẩn xác
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Văn bản được tách theo từng câu văn độc lập kèm bản dịch tiếng Việt tương ứng. Bạn có thể tra cứu nhanh nghĩa của toàn đoạn văn dài mà không cần thoát ứng dụng.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Hỗ trợ công cụ dịch Google &amp; Gemini AI
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tự động kết nối cơ chế dịch câu mượt mà, phân tích văn phong tiếng Nhật chuẩn xác với ngữ cảnh tự nhiên.
                  </p>
                </div>
              </div>
            </div>
          )}
          */}

          {/* TAB: CHUYỂN ĐỔI ROMAJI ⇄ KANA */}
          {activeTab === 'converter' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Chuyển đổi Romaji sang Hiragana &amp; Katakana
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/converter')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Chuyển đổi <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ArrowLeftRight className="w-4 h-4 text-teal-600" />
                    Chuyển đổi 2 khung Input / Output tách bạch
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Khung nhập văn bản Romaji và khung kết quả Kana được bố trí song song trực quan, giúp bạn chuyển đổi toàn bộ đoạn văn nhanh chóng mà không làm ảnh hưởng đến văn bản gốc đang học.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <RotateCcw className="w-4 h-4 text-teal-600" />
                    Nút Hoàn tác (Undo) &amp; Làm lại (Redo)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Nếu bạn chuyển nhầm giữa Hiragana và Katakana, hãy bấm nút <strong>Hoàn tác (Undo)</strong> để khôi phục lại trạng thái ký tự trước đó ngay lập tức mà không lo mất chữ.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: 214 BỘ THỦ KHANG HY */}
          {activeTab === 'radicals' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    214 Bộ thủ Khang Hy (Kangxi Radicals)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/radicals')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Bộ thủ <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    Phân loại theo số nét (1 nét đến 17 nét)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bộ thủ được nhóm khoa học theo số nét viết, kèm theo tên gọi Hán-Việt, biến thể bộ thủ và ý nghĩa gốc giúp ghi nhớ căn bản chữ Hán vững chắc.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Xem danh sách Kanji chứa bộ thủ
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bấm vào bất kỳ bộ thủ nào để mở danh sách toàn bộ các chữ Kanji được cấu tạo từ bộ thủ đó, hỗ trợ học chữ Hán theo họ từ vựng.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CHROME EXTENSION */}
          {activeTab === 'extension' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Tiện ích Chrome Extension (Khoanh vùng Snipping OCR &amp; Tra cứu)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/extension')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Tải Extension <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Scissors className="w-4 h-4 text-teal-600" />
                    Khoanh vùng chụp màn hình (Ctrl + Shift + K)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sử dụng phím tắt để kéo chuột khoanh vùng bất kỳ đoạn văn bản, hình ảnh bìa truyện Manga hoặc video YouTube để quét trích xuất chữ Kanji tức thì mà không cần chuyển tab.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-teal-600" />
                    Cửa sổ nổi &amp; Đồng bộ sang Web
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Cửa sổ tra cứu có thể di chuyển tự do trên màn hình, xem nét vẽ SVG hoạt ảnh động và nút <strong>Mở trên Web</strong> chuyển toàn bộ câu tới Web App để học sâu.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: LỊCH SỬ NGOẠI TUYẾN */}
          {activeTab === 'history' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    Lịch sử tra cứu ngoại tuyến &amp; Tái sử dụng
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/history')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới trang Lịch sử <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Lưu trữ không giới hạn vào bộ nhớ trình duyệt
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Mọi chữ Kanji bạn đã tra cứu đều được lưu tự động vào bộ nhớ cục bộ (localStorage). Bạn có thể mở lại ứng dụng bất kỳ lúc nào để ôn tập ngoại tuyến mà không cần kết nối Internet hay gọi lại API.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    Chuyển đổi linh hoạt giữa dạng lưới nét vẽ và danh sách
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trang Lịch sử tra cứu dùng chung thành phần trực quan như trang Nét viết: xem ảnh nét vẽ SVG, tra nghĩa nhanh, tìm kiếm từ vựng và mở luyện viết trực tiếp.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: IN A4 & XUẤT GOOGLE DOCS */}
          {activeTab === 'export' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    In phiếu tập viết A4 tùy chọn &amp; Xuất Google Docs
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/kanji')}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  Tới Nét viết Kanji <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Printer className="w-4 h-4 text-teal-600" />
                    In phiếu tập viết A4 có chọn lọc
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Nhấn nút <strong>In tập viết</strong> ngay tại trang <strong>Nét viết Kanji</strong>, <strong>Kanji theo cấp độ</strong>, <strong>Chi tiết bộ thẻ</strong> hoặc <strong>Lịch sử tra cứu</strong>. Cửa sổ in tự động nạp đúng danh sách chữ đang xem (hoặc các chữ bạn đang tick chọn) để xuất ra giấy A4 có ô luyện viết tay.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    Dán nhanh vào Google Docs &amp; Word
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bấm <strong>Dán Google Docs</strong> trên thanh điều hướng để tạo bảng danh sách Kanji. Bạn có thể bật/tắt các cột theo nhu cầu và nhấn nút <strong>Sao chép bảng</strong> để dán trực tiếp vào Google Docs hoặc Microsoft Word.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
