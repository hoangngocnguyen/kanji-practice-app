import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FolderPlus,
  Loader2,
  PlayCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  DictionaryWordEntry,
  translatePosToVi,
} from '../services/dictionaryService';
import { KanjiSearchDocument } from '../services/kanjiReverseSearchService';
import { KanjiSvgView } from './KanjiSvgView';
import { KanjiGridOverlay } from './KanjiGridOverlay';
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
  const [copiedWord, setCopiedWord] = useState(false);
  const [replayKeys, setReplayKeys] = useState<Record<string, number>>({});

  const constituentKanjiDocs = useMemo<KanjiSearchDocument[]>(() => {
    return activeWord.kanjiChars
      .map((ch) => kanjiDocMap.get(ch))
      .filter((d): d is KanjiSearchDocument => Boolean(d));
  }, [activeWord.kanjiChars, kanjiDocMap]);

  const handleCopyWord = async () => {
    try {
      await navigator.clipboard?.writeText(activeWord.word);
      setCopiedWord(true);
      window.setTimeout(() => setCopiedWord(false), 1600);
    } catch {}
  };

  const hasKanjiInWord = activeWord.reading && activeWord.reading !== activeWord.word;
  const visibleEnSenses = expandEnSenses
    ? activeWord.sensesEn
    : activeWord.sensesEn.slice(0, activeWord.meaningsVi.length > 0 ? 2 : 5);

  const renderKanjiCard = (doc: KanjiSearchDocument, compact = false) => {
    const animKey = replayKeys[doc.kanji] || 0;
    const hex = (doc.kanji.codePointAt(0) ?? doc.kanji.charCodeAt(0))
      .toString(16)
      .toLowerCase()
      .padStart(5, '0');
    const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
    const primaryMeaning = (doc.meanings || [])[0] || '';

    return (
      <div
        key={doc.kanji}
        className={`rounded-2xl border border-slate-200/90 hover:border-teal-300 bg-white p-3 transition-colors flex flex-col gap-2.5 ${
          compact ? 'w-[152px] shrink-0' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onInspectKanji(doc)}
            className="relative w-16 h-16 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer group"
            title={`Xem chi tiết & luyện viết chữ ${doc.kanji}`}
          >
            <KanjiGridOverlay type="tian" />
            <KanjiSvgView
              svgUrl={svgUrl}
              kanji={doc.kanji}
              className="relative z-10 w-14 h-14 object-contain"
              loopMode={animKey > 0 ? 'once' : 'off'}
              animKey={animKey}
            />
          </button>

          <div className="min-w-0 flex-1 space-y-0.5">
            <button
              type="button"
              onClick={() => onInspectKanji(doc)}
              className="text-left block w-full cursor-pointer group"
            >
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="font-kanji text-xl font-black text-slate-900 group-hover:text-teal-700 leading-none">
                  {doc.kanji}
                </span>
                {doc.level && doc.level !== 'EXT' && (
                  <span className="text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded tabular-nums">
                    {doc.level}
                  </span>
                )}
              </div>
              <div className="text-[11px] font-extrabold text-teal-800 uppercase mt-1 truncate">
                {doc.hanViet || '—'}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {doc.strokeCount > 0 ? `${doc.strokeCount} nét` : ''}
                {primaryMeaning ? ` · ${primaryMeaning}` : ''}
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setReplayKeys((prev) => ({ ...prev, [doc.kanji]: (prev[doc.kanji] || 0) + 1 }))
            }
            className="flex-1 min-h-[30px] px-2 py-1 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 text-[11px] font-semibold text-slate-700 hover:text-teal-800 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            title="Phát hoạt ảnh nét viết"
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Nét viết</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveKanji(doc)}
            className="min-h-[30px] px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-bold text-teal-800 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            title={`Lưu chữ ${doc.kanji} vào thư mục Kanji SRS`}
          >
            <FolderPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Lưu</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(290px,1fr)] gap-4 sm:gap-5 items-start">
      {/* LEFT PRIMARY COLUMN: Word Hero + Structured Meanings + Clean Examples */}
      <div className="space-y-4 min-w-0">
        {/* Word Hero Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                <h2 className="font-kanji text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                  {hasKanjiInWord && showFurigana ? (
                    <ruby>
                      {activeWord.word}
                      <rt className="text-sm sm:text-base font-semibold text-teal-700 tracking-normal select-none">
                        {activeWord.reading}
                      </rt>
                    </ruby>
                  ) : (
                    activeWord.word
                  )}
                </h2>

                {activeWord.jlpt && (
                  <span className="text-xs font-extrabold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-lg tabular-nums">
                    {activeWord.jlpt}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm">
                {activeWord.hanViet && (
                  <span className="font-extrabold text-teal-800 uppercase tracking-tight">
                    {activeWord.hanViet}
                  </span>
                )}
                {hasKanjiInWord && !showFurigana && (
                  <span className="text-slate-600 font-medium">{activeWord.reading}</span>
                )}
                {activeWord.romaji && (
                  <span className="text-slate-400 font-medium">/{activeWord.romaji}/</span>
                )}
                {activeWord.partsOfSpeech.length > 0 && (
                  <span className="text-slate-500">
                    · {activeWord.partsOfSpeech.slice(0, 2).join(', ')}
                  </span>
                )}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => speakJapanese(activeWord.reading || activeWord.word)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 hover:text-teal-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Nghe phát âm tiếng Nhật"
              >
                <Volume2 className="w-4 h-4 text-teal-700 shrink-0" />
                <span>Nghe</span>
              </button>

              <button
                type="button"
                onClick={handleCopyWord}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Sao chép từ"
              >
                {copiedWord ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" />
                )}
                <span className="hidden sm:inline">{copiedWord ? 'Đã chép' : 'Chép'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSaveVocab(activeWord)}
                className="flex-1 sm:flex-none justify-center min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
              >
                <BookMarked className="w-4 h-4 shrink-0" />
                <span>Lưu từ vựng</span>
              </button>
            </div>
          </div>

          {/* Mobile horizontal Kanji stroke strip directly below Hero */}
          {constituentKanjiDocs.length > 0 && (
            <div className="lg:hidden pt-3 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Kanji trong từ ({constituentKanjiDocs.length})</span>
              </div>
              <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 -mx-1 px-1">
                {constituentKanjiDocs.map((doc) => renderKanjiCard(doc, true))}
              </div>
            </div>
          )}

          {/* Meanings Section */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Nghĩa &amp; cách dùng
              </h3>
              {isLoadingOnline && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-700">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang bổ sung JMdict...
                </span>
              )}
            </div>

            {activeWord.meaningsVi.length > 0 && (
              <ol className="space-y-1.5 text-sm sm:text-base text-slate-900">
                {activeWord.meaningsVi.map((m, idx) => (
                  <li key={idx} className="flex items-baseline gap-2.5 leading-relaxed">
                    <span className="text-xs font-extrabold text-teal-700 tabular-nums shrink-0">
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
                    ? 'pt-2.5 border-t border-dashed border-slate-200'
                    : ''
                }`}
              >
                {activeWord.meaningsVi.length > 0 && (
                  <div className="text-[11px] font-semibold text-slate-400">
                    Bổ sung chi tiết từ JMdict (tiếng Anh)
                  </div>
                )}

                <ol className="space-y-2">
                  {visibleEnSenses.map((sense, idx) => (
                    <li key={idx} className="space-y-0.5 text-sm text-slate-700">
                      <div className="flex items-baseline gap-2 leading-relaxed">
                        <span className="text-xs font-bold text-slate-400 tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <div>
                          {sense.partsOfSpeech.length > 0 && (
                            <span className="text-[11px] font-semibold text-teal-700 mr-2">
                              {sense.partsOfSpeech
                                .slice(0, 2)
                                .map(translatePosToVi)
                                .join(' · ')}
                            </span>
                          )}
                          <span className="font-medium text-slate-800">
                            {sense.glosses.join('; ')}
                          </span>
                        </div>
                      </div>
                      {sense.info && (
                        <div className="pl-5 text-xs text-slate-500">{sense.info}</div>
                      )}
                    </li>
                  ))}
                </ol>

                {activeWord.sensesEn.length > (activeWord.meaningsVi.length > 0 ? 2 : 5) && (
                  <button
                    type="button"
                    onClick={() => setExpandEnSenses((v) => !v)}
                    className="text-xs font-bold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 cursor-pointer pt-1"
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
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold">Cách viết khác:</span>
                {activeWord.otherForms.map((alt, i) => (
                  <span
                    key={i}
                    className="font-kanji text-slate-700 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-lg"
                  >
                    {alt.word}
                    {alt.reading && alt.reading !== alt.word && (
                      <span className="text-slate-400 ml-1">({alt.reading})</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Clean Example Sentences Section */}
        {activeWord.examples.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Câu ví dụ ({activeWord.examples.length})
              </h3>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setShowFurigana((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                    showFurigana
                      ? 'bg-teal-50 border-teal-200 text-teal-800'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  Furigana
                </button>
                <button
                  type="button"
                  onClick={() => setShowRomaji((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                    showRomaji
                      ? 'bg-teal-50 border-teal-200 text-teal-800'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  Romaji
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {activeWord.examples.map((ex, idx) => (
                <div key={idx} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-kanji text-base sm:text-lg text-slate-900 leading-relaxed">
                      {ex.jp}
                    </p>
                    {showFurigana && ex.kana && (
                      <p className="text-xs text-teal-700 leading-snug">{ex.kana}</p>
                    )}
                    {showRomaji && (
                      <p className="text-xs text-slate-400 leading-snug">
                        {japaneseToFullRomaji(ex.kana || ex.jp)}
                      </p>
                    )}
                    {ex.vi && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {ex.vi}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakJapanese(ex.jp)}
                    className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-500 hover:text-teal-700 flex items-center justify-center shrink-0 cursor-pointer"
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
      </div>

      {/* RIGHT SECONDARY COLUMN (Sticky on Desktop): Constituent Kanji Strokes + Other Matches */}
      <aside className="space-y-4 lg:sticky lg:top-[76px]">
        {/* Constituent Kanji Stroke Cards (Desktop) */}
        {constituentKanjiDocs.length > 0 && (
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Kanji trong từ</span>
              </h3>
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                {constituentKanjiDocs.length} chữ
              </span>
            </div>

            <div className="space-y-2.5">
              {constituentKanjiDocs.map((doc) => renderKanjiCard(doc, false))}
            </div>
          </div>
        )}

        {/* Other Matching Words */}
        {otherWords.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Từ vựng liên quan ({otherWords.length})
            </h3>
            <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto overscroll-contain -mx-1 px-1">
              {otherWords.slice(0, 14).map((w) => {
                const isSelected = w.id === activeWord.id;
                const gloss =
                  w.meaningsVi[0] || w.sensesEn[0]?.glosses.slice(0, 2).join(', ') || '';
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWord(w)}
                    className={`w-full py-2 px-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected ? 'bg-teal-50 text-teal-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-kanji text-sm font-extrabold text-slate-900 truncate">
                          {w.word}
                        </span>
                        {w.reading && w.reading !== w.word && (
                          <span className="text-[11px] text-teal-700 truncate">
                            {w.reading}
                          </span>
                        )}
                      </div>
                      {gloss && (
                        <div className="text-[11px] text-slate-500 truncate">{gloss}</div>
                      )}
                    </div>
                    {w.jlpt && (
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                        {w.jlpt}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Related Kanji Fallback when word has no Kanji (e.g., kana-only) */}
        {constituentKanjiDocs.length === 0 && relatedKanji.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Kanji gợi ý
            </h3>
            <div className="space-y-2.5">
              {relatedKanji.slice(0, 3).map((doc) => renderKanjiCard(doc, false))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
