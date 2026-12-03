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
      <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h5 className="text-xs font-extrabold text-slate-700">
              Quy luật phát âm
            </h5>
            {match && (
              <span
                className={`text-[11px] font-bold ${
                  match.confidence === 'exact_rule'
                    ? 'text-emerald-700'
                    : match.confidence === 'historical_shift'
                    ? 'text-sky-700'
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
            className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
          >
            <span>Xem thêm</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {match ? (
          <div className="space-y-1">
            <p className="font-mono text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
              {match.step3Assembly}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">{match.explanation}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-600">{phonology.usageTip.summary}</p>
        )}

        {phonology.usageTip.soundChangeAlert && (
          <p className="text-[11px] text-amber-900 bg-amber-50/90 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
            <strong>Mẹo ghép từ:</strong> {phonology.usageTip.soundChangeAlert}
          </p>
        )}
      </div>
    );
  }

  // mode === 'family'
  if (!ctx.stemFamily && !ctx.confusableGroup && !ctx.memberInfo) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <span className="text-xs font-bold text-slate-700">Ghép chữ cùng bộ thủ</span>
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
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
          <GitBranch className="w-4 h-4 text-teal-700" />
          <span>Họ Thanh phù</span>
        </h4>
        <button
          type="button"
          onClick={handleOpenWorkshop}
          className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
        >
          <span>Ghép bộ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {ctx.memberInfo && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
            <span className="font-kanji text-xl font-black text-emerald-700">
              {ctx.memberInfo.semanticPart}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-emerald-700">
                Ý phù
              </span>
              <span className="block font-bold text-emerald-950 truncate">
                {ctx.memberInfo.semanticHanViet}
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center gap-2">
            <span className="font-kanji text-xl font-black text-sky-700">
              {ctx.memberInfo.phoneticPart}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-sky-700">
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
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="font-kanji text-lg font-black text-slate-900">
                {rel.kanji}
              </span>
              <span className="text-[11px] font-mono font-bold text-sky-800">
                {rel.on[0] || ''}
              </span>
            </button>
          ))}
        </div>
      )}

      {ctx.confusableGroup && (
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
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
                  className="px-2.5 py-1 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="font-kanji text-base font-black text-slate-900">
                    {t.kanji}
                  </span>
                  <span className="font-bold text-slate-700">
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
