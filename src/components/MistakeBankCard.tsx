import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Play, PenTool, Volume2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getActiveMistakes,
  KanjiMistakeRecord,
  loadLocalMistakeBank,
  MISTAKE_BANK_UPDATED_EVENT,
  removeKanjiMistake,
  syncMistakeBankFromCloud,
} from '../services/mistakeBankService';
import {
  getActiveVocabMistakes,
  loadLocalVocabMistakeBank,
  removeVocabMistake,
  syncVocabMistakeBankFromCloud,
  VOCAB_MISTAKE_BANK_UPDATED_EVENT,
  VocabMistakeRecord,
} from '../services/vocabMistakeBankService';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { useAuth } from '../context/AuthContext';
import { useKanji } from '../context/KanjiContext';
import { useVocab } from '../context/VocabContext';
import { useLocale } from '../context/LocaleContext';
import { VocabCard } from '../types/vocab';
import { speakJapanese } from '../utils/speech';
import { createInitialSrsState } from '../utils/srsAlgorithm';

interface MistakeBankCardProps {
  onStartMistakeReview: () => void;
  onStartVocabMistakeReview?: (cards: VocabCard[]) => void;
}

export const MistakeBankCard: React.FC<MistakeBankCardProps> = ({
  onStartMistakeReview,
  onStartVocabMistakeReview,
}) => {
  const { t } = useTranslation('srs');
  const { showHanViet, toLocalePath } = useLocale();
  const navigate = useNavigate();
  const { user, supabaseEnabled } = useAuth();
  const { openKanjiPracticeModal } = useKanji();
  const { cards: vocabCards } = useVocab();

  const [records, setRecords] = useState<KanjiMistakeRecord[]>(() => loadLocalMistakeBank());
  const [vocabRecords, setVocabRecords] = useState<VocabMistakeRecord[]>(() =>
    loadLocalVocabMistakeBank()
  );
  const [activeTab, setActiveTab] = useState<'kanji' | 'vocab'>('kanji');

  useEffect(() => {
    const onUpdated = () => setRecords(loadLocalMistakeBank());
    const onVocabUpdated = () => setVocabRecords(loadLocalVocabMistakeBank());
    window.addEventListener(MISTAKE_BANK_UPDATED_EVENT, onUpdated);
    window.addEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, onVocabUpdated);
    return () => {
      window.removeEventListener(MISTAKE_BANK_UPDATED_EVENT, onUpdated);
      window.removeEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, onVocabUpdated);
    };
  }, []);

  useEffect(() => {
    if (user && supabaseEnabled) {
      void syncMistakeBankFromCloud().then((merged) => setRecords(merged));
      void syncVocabMistakeBankFromCloud().then((merged) => setVocabRecords(merged));
    }
  }, [user, supabaseEnabled]);

  const activeMistakes = useMemo(() => getActiveMistakes(records), [records]);
  const activeVocabMistakes = useMemo(
    () => getActiveVocabMistakes(vocabRecords),
    [vocabRecords]
  );

  // Auto-select tab if one side is empty
  useEffect(() => {
    if (activeTab === 'kanji' && activeMistakes.length === 0 && activeVocabMistakes.length > 0) {
      setActiveTab('vocab');
    } else if (
      activeTab === 'vocab' &&
      activeVocabMistakes.length === 0 &&
      activeMistakes.length > 0
    ) {
      setActiveTab('kanji');
    }
  }, [activeTab, activeMistakes.length, activeVocabMistakes.length]);

  const visibleChars = useMemo(() => activeMistakes.slice(0, 12), [activeMistakes]);
  const activeCharList = useMemo(() => activeMistakes.map((m) => m.kanji), [activeMistakes]);
  const visibleVocab = useMemo(() => activeVocabMistakes.slice(0, 10), [activeVocabMistakes]);

  const vocabReviewCards = useMemo<VocabCard[]>(() => {
    const cardMap = new Map<string, VocabCard>();
    vocabCards.forEach((c) => cardMap.set(c.id, c));

    return activeVocabMistakes.map((rec) => {
      const existing = cardMap.get(rec.cardId);
      if (existing) return existing;
      return {
        id: rec.cardId,
        folderId: '',
        word: rec.word,
        reading: rec.reading || '',
        meaning: rec.meaning || '',
        examples: [],
        srsState: createInitialSrsState(rec.lastMistakeAt || Date.now()),
        createdAt: rec.lastMistakeAt || Date.now(),
        updatedAt: rec.lastMistakeAt || Date.now(),
      };
    });
  }, [activeVocabMistakes, vocabCards]);

  const totalMistakes = activeMistakes.length + activeVocabMistakes.length;

  if (totalMistakes === 0) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            <strong className="text-slate-700 dark:text-slate-200 font-bold">{t('mistakeBank.emptyTitle')}</strong>
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            <span>{t('mistakeBank.emptyDesc')}</span>
          </div>
        </div>
      </div>
    );
  }

  const showingVocab = activeTab === 'vocab' && activeVocabMistakes.length > 0;

  return (
    <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-amber-200/90 dark:border-amber-800/70 p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {t('mistakeBank.title', { count: totalMistakes })}
              </h3>
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('kanji')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer tabular-nums ${
                    !showingVocab
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t('mistakeBank.tabKanji', { count: activeMistakes.length })}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('vocab')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer tabular-nums ${
                    showingVocab
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t('mistakeBank.tabVocab', { count: activeVocabMistakes.length })}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {t('mistakeBank.hint')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showingVocab ? (
            <button
              type="button"
              onClick={() => {
                if (onStartVocabMistakeReview) {
                  onStartVocabMistakeReview(vocabReviewCards);
                } else {
                  navigate(toLocalePath('/vocab?mistakes=1'));
                }
              }}
              className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[40px]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="tabular-nums">{t('mistakeBank.reviewVocabBtn', { count: activeVocabMistakes.length })}</span>
            </button>
          ) : (
            activeMistakes.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onStartMistakeReview}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[40px]"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span className="tabular-nums">{t('mistakeBank.reviewNowBtn', { count: activeMistakes.length })}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openKanjiPracticeModal(activeCharList[0], activeCharList)}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[40px]"
                >
                  <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{t('mistakeBank.practiceWriteBtn')}</span>
                </button>
              </>
            )
          )}
        </div>
      </div>

      {/* Compact Chips List */}
      {showingVocab ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {visibleVocab.map((rec) => (
            <div
              key={rec.cardId}
              className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-amber-50/60 dark:hover:bg-amber-950/50 hover:border-amber-300 transition-colors"
            >
              <button
                type="button"
                onClick={() => speakJapanese(rec.reading || rec.word)}
                className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                title={`${t('mistakeBank.listenTitle', { word: rec.word })}${rec.meaning ? ` — ${rec.meaning}` : ''}`}
              >
                <Volume2 className="w-3 h-3 text-teal-700 dark:text-teal-400 shrink-0" />
                <span className="font-kanji font-bold text-sm text-slate-900 dark:text-slate-100 leading-none">
                  {rec.word}
                </span>
                {rec.meaning && (
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 max-w-[130px] truncate">
                    {rec.meaning}
                  </span>
                )}
                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                  ×{rec.mistakeCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void removeVocabMistake(rec.cardId)}
                className="p-1 mr-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                title={t('mistakeBank.removeAria', { item: rec.word })}
                aria-label={t('mistakeBank.removeAria', { item: rec.word })}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          {activeVocabMistakes.length > visibleVocab.length && (
            <span className="text-[11px] font-semibold text-slate-400 px-1.5 tabular-nums">
              {t('mistakeBank.moreVocab', { count: activeVocabMistakes.length - visibleVocab.length })}
            </span>
          )}
        </div>
      ) : activeMistakes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {visibleChars.map((rec) => {
            const hv = showHanViet ? getKanjiInfo(rec.kanji)?.hanViet || '' : '';
            return (
              <div
                key={rec.kanji}
                className="group relative inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-amber-50/60 dark:hover:bg-amber-950/50 hover:border-amber-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => openKanjiPracticeModal(rec.kanji, activeCharList)}
                  className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                  title={t('mistakeBank.kanjiMistakeTitle', { count: rec.mistakeCount })}
                >
                  <span className="font-kanji font-bold text-base text-slate-900 dark:text-slate-100 leading-none">
                    {rec.kanji}
                  </span>
                  {hv && (
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{hv}</span>
                  )}
                  <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    ×{rec.mistakeCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void removeKanjiMistake(rec.kanji)}
                  className="p-1 mr-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                  title={t('mistakeBank.removeAria', { item: rec.kanji })}
                  aria-label={t('mistakeBank.removeAria', { item: rec.kanji })}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
          {activeMistakes.length > visibleChars.length && (
            <span className="text-[11px] font-semibold text-slate-400 px-1.5 tabular-nums">
              {t('mistakeBank.moreKanji', { count: activeMistakes.length - visibleChars.length })}
            </span>
          )}
        </div>
      ) : (
        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
          {t('mistakeBank.noKanjiPending')}
        </div>
      )}
    </div>
  );
};

