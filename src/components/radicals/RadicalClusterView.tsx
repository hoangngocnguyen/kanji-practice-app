import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Columns3,
  HelpCircle,
  Layers,
  Search,
} from 'lucide-react';
import {
  RadicalGroupKind,
  ResolvedRadicalKanjiItem,
  ResolvedRadicalStudyProfile,
} from '../../types/radicalCluster';
import { JlptLevel } from '../../services/kanjiLevelService';
import { getKanjiCanonicalPath } from '../../utils/seoSlug';
import { useLocale } from '../../context/LocaleContext';
import { RadicalStudyModal } from './RadicalStudyModal';

interface RadicalClusterViewProps {
  profile: ResolvedRadicalStudyProfile;
  /** If provided, clicking a kanji triggers this handler instead of pure navigation */
  onSelectKanji?: (kanji: string) => void;
  /** Compact mode when rendered inside a quick-view modal */
  compact?: boolean;
}

const JLPT_FILTERS: Array<JlptLevel | 'ALL'> = ['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'];

const GROUP_INDEX_LABEL: Record<RadicalGroupKind, string> = {
  hoi_y: '1',
  hinh_thanh: '2',
  other_role: '3',
  confusable: '4',
};

export const RadicalClusterView: React.FC<RadicalClusterViewProps> = ({
  profile,
  onSelectKanji,
  compact = false,
}) => {
  const { toLocalePath } = useLocale();
  const [jlptFilter, setJlptFilter] = useState<JlptLevel | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<RadicalGroupKind, boolean>>({
    hoi_y: true,
    hinh_thanh: true,
    other_role: false,
    confusable: false,
  });
  const [studyModalMode, setStudyModalMode] = useState<'flashcard' | 'quiz' | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return profile.groups.map((group) => {
      const items = group.items.filter((item) => {
        if (jlptFilter !== 'ALL' && item.jlpt !== jlptFilter) return false;
        if (!normalizedQuery) return true;
        return (
          item.kanji.includes(normalizedQuery) ||
          item.hanViet.toLowerCase().includes(normalizedQuery) ||
          item.meaning.toLowerCase().includes(normalizedQuery) ||
          item.note.toLowerCase().includes(normalizedQuery) ||
          (item.formula && item.formula.toLowerCase().includes(normalizedQuery))
        );
      });
      return { ...group, items };
    });
  }, [profile.groups, jlptFilter, normalizedQuery]);

  const totalMatched = filteredGroups.reduce((acc, g) => acc + g.items.length, 0);
  const flashcardPool = useMemo<ResolvedRadicalKanjiItem[]>(
    () =>
      filteredGroups
        .filter((g) => g.kind !== 'confusable')
        .flatMap((g) => g.items),
    [filteredGroups]
  );

  const allExpanded = filteredGroups
    .filter((g) => g.items.length > 0)
    .every((g) => expanded[g.kind]);

  const toggleAll = () => {
    const nextState = !allExpanded;
    setExpanded({
      hoi_y: nextState,
      hinh_thanh: nextState,
      other_role: nextState,
      confusable: nextState,
    });
  };

  const toggleGroup = (kind: RadicalGroupKind) => {
    setExpanded((prev) => ({ ...prev, [kind]: !prev[kind] }));
  };

  const hasFilters = jlptFilter !== 'ALL' || normalizedQuery.length > 0;

  return (
    <div className="space-y-4">
      {/* Cognitive tip & action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          {profile.cognitiveTip}
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStudyModalMode('flashcard')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Học nhanh</span>
          </button>
          <button
            type="button"
            onClick={() => setStudyModalMode('quiz')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Quiz chống nhầm</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto no-scrollbar w-fit max-w-full">
          {JLPT_FILTERS.map((lv) => {
            const active = jlptFilter === lv;
            return (
              <button
                key={lv}
                type="button"
                onClick={() => setJlptFilter(lv)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white dark:bg-[#1e293b] text-teal-700 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {lv === 'ALL' ? 'Tất cả' : lv}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-1 lg:max-w-sm">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm chữ, Hán-Việt hoặc nghĩa..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-600 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {allExpanded ? 'Thu gọn' : 'Mở tất cả'}
          </button>
        </div>
      </div>

      {/* Empty Filter State */}
      {totalMatched === 0 ? (
        <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Không có chữ nào khớp bộ lọc hiện tại.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setJlptFilter('ALL');
                setQuery('');
              }}
              className="text-xs font-bold text-teal-700 dark:text-teal-400 underline cursor-pointer"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-b border-slate-200/80 dark:border-slate-800">
          {filteredGroups.map((group) => {
            if (group.items.length === 0) return null;
            const isConfusable = group.kind === 'confusable';
            const isOpen = expanded[group.kind] || hasFilters;
            const compareUrl = toLocalePath(
              `/compare?kanji=${encodeURIComponent(
                [profile.radical, ...group.items.slice(0, 4).map((i) => i.kanji)].join(',')
              )}`
            );

            return (
              <section key={group.kind} className="py-1">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.kind)}
                    aria-expanded={isOpen}
                    className="flex-1 flex items-center justify-between gap-3 py-3 text-left group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {isConfusable ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                            {GROUP_INDEX_LABEL[group.kind]}.
                          </span>
                        )}
                        <h3
                          className={`text-sm sm:text-base font-bold truncate ${
                            isConfusable
                              ? 'text-amber-900 dark:text-amber-200'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {group.title}
                        </h3>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          · {group.items.length} chữ
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {group.subtitle}
                      </p>
                    </div>

                    <span className="text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                </div>

                {isOpen && (
                  <div className="pb-3.5 space-y-2">
                    {isConfusable && group.items.length > 0 && (
                      <div className="flex justify-end pb-1">
                        <Link
                          to={compareUrl}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                        >
                          <Columns3 className="w-3.5 h-3.5" />
                          <span>So sánh nét trực quan</span>
                        </Link>
                      </div>
                    )}

                    <div
                      className={
                        compact
                          ? 'divide-y divide-slate-100 dark:divide-slate-800/80'
                          : 'grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y md:divide-y-0 divide-slate-100 dark:divide-slate-800/80'
                      }
                    >
                      {group.items.map((item) => {
                        const rowBody = (
                          <div className="flex items-start gap-3 py-2.5 px-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <span
                              className={`w-11 h-11 rounded-xl border font-kanji font-black text-2xl flex items-center justify-center shrink-0 transition-colors ${
                                isConfusable
                                  ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/60 text-amber-950 dark:text-amber-200'
                                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 group-hover/item:border-teal-400'
                              }`}
                            >
                              {item.kanji}
                            </span>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs">
                                {item.hanViet && (
                                  <span
                                    className={`font-extrabold uppercase ${
                                      isConfusable
                                        ? 'text-amber-800 dark:text-amber-300'
                                        : 'text-teal-800 dark:text-teal-300'
                                    }`}
                                  >
                                    {item.hanViet}
                                  </span>
                                )}
                                {item.jlpt && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                      {item.jlpt}
                                    </span>
                                  </>
                                )}
                                {item.trueRadicalName && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                                      Thuộc bộ {item.trueRadicalName}
                                    </span>
                                  </>
                                )}
                                {item.usageTag && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="italic text-slate-500 dark:text-slate-400">
                                      {item.usageTag}
                                    </span>
                                  </>
                                )}
                              </div>

                              {item.formula && (
                                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-snug">
                                  {item.formula}
                                </p>
                              )}

                              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {item.note}
                              </p>
                            </div>
                          </div>
                        );

                        if (onSelectKanji) {
                          return (
                            <button
                              key={`${group.kind}-${item.kanji}`}
                              type="button"
                              onClick={() => onSelectKanji(item.kanji)}
                              className="w-full text-left group/item cursor-pointer"
                            >
                              {rowBody}
                            </button>
                          );
                        }

                        return (
                          <Link
                            key={`${group.kind}-${item.kanji}`}
                            to={toLocalePath(getKanjiCanonicalPath(item.kanji))}
                            className="block group/item"
                          >
                            {rowBody}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {studyModalMode && (
        <RadicalStudyModal
          profile={profile}
          mode={studyModalMode}
          customCards={hasFilters ? flashcardPool : undefined}
          onClose={() => setStudyModalMode(null)}
          onInspectKanji={onSelectKanji}
        />
      )}
    </div>
  );
};
