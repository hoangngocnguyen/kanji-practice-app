import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PenTool,
  BookOpen,
  // [DISABLED] Swords,
  Flame,
  GraduationCap,
  Search,
  // [DISABLED] Languages,
  ArrowRight,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Globe,
  Layers,
  ChevronRight,
  ShieldAlert,
  Eye,
  Edit3,
  Pencil,
  BookMarked,
  Snowflake,
  Target,
  AlertTriangle,
  Chrome,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDecks } from '../context/DeckContext';
import { useVocab } from '../context/VocabContext';
import {
  computeStreakMetrics,
  loadLocalStudyStats,
  STUDY_STATS_UPDATED_EVENT,
} from '../services/studyStatsService';
import {
  getActiveMistakes,
  loadLocalMistakeBank,
  MISTAKE_BANK_UPDATED_EVENT,
} from '../services/mistakeBankService';
import {
  getActiveVocabMistakes,
  loadLocalVocabMistakeBank,
  VOCAB_MISTAKE_BANK_UPDATED_EVENT,
} from '../services/vocabMistakeBankService';
import {
  fetchPublicPosts,
  createPost,
  updatePost,
  deletePost,
  PostItem,
} from '../services/postService';
import { MarkdownRenderer, stripMarkdown } from './MarkdownRenderer';
import { useLocale } from '../context/LocaleContext';

