import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { VocabCard } from '../../types/vocab';
import type { CardStudyMode } from '../../types/deck';
import { useVocab } from '../../context/VocabContext';
import { useKanji } from '../../context/KanjiContext';
import { speakJapanese } from '../../utils/speech';
import { formatIntervalLabel } from '../../utils/srsAlgorithm';
import { stripAnkiClozeTags } from '../../utils/vocabParser';
import { suggestWordHanViet } from '../../utils/vocabKanjiUtils';
import { InteractiveKanjiText } from './InteractiveKanjiText';
import { KanjiBreakdownStrip } from './KanjiBreakdownStrip';
import { CardStudyModeSelector } from '../CardStudyModeSelector';

interface VocabCardDetailModalProps {
  card: VocabCard | null;
  onClose: () => void;
}

export const VocabCardDetailModal: React.FC<VocabCardDetailModalProps> = ({
  card,
  onClose,
}) => {
  const { updateCard, addExample, updateExample, deleteExample } = useVocab();
  const { enrichedDetails } = useKanji();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [isEditingWord, setIsEditingWord] = useState(false);
  const [word, setWord] = useState('');
  const [reading, setReading] = useState('');
  const [meaning, setMeaning] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('');
  const [hanViet, setHanViet] = useState('');
  const [note, setNote] = useState('');
  const [cardMode, setCardMode] = useState<CardStudyMode>('one-way');

  const [editingExId, setEditingExId] = useState<string | null>(null);
  const [exJp, setExJp] = useState('');
  const [exKana, setExKana] = useState('');
  const [exVi, setExVi] = useState('');

  const [newJp, setNewJp] = useState('');
  const [newKana, setNewKana] = useState('');
  const [newVi, setNewVi] = useState('');

  useEffect(() => {
    setIsEditingWord(false);
    setEditingExId(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [card?.id]);

  if (!card) return null;

  const now = Date.now();
  const isTwoWay = card.cardMode === 'both';
  const isDue = (card.srsState?.dueAt || 0) <= now;
  const isReverseDue = isTwoWay && (card.reverseSrsState?.dueAt ?? 0) <= now;

  const startEditWord = () => {
    setWord(card.word);
    setReading(card.reading || '');
    setMeaning(card.meaning);
    setPartOfSpeech(card.partOfSpeech || '');
    setHanViet(card.hanViet || '');
    setNote(card.note || '');
    setCardMode(card.cardMode === 'both' ? 'both' : 'one-way');
    setIsEditingWord(true);
  };

  const saveWord = () => {
    if (!word.trim() || !meaning.trim()) return;
    updateCard(card.id, {
      word: word.trim(),
      reading: reading.trim(),
      meaning: meaning.trim(),
      partOfSpeech: partOfSpeech.trim() || undefined,
      hanViet: hanViet.trim(),
      note: note.trim() || undefined,
      cardMode,
    });
    setIsEditingWord(false);
  };

  const startEditExample = (exId: string, jp: string, kana: string | undefined, vi: string) => {
    setEditingExId(exId);
    setExJp(jp);
    setExKana(kana || '');
    setExVi(vi);
  };

  const saveEditExample = () => {
    if (!editingExId || !exJp.trim() || !exVi.trim()) return;
    updateExample(card.id, editingExId, { jp: exJp, kana: exKana, vi: exVi });
    setEditingExId(null);
  };

  const handleAddExample = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJp.trim() || !newVi.trim()) return;
    addExample(card.id, { jp: newJp, kana: newKana, vi: newVi });
    setNewJp('');
    setNewKana('');
    setNewVi('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-2.5 sm:p-5 overflow-hidden overscroll-contain"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>Chi tiết từ vựng &amp; Câu ví dụ</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5"
        >
          {/* Main Vocab Info Card */}
          <div className="bg-slate-50/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-3">
            {isEditingWord ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Từ vựng *
                    </label>
                    <input
                      type="text"
                      value={word}
                      onChange={(e) => setWord(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm font-kanji font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Cách đọc (Kana)
                    </label>
                    <input
                      type="text"
                      value={reading}
                      onChange={(e) => setReading(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm font-kanji"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Nghĩa tiếng Việt *
                    </label>
                    <input
                      type="text"
                      value={meaning}
                      onChange={(e) => setMeaning(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Từ loại (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={partOfSpeech}
                      onChange={(e) => setPartOfSpeech(e.target.value)}
                      placeholder="Danh từ, Động từ nhóm 1..."
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Hán-Việt (tùy chọn)
                      </label>
                      {(() => {
                        const suggested = suggestWordHanViet(word, enrichedDetails);
                        if (!suggested || suggested === hanViet.trim().toUpperCase()) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => setHanViet(suggested)}
                            className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 underline decoration-teal-300 underline-offset-2 cursor-pointer"
                          >
                            Điền nhanh: {suggested}
                          </button>
                        );
                      })()}
                    </div>
                    <input
                      type="text"
                      value={hanViet}
                      onChange={(e) => setHanViet(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Ghi chú
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-sm"
                    />
                  </div>
                </div>
                <CardStudyModeSelector
                  compact
                  value={cardMode}
                  onChange={setCardMode}
                  label="Kiểu mặt thẻ khi ôn"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingWord(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={saveWord}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Lưu thay đổi</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2.5">
                      <span className="font-kanji text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                        <InteractiveKanjiText
                          text={card.word}
                          stripCloze={false}
                          kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg px-0.5 transition-colors cursor-pointer underline decoration-teal-300/80 decoration-2 underline-offset-4"
                        />
                      </span>
                      <button
                        type="button"
                        onClick={() => speakJapanese(card.reading || card.word)}
                        className="p-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 cursor-pointer"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {card.reading && (
                        <span className="font-kanji font-semibold text-teal-800 dark:text-teal-300 text-sm">
                          {card.reading}
                        </span>
                      )}
                      {(() => {
                        const displayHv =
                          card.hanViet || suggestWordHanViet(card.word, enrichedDetails);
                        if (!displayHv) return null;
                        return (
                          <>
                            {card.reading && <span aria-hidden="true">·</span>}
                            <span
                              className={
                                card.hanViet
                                  ? 'font-bold text-slate-700 dark:text-slate-200 uppercase'
                                  : 'font-semibold text-slate-500 dark:text-slate-400 uppercase'
                              }
                            >
                              {displayHv}
                            </span>
                          </>
                        );
                      })()}
                      {card.partOfSpeech && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{card.partOfSpeech}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      {isTwoWay ? (
                        <span className="tabular-nums">
                          <span className="font-semibold text-teal-700 dark:text-teal-400">2 chiều</span>
                          {' · '}
                          <span className={isDue ? 'text-amber-700 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}>
                            Thuận: {isDue ? 'Đến hạn ôn' : formatIntervalLabel(card.srsState.intervalMinutes)}
                          </span>
                          {' · '}
                          <span className={isReverseDue ? 'text-amber-700 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}>
                            Đảo:{' '}
                            {isReverseDue
                              ? 'Đến hạn ôn'
                              : formatIntervalLabel(card.reverseSrsState?.intervalMinutes ?? 0)}
                          </span>
                        </span>
                      ) : (
                        <span className={`tabular-nums ${isDue ? 'text-amber-700 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}`}>
                          {isDue ? 'Đến hạn ôn' : `Ôn sau ${formatIntervalLabel(card.srsState.intervalMinutes)}`}
                        </span>
                      )}
                    </div>

                    <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 pt-1">
                      {card.meaning}
                    </p>
                    {card.note && <p className="text-xs text-slate-600 dark:text-slate-300">{card.note}</p>}
                  </div>

                  <button
                    type="button"
                    onClick={startEditWord}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Sửa từ</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                  <CardStudyModeSelector
                    compact
                    value={isTwoWay ? 'both' : 'one-way'}
                    onChange={(nextMode) => updateCard(card.id, { cardMode: nextMode })}
                    label="Chế độ ôn"
                  />
                </div>

                <KanjiBreakdownStrip
                  text={card.word}
                  label="Phân tích chữ Kanji cấu thành (nhấp từng chữ để tra cứu):"
                  className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80"
                />
              </div>
            )}
          </div>

          {/* Example Sentences List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Câu ví dụ ({card.examples.length})
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Hỗ trợ thẻ Cloze kiểu Anki:{' '}
                <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-teal-800 dark:text-teal-300">
                  {'{{c1::từ cần đoán}}'}
                </code>
              </span>
            </div>

            {card.examples.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 text-center text-xs text-slate-500 dark:text-slate-400">
                Chưa có câu ví dụ nào cho từ này. Hãy thêm bên dưới để luyện Điền chỗ trống và Cloze câu!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
                {card.examples.map((ex) => (
                  <div key={ex.id} className="p-3.5 bg-white dark:bg-[#131c2e] space-y-2">
                    {editingExId === ex.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={exJp}
                          onChange={(e) => setExJp(e.target.value)}
                          placeholder="Câu tiếng Nhật..."
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-kanji"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={exKana}
                            onChange={(e) => setExKana(e.target.value)}
                            placeholder="Phiên âm Kana (tùy chọn)"
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-kanji"
                          />
                          <input
                            type="text"
                            value={exVi}
                            onChange={(e) => setExVi(e.target.value)}
                            placeholder="Nghĩa tiếng Việt..."
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 text-xs"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingExId(null)}
                            className="px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={saveEditExample}
                            className="px-3 py-1 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                          >
                            Lưu câu
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="font-kanji text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                            <InteractiveKanjiText
                              text={ex.jp}
                              highlightTargets={[card.word, card.reading || '']}
                              kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                            />
                          </p>
                          {ex.kana && (
                            <p className="font-kanji text-xs text-slate-500 dark:text-slate-400">{ex.kana}</p>
                          )}
                          <p className="text-xs text-slate-700 dark:text-slate-200">{ex.vi}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakJapanese(stripAnkiClozeTags(ex.jp))}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Nghe câu ví dụ"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditExample(ex.id, ex.jp, ex.kana, ex.vi)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Sửa câu ví dụ"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExample(card.id, ex.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                            title="Xóa câu ví dụ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add new example */}
            <form
              onSubmit={handleAddExample}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-2.5"
            >
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Thêm câu ví dụ mới</div>
              <input
                type="text"
                value={newJp}
                onChange={(e) => setNewJp(e.target.value)}
                placeholder="Câu tiếng Nhật (vd: 週末は{{c1::図書館}}で勉強します。)"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs sm:text-sm font-kanji focus:outline-none focus:border-teal-700"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newKana}
                  onChange={(e) => setNewKana(e.target.value)}
                  placeholder="Phiên âm Kana (tùy chọn)"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-kanji focus:outline-none focus:border-teal-700"
                />
                <input
                  type="text"
                  value={newVi}
                  onChange={(e) => setNewVi(e.target.value)}
                  placeholder="Nghĩa tiếng Việt *"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!newJp.trim() || !newVi.trim()}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu ví dụ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
