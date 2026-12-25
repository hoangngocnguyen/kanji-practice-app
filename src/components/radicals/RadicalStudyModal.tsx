import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Layers,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  RadicalQuizQuestion,
  ResolvedRadicalKanjiItem,
  ResolvedRadicalStudyProfile,
} from '../../types/radicalCluster';
import { buildRadicalQuizQuestions } from '../../services/radicalClusterService';

interface RadicalStudyModalProps {
  profile: ResolvedRadicalStudyProfile;
  mode: 'flashcard' | 'quiz';
  /** Optionally restrict flashcards to currently filtered JLPT items */
  customCards?: ResolvedRadicalKanjiItem[];
  onClose: () => void;
  onInspectKanji?: (kanji: string) => void;
}

export const RadicalStudyModal: React.FC<RadicalStudyModalProps> = ({
  profile,
  mode: initialMode,
  customCards,
  onClose,
  onInspectKanji,
}) => {
  const [activeMode, setActiveMode] = useState<'flashcard' | 'quiz'>(initialMode);

  // Flashcard state
  const baseCards = useMemo(() => {
    const source =
      customCards && customCards.length > 0
        ? customCards
        : profile.groups
            .filter((g) => g.kind !== 'confusable')
            .flatMap((g) => g.items);
    // Deduplicate by kanji char
    const seen = new Set<string>();
    return source.filter((item) => {
      if (seen.has(item.kanji)) return false;
      seen.add(item.kanji);
      return true;
    });
  }, [profile, customCards]);

  const [deck, setDeck] = useState<ResolvedRadicalKanjiItem[]>(baseCards);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownSet, setKnownSet] = useState<Set<string>>(new Set());
  const [missedSet, setMissedSet] = useState<Set<string>>(new Set());
  const [cardsDone, setCardsDone] = useState(false);

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(1);
  const questions = useMemo<RadicalQuizQuestion[]>(
    () => buildRadicalQuizQuestions(profile),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, quizSeed]
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongKanji, setWrongKanji] = useState<string[]>([]);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    setDeck(baseCards);
    setCardIndex(0);
    setFlipped(false);
    setKnownSet(new Set());
    setMissedSet(new Set());
    setCardsDone(false);
  }, [baseCards]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (activeMode !== 'flashcard' || cardsDone || deck.length === 0) return;
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setCardIndex((prev) => Math.min(deck.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setCardIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMode, cardsDone, deck.length, onClose]);

  const currentCard = deck[cardIndex];
  const currentQuestion = questions[qIndex];

  const markCard = (known: boolean) => {
    if (!currentCard) return;
    const nextKnown = new Set(knownSet);
    const nextMissed = new Set(missedSet);
    if (known) {
      nextKnown.add(currentCard.kanji);
      nextMissed.delete(currentCard.kanji);
    } else {
      nextMissed.add(currentCard.kanji);
      nextKnown.delete(currentCard.kanji);
    }
    setKnownSet(nextKnown);
    setMissedSet(nextMissed);

    if (cardIndex + 1 >= deck.length) {
      setCardsDone(true);
    } else {
      setFlipped(false);
      setCardIndex(cardIndex + 1);
    }
  };

  const retryMissedCards = () => {
    const missedList = deck.filter((c) => missedSet.has(c.kanji));
    setDeck(missedList.length > 0 ? missedList : baseCards);
    setCardIndex(0);
    setFlipped(false);
    setKnownSet(new Set());
    setMissedSet(new Set());
    setCardsDone(false);
  };

  const restartCards = () => {
    setDeck(baseCards);
    setCardIndex(0);
    setFlipped(false);
    setKnownSet(new Set());
    setMissedSet(new Set());
    setCardsDone(false);
  };

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || selectedOptId) return;
    setSelectedOptId(optionId);
    if (optionId === currentQuestion.correctOptionId) {
      setCorrectCount((c) => c + 1);
    } else {
      setWrongKanji((prev) =>
        Array.from(new Set([...prev, ...currentQuestion.relatedKanji.slice(0, 1)]))
      );
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizDone(true);
    } else {
      setQIndex(qIndex + 1);
      setSelectedOptId(null);
    }
  };

  const restartQuiz = () => {
    setQuizSeed((s) => s + 1);
    setQIndex(0);
    setSelectedOptId(null);
    setCorrectCount(0);
    setWrongKanji([]);
    setQuizDone(false);
  };

  const switchMode = (nextMode: 'flashcard' | 'quiz') => {
    setActiveMode(nextMode);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ôn tập bộ ${profile.radical}`}
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/70 text-teal-800 dark:text-teal-300 font-kanji font-black text-xl flex items-center justify-center shrink-0">
              {profile.radical}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                Bộ {profile.hanViet} ({profile.radical})
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile.coreMeaning}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 sm:px-5 pt-3.5 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 w-full">
            <button
              type="button"
              onClick={() => switchMode('flashcard')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeMode === 'flashcard'
                  ? 'bg-white dark:bg-[#1e293b] text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Học nhanh ({deck.length})
            </button>
            <button
              type="button"
              onClick={() => switchMode('quiz')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeMode === 'quiz'
                  ? 'bg-white dark:bg-[#1e293b] text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Quiz chống nhầm ({questions.length})
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
          {activeMode === 'flashcard' ? (
            deck.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Chưa có thẻ nào khớp bộ lọc hiện tại.
              </div>
            ) : cardsDone ? (
              <div className="py-6 text-center space-y-5">
                <CheckCircle2 className="w-11 h-11 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                    Hoàn thành lượt lật thẻ
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                    Đã nắm {knownSet.size}/{deck.length} chữ · Cần xem lại {missedSet.size} chữ
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {missedSet.size > 0 && (
                    <button
                      type="button"
                      onClick={retryMissedCards}
                      className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer"
                    >
                      Ôn lại {missedSet.size} chữ chưa nhớ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={restartCards}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Học lại từ đầu
                  </button>
                  {questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => switchMode('quiz')}
                      className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
                    >
                      Làm quiz chống nhầm
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    Thẻ {cardIndex + 1} / {deck.length}
                  </span>
                  <span>
                    Đã nắm {knownSet.size} · Xem lại {missedSet.size}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  className="w-full min-h-[250px] sm:min-h-[270px] rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/75 hover:border-teal-400 dark:hover:border-teal-600 transition-colors p-6 flex flex-col items-center justify-center text-center cursor-pointer"
                >
                  {!flipped ? (
                    <div className="space-y-3">
                      <div className="text-7xl sm:text-8xl font-kanji font-black text-slate-900 dark:text-slate-100 leading-none">
                        {currentCard.kanji}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {currentCard.jlpt ? `${currentCard.jlpt} · ` : ''}
                        Chứa bộ {profile.radical} ({profile.hanViet})
                      </div>
                      <div className="text-xs font-medium text-teal-700 dark:text-teal-400 pt-2">
                        Chạm hoặc nhấn Space để lật xem nghĩa &amp; cách ghép
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 max-w-md">
                      <div className="flex items-baseline justify-center gap-2.5">
                        <span className="text-4xl font-kanji font-black text-slate-900 dark:text-slate-100">
                          {currentCard.kanji}
                        </span>
                        <span className="text-lg font-extrabold text-teal-700 dark:text-teal-300">
                          {currentCard.hanViet}
                        </span>
                        {currentCard.jlpt && (
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {currentCard.jlpt}
                          </span>
                        )}
                      </div>

                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {currentCard.meaning}
                      </p>

                      {currentCard.formula && (
                        <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                          Cấu tạo: {currentCard.formula}
                        </p>
                      )}

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {currentCard.note}
                      </p>

                      {(currentCard.on.length > 0 || currentCard.kun.length > 0) && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                          {currentCard.on.length > 0 && (
                            <span>On: {currentCard.on.slice(0, 3).join(', ')}</span>
                          )}
                          {currentCard.on.length > 0 && currentCard.kun.length > 0 && (
                            <span> · </span>
                          )}
                          {currentCard.kun.length > 0 && (
                            <span>Kun: {currentCard.kun.slice(0, 3).join(', ')}</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </button>

                {/* Controls */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={cardIndex === 0}
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => Math.max(0, i - 1));
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                    aria-label="Thẻ trước"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2 flex-1 justify-center">
                    <button
                      type="button"
                      onClick={() => markCard(false)}
                      className="flex-1 max-w-[160px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 transition-colors cursor-pointer"
                    >
                      Chưa nhớ
                    </button>
                    <button
                      type="button"
                      onClick={() => markCard(true)}
                      className="flex-1 max-w-[160px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer"
                    >
                      Đã nắm
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={cardIndex + 1 >= deck.length}
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => Math.min(deck.length - 1, i + 1));
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                    aria-label="Thẻ sau"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          ) : questions.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <p>Bộ thủ này chưa đủ chữ dễ nhầm hoặc công thức để sinh câu hỏi quiz.</p>
              <button
                type="button"
                onClick={() => switchMode('flashcard')}
                className="text-teal-700 dark:text-teal-400 font-bold underline cursor-pointer"
              >
                Chuyển sang Học nhanh
              </button>
            </div>
          ) : quizDone ? (
            <div className="py-6 text-center space-y-5">
              <CheckCircle2 className="w-11 h-11 text-teal-600 dark:text-teal-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  Đúng {correctCount} / {questions.length} câu
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {correctCount === questions.length
                    ? `Bạn đã nắm rất chắc bộ ${profile.radical} và tránh được các bẫy dễ nhầm.`
                    : 'Bấm vào các chữ dưới đây nếu bạn muốn xem lại nét viết và cấu tạo chi tiết.'}
                </p>
              </div>

              {wrongKanji.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {wrongKanji.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        if (onInspectKanji) onInspectKanji(k);
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 font-kanji font-black text-xl hover:border-amber-400 cursor-pointer"
                    >
                      {k}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={restartQuiz}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Làm bộ câu mới
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  Xong
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  Câu {qIndex + 1} / {questions.length}
                </span>
                <span>Đúng: {correctCount}</span>
              </div>

              <div className="space-y-2">
                {currentQuestion.targetKanji && (
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-kanji font-black text-4xl text-slate-900 dark:text-slate-100">
                    {currentQuestion.targetKanji}
                  </div>
                )}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 text-center">
                  {currentQuestion.prompt}
                </h3>
                {currentQuestion.hint && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                    {currentQuestion.hint}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {currentQuestion.options.map((opt) => {
                  const isPicked = selectedOptId === opt.id;
                  const isRight = opt.id === currentQuestion.correctOptionId;
                  let stateStyle =
                    'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-900 dark:text-slate-100';
                  if (selectedOptId) {
                    if (isRight) {
                      stateStyle =
                        'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                    } else if (isPicked) {
                      stateStyle =
                        'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                    } else {
                      stateStyle =
                        'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 text-slate-400 opacity-70';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!!selectedOptId}
                      onClick={() => handleSelectOption(opt.id)}
                      className={`p-3.5 rounded-xl border transition-colors text-center flex flex-col items-center justify-center gap-1 cursor-pointer disabled:cursor-default ${stateStyle}`}
                    >
                      <span
                        className={`${
                          opt.isKanji ? 'font-kanji text-3xl font-black' : 'text-sm font-bold'
                        } leading-none`}
                      >
                        {opt.label}
                      </span>
                      {opt.subLabel && (
                        <span className="text-[11px] font-medium opacity-80">
                          {opt.subLabel}
                        </span>
                      )}
                      {selectedOptId && isRight && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 pt-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Đáp án đúng
                        </span>
                      )}
                      {selectedOptId && isPicked && !isRight && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-400 pt-0.5">
                          <XCircle className="w-3 h-3" /> Chưa đúng
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOptId && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {selectedOptId === currentQuestion.correctOptionId
                        ? 'Chính xác: '
                        : 'Giải thích: '}
                    </span>
                    {currentQuestion.explanation}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    {qIndex + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