export const HomeView: React.FC = () => {
  const navigate = useNavigate();
  const { isEn, locale, t, toLocalePath } = useLocale();
  const { user, profile } = useAuth();
  const { items, getReviewCardsForFolder } = useDecks();
  const { totalDueCount: vocabDueCount } = useVocab();

  const [streakMetrics, setStreakMetrics] = useState(() =>
    computeStreakMetrics(loadLocalStudyStats())
  );
  const [kanjiMistakeCount, setKanjiMistakeCount] = useState(
    () => getActiveMistakes(loadLocalMistakeBank()).length
  );
  const [vocabMistakeCount, setVocabMistakeCount] = useState(
    () => getActiveVocabMistakes(loadLocalVocabMistakeBank()).length
  );

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activePost, setActivePost] = useState<PostItem | null>(null);

  // Admin Post Modal (Tạo mới & Chỉnh sửa)
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState('Tính năng mới');
  const [contentTab, setContentTab] = useState<'edit' | 'preview'>('edit');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [postsNotice, setPostsNotice] = useState<string | null>(null);

  const isAdmin = profile?.role === 'admin' || (user?.email && user.email.includes('admin'));

  const kanjiDueCount = React.useMemo(
    () => getReviewCardsForFolder('__ALL__', 'all', true).length,
    [getReviewCardsForFolder, items]
  );
  const totalDueCount = kanjiDueCount + vocabDueCount;
  const totalMistakeCount = kanjiMistakeCount + vocabMistakeCount;
  const primaryReviewPath =
    kanjiDueCount > 0 ? '/decks' : vocabDueCount > 0 ? '/vocab' : '/decks';

  useEffect(() => {
    const refreshTodayMetrics = () => {
      setStreakMetrics(computeStreakMetrics(loadLocalStudyStats()));
      setKanjiMistakeCount(getActiveMistakes(loadLocalMistakeBank()).length);
      setVocabMistakeCount(getActiveVocabMistakes(loadLocalVocabMistakeBank()).length);
    };
    refreshTodayMetrics();
    window.addEventListener(STUDY_STATS_UPDATED_EVENT, refreshTodayMetrics);
    window.addEventListener(MISTAKE_BANK_UPDATED_EVENT, refreshTodayMetrics);
    window.addEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, refreshTodayMetrics);
    window.addEventListener('storage', refreshTodayMetrics);
    window.addEventListener('focus', refreshTodayMetrics);
    return () => {
      window.removeEventListener(STUDY_STATS_UPDATED_EVENT, refreshTodayMetrics);
      window.removeEventListener(MISTAKE_BANK_UPDATED_EVENT, refreshTodayMetrics);
      window.removeEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, refreshTodayMetrics);
      window.removeEventListener('storage', refreshTodayMetrics);
      window.removeEventListener('focus', refreshTodayMetrics);
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchPublicPosts().then((res) => {
      if (!active) return;
      setPosts(res.posts);
      setPostsNotice(res.notice || null);
      setLoadingPosts(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenNewPost = () => {
    setEditingPost(null);
    setPostTitle('');
    setPostSummary('');
    setPostContent('');
    setPostCategory('Tính năng mới');
    setContentTab('edit');
    setErrorMsg(null);
    setIsPostModalOpen(true);
  };

  const handleStartEdit = (post: PostItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingPost(post);
    setPostTitle(post.title);
    setPostSummary(post.summary || '');
    setPostContent(post.content);
    setPostCategory(post.category);
    setContentTab('edit');
    setErrorMsg(null);
    setIsPostModalOpen(true);
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      setErrorMsg('Vui lòng nhập tiêu đề và nội dung bài viết.');
      return;
    }
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingPost) {
        const updated = await updatePost(editingPost.id, {
          title: postTitle,
          summary: postSummary,
          content: postContent,
          category: postCategory,
        });
        setPosts((prev) => prev.map((p) => (p.id === editingPost.id ? updated : p)));
        if (activePost?.id === editingPost.id) {
          setActivePost(updated);
        }
        setIsPostModalOpen(false);
        setSuccessMsg('Đã cập nhật bài viết thành công!');
      } else {
        const created = await createPost({
          title: postTitle,
          summary: postSummary,
          content: postContent,
          category: postCategory,
        });
        setPosts((prev) => [created, ...prev]);
        setIsPostModalOpen(false);
        setSuccessMsg('Đăng bài viết mới thành công!');
      }
      setPostTitle('');
      setPostSummary('');
      setPostContent('');
      setEditingPost(null);
      setContentTab('edit');
      window.setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể lưu bài viết.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài viết này không?')) return;
    try {
      await deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (activePost?.id === postId) setActivePost(null);
      setSuccessMsg('Đã xóa bài viết.');
      window.setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err?.message || 'Không thể xóa bài viết.');
    }
  };

  const featureCards = [
    {
      title: isEn ? 'Kanji Stroke Practice' : 'Luyện viết Kanji chuẩn nét',
      desc: isEn
        ? 'Real-time stroke order grading and guided writing for all 2,136 Jōyō Kanji.'
        : 'Chấm điểm từng nét, hướng dẫn thứ tự viết chuẩn xác với 2.136 chữ Kanji Jōyō.',
      icon: PenTool,
      path: '/kanji',
      badge: isEn ? 'Stroke Grader' : 'Chấm điểm AI',
      color: 'from-teal-500 to-emerald-600',
      bgLight: 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
    },
    {
      title: isEn ? 'SRS Flashcard Decks' : 'Thư mục & Flashcard SRS',
      desc: isEn
        ? 'Spaced repetition review organized cleanly in nested decks and folders.'
        : 'Hệ thống lặp lại ngắt quãng (SRS) ghi nhớ vĩnh viễn với cấu trúc thư mục trực quan.',
      icon: BookOpen,
      path: '/decks',
      badge: isEn ? 'Smart SRS' : 'SRS thông minh',
      color: 'from-emerald-500 to-teal-700',
      bgLight: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
    },
    {
      title: isEn ? 'Vocabulary & Cloze' : 'Kho Từ vựng & Cloze Anki',
      desc: isEn
        ? 'Organize words into topic decks, drill Anki-style cloze cards, and sync across devices.'
        : 'Tổ chức từ vựng theo cây thư mục, ôn điền khuyết Cloze và đồng bộ Cloud 2 chiều.',
      icon: BookMarked,
      path: '/vocab',
      badge: 'Cloze & SRS',
      color: 'from-cyan-600 to-teal-700',
      bgLight: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/70',
    },
    {
      title: isEn ? 'Streaks & Leaderboard' : 'Streak Bạn bè & Bảng xếp hạng',
      desc: isEn
        ? 'Keep your daily study streak alive with friends and protect days with streak freezes.'
        : 'Duy trì chuỗi lửa học tập mỗi ngày cùng bạn bè, bảo vệ streak bằng Băng cứu hộ.',
      icon: Flame,
      path: '/leaderboard',
      badge: isEn ? 'Community' : 'Cộng đồng',
      color: 'from-rose-500 to-red-600',
      bgLight: 'bg-rose-50 dark:bg-rose-950/45 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    },
    {
      title: isEn ? 'JLPT N5–N1 Kanji Library' : 'Kho Kanji N5 - N1 & Jōyō',
      desc: isEn
        ? 'Browse Kanji by JLPT level, radicals, stroke counts, and common compound words.'
        : 'Tra cứu danh sách chữ Hán theo cấp độ JLPT, bộ thủ, số nét và từ ghép thông dụng.',
      icon: GraduationCap,
      path: '/levels',
      badge: isEn ? 'JLPT Standard' : 'JLPT Chuẩn',
      color: 'from-blue-500 to-indigo-600',
      bgLight: 'bg-blue-50 dark:bg-blue-950/45 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/70',
    },
    {
      title: isEn ? 'JLPT Mock Exams N5–N1' : 'Luyện thi thử JLPT N5–N1',
      desc: isEn
        ? 'Full timed exam sections, listening practice, offline access, and answer review.'
        : 'Thi chuẩn ca thực tế (3 ca N5–N3, 2 ca N2–N1), đủ 5 Mondai Nghe hiểu, tải offline & chữa bài.',
      icon: ClipboardCheck,
      path: '/luyen-thi',
      badge: isEn ? 'Offline Exams' : 'Thi thử Offline',
      color: 'from-teal-600 to-cyan-700',
      bgLight: 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
    },
    {
      title: isEn ? 'Dictionary, Draw & OCR' : 'Tra cứu, Vẽ tay & OCR',
      desc: isEn
        ? 'Look up Kanji and vocabulary by drawing strokes or scanning text from screenshots.'
        : 'Nhận diện chữ Hán qua nét vẽ tay trực tiếp hoặc quét ảnh chụp màn hình bằng Tesseract.',
      icon: Search,
      path: '/search',
      badge: isEn ? 'Recognition' : 'Nhận diện chữ',
      color: 'from-violet-500 to-purple-600',
      bgLight: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800/70',
    },
    {
      title: isEn ? 'Chrome Extension' : 'Tiện ích Chrome Extension',
      desc: isEn
        ? 'Look up Kanji on any webpage and save vocabulary + cloze cards straight to your decks.'
        : 'Tra Kanji trực tiếp trên mọi trang web và lưu nhanh từ vựng + Cloze vào kho học.',
      icon: Chrome,
      path: '/extension',
      badge: 'v3.1.0',
      color: 'from-slate-700 to-slate-900',
      bgLight: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600',
    },
  ];

  return (
    <div className="w-full space-y-5 sm:space-y-8 pb-8 sm:pb-12">
      {/* Today Command Strip */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="space-y-0.5">
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              {t('home.reviewedToday')}
            </div>
            <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {profile?.displayName
                ? t('home.greetingNamed', { name: profile.displayName })
                : t('home.greetingDefault')}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <Link
              to={toLocalePath(primaryReviewPath)}
              className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{t('home.reviewNow')}</span>
              {totalDueCount > 0 && (
                <span className="tabular-nums px-1.5 py-0.5 rounded-md bg-white/20 text-[11px] leading-none">
                  {totalDueCount}
                </span>
              )}
            </Link>
            <Link
              to={toLocalePath('/vocab')}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('home.vocabBtn')}</span>
            </Link>
            <Link
              to={toLocalePath('/luyen-thi')}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('home.examsBtn')}</span>
            </Link>
            <Link
              to={toLocalePath('/leaderboard')}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-slate-200 dark:border-slate-700/80 hover:border-amber-300 text-slate-700 dark:text-slate-200 hover:text-amber-900 dark:hover:text-amber-200 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Flame className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Streak</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {/* 1. Streak & Freeze */}
          <Link
            to={toLocalePath('/leaderboard')}
            className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-white dark:hover:bg-[#131c2e] hover:border-amber-300 p-3 sm:p-4 transition-colors space-y-1.5 sm:space-y-2 min-w-0"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="truncate">
                <span className="sm:hidden">Streak</span>
                <span className="hidden sm:inline">{isEn ? 'Study Streak' : 'Chuỗi lửa Streak'}</span>
              </span>
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  streakMetrics.isStreakActiveToday ? 'text-orange-500' : 'text-amber-500'
                }`}
              />
            </div>
            <div className="flex items-baseline justify-between gap-1 flex-wrap">
              <span className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                {streakMetrics.currentStreak}{' '}
                {isEn ? (streakMetrics.currentStreak === 1 ? 'day' : 'days') : 'ngày'}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-800/70 px-1.5 sm:px-2 py-0.5 rounded-lg tabular-nums whitespace-nowrap">
                <Snowflake className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                {streakMetrics.streakFreezes}
                <span className="hidden sm:inline">{isEn ? ' freeze' : ' băng'}</span>
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {streakMetrics.isStreakActiveToday
                ? isEn
                  ? 'Active today'
                  : 'Đã giữ lửa hôm nay'
                : streakMetrics.currentStreak > 0
                  ? isEn
                    ? 'Review 1 card today'
                    : 'Cần ôn 1 thẻ hôm nay'
                  : isEn
                    ? 'Start your streak today'
                    : 'Bắt đầu ngay hôm nay'}
            </div>
          </Link>

          {/* 2. Daily Goal */}
          <Link
            to={toLocalePath('/profile')}
            className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-white dark:hover:bg-[#131c2e] hover:border-teal-300 dark:hover:border-teal-700 p-3 sm:p-4 transition-colors space-y-1.5 sm:space-y-2 min-w-0"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="truncate">
                <span className="sm:hidden">{isEn ? 'Goal' : 'Mục tiêu'}</span>
                <span className="hidden sm:inline">{isEn ? 'Daily Goal' : 'Mục tiêu hôm nay'}</span>
              </span>
              <Target className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                {streakMetrics.todayReviewed}/{streakMetrics.dailyGoal}
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                {streakMetrics.goalProgressPercent}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-300"
                style={{ width: `${streakMetrics.goalProgressPercent}%` }}
              />
            </div>
          </Link>

          {/* 3. Due Cards Combined */}
          <Link
            to={toLocalePath(primaryReviewPath)}
            className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-white dark:hover:bg-[#131c2e] hover:border-teal-300 dark:hover:border-teal-700 p-3 sm:p-4 transition-colors space-y-1.5 sm:space-y-2 min-w-0"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="truncate">
                <span className="sm:hidden">{isEn ? 'Due' : 'Đến hạn'}</span>
                <span className="hidden sm:inline">{isEn ? 'Cards Due Today' : 'Thẻ đến hạn hôm nay'}</span>
              </span>
              <Layers className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                {totalDueCount}
                <span className="text-xs sm:text-base font-bold text-slate-600 dark:text-slate-300 ml-1">
                  {isEn ? (totalDueCount === 1 ? 'card' : 'cards') : 'thẻ'}
                </span>
              </span>
              <span className="hidden sm:inline text-[11px] font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                {totalDueCount > 0 ? (isEn ? 'Ready' : 'Sẵn sàng ôn') : isEn ? 'All caught up' : 'Đã xong'}
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
              {kanjiDueCount} Kanji · {vocabDueCount} {isEn ? 'Words' : 'Từ vựng'}
            </div>
          </Link>

          {/* 4. Combined Mistake Bank */}
          <Link
            to={toLocalePath(kanjiMistakeCount >= vocabMistakeCount ? '/decks' : '/vocab?mistakes=1')}
            className={`rounded-2xl border p-3 sm:p-4 transition-colors space-y-1.5 sm:space-y-2 min-w-0 ${
              totalMistakeCount > 0
                ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/40 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300'
                : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-white dark:hover:bg-[#131c2e] hover:border-teal-300 dark:hover:border-teal-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="truncate">
                <span className="sm:hidden">{isEn ? 'Mistakes' : 'Hay sai'}</span>
                <span className="hidden sm:inline">{isEn ? 'Mistake Bank' : 'Kho hay sai cần củng cố'}</span>
              </span>
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  totalMistakeCount > 0 ? 'text-amber-600' : 'text-slate-400'
                }`}
              />
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                {totalMistakeCount}
                <span className="text-xs sm:text-base font-bold text-slate-600 dark:text-slate-300 ml-1">
                  {isEn ? (totalMistakeCount === 1 ? 'item' : 'items') : 'mục'}
                </span>
              </span>
              <span className="hidden sm:inline text-[11px] font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                {totalMistakeCount > 0 ? (isEn ? 'Drill now' : 'Ôn lại ngay') : isEn ? 'Clear' : 'Ổn định'}
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 tabular-nums truncate">
              {kanjiMistakeCount} Kanji · {vocabMistakeCount} {isEn ? 'Words' : 'Từ vựng'}
            </div>
          </Link>
        </div>
      </section>

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-emerald-50/40 to-white dark:from-teal-950/55 dark:via-slate-900/90 dark:to-[#131c2e] rounded-2xl sm:rounded-3xl border border-teal-200/80 dark:border-teal-800/70 p-4 sm:p-10 lg:p-12 text-slate-900 dark:text-slate-100 shadow-sm">
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-teal-200/30 dark:bg-teal-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 top-0 w-64 h-64 bg-emerald-200/20 dark:bg-emerald-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3 sm:space-y-5">
          <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100 dark:bg-teal-900/50 border border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300 text-xs font-bold">
            <span>
              {isEn
                ? 'All-in-one Japanese Kanji & Vocabulary Platform'
                : 'Nền tảng học tiếng Nhật & Luyện viết Kanji toàn diện'}
            </span>
          </div>

          <h1 className="text-xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
            {isEn
              ? 'Master Japanese Kanji & Vocabulary Smarter'
              : 'Chinh phục Chữ Hán & Từ vựng tiếng Nhật thông minh'}
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-base leading-relaxed">
            {isEn
              ? 'Practice stroke order with real-time geometric feedback, retain characters long-term with SRS flashcards, and track daily study streaks.'
              : 'Luyện viết chuẩn thứ tự nét có chấm điểm AI, ghi nhớ vĩnh viễn với Flashcard SRS và duy trì chuỗi lửa học tập cùng bạn bè.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1 sm:pt-2">
            <Link
              to={toLocalePath('/kanji')}
              className="flex-1 sm:flex-none justify-center min-h-[40px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold shadow-md shadow-teal-700/20 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PenTool className="w-4 h-4 shrink-0" />
              <span>{t('nav.strokes')}</span>
            </Link>

            <Link
              to={toLocalePath('/decks')}
              className="flex-1 sm:flex-none justify-center min-h-[40px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('nav.decks')}</span>
            </Link>

            <Link
              to={toLocalePath('/vocab')}
              className="hidden sm:flex justify-center px-5 py-3 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-all items-center gap-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{isEn ? 'Vocabulary & Cloze' : 'Kho từ vựng & Cloze'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Success Toast Notification */}
      {successMsg && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Quick Navigation Menu Grid */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {isEn ? 'Explore Core Tools' : 'Khám phá chức năng chính'}
            </h2>
            <p className="hidden sm:block text-sm text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Jump straight into your daily Kanji, vocabulary, and JLPT practice'
                : 'Điều hướng nhanh đến các công cụ học tập chuyên sâu'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {featureCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <Link
                key={idx}
                to={toLocalePath(card.path)}
                className="group bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 p-3 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer space-y-2.5 sm:space-y-4 min-w-0"
              >
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-sm sm:shadow-md group-hover:scale-105 transition-transform shrink-0`}>
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <span className={`hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-full border ${card.bgLight} whitespace-nowrap`}>
                      {card.badge}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xs sm:text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors leading-snug line-clamp-2 sm:line-clamp-none">
                      {card.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                      {card.desc}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex pt-3 border-t border-slate-100 dark:border-slate-800 items-center justify-between text-xs font-semibold text-teal-700 dark:text-teal-400 group-hover:translate-x-1 transition-transform">
                  <span>{isEn ? 'Open tool' : 'Trải nghiệm ngay'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Announcements & Feature Updates Section */}
      <div className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200/90 dark:border-slate-700/80 p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider mb-1">
              <span>{isEn ? 'Updates & Announcements' : 'Bảng tin & Thông báo'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isEn ? 'Latest News & Releases' : 'Tin tức & Cập nhật tính năng mới'}
            </h2>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleOpenNewPost}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-2xs whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'New post' : 'Đăng bài viết mới'}</span>
            </button>
          )}
        </div>

        {postsNotice && isAdmin && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{postsNotice}</span>
            </div>
          </div>
        )}

        {loadingPosts ? (
          <div className="py-12 text-center text-xs text-slate-400">
            {isEn ? 'Loading updates...' : 'Đang tải bảng tin...'}
          </div>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            {isEn ? 'No announcements yet.' : 'Chưa có thông báo nào.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.map((post) => (
              <div
                key={post.id}
                onClick={() => setActivePost(post)}
                className="group bg-slate-50/70 dark:bg-slate-900 hover:bg-white dark:hover:bg-[#131c2e] rounded-2xl border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between space-y-4 shadow-2xs hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-teal-800 dark:text-teal-300 px-2.5 py-1 bg-teal-50 dark:bg-teal-950/60 rounded-lg border border-teal-200 dark:border-teal-800/70">
                      {post.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(post.created_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN')}
                      </span>
                      {isAdmin && (
                        <div className="flex items-center gap-1 pl-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => handleStartEdit(post, e)}
                            title={isEn ? 'Edit post' : 'Chỉnh sửa bài viết'}
                            className="p-1 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer shadow-2xs"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeletePost(post.id, e)}
                            title={isEn ? 'Delete post' : 'Xóa bài viết'}
                            className="p-1 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-rose-400 hover:text-rose-600 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer shadow-2xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                    {post.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {stripMarkdown(post.summary || post.content)}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200/60 dark:border-slate-700/80 flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    {post.author_name || (isEn ? 'Editorial Team' : 'Ban Quản Trị')}
                  </span>

                  <span className="text-teal-700 dark:text-teal-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    <span>{isEn ? 'Read more' : 'Đọc tiếp'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Post Reader Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setActivePost(null)}
              className="absolute right-4 top-4 w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-3 pr-8">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-teal-800 dark:text-teal-300 px-2.5 py-1 bg-teal-50 dark:bg-teal-950/60 rounded-lg border border-teal-200 dark:border-teal-800/70">
                  {activePost.category}
                </span>
                <span>·</span>
                <span className="tabular-nums">
                  {new Date(activePost.created_at).toLocaleDateString('vi-VN')}
                </span>
                <span>·</span>
                <span>Tác giả: {activePost.author_name || 'Ban Quản Trị'}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {activePost.title}
              </h2>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <MarkdownRenderer content={activePost.content} />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              {isAdmin ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(activePost)}
                    className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>Sửa bài viết</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(activePost.id)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-700 dark:text-rose-400 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Xóa bài viết</span>
                  </button>
                </div>
              ) : <div />}

              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Post Modal (Tạo mới & Chỉnh sửa) */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-3xl max-w-xl w-full shadow-2xl p-6 sm:p-8 space-y-6 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingPost ? 'Chỉnh sửa bài viết' : 'Đăng bài viết & Thông báo mới'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsPostModalOpen(false);
                  setEditingPost(null);
                }}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSavePost} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Tiêu đề bài viết</label>
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Nhập tiêu đề thông báo / tính năng..."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Danh mục</label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  >
                    <option value="Tính năng mới">Tính năng mới</option>
                    <option value="Thông báo">Thông báo</option>
                    <option value="Cập nhật">Cập nhật hệ thống</option>
                    <option value="Mẹo học tập">Mẹo học tập</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Tóm tắt ngắn</label>
                  <input
                    type="text"
                    value={postSummary}
                    onChange={(e) => setPostSummary(e.target.value)}
                    placeholder="Mô tả ngắn gọn..."
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Nội dung chi tiết (Markdown)</label>
                  <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs">
                    <button
                      type="button"
                      onClick={() => setContentTab('edit')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                        contentTab === 'edit'
                          ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Soạn thảo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentTab('preview')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                        contentTab === 'preview'
                          ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Eye className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                      <span>Xem trước</span>
                    </button>
                  </div>
                </div>

                {contentTab === 'edit' ? (
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    rows={7}
                    placeholder="Nhập nội dung bài viết theo định dạng Markdown (# Tiêu đề, **in đậm**, - danh sách, v.v.)..."
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-sans"
                    required
                  />
                ) : (
                  <div className="min-h-[168px] max-h-[260px] overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl">
                    {postContent.trim() ? (
                      <MarkdownRenderer content={postContent} />
                    ) : (
                      <p className="text-xs text-slate-400 italic">Chưa có nội dung để xem trước...</p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsPostModalOpen(false);
                    setEditingPost(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                >
                  {isSubmitting
                    ? 'Đang lưu...'
                    : editingPost
                    ? 'Lưu thay đổi'
                    : 'Đăng bài viết'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
