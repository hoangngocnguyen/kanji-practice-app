import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  Loader2,
  PenTool,
  PlayCircle,
  Repeat1,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  DictionaryWordEntry,
  translatePosListToVi,
} from '../services/dictionaryService';
import { KanjiSearchDocument } from '../services/kanjiReverseSearchService';
import { KanjiSvgView } from './KanjiSvgView';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { InteractiveKanjiText } from './vocab/InteractiveKanjiText';
import { speakJapanese } from '../utils/speech';
import { japaneseToFullRomaji } from '../utils/romajiConverter';

interface DictionaryWordDetailViewProps {
  activeWord: DictionaryWordEntry;
  otherWords: DictionaryWordEntry[];
  relatedKanji: KanjiSearchDocument[];
  kanjiDocMap: Map<string, KanjiSearchDocument>;
  isLoadingOnline: boolean;
  onSelectWord: (entry: DictionaryWordEntry) => void;
  onSaveVocab: (entry: DictionaryWordEntry) => void;
  onSaveKanji: (doc: KanjiSearchDocument) => void;
  onInspectKanji: (doc: KanjiSearchDocument) => void;
}

type StrokeAnimMode = 'off' | 'once' | 'infinite';

export const DictionaryWordDetailView: React.FC<DictionaryWordDetailViewProps> = ({
  activeWord,
  otherWords,
  relatedKanji,
  kanjiDocMap,
  isLoadingOnline,
  onSelectWord,
  onSaveVocab,
  onSaveKanji,
  onInspectKanji,
}) => {
  const [showFurigana, setShowFurigana] = useState(true);
  const [showRomaji, setShowRomaji] = useState(false);
  const [expandEnSenses, setExpandEnSenses] = useState(false);
  const [animStateMap, setAnimStateMap] = useState<
    Record<string, { animKey: number; mode: StrokeAnimMode }>
  >({});

  const constituentKanjiDocs = useMemo<KanjiSearchDocument[]>(() => {
    return activeWord.kanjiChars
      .map((ch) => kanjiDocMap.get(ch))
      .filter((d): d is KanjiSearchDocument => Boolean(d));
  }, [activeWord.kanjiChars, kanjiDocMap]);

  const hasKanjiInWord = Boolean(activeWord.reading && activeWord.reading !== activeWord.word);
  const visibleEnSenses = expandEnSenses
    ? activeWord.sensesEn
    : activeWord.sensesEn.slice(0, activeWord.meaningsVi.length > 0 ? 2 : 5);

  const uniqueHeaderPos = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const pos of activeWord.partsOfSpeech) {
      const clean = pos.trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      list.push(clean);
      if (list.length >= 2) break;
    }
    return list;
  }, [activeWord.partsOfSpeech]);

  const handleToggleStrokeReplay = (e: React.MouseEvent, kanjiChar: string) => {
    e.stopPropagation();
    setAnimStateMap((prev) => {
      const curr = prev[kanjiChar] || { animKey: 0, mode: 'off' as StrokeAnimMode };
      const nextMode: StrokeAnimMode = curr.mode === 'once' ? 'infinite' : 'once';
      return {
        ...prev,
        [kanjiChar]: {
          animKey: curr.animKey + 1,
          mode: nextMode,
        },
      };
    });
  };

  const renderKanjiCard = (doc: KanjiSearchDocument, compact = false) => {
    const animState = animStateMap[doc.kanji] || { animKey: 0, mode: 'off' as StrokeAnimMode };
    const hex = (doc.kanji.codePointAt(0) ?? doc.kanji.charCodeAt(0))
      .toString(16)
      .toLowerCase()
      .padStart(5, '0');
    const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
    const primaryMeaning = (doc.meanings || [])[0] || '';
    const hasLevel = Boolean(doc.level && doc.level !== 'EXT');

    if (compact) {
      // Mobile horizontal scroll card: large crisp SVG + corner replay icon + unboxed info
      return (
        <div
          key={doc.kanji}
          className="w-[144px] shrink-0 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 bg-white dark:bg-[#131c2e] p-2.5 flex flex-col items-center gap-2 transition-colors"
        >
          <div className="relative w-24 h-24 shrink-0">
            <button
              type="button"
              onClick={() => onInspectKanji(doc)}
              className="w-full h-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex items-center justify-center cursor-pointer relative group"
              title={`Xem chi tiết & luyện viết chữ ${doc.kanji}`}
              aria-label={`Xem chi tiết chữ ${doc.kanji}`}
            >
              <KanjiGridOverlay type="tian" />
              <KanjiSvgView
                svgUrl={svgUrl}
                kanji={doc.kanji}
                className="relative z-10 w-[86px] h-[86px] object-contain"
                loopMode={animState.mode}
                animKey={animState.animKey}
              />
            </button>

            <button
              type="button"
              onClick={(e) => handleToggleStrokeReplay(e, doc.kanji)}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 shadow-xs text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 flex items-center justify-center cursor-pointer z-20 transition-colors"
              title={
                animState.mode === 'infinite'
                  ? 'Đang lặp nét · Bấm để phát 1 lần'
                  : 'Phát nét viết SVG'
              }
              aria-label={`Phát nét viết chữ ${doc.kanji}`}
            >
              {animState.mode === 'infinite' ? (
                <Repeat1 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              ) : animState.mode === 'once' ? (
                <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              ) : (
                <PlayCircle className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onInspectKanji(doc)}
            className="w-full text-center cursor-pointer min-w-0 space-y-0.5"
          >
            <div className="flex items-baseline justify-center gap-1.5">
              <span className="text-xs font-extrabold text-teal-800 dark:text-teal-300 uppercase truncate">
                {doc.hanViet || doc.kanji}
              </span>
              {hasLevel && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {doc.level}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {doc.strokeCount > 0 ? `${doc.strokeCount} nét` : ''}
              {doc.strokeCount > 0 && primaryMeaning ? ' · ' : ''}
              {primaryMeaning}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSaveKanji(doc)}
            className="w-full min-h-[34px] px-2.5 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            title={`Lưu chữ ${doc.kanji} vào thư mục Kanji SRS`}
          >
            <FolderPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Lưu</span>
          </button>
        </div>
      );
    }

    // Desktop right-column card: dominant large SVG stroke diagram + corner replay icon
    return (
      <div
        key={doc.kanji}
        className="py-3.5 first:pt-1 last:pb-1 flex items-center gap-4 group"
      >
        <div className="relative w-28 h-28 shrink-0">
          <button
            type="button"
            onClick={() => onInspectKanji(doc)}
            className="w-full h-full rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/40 dark:hover:bg-teal-950/60 border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 overflow-hidden flex items-center justify-center cursor-pointer relative transition-colors"
            title={`Xem chi tiết & luyện viết chữ ${doc.kanji}`}
            aria-label={`Xem nét viết chữ ${doc.kanji}`}
          >
            <KanjiGridOverlay type="tian" />
            <KanjiSvgView
              svgUrl={svgUrl}
              kanji={doc.kanji}
              className="relative z-10 w-[102px] h-[102px] object-contain"
              loopMode={animState.mode}
              animKey={animState.animKey}
            />
          </button>

          <button
            type="button"
            onClick={(e) => handleToggleStrokeReplay(e, doc.kanji)}
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 shadow-xs text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 flex items-center justify-center cursor-pointer z-20 transition-colors"
            title={
              animState.mode === 'infinite'
                ? 'Đang lặp nét · Bấm để phát 1 lần'
                : 'Phát nét viết SVG'
            }
            aria-label={`Phát nét viết chữ ${doc.kanji}`}
          >
            {animState.mode === 'infinite' ? (
              <Repeat1 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            ) : animState.mode === 'once' ? (
              <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            ) : (
              <PlayCircle className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5 self-stretch py-0.5">
          <button
            type="button"
            onClick={() => onInspectKanji(doc)}
            className="text-left block w-full cursor-pointer space-y-1 min-w-0"
          >
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100 group-hover:text-teal-700 leading-none transition-colors">
                {doc.kanji}
              </span>
              <span className="text-xs font-extrabold text-teal-800 dark:text-teal-300 uppercase tracking-tight">
                {doc.hanViet || '—'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {hasLevel && <span className="font-semibold text-slate-700 dark:text-slate-200">{doc.level}</span>}
              {hasLevel && doc.strokeCount > 0 && <span aria-hidden="true">·</span>}
              {doc.strokeCount > 0 && <span>{doc.strokeCount} nét</span>}
            </div>

            {primaryMeaning && (
              <div className="text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 line-clamp-2 leading-snug">
                {primaryMeaning}
              </div>
            )}
          </button>

          <div>
            <button
              type="button"
              onClick={() => onSaveKanji(doc)}
              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              title={`Lưu chữ ${doc.kanji} vào thư mục Kanji SRS`}
            >
              <FolderPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Lưu chữ</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(310px,1fr)] gap-4 sm:gap-5 items-start">
      {/* LEFT PRIMARY COLUMN: Word Hero + Meanings + Examples + Related Words */}
      <div className="space-y-4 min-w-0">
        {/* Word Hero + Meanings */}
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3.5">
            <div className="space-y-1.5 min-w-0 flex-1">
              {/* Furigana stacked cleanly above clickable Kanji headline */}
              {hasKanjiInWord && showFurigana && (
                <div className="text-sm sm:text-base font-semibold text-teal-700 dark:text-teal-400 leading-none select-none pl-0.5">
                  {activeWord.reading}
                </div>
              )}

              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1.5">
                <h2 className="font-kanji text-4xl sm:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                  <InteractiveKanjiText
                    text={activeWord.word}
                    stripCloze={false}
                    contextCharsOverride={activeWord.kanjiChars}
                    kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50/80 dark:hover:bg-teal-950/60 rounded-lg px-0.5 transition-colors cursor-pointer underline decoration-teal-200/80 decoration-2 underline-offset-4"
                  />
                </h2>

                <button
                  type="button"
                  onClick={() => speakJapanese(activeWord.reading || activeWord.word)}
                  className="w-10 h-10 rounded-full hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
                  title="Nghe phát âm tiếng Nhật"
                  aria-label="Nghe phát âm tiếng Nhật"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              {/* Clean unboxed reading & metadata line */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {activeWord.hanViet && (
                  <span className="font-extrabold text-teal-800 dark:text-teal-300 uppercase tracking-tight">
                    {activeWord.hanViet}
                  </span>
                )}
                {hasKanjiInWord && !showFurigana && (
                  <>
                    {activeWord.hanViet && <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>}
                    <span className="text-slate-700 dark:text-slate-200 font-medium">{activeWord.reading}</span>
                  </>
                )}
                {activeWord.romaji && (
                  <>
                    {(activeWord.hanViet || (hasKanjiInWord && !showFurigana)) && (
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    )}
                    <span className="text-slate-500 dark:text-slate-400 font-medium">/{activeWord.romaji}/</span>
                  </>
                )}
                {activeWord.jlpt && (
                  <>
                    {(activeWord.hanViet || activeWord.romaji || (hasKanjiInWord && !showFurigana)) && (
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    )}
                    <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">{activeWord.jlpt}</span>
                  </>
                )}
                {uniqueHeaderPos.length > 0 && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    <span>{uniqueHeaderPos.join(', ')}</span>
                  </>
                )}
              </div>
            </div>

            {/* Single Primary Action */}
            <div className="shrink-0 sm:pt-1">
              <button
                type="button"
                onClick={() => onSaveVocab(activeWord)}
                className="w-full sm:w-auto justify-center min-h-[42px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
              >
                <BookMarked className="w-4 h-4 shrink-0" />
                <span>Lưu từ vựng</span>
              </button>
            </div>
          </div>

          {/* Mobile horizontal Kanji stroke strip directly below Hero */}
          {constituentKanjiDocs.length > 0 && (
            <div className="lg:hidden pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Kanji trong từ ({constituentKanjiDocs.length})</span>
              </div>
              <div className="flex items-stretch gap-3 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
                {constituentKanjiDocs.map((doc) => renderKanjiCard(doc, true))}
              </div>
            </div>
          )}

          {/* Meanings Section (clean, zero source labels) */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide">
                Nghĩa &amp; cách dùng
              </h3>
              {isLoadingOnline && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang tải thêm...
                </span>
              )}
            </div>

            {activeWord.meaningsVi.length > 0 && (
              <ol className="space-y-1.5 text-[15px] sm:text-base text-slate-900 dark:text-slate-100">
                {activeWord.meaningsVi.map((m, idx) => (
                  <li key={idx} className="flex items-baseline gap-2.5 leading-relaxed">
                    <span className="text-xs font-extrabold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                      {idx + 1}.
                    </span>
                    <span className="font-semibold">{m}</span>
                  </li>
                ))}
              </ol>
            )}

            {visibleEnSenses.length > 0 && (
              <div
                className={`space-y-2 ${
                  activeWord.meaningsVi.length > 0
                    ? 'pt-3 border-t border-slate-100 dark:border-slate-800'
                    : ''
                }`}
              >
                <ol className="space-y-2">
                  {visibleEnSenses.map((sense, idx) => {
                    const dedupedPos = translatePosListToVi(sense.partsOfSpeech, 2);
                    return (
                      <li key={idx} className="space-y-0.5 text-sm text-slate-700 dark:text-slate-200">
                        <div className="flex items-baseline gap-2 leading-relaxed">
                          <span className="text-xs font-bold text-slate-400 tabular-nums shrink-0">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            {dedupedPos.length > 0 && (
                              <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 mr-2">
                                {dedupedPos.join(' · ')}
                              </span>
                            )}
                            <span className="font-medium text-slate-800 dark:text-slate-100">
                              {sense.glosses.join('; ')}
                            </span>
                          </div>
                        </div>
                        {sense.info && (
                          <div className="pl-5 text-xs text-slate-500 dark:text-slate-400">{sense.info}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>

                {activeWord.sensesEn.length > (activeWord.meaningsVi.length > 0 ? 2 : 5) && (
                  <button
                    type="button"
                    onClick={() => setExpandEnSenses((v) => !v)}
                    className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 inline-flex items-center gap-1 cursor-pointer pt-1"
                  >
                    {expandEnSenses ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Thu gọn nghĩa</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>
                          Xem thêm {activeWord.sensesEn.length - visibleEnSenses.length} nghĩa
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {activeWord.otherForms && activeWord.otherForms.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Cách viết khác:</span>
                {activeWord.otherForms.map((alt, i) => (
                  <span key={i} className="inline-flex items-baseline gap-1">
                    {i > 0 && <span className="text-slate-300 dark:text-slate-600 mr-1.5" aria-hidden="true">·</span>}
                    <span className="font-kanji font-semibold text-slate-800 dark:text-slate-100">{alt.word}</span>
                    {alt.reading && alt.reading !== alt.word && (
                      <span className="text-slate-400">({alt.reading})</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Clean Example Sentences Section */}
        {activeWord.examples.length > 0 && (
          <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide">
                Câu ví dụ ({activeWord.examples.length})
              </h3>
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setShowFurigana((v) => !v)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    showFurigana
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  Furigana
                </button>
                <button
                  type="button"
                  onClick={() => setShowRomaji((v) => !v)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    showRomaji
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  Romaji
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeWord.examples.map((ex, idx) => (
                <div key={idx} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-kanji text-base sm:text-lg text-slate-900 dark:text-slate-100 leading-relaxed">
                      <InteractiveKanjiText
                        text={ex.jp}
                        stripCloze={false}
                        kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer"
                      />
                    </p>
                    {showFurigana && ex.kana && (
                      <p className="text-xs text-teal-700 dark:text-teal-400 leading-snug">{ex.kana}</p>
                    )}
                    {showRomaji && (
                      <p className="text-xs text-slate-400 leading-snug">
                        {japaneseToFullRomaji(ex.kana || ex.jp)}
                      </p>
                    )}
                    {ex.vi && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ex.vi}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakJapanese(ex.jp)}
                    className="w-9 h-9 rounded-full hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    title="Nghe câu ví dụ"
                    aria-label="Nghe câu ví dụ"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Vocabulary moved to the LEFT primary column */}
        {otherWords.length > 0 && (
          <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide">
              Từ vựng liên quan ({otherWords.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-slate-100 dark:divide-slate-800 sm:divide-y-0">
              {otherWords.slice(0, 14).map((w) => {
                const isSelected = w.id === activeWord.id;
                const gloss =
                  w.meaningsVi[0] || w.sensesEn[0]?.glosses.slice(0, 2).join(', ') || '';
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWord(w)}
                    className={`w-full py-2.5 sm:px-2.5 sm:border-b sm:border-slate-100 text-left flex items-baseline justify-between gap-3 transition-colors cursor-pointer sm:rounded-lg ${
                      isSelected ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200' : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-kanji text-[15px] font-bold text-slate-900 dark:text-slate-100 truncate">
                          {w.word}
                        </span>
                        {w.reading && w.reading !== w.word && (
                          <span className="text-xs text-teal-700 dark:text-teal-400 truncate">
                            {w.reading}
                          </span>
                        )}
                      </div>
                      {gloss && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{gloss}</div>
                      )}
                    </div>
                    {w.jlpt && (
                      <span className="text-[11px] font-semibold text-slate-400 shrink-0 tabular-nums">
                        {w.jlpt}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* RIGHT SECONDARY COLUMN (Sticky on Desktop): Focused solely on large Kanji strokes */}
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[76px]">
        {constituentKanjiDocs.length > 0 && (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1">
              <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide inline-flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Kanji trong từ</span>
              </h3>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {constituentKanjiDocs.length} chữ
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {constituentKanjiDocs.map((doc) => renderKanjiCard(doc, false))}
            </div>
          </div>
        )}

        {/* Related Kanji Fallback when word has no Kanji (e.g., kana-only) */}
        {constituentKanjiDocs.length === 0 && relatedKanji.length > 0 && (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-5 shadow-xs space-y-2">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide pb-1">
              Kanji gợi ý
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {relatedKanji.slice(0, 3).map((doc) => renderKanjiCard(doc, false))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
