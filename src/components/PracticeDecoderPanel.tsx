import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Columns3, GitBranch, Layers3 } from 'lucide-react';
import { getKanjiFamilyContext } from '../services/kanjiFamilyService';

interface PracticeDecoderPanelProps {
  kanji: string;
  hanViet?: string;
  onReadings?: string[];
  kunReadings?: string[];
  primaryRadicalChar?: string;
  mode: 'phonology' | 'family';
  onSelectNestedKanji: (char: string) => void;
  onCloseModal: () => void;
}

export const PracticeDecoderPanel: React.FC<PracticeDecoderPanelProps> = ({
  kanji,
  hanViet,
  onReadings,
  kunReadings,
  primaryRadicalChar,
  mode,
  onSelectNestedKanji,
  onCloseModal,
}) => {
  const navigate = useNavigate();

  const ctx = useMemo(
    () =>
      getKanjiFamilyContext(kanji, {
        hanViet,
        on: onReadings,
        kun: kunReadings,
        primaryRadicalChar,
      }),
    [kanji, hanViet, onReadings, kunReadings, primaryRadicalChar]
  );

  const handleOpenWorkshop = () => {
    const params = new URLSearchParams({ tab: 'workshop', kanji });
    if (ctx.stemFamily) {
      params.set('stem', ctx.stemFamily.stem);
    } else if (ctx.memberInfo?.semanticPart || primaryRadicalChar) {
      params.set('radical', ctx.memberInfo?.semanticPart || primaryRadicalChar || '');
    }
    onCloseModal();
    navigate(`/radicals?${params.toString()}`);
  };

  const handleOpenPronunciation = () => {
    onCloseModal();
    navigate(`/pronunciation?tab=rules&kanji=${kanji}`);
  };

  if (mode === 'phonology') {
    const { phonology } = ctx;
    const match = phonology.bestMatch;

    return (
      <div className="bg-slate-50/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h5 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              Quy luật phát âm
            </h5>
            {match && (
              <span
                className={`text-[11px] font-bold ${
                  match.confidence === 'exact_rule'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : match.confidence === 'historical_shift'
                    ? 'text-sky-700 dark:text-sky-300'
                    : 'text-amber-700'
                }`}
              >
                · {match.confidenceLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleOpenPronunciation}
            className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 flex items-center gap-1 cursor-pointer"
          >
            <span>Xem thêm</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {match ? (
          <div className="space-y-1">
            <p className="font-mono text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {match.step3Assembly}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{match.explanation}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-300">{phonology.usageTip.summary}</p>
        )}

        {phonology.usageTip.soundChangeAlert && (
          <p className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-2.5 py-1.5 leading-relaxed">
            <strong>Mẹo ghép từ:</strong> {phonology.usageTip.soundChangeAlert}
          </p>
        )}
      </div>
    );
  }

  // mode === 'family'
  if (!ctx.stemFamily && !ctx.confusableGroup && !ctx.memberInfo) {
    return (
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex items-center justify-between gap-3">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Ghép chữ cùng bộ thủ</span>
        <button
          type="button"
          onClick={handleOpenWorkshop}
          className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Layers3 className="w-3.5 h-3.5" />
          <span>Ghép bộ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <GitBranch className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span>Họ Thanh phù</span>
        </h4>
        <button
          type="button"
          onClick={handleOpenWorkshop}
          className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 flex items-center gap-1 cursor-pointer"
        >
          <span>Ghép bộ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {ctx.memberInfo && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-2">
            <span className="font-kanji text-xl font-black text-emerald-700 dark:text-emerald-400">
              {ctx.memberInfo.semanticPart}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                Ý phù
              </span>
              <span className="block font-bold text-emerald-950 truncate">
                {ctx.memberInfo.semanticHanViet}
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-800/70 flex items-center gap-2">
            <span className="font-kanji text-xl font-black text-sky-700 dark:text-sky-300">
              {ctx.memberInfo.phoneticPart}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                {ctx.memberInfo.rikusho === 'hoi_y' ? 'Hội ý' : 'Thanh phù'}
              </span>
              <span className="block font-bold text-sky-950 truncate">
                {ctx.memberInfo.phoneticHanViet} · {ctx.memberInfo.on[0] || ''}
              </span>
            </div>
          </div>
        </div>
      )}

      {ctx.stemFamily && ctx.sameStemKanji.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ctx.sameStemKanji.map((rel) => (
            <button
              key={rel.kanji}
              type="button"
              onClick={() => onSelectNestedKanji(rel.kanji)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="font-kanji text-lg font-black text-slate-900 dark:text-slate-100">
                {rel.kanji}
              </span>
              <span className="text-[11px] font-mono font-bold text-sky-800 dark:text-sky-300">
                {rel.on[0] || ''}
              </span>
            </button>
          ))}
        </div>
      )}

      {ctx.confusableGroup && (
        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Columns3 className="w-3.5 h-3.5 text-amber-600" />
            <span>Dễ nhầm</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ctx.confusableGroup.items
              .filter((t) => t.kanji !== kanji)
              .map((t) => (
                <button
                  key={t.kanji}
                  type="button"
                  onClick={() => onSelectNestedKanji(t.kanji)}
                  className="px-2.5 py-1 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100/70 border border-amber-200 dark:border-amber-800/70 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="font-kanji text-base font-black text-slate-900 dark:text-slate-100">
                    {t.kanji}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {t.hanViet} ({t.on})
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
