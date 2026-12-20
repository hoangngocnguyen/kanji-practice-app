import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  Compass,
  HelpCircle,
  Layers3,
  MessageSquareQuote,
  Volume2,
} from 'lucide-react';
import { KanjiDetail, KanjiExample } from '../types/kanji';
import { KanjiDecomposition } from '../types/radical';
import {
  extractKanjiFromSlug,
  findRadicalBySlugOrParam,
  getJlptCanonicalPath,
  getKanjiCanonicalPath,
  getRadicalCanonicalPath,
  normalizeJlptUpper,
} from '../utils/seoSlug';
import { buildKanjiPageSeo } from '../utils/seoMetadata';
import { getKanjiInfo, KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { getKanjiDecomposition, RADICALS_LIST } from '../data/radicalsData';
import { fetchAndDecomposeKanji } from '../utils/kanjiSubElementParser';
import {
  fetchSupplementCompoundsForKanji,
  getCachedSupplementCompounds,
  getFullKanjiDetail,
  mergeKanjiDetails,
} from '../utils/kanjiApi';
import {
  catalogEntryToKanjiDetail,
  getStaticCompoundsForKanji,
  getStaticSentencesForKanji,
  KanjiCatalogEntry,
  KanjiExampleSentence,
  loadKanjiCompoundsStatic,
  loadKanjiJoyoCatalog,
  loadKanjiSentencesStatic,
} from '../services/kanjiLevelService';
import { isKanjiChar } from '../utils/kanji';
import { getJlptBadgeClass } from '../utils/colorUtils';
import { speakJapanese } from '../utils/speech';
import { KanjiInlinePracticeBox } from '../components/KanjiInlinePracticeBox';
import { MnemonicStoryCard } from '../components/MnemonicStoryCard';
import { KanjiRadicalTree } from '../components/KanjiRadicalTree';
import { PracticeDecoderPanel } from '../components/PracticeDecoderPanel';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { getRadicalDisplayName } from '../data/radicalsEn';

export const KanjiDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isEn, toLocalePath, plural } = useLocale();
  const [enReady, setEnReady] = useState(false);

  useEffect(() => {
    if (!isEn) return;
    let active = true;
    preloadEnglishMeanings().then(() => { if (active) setEnReady(true); }).catch(() => {});
    return () => { active = false; };
  }, [isEn]);

  const kanji = useMemo(() => extractKanjiFromSlug(slug), [slug]);

  const rawDecodedSlug = useMemo(() => {
    if (!slug) return '';
    try {
      return decodeURIComponent(slug).trim();
    } catch {
      return slug.trim();
    }
  }, [slug]);

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [detail, setDetail] = useState<KanjiDetail | null>(null);
  const [decomposition, setDecomposition] = useState<KanjiDecomposition | null>(null);
  const [staticCompounds, setStaticCompounds] = useState<KanjiExample[]>([]);
  const [supplementCompounds, setSupplementCompounds] = useState<KanjiExample[]>([]);
  const [sentences, setSentences] = useState<KanjiExampleSentence[]>([]);

  useEffect(() => {
    if (!kanji) return;
    let active = true;

    const initialDict = KANJI_DICTIONARY[kanji] || getKanjiInfo(kanji);
    setDetail(initialDict);
    setDecomposition(
      getKanjiDecomposition(
        kanji,
        initialDict?.hanViet || SINO_VIETNAMESE_MAP[kanji] || ''
      )
    );
    setSupplementCompounds(getCachedSupplementCompounds(kanji) || []);
    setStaticCompounds([]);
    setSentences([]);

    Promise.all([
      loadKanjiJoyoCatalog().catch(() => [] as KanjiCatalogEntry[]),
      loadKanjiCompoundsStatic().catch(() => ({})),
      loadKanjiSentencesStatic().catch(() => ({})),
    ]).then(([catalogRows]) => {
      if (!active) return;
      setCatalog(catalogRows);

      const entry = catalogRows.find((e) => e.c === kanji);
      if (entry) {
        const entryDetail = catalogEntryToKanjiDetail(entry);
        setDetail((prev) => mergeKanjiDetails(entryDetail, prev) || entryDetail);
      }

      setStaticCompounds(getStaticCompoundsForKanji(kanji, 10));
      setSentences(getStaticSentencesForKanji(kanji, 4));
    });

    getFullKanjiDetail(kanji)
      .then((loaded) => {
        if (!active) return;
        setDetail((prev) => mergeKanjiDetails(loaded, prev) || loaded);
      })
      .catch(() => {});

    const hvGuess =
      initialDict?.hanViet || SINO_VIETNAMESE_MAP[kanji] || '';
    fetchAndDecomposeKanji(kanji, hvGuess)
      .then((decomp) => {
        if (active) setDecomposition(decomp);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [kanji]);

  const catalogEntry = useMemo(
    () => (kanji ? catalog.find((e) => e.c === kanji) : undefined),
    [catalog, kanji]
  );

  const mergedCompounds = useMemo<KanjiExample[]>(() => {
    if (!kanji) return [];
    const list: KanjiExample[] = [];
    const seen = new Set<string>();

    const pushList = (items?: KanjiExample[]) => {
      if (!Array.isArray(items)) return;
      for (const item of items) {
        const w = (item?.word || '').trim();
        if (!w || seen.has(w)) continue;
        seen.add(w);
        list.push(item);
        if (list.length >= 10) break;
      }
    };

    pushList(detail?.examples);
    pushList(staticCompounds);
    pushList(supplementCompounds);
    return list.slice(0, 10);
  }, [kanji, detail?.examples, staticCompounds, supplementCompounds]);

  useEffect(() => {
    if (!kanji) return;
    if (mergedCompounds.length >= 6) return;
    let active = true;

    fetchSupplementCompoundsForKanji(kanji, 8)
      .then((extra) => {
        if (active && extra.length > 0) {
          setSupplementCompounds(extra);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [kanji, mergedCompounds.length]);

  const resolvedHanViet = useMemo(() => {
    if (!kanji) return '';
    return (
      catalogEntry?.hv ||
      detail?.hanViet ||
      SINO_VIETNAMESE_MAP[kanji] ||
      'CHƯA RÕ'
    )
      .trim()
      .toUpperCase();
  }, [kanji, catalogEntry?.hv, detail?.hanViet]);

  const resolvedJlpt = useMemo(
    () => normalizeJlptUpper(catalogEntry?.lv || detail?.jlpt) || 'N5',
    [catalogEntry?.lv, detail?.jlpt]
  );

  const resolvedStrokeCount = useMemo(
    () => catalogEntry?.st || detail?.strokeCount || 1,
    [catalogEntry?.st, detail?.strokeCount]
  );

  const resolvedMeanings = useMemo(() => {
    if (isEn) {
      const en = kanji ? getEnglishMeaningsSync(kanji) : [];
      if (en.length > 0) return en;
      return enReady ? ['Updating...'] : ['Loading...'];
    }
    if (detail?.meanings && detail.meanings.length > 0) return detail.meanings;
    if (catalogEntry?.vi && catalogEntry.vi.length > 0) return catalogEntry.vi;
    return ['Đang cập nhật'];
  }, [isEn, enReady, kanji, detail?.meanings, catalogEntry?.vi]);

  const resolvedOn = useMemo(() => {
    if (detail?.on && detail.on.length > 0) return detail.on;
    if (catalogEntry?.on && catalogEntry.on.length > 0) return catalogEntry.on;
    return [];
  }, [detail?.on, catalogEntry?.on]);

  const resolvedKun = useMemo(() => {
    if (detail?.kun && detail.kun.length > 0) return detail.kun;
    if (catalogEntry?.kun && catalogEntry.kun.length > 0) return catalogEntry.kun;
    return [];
  }, [detail?.kun, catalogEntry?.kun]);

  const radicalsSummary = useMemo(() => {
    if (!decomposition) return detail?.radical || (isEn ? 'Basic' : 'Cơ bản');
    if (decomposition.components.length > 0) {
      return decomposition.components
        .map((c) => {
          if (isEn) {
            const enName = getRadicalDisplayName(c, 'en');
            return enName ? `${c.radical} (${enName})` : c.radical;
          }
          return c.hanViet ? `${c.radical} (${c.hanViet})` : c.radical;
        })
        .join(', ');
    }
    return decomposition.primaryRadical || (isEn ? 'Basic' : 'Cơ bản');
  }, [decomposition, detail?.radical, isEn]);

  const seoSummary = useMemo(() => {
    if (!kanji) return null;
    return buildKanjiPageSeo({
      kanji,
      hanViet: resolvedHanViet,
      meanings: resolvedMeanings,
      on: resolvedOn,
      kun: resolvedKun,
      strokeCount: resolvedStrokeCount,
      jlpt: resolvedJlpt,
      radicalsSummary,
    });
  }, [
    kanji,
    resolvedHanViet,
    resolvedMeanings,
    resolvedOn,
    resolvedKun,
    resolvedStrokeCount,
    resolvedJlpt,
    radicalsSummary,
  ]);

  const primaryRadicalObj = useMemo(() => {
    const firstRadChar = decomposition?.components?.[0]?.radical;
    if (firstRadChar) {
      const found = findRadicalBySlugOrParam(firstRadChar);
      if (found) return found;
    }
    if (detail?.radical) {
      const found = findRadicalBySlugOrParam(detail.radical);
      if (found) return found;
    }
    return RADICALS_LIST.find((r) => r.character === kanji) || null;
  }, [decomposition, detail?.radical, kanji]);

  const relatedSameRadical = useMemo(() => {
    if (!kanji || !primaryRadicalObj) return [];
    const pool = new Set<string>(primaryRadicalObj.examples);
    for (const [ch, dictItem] of Object.entries(KANJI_DICTIONARY)) {
      if (
        dictItem.radical?.includes(primaryRadicalObj.character) ||
        dictItem.radical?.includes(primaryRadicalObj.hanViet)
      ) {
        pool.add(ch);
      }
      if (pool.size >= 16) break;
    }
    pool.delete(kanji);
    return Array.from(pool).slice(0, 12);
  }, [kanji, primaryRadicalObj]);

  const relatedSameLevel = useMemo(() => {
    if (!kanji || catalog.length === 0) return [];
    const inLevel = catalog.filter((e) => e.lv === resolvedJlpt && e.c !== kanji);
    const currentIdx = catalog.findIndex((e) => e.c === kanji);
    if (currentIdx >= 0) {
      const sameIdx = inLevel.findIndex((e) => e.fr > (catalog[currentIdx]?.fr || 0));
      const start = Math.max(0, (sameIdx >= 0 ? sameIdx : 0) - 4);
      return inLevel.slice(start, start + 12);
    }
    return inLevel.slice(0, 12);
  }, [kanji, catalog, resolvedJlpt]);

  // Redirect to search if slug has no Kanji character
  if (!kanji) {
    return <Navigate to={toLocalePath('/search')} replace />;
  }

  // Canonicalize Han-Viet or multi-char slugs (e.g. /kanji/huu-休 -> /kanji/休)
  if (rawDecodedSlug !== kanji) {
    return <Navigate to={toLocalePath(getKanjiCanonicalPath(kanji))} replace />;
  }

  const codePoint = kanji.codePointAt(0) ?? kanji.charCodeAt(0);
  const hex = codePoint.toString(16).toLowerCase().padStart(5, '0');
  const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;

  const faqItems = isEn
    ? [
        {
          q: `What does ${kanji} mean?`,
          a: `The kanji ${kanji} means: ${resolvedMeanings.join(', ')}.`,
        },
        {
          q: `How many strokes does ${kanji} have?`,
          a: `${kanji} has ${resolvedStrokeCount} ${plural(resolvedStrokeCount, 'stroke', 'strokes', 'nét')} in standard KanjiVG stroke order. Watch the animation or practice tracing directly above.`,
        },
        {
          q: `What JLPT level is ${kanji}?`,
          a: `${kanji} belongs to JLPT ${resolvedJlpt} in the 2,136 Jōyō Kanji set.`,
        },
        {
          q: `What are the On'yomi, Kun'yomi, and radical of ${kanji}?`,
          a: `Components: ${radicalsSummary}. On'yomi: ${resolvedOn.length > 0 ? resolvedOn.join(', ') : 'None'}; Kun'yomi: ${resolvedKun.length > 0 ? resolvedKun.join(', ') : 'None'}.`,
        },
      ]
    : [
        {
          q: `Chữ ${kanji} (${resolvedHanViet}) có nghĩa là gì?`,
          a: `Chữ ${kanji} có âm Hán-Việt là ${resolvedHanViet}, mang nghĩa tiếng Việt là: ${resolvedMeanings.join(', ')}.`,
        },
        {
          q: `Chữ ${kanji} có bao nhiêu nét và cách viết như thế nào?`,
          a: `Chữ ${kanji} gồm ${resolvedStrokeCount} nét chuẩn thứ tự KanjiVG. Bạn có thể xem hoạt ảnh từng nét và luyện viết chấm điểm trực tiếp ngay trong khung tập viết ở trên.`,
        },
        {
          q: `Chữ ${kanji} thuộc JLPT N mấy?`,
          a: `Chữ ${kanji} (${resolvedHanViet}) nằm trong danh mục JLPT ${resolvedJlpt} thuộc bộ 2.136 chữ Jōyō Kanji thông dụng.`,
        },
        {
          q: `Bộ thủ và âm On, âm Kun của chữ ${kanji} là gì?`,
          a: `Chữ ${kanji} có cấu tạo bộ thủ ${radicalsSummary}. Âm Onyomi: ${resolvedOn.length > 0 ? resolvedOn.join(', ') : 'Không có'}; âm Kunyomi: ${resolvedKun.length > 0 ? resolvedKun.join(', ') : 'Không có'}.`,
        },
      ];

  return (
    <article className="w-full space-y-6 pb-10 animate-in fade-in duration-150">
      {/* Full-Width Editorial Header */}
      <header className="space-y-3">
        <nav
          aria-label={isEn ? 'Breadcrumb' : 'Điều hướng phân cấp'}
          className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
        >
          <Link to={toLocalePath('/')} className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
            {isEn ? 'Home' : 'Trang chủ'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            to={toLocalePath(getJlptCanonicalPath(resolvedJlpt))}
            className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
          >
            JLPT {resolvedJlpt}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-bold">
            {isEn ? `Kanji ${kanji}` : `Chữ ${kanji} (${resolvedHanViet})`}
          </span>
        </nav>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              to={toLocalePath(getJlptCanonicalPath(resolvedJlpt))}
              className={`px-2.5 py-0.5 rounded-lg border font-bold transition-opacity hover:opacity-85 ${getJlptBadgeClass(
                resolvedJlpt
              )}`}
            >
              JLPT {resolvedJlpt}
            </Link>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {resolvedStrokeCount} {plural(resolvedStrokeCount, 'stroke', 'strokes', 'nét')}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-400">U+{hex.toUpperCase()}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug text-balance">
            {isEn
              ? `${kanji} — ${resolvedMeanings[0] || 'Kanji'} (Stroke Order & Meaning)`
              : seoSummary?.h1 || `Cách viết và ý nghĩa chữ ${kanji} (${resolvedHanViet})`}
          </h1>
        </div>
      </header>

      {/* Main 5:7 Equal-Height Hero + Inline Practice Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left (5/12): Clean Specimen & Lexical Summary Card */}
        <div className="lg:col-span-5 flex">
          <div className="w-full bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 flex flex-col gap-4">
            {/* Upper Specimen (with top-right audio icon) + Han-Viet & Meaning */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => speakJapanese(kanji)}
                className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-teal-50/40 dark:bg-teal-950/60 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200/90 dark:border-teal-800/70 hover:border-teal-500 flex items-center justify-center shrink-0 cursor-pointer group transition-colors"
                title={isEn ? `Listen to ${kanji}` : `Nghe phát âm chữ ${kanji}`}
                aria-label={isEn ? `Listen to ${kanji}` : `Nghe phát âm chữ ${kanji}`}
              >
                <span
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-white/95 dark:bg-[#131c2e] border border-teal-200/80 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 group-hover:text-teal-800 group-hover:border-teal-400 flex items-center justify-center shadow-2xs transition-colors"
                  aria-hidden="true"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </span>
                <span className="font-kanji font-black text-6xl sm:text-7xl text-teal-800 dark:text-teal-300 group-hover:scale-105 transition-transform leading-none">
                  {kanji}
                </span>
              </button>

              <div className="flex-1 min-w-0 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isEn ? 'Primary Meaning' : 'Âm Hán-Việt & Nghĩa chính'}
                </span>
                {!isEn && (
                  <div className="text-2xl font-black text-teal-900 dark:text-teal-200 uppercase tracking-tight leading-tight">
                    {resolvedHanViet}
                  </div>
                )}
                <p className={`${isEn ? 'text-lg font-black text-teal-900 dark:text-teal-200' : 'text-sm font-semibold text-slate-700 dark:text-slate-200'} leading-snug`}>
                  {resolvedMeanings.join(', ')}
                </p>
              </div>
            </div>

            {/* Onyomi & Kunyomi right below the top block */}
            <dl className="border-t border-slate-100 dark:border-slate-800 pt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isEn ? "On'yomi" : 'Âm Onyomi (Âm Hán)'}
                  </dt>
                  <dd className="font-kanji font-bold text-slate-900 dark:text-slate-100 text-base mt-1 leading-snug">
                    {resolvedOn.length > 0 ? resolvedOn.join('、 ') : (isEn ? 'None' : 'Không có')}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isEn ? "Kun'yomi" : 'Âm Kunyomi (Thuần Nhật)'}
                  </dt>
                  <dd className="font-kanji font-bold text-slate-900 dark:text-slate-100 text-base mt-1 leading-snug">
                    {resolvedKun.length > 0 ? resolvedKun.join('、 ') : (isEn ? 'None' : 'Không có')}
                  </dd>
                </div>
              </div>

              <div className="pt-4">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {isEn ? 'Primary Radical' : 'Bộ thủ chính'}
                </dt>
                <dd className="font-bold text-slate-800 dark:text-slate-100 mt-1 flex flex-wrap items-center justify-between gap-2">
                  {primaryRadicalObj ? (
                    <Link
                      to={toLocalePath(getRadicalCanonicalPath(primaryRadicalObj))}
                      className="text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 hover:underline inline-flex items-center gap-1.5"
                    >
                      <span className="font-kanji font-black text-base">
                        {primaryRadicalObj.character}
                      </span>
                      <span>
                        ({isEn ? getRadicalDisplayName(primaryRadicalObj, 'en') : primaryRadicalObj.hanViet} · #{primaryRadicalObj.number})
                      </span>
                    </Link>
                  ) : (
                    <span>{decomposition?.primaryRadical || (isEn ? 'Basic' : 'Cơ bản')}</span>
                  )}
                  <span className="text-xs font-medium text-slate-400">
                    {decomposition?.components.length
                      ? `${decomposition.components.length} ${isEn ? 'components' : 'thành phần cấu tạo'}`
                      : `${resolvedStrokeCount} ${plural(resolvedStrokeCount, 'stroke', 'strokes', 'nét cơ bản')}`}
                  </span>
                </dd>
              </div>
            </dl>

            {/* Quick Compound Preview */}
            {mergedCompounds.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isEn ? 'Common compounds' : 'Từ ghép tiêu biểu'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {isEn ? `${mergedCompounds.length} words below` : `${mergedCompounds.length} từ bên dưới`}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {mergedCompounds.slice(0, 3).map((ex, idx) => (
                    <li
                      key={`${ex.word}-${idx}`}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-kanji font-bold text-sm text-slate-900 dark:text-slate-100 shrink-0">
                          {ex.word}
                        </span>
                        {ex.reading && (
                          <span className="font-kanji text-teal-800 dark:text-teal-300 font-medium shrink-0">
                            {ex.reading}
                          </span>
                        )}
                        {!isEn && (
                          <span className="text-slate-600 dark:text-slate-300 truncate">{ex.meaning}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(ex.word)}
                        className="p-1 rounded-md text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors shrink-0 cursor-pointer"
                        title={isEn ? `Listen to ${ex.word}` : `Nghe phát âm ${ex.word}`}
                        aria-label={isEn ? `Listen to ${ex.word}` : `Nghe phát âm ${ex.word}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right (7/12): Embedded Interactive Canvas + Animation Box */}
        <div className="lg:col-span-7 flex">
          <KanjiInlinePracticeBox
            kanji={kanji}
            hex={hex}
            svgUrl={svgUrl}
            defaultTab="practice"
          />
        </div>
      </section>

      {/* Radical Breakdown & Mnemonic Story */}
      {decomposition && (
        <section className="space-y-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers3 className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                <span>
                  {isEn ? `Radicals & Mnemonic for ${kanji}` : `Phân tích bộ thủ & Mẹo nhớ chữ ${kanji}`}
                </span>
              </h2>

              <Link
                to={toLocalePath(`/radicals?tab=workshop&kanji=${encodeURIComponent(kanji)}`)}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 hover:underline"
              >
                {isEn ? 'Open in Radical Workshop →' : 'Mở trong Xưởng ghép chữ →'}
              </Link>
            </div>

            {/* Internal Links for Constituent Components / Radicals */}
            {decomposition.components.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {decomposition.components.map((comp, idx) => {
                  const matchedRad = findRadicalBySlugOrParam(comp.radical);
                  const targetPath = toLocalePath(
                    matchedRad
                      ? getRadicalCanonicalPath(matchedRad)
                      : isKanjiChar(comp.radical)
                        ? getKanjiCanonicalPath(comp.radical)
                        : '/bo-thu'
                  );
                  return (
                    <Link
                      key={`${comp.radical}-${idx}`}
                      to={targetPath}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 transition-colors"
                    >
                      <span className="font-kanji font-black text-xl text-teal-800 dark:text-teal-300 leading-none">
                        {comp.radical}
                      </span>
                      <div className="text-xs leading-tight">
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">
                          {isEn
                            ? getRadicalDisplayName(matchedRad || comp, 'en')
                            : comp.hanViet || matchedRad?.hanViet || 'Thành phần'}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isEn
                            ? `${comp.strokeCount} ${plural(comp.strokeCount, 'stroke', 'strokes', 'nét')}`
                            : comp.meaning || matchedRad?.meaning || `${comp.strokeCount} nét`}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            <MnemonicStoryCard decomposition={decomposition} meaning={resolvedMeanings[0]} />

            <KanjiRadicalTree
              decomposition={decomposition}
              onSelectKanji={(ch) => navigate(toLocalePath(getKanjiCanonicalPath(ch)))}
              onSelectRadical={(radChar) => {
                const rad = findRadicalBySlugOrParam(radChar);
                navigate(toLocalePath(rad ? getRadicalCanonicalPath(rad) : '/bo-thu'));
              }}
            />

            {!isEn && (
              <PracticeDecoderPanel
                mode="phonology"
                kanji={kanji}
                hanViet={resolvedHanViet}
                onReadings={resolvedOn}
                kunReadings={resolvedKun}
                primaryRadicalChar={decomposition.components?.[0]?.radical}
                onSelectNestedKanji={(ch) => navigate(toLocalePath(getKanjiCanonicalPath(ch)))}
                onCloseModal={() => {}}
              />
            )}
          </div>
        </section>
      )}

      {/* Compound Words Table (5-10 Common Words) */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>
              {isEn
                ? `Common words with ${kanji} (${mergedCompounds.length})`
                : `Từ ghép chứa chữ ${kanji} phổ biến (${mergedCompounds.length})`}
            </span>
          </h2>
          <span className="text-xs text-slate-400">
            {isEn ? 'Click any Kanji to open its page' : 'Bấm từng chữ Hán trong từ để xem chi tiết'}
          </span>
        </div>

        {mergedCompounds.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/80">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">
                  <th className="py-2.5 px-3.5">{isEn ? 'Word' : 'Từ vựng'}</th>
                  <th className="py-2.5 px-3.5">{isEn ? 'Reading' : 'Cách đọc'}</th>
                  {!isEn && <th className="py-2.5 px-3.5 hidden sm:table-cell">Âm Hán-Việt</th>}
                  {!isEn && <th className="py-2.5 px-3.5">Nghĩa tiếng Việt</th>}
                  <th className="py-2.5 px-3 text-right">{isEn ? 'Listen' : 'Nghe'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mergedCompounds.map((ex, idx) => (
                  <tr key={`${ex.word}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors">
                    <td className="py-2.5 px-3.5 font-kanji font-bold text-base text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {Array.from(ex.word).map((ch, cIdx) =>
                        isKanjiChar(ch) && ch !== kanji ? (
                          <Link
                            key={cIdx}
                            to={toLocalePath(getKanjiCanonicalPath(ch))}
                            className="text-teal-800 dark:text-teal-300 hover:underline decoration-teal-400 underline-offset-4"
                            title={isEn ? `View ${ch}` : `Xem chi tiết chữ ${ch}`}
                          >
                            {ch}
                          </Link>
                        ) : (
                          <span
                            key={cIdx}
                            className={ch === kanji ? 'text-teal-700 dark:text-teal-400 font-black' : ''}
                          >
                            {ch}
                          </span>
                        )
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 font-kanji text-teal-800 dark:text-teal-300 font-medium whitespace-nowrap">
                      {ex.reading || '—'}
                    </td>
                    {!isEn && (
                      <td className="py-2.5 px-3.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase hidden sm:table-cell">
                        {ex.hanViet || '—'}
                      </td>
                    )}
                    {!isEn && <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-200">{ex.meaning}</td>}
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => speakJapanese(ex.word)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
                        title={isEn ? `Listen to ${ex.word}` : `Nghe phát âm ${ex.word}`}
                        aria-label={isEn ? `Listen to ${ex.word}` : `Nghe phát âm ${ex.word}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
            {isEn
              ? `${kanji} is typically used standalone or in specialized vocabulary.`
              : `Chữ ${kanji} thường dùng độc lập hoặc kết hợp trong các văn bản chuyên ngành.`}
          </p>
        )}
      </section>

      {/* Example Sentences */}
      {sentences.length > 0 && (
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-3.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>{isEn ? `Example sentences with ${kanji}` : `Câu ví dụ thực tế với chữ ${kanji}`}</span>
          </h2>

          <div className="space-y-2.5">
            {sentences.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-kanji font-bold text-slate-900 dark:text-slate-100 text-base leading-snug">
                    {s.jp}
                  </p>
                  {s.kana && (
                    <p className="font-kanji text-xs text-teal-800 dark:text-teal-300">{s.kana}</p>
                  )}
                  {!isEn && <p className="text-sm text-slate-600 dark:text-slate-300">{s.vi}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => speakJapanese(s.jp)}
                  className="p-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 transition-colors shrink-0 cursor-pointer"
                  title={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                  aria-label={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section matching Schema.org FAQPage */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-3.5">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-teal-700 dark:text-teal-400" />
          <span>
            {isEn ? `Frequently Asked Questions about ${kanji}` : `Câu hỏi thường gặp về chữ ${kanji} (${resolvedHanViet})`}
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {faqItems.map((faq, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{faq.q}</h3>
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Internal Cross-Links: Same Radical & Same JLPT Level */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {primaryRadicalObj && relatedSameRadical.length > 0 && (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>
                  {isEn
                    ? `Kanji sharing ${primaryRadicalObj.character} (${getRadicalDisplayName(primaryRadicalObj, 'en')})`
                    : `Chữ cùng bộ ${primaryRadicalObj.character} (${primaryRadicalObj.hanViet})`}
                </span>
              </h2>
              <Link
                to={toLocalePath(getRadicalCanonicalPath(primaryRadicalObj))}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
              >
                {isEn ? `Explore ${primaryRadicalObj.character} →` : `Xem bộ ${primaryRadicalObj.hanViet} →`}
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {relatedSameRadical.map((ch) => (
                <Link
                  key={ch}
                  to={toLocalePath(getKanjiCanonicalPath(ch))}
                  className="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 flex items-center justify-center font-kanji font-black text-xl text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
                  title={isEn ? `View ${ch}` : `Xem chữ ${ch}`}
                >
                  {ch}
                </Link>
              ))}
            </div>
          </div>
        )}

        {relatedSameLevel.length > 0 && (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>{isEn ? `More JLPT ${resolvedJlpt} Kanji` : `Chữ Kanji JLPT ${resolvedJlpt} khác`}</span>
              </h2>
              <Link
                to={toLocalePath(getJlptCanonicalPath(resolvedJlpt))}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
              >
                {isEn ? `All ${resolvedJlpt} →` : `Trọn bộ ${resolvedJlpt} →`}
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {relatedSameLevel.map((entry) => (
                <Link
                  key={entry.c}
                  to={toLocalePath(getKanjiCanonicalPath(entry.c))}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 flex items-center gap-1.5 transition-colors"
                >
                  <span className="font-kanji font-black text-lg text-slate-900 dark:text-slate-100">
                    {entry.c}
                  </span>
                  {!isEn && (
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                      {entry.hv}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </article>
  );
};
