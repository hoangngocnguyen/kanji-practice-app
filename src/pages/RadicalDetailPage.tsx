import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Layers3, Search } from 'lucide-react';
import {
  findRadicalBySlugOrParam,
  getKanjiCanonicalPath,
  getRadicalCanonicalPath,
  RADICALS_WITH_SLUG,
  RadicalWithSlug,
} from '../utils/seoSlug';
import { KANJI_DICTIONARY } from '../data/kanjiDictionary';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { getJlptBadgeClass } from '../utils/colorUtils';

function getCharSetForRadical(rad: RadicalWithSlug): string[] {
  const chars = new Set<string>([rad.character]);
  if (rad.variant) {
    rad.variant
      .split(/[,/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((v) => chars.add(v));
  }
  return Array.from(chars);
}

export const RadicalDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [strokeFilter, setStrokeFilter] = useState<number | 'all'>('all');

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((rows) => {
        if (active) setCatalog(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const matchedRadical = useMemo(() => {
    if (!slug) return undefined;
    return findRadicalBySlugOrParam(slug);
  }, [slug]);

  const relatedKanjiEntries = useMemo(() => {
    if (!matchedRadical) return [];
    const forms = getCharSetForRadical(matchedRadical);
    const hvTokens = matchedRadical.hanViet
      .split(/[\/,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    const catalogMap = new Map<string, KanjiCatalogEntry>();
    for (const e of catalog) {
      catalogMap.set(e.c, e);
    }

    const chars = new Set<string>(matchedRadical.examples);

    for (const [k, info] of Object.entries(KANJI_DICTIONARY)) {
      const radStr = info.radical || '';
      if (
        forms.some((f) => radStr.includes(f)) ||
        hvTokens.some((hv) => hv.length >= 2 && radStr.toUpperCase().includes(hv))
      ) {
        chars.add(k);
      }
    }

    for (const e of catalog) {
      if (forms.some((f) => f.length === 1 && e.c.includes(f))) {
        chars.add(e.c);
      }
    }

    return Array.from(chars).map((c) => {
      const cat = catalogMap.get(c);
      const dict = KANJI_DICTIONARY[c];
      return {
        kanji: c,
        hanViet: cat?.hv || dict?.hanViet || '',
        jlpt: cat?.lv || dict?.jlpt || '',
        strokes: cat?.st || dict?.strokeCount || 0,
        meaning:
          dict?.meanings?.[0] || cat?.vi?.[0] || '',
      };
    });
  }, [matchedRadical, catalog]);

  // Directory mode (/bo-thu)
  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RADICALS_WITH_SLUG.filter((r) => {
      if (strokeFilter !== 'all' && r.strokeCount !== strokeFilter) return false;
      if (!q) return true;
      return (
        r.character.includes(q) ||
        (r.variant && r.variant.includes(q)) ||
        r.hanViet.toLowerCase().includes(q) ||
        r.meaning.toLowerCase().includes(q) ||
        String(r.number) === q
      );
    });
  }, [searchQuery, strokeFilter]);

  const groupedByStroke = useMemo(() => {
    const groups: Record<number, RadicalWithSlug[]> = {};
    for (const rad of filteredDirectory) {
      if (!groups[rad.strokeCount]) groups[rad.strokeCount] = [];
      groups[rad.strokeCount].push(rad);
    }
    return groups;
  }, [filteredDirectory]);

  // Missing slug -> /bo-thu directory
  if (!slug) {
    return (
      <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
        <nav
          aria-label="Điều hướng phân cấp"
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
        >
          <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
            Trang chủ
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-bold">214 Bộ thủ Khang Hy</span>
        </nav>

        <header className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Danh mục 214 Bộ thủ Kanji Khang Hy
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Tra cứu đầy đủ 214 bộ thủ từ 1 đến 17 nét kèm biến thể, âm Hán-Việt, vị trí đứng và các chữ Kanji cấu thành.
            </p>
          </div>
          <Link
            to="/radicals?tab=workshop"
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            <Layers3 className="w-4 h-4" />
            <span>Xưởng ghép chữ</span>
          </Link>
        </header>

        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm bộ thủ (人, 氵), Hán-Việt (NHÂN, THỦY), nghĩa hoặc số (#9)..."
                className="w-full pl-9 pr-4 h-10 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:border-teal-700 font-medium"
              />
            </div>
            <span className="text-xs font-mono font-bold text-teal-800 dark:text-teal-300 tabular-nums shrink-0">
              {filteredDirectory.length} / 214 bộ
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setStrokeFilter('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap cursor-pointer ${
                strokeFilter === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60'
              }`}
            >
              Tất cả
            </button>
            {Array.from({ length: 17 }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setStrokeFilter(num)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap cursor-pointer ${
                  strokeFilter === num
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                }`}
              >
                {num} nét
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {Object.keys(groupedByStroke)
            .map(Number)
            .sort((a, b) => a - b)
            .map((strokeNum) => (
              <section key={strokeNum} className="space-y-3">
                <h2 className="text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider pb-1.5 border-b border-slate-200 dark:border-slate-700/80">
                  {strokeNum} nét · {groupedByStroke[strokeNum].length} bộ
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5">
                  {groupedByStroke[strokeNum].map((rad) => (
                    <Link
                      key={rad.number}
                      to={getRadicalCanonicalPath(rad)}
                      className="bg-white dark:bg-[#131c2e] hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-xl p-3 flex flex-col items-center justify-between text-center transition-all group min-h-[110px]"
                    >
                      <span className="text-[10px] font-mono text-slate-400 self-start font-semibold tabular-nums">
                        #{rad.number}
                      </span>
                      <div className="text-2xl sm:text-3xl font-kanji font-black text-slate-900 dark:text-slate-100 group-hover:text-teal-800 my-1">
                        {rad.character}
                        {rad.variant && rad.variant !== rad.character && (
                          <span className="text-xs font-normal text-teal-600 ml-1">
                            ({rad.variant})
                          </span>
                        )}
                      </div>
                      <div className="w-full">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 block truncate uppercase">
                          {rad.hanViet}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                          {rad.meaning}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
        </div>
      </div>
    );
  }

  // Slug provided but invalid -> redirect to /bo-thu
  if (!matchedRadical) {
    return <Navigate to="/bo-thu" replace />;
  }

  // Non-canonical slug (e.g. /bo-thu/9 or /bo-thu/人) -> redirect to canonical /bo-thu/nhan
  if (slug !== matchedRadical.slug) {
    return <Navigate to={getRadicalCanonicalPath(matchedRadical)} replace />;
  }

  const prevRad = RADICALS_WITH_SLUG.find((r) => r.number === matchedRadical.number - 1);
  const nextRad = RADICALS_WITH_SLUG.find((r) => r.number === matchedRadical.number + 1);

  return (
    <article className="w-full space-y-6 pb-10 animate-in fade-in duration-150">
      {/* Breadcrumb */}
      <nav
        aria-label="Điều hướng phân cấp"
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to="/bo-thu" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          214 Bộ thủ Khang Hy
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 dark:text-slate-100 font-bold">
          Bộ {matchedRadical.character} ({matchedRadical.hanViet})
        </span>
      </nav>

      {/* Hero Info Card */}
      <header className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border-2 border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
            <span className="font-kanji font-black text-6xl sm:text-7xl text-teal-800 dark:text-teal-300 leading-none">
              {matchedRadical.character}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
              <span>Bộ #{matchedRadical.number}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{matchedRadical.strokeCount} nét</span>
              {matchedRadical.variant && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-kanji">Biến thể: {matchedRadical.variant}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Bộ thủ {matchedRadical.character} ({matchedRadical.hanViet}) — Bộ #
              {matchedRadical.number} ({matchedRadical.strokeCount} nét)
            </h1>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 font-medium">
              Ý nghĩa: <strong className="text-slate-900 dark:text-slate-100">{matchedRadical.meaning}</strong>
              {matchedRadical.hiragana ? ` · Tên tiếng Nhật: ${matchedRadical.hiragana}` : ''}
              {matchedRadical.positionName ? ` · Vị trí: ${matchedRadical.positionName}` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                to={`/radicals?tab=workshop&radical=${encodeURIComponent(matchedRadical.character)}`}
                className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Layers3 className="w-3.5 h-3.5" />
                <span>Thực hành ghép chữ với bộ {matchedRadical.character}</span>
              </Link>
              <Link
                to="/bo-thu"
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Danh mục 214 bộ thủ</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Kanji List Containing This Radical */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-4">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400" />
          <span>
            Các chữ Kanji chứa bộ {matchedRadical.character} ({matchedRadical.hanViet}) ·{' '}
            {relatedKanjiEntries.length} chữ
          </span>
        </h2>

        {relatedKanjiEntries.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {relatedKanjiEntries.map((item) => (
              <Link
                key={item.kanji}
                to={getKanjiCanonicalPath(item.kanji)}
                className="bg-slate-50/70 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-2xl p-3.5 flex flex-col justify-between gap-2 transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-kanji font-black text-3xl text-slate-900 dark:text-slate-100 group-hover:text-teal-800 leading-none">
                    {item.kanji}
                  </span>
                  {item.jlpt && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] rounded-md border font-bold ${getJlptBadgeClass(
                        item.jlpt
                      )}`}
                    >
                      {item.jlpt}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 min-w-0">
                  {item.hanViet && (
                    <div className="text-xs font-extrabold text-teal-800 dark:text-teal-300 uppercase truncate">
                      {item.hanViet}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                    {item.meaning || (item.strokes ? `${item.strokes} nét` : 'Xem chi tiết')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Đang cập nhật thêm danh sách chữ Kanji cho bộ {matchedRadical.character}.
          </p>
        )}
      </section>

      {/* Prev / Next Radical Navigation */}
      <nav
        aria-label="Chuyển bộ thủ trước và sau"
        className="flex flex-wrap items-center justify-between gap-3 pt-2"
      >
        {prevRad ? (
          <Link
            to={getRadicalCanonicalPath(prevRad)}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>
              #{prevRad.number} {prevRad.character} ({prevRad.hanViet})
            </span>
          </Link>
        ) : (
          <span />
        )}

        {nextRad && (
          <Link
            to={getRadicalCanonicalPath(nextRad)}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
          >
            <span>
              #{nextRad.number} {nextRad.character} ({nextRad.hanViet})
            </span>
            <ArrowRight className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </Link>
        )}
      </nav>
    </article>
  );
};
