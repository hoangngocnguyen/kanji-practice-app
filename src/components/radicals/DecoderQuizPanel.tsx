import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  PenTool,
  Puzzle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  DecoderQuizMode,
  DecoderQuizQuestion,
} from '../../types/kanjiDecoder';
import { JlptLevel, KanjiCatalogEntry } from '../../services/kanjiLevelService';
import { generateDecoderQuizQuestions } from '../../services/kanjiFamilyService';
import {
  recordKanjiMistake,
  recordKanjiSuccess,
} from '../../services/mistakeBankService';

interface DecoderQuizPanelProps {
  catalog: KanjiCatalogEntry[];
  onInspectKanji?: (kanji: string) => void;
}

const QUIZ_MODES: Array<{
  id: DecoderQuizMode;
  label: string;
}> = [
  { id: 'hv_to_on', label: 'Đoán âm ON' },
  { id: 'build_radical', label: 'Ghép bộ thủ' },
  { id: 'on_vs_kun', label: 'ON hay KUN' },
];

export const DecoderQuizPanel: React.FC<DecoderQuizPanelProps> = ({
  catalog,
  onInspectKanji,
}) => {
  const [mode, setMode] = useState<DecoderQuizMode>('hv_to_on');
  const [jlptFilter, setJlptFilter] = useState<JlptLevel | 'ALL'>('ALL');
  const [questions, setQuestions] = useState<DecoderQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [wrongKanji, setWrongKanji] = useState<string[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  const startNewRound = useCallback(
    (nextMode: DecoderQuizMode, nextJlpt: JlptLevel | 'ALL') => {
      const qs = generateDecoderQuizQuestions(nextMode, nextJlpt, catalog, 8);
      setQuestions(qs);
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setScore(0);
      setWrongKanji([]);
      setIsFinished(false);
    },
    [catalog]
  );

  useEffect(() => {
    startNewRound(mode, jlptFilter);
  }, [mode, jlptFilter, startNewRound]);

  const currentQuestion = questions[currentIdx] || null;
  const isAnswered = selectedOptionId !== null;
  const isCorrect =
    isAnswered && currentQuestion && selectedOptionId === currentQuestion.correctOptionId;

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || isAnswered) return;
    setSelectedOptionId(optionId);
    if (optionId === currentQuestion.correctOptionId) {
      setScore((prev) => prev + 1);
      recordKanjiSuccess(currentQuestion.targetKanji);
    } else {
      setWrongKanji((prev) =>
        prev.includes(currentQuestion.targetKanji)
          ? prev
          : [...prev, currentQuestion.targetKanji]
      );
      recordKanjiMistake(currentQuestion.targetKanji, 'quiz');
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setIsFinished(true);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptionId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Compact Controls Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
          {QUIZ_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {(['ALL', 'N5', 'N4', 'N3', 'N2'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setJlptFilter(lv)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  jlptFilter === lv
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-800'
                }`}
              >
                {lv === 'ALL' ? 'Tất cả' : lv}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => startNewRound(mode, jlptFilter)}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đổi câu</span>
          </button>
        </div>
      </div>

      {/* Main Quiz Card */}
      {isFinished ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto">
            <Puzzle className="w-6 h-6" />
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-900 tabular-nums">
              {score} / {questions.length} câu đúng
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {score === questions.length
                ? 'Bạn đã hoàn thành chính xác toàn bộ lượt này.'
                : 'Các chữ trả lời sai đã được lưu vào Ngân hàng lỗi sai.'}
            </p>
          </div>

          {wrongKanji.length > 0 && (
            <div className="pt-4 border-t border-slate-100 text-left space-y-2">
              <p className="text-xs font-bold text-slate-600">
                Chữ cần xem lại ({wrongKanji.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {wrongKanji.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onInspectKanji?.(k)}
                    className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 font-kanji text-xl font-black text-slate-900 cursor-pointer"
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => startNewRound(mode, jlptFilter)}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm lại</span>
          </button>
        </div>
      ) : currentQuestion ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
          {/* Clean progress metadata */}
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
            <span>
              Câu {currentIdx + 1} / {questions.length}
            </span>
            <span className="text-teal-700">Đúng {score}</span>
          </div>

          {/* Prompt area (whitespace separated, no inner boxed card clutter) */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 border-b border-slate-100">
            <div className="w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center shrink-0">
              {currentQuestion.mode === 'build_radical' ? (
                <>
                  <span className="text-[11px] font-bold text-slate-400">
                    ? + {currentQuestion.stemChar}
                  </span>
                  <span className="font-kanji text-4xl font-black text-sky-700 mt-0.5">
                    {currentQuestion.stemChar}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-kanji text-5xl font-black text-slate-900 leading-none">
                    {currentQuestion.targetKanji}
                  </span>
                  <span className="text-[11px] font-extrabold text-teal-700 mt-1.5">
                    {currentQuestion.hanViet}
                  </span>
                </>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left space-y-1">
              {currentQuestion.cueBadge && (
                <p className="text-xs font-bold text-teal-700">{currentQuestion.cueBadge}</p>
              )}
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {currentQuestion.promptTitle}
              </h3>
              <p className="text-sm text-slate-600">{currentQuestion.promptSubtitle}</p>
            </div>
          </div>

          {/* Options Grid */}
          <div
            className={`grid gap-3 ${
              currentQuestion.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'
            }`}
          >
            {currentQuestion.options.map((opt) => {
              const isChosen = selectedOptionId === opt.id;
              const isRightOpt = opt.id === currentQuestion.correctOptionId;

              let cardClass =
                'bg-white hover:bg-teal-50/40 border-slate-200 text-slate-900 hover:border-teal-400';
              if (isAnswered) {
                if (isRightOpt) {
                  cardClass = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                } else if (isChosen) {
                  cardClass = 'bg-rose-50 border-rose-400 text-rose-950';
                } else {
                  cardClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`min-h-[58px] p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                  } ${cardClass}`}
                >
                  <div className="min-w-0">
                    <span className="font-kanji text-xl font-black block leading-tight">
                      {opt.label}
                    </span>
                    {opt.subLabel && (
                      <span className="text-xs font-medium opacity-80 block mt-0.5 truncate">
                        {opt.subLabel}
                      </span>
                    )}
                  </div>

                  {isAnswered && isRightOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {isAnswered && isChosen && !isRightOpt && (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Immediate Rule Feedback */}
          {isAnswered && (
            <div
              className={`rounded-xl border p-4 space-y-2.5 animate-in fade-in duration-150 ${
                isCorrect
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    isCorrect ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>{isCorrect ? 'Chính xác' : 'Chưa đúng'}</span>
                </span>

                <span className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                  {currentQuestion.ruleFormula}
                </span>
              </div>

              <p className="text-sm text-slate-800 leading-relaxed">
                {currentQuestion.explanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {onInspectKanji ? (
                  <button
                    type="button"
                    onClick={() => onInspectKanji(currentQuestion.targetKanji)}
                    className="text-xs font-bold text-teal-800 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>Chi tiết</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{currentIdx + 1 >= questions.length ? 'Kết quả' : 'Câu tiếp'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Không đủ câu hỏi cho bộ lọc hiện tại.
        </div>
      )}
    </div>
  );
};
