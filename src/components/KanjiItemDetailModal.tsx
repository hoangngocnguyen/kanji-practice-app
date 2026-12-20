import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Volume2,
  Eye,
  Pencil,
  Check,
  Plus,
  Trash2,
  ListPlus,
  BookOpen,
} from 'lucide-react';
import { useDecks } from '../context/DeckContext';
import { useKanji } from '../context/KanjiContext';
import { CardStudyMode, CompoundWordCard, FolderKanjiItem } from '../types/deck';
import { speakJapanese } from '../utils/speech';
import { formatIntervalLabel } from '../utils/srsAlgorithm';
import { cleanMeaningsList, cleanReadingsList } from '../utils/kanjiApi';
import { CardStudyModeSelector } from './CardStudyModeSelector';

interface KanjiItemDetailModalProps {
  item: FolderKanjiItem | null;
  deckKanjiChars?: string[];
  readOnly?: boolean;
  onClose: () => void;
  onOpenBatchCompoundImport?: (itemId: string) => void;
}

export const KanjiItemDetailModal: React.FC<KanjiItemDetailModalProps> = ({
  item,
  deckKanjiChars,
  readOnly = false,
  onClose,
  onOpenBatchCompoundImport,
}) => {
  const {
    updateKanjiItem,
    addCompoundWord,
    updateCompoundWord,
    deleteCompoundWord,
    deleteCompoundWords,
  } = useDecks();
  const { openKanjiPracticeModal } = useKanji();

  const [isEditingKanji, setIsEditingKanji] = useState(false);
  const [editHv, setEditHv] = useState('');
  const [editMeanings, setEditMeanings] = useState('');
  const [editCardMode, setEditCardMode] = useState<CardStudyMode>('one-way');

  const [editingCw, setEditingCw] = useState<{
    wordId: string;
    word: string;
    reading: string;
    hanViet: string;
    meaning: string;
    cardMode: CardStudyMode;
  } | null>(null);

  const [newWord, setNewWord] = useState('');
  const [newReading, setNewReading] = useState('');
  const [newHanViet, setNewHanViet] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newCardMode, setNewCardMode] = useState<CardStudyMode>('one-way');

  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    setSelectedWordIds([]);
    setConfirmBulkDelete(false);
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const validIds = new Set(item.compoundWords.map((cw) => cw.id));
    setSelectedWordIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [item]);

  const selectedWordIdSet = useMemo(() => new Set(selectedWordIds), [selectedWordIds]);

  if (!item) return null;

  const now = Date.now();
  const isTwoWay = item.cardMode === 'both';
  const isDue = item.srsState.dueAt <= now;
  const isReverseDue = isTwoWay && (item.reverseSrsState?.dueAt ?? 0) <= now;
  const allWordsSelected =
    item.compoundWords.length > 0 && selectedWordIds.length === item.compoundWords.length;

  const toggleSelectAllWords = () => {
    setConfirmBulkDelete(false);
    if (allWordsSelected) {
      setSelectedWordIds([]);
    } else {
      setSelectedWordIds(item.compoundWords.map((cw) => cw.id));
    }
  };

  const toggleSelectWord = (wordId: string) => {
    setConfirmBulkDelete(false);
    setSelectedWordIds((prev) =>
      prev.includes(wordId) ? prev.filter((id) => id !== wordId) : [...prev, wordId]
    );
  };

  const handleConfirmBulkDeleteWords = () => {
    if (selectedWordIds.length === 0) return;
    deleteCompoundWords(item.id, selectedWordIds);
    setSelectedWordIds([]);
    setConfirmBulkDelete(false);
  };

  const startEditKanji = () => {
    setEditHv(item.hanViet || '');
    setEditMeanings(cleanMeaningsList(item.meanings).join(', '));
    setEditCardMode(item.cardMode === 'both' ? 'both' : 'one-way');
    setIsEditingKanji(true);
  };

  const saveEditKanji = () => {
    updateKanjiItem(item.id, {
      hanViet: editHv.trim().toUpperCase(),
      meanings: editMeanings
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
      cardMode: editCardMode,
    });
    setIsEditingKanji(false);
  };

  const startEditCw = (cw: CompoundWordCard) => {
    setEditingCw({
      wordId: cw.id,
      word: cw.word,
      reading: cw.reading || '',
      hanViet: cw.hanViet || '',
      meaning: cw.meaning,
      cardMode: cw.cardMode === 'both' ? 'both' : 'one-way',
    });
  };

  const saveEditCw = () => {
    if (!editingCw) return;
    const cleanWord = editingCw.word.trim();
    const cleanMeaning = editingCw.meaning.trim();
    if (!cleanWord || !cleanMeaning) return;
    updateCompoundWord(item.id, editingCw.wordId, {
      word: cleanWord,
      reading: editingCw.reading.trim(),
      hanViet: editingCw.hanViet.trim().toUpperCase(),
      meaning: cleanMeaning,
      cardMode: editingCw.cardMode,
    });
    setEditingCw(null);
  };

  const handleAddCompoundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) return;
    addCompoundWord(item.id, {
      word: newWord,
      reading: newReading,
      hanViet: newHanViet,
      meaning: newMeaning,
      cardMode: newCardMode,
    });
    setNewWord('');
    setNewReading('');
    setNewHanViet('');
    setNewMeaning('');
  };

  return (
    <div
      className="fixed inset-0 max-h-[100dvh] z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-900/45 backdrop-blur-[1px] overflow-hidden overscroll-contain"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-4xl max-h-full sm:max-h-[90dvh] min-h-0 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>Chi tiết chữ Kanji &amp; Từ ghép</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          ref={bodyScrollRef}
          className="p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-5 flex-1 min-h-0"
        >
          {/* Root Kanji Info Card */}
          <div className="bg-slate-50/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-start">
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openKanjiPracticeModal(item.kanji, deckKanjiChars)}
                className="w-20 h-20 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 flex items-center justify-center font-kanji text-5xl font-black text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer shadow-2xs"
                title="Xem nét viết & Bộ thủ"
              >
                {item.kanji}
              </button>
              <div className="flex sm:flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => speakJapanese(item.kanji)}
                  className="p-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 transition-colors cursor-pointer"
                  title="Nghe phát âm"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openKanjiPracticeModal(item.kanji, deckKanjiChars)}
                  className="p-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 transition-colors cursor-pointer"
                  title="Xem nét viết & Bộ thủ"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isEditingKanji ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Âm Hán-Việt
                          </label>
                          <input
                            type="text"
                            value={editHv}
                            onChange={(e) => setEditHv(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white dark:bg-[#131c2e] border border-teal-400 rounded-lg focus:outline-none"
                            placeholder="VD: NHẬT"
                            autoFocus
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Nghĩa (phân cách dấu phẩy)
                          </label>
                          <input
                            type="text"
                            value={editMeanings}
                            onChange={(e) => setEditMeanings(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditKanji();
                              if (e.key === 'Escape') setIsEditingKanji(false);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-teal-600"
                            placeholder="Mặt trời, Ngày..."
                          />
                        </div>
                      </div>
                      <CardStudyModeSelector
                        compact
                        value={editCardMode}
                        onChange={setEditCardMode}
                        label="Chế độ mặt thẻ Kanji"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={saveEditKanji}
                          className="px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Lưu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingKanji(false)}
                          className="px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                          {item.hanViet || 'Chưa có Hán-Việt'}
                        </span>
                        {item.strokeCount ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            · {item.strokeCount} nét
                          </span>
                        ) : null}
                        {!readOnly && (
                          <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                            {isTwoWay ? (
                              <>
                                · <span className="text-teal-700 dark:text-teal-400 font-semibold">2 chiều</span>
                                {' · '}
                                <span className={isDue ? 'text-amber-700' : 'text-emerald-700 dark:text-emerald-400'}>
                                  Thuận: {isDue ? 'Đến hạn' : formatIntervalLabel(item.srsState.intervalMinutes)}
                                </span>
                                {' · '}
                                <span className={isReverseDue ? 'text-amber-700' : 'text-emerald-700 dark:text-emerald-400'}>
                                  Đảo:{' '}
                                  {isReverseDue
                                    ? 'Đến hạn'
                                    : formatIntervalLabel(item.reverseSrsState?.intervalMinutes ?? 0)}
                                </span>
                              </>
                            ) : (
                              <span className={isDue ? 'text-amber-700' : 'text-emerald-700 dark:text-emerald-400'}>
                                · {isDue ? 'Đến hạn ôn' : `Ôn sau ${formatIntervalLabel(item.srsState.intervalMinutes)}`}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
                        {cleanMeaningsList(item.meanings).length > 0
                          ? cleanMeaningsList(item.meanings).join(', ')
                          : 'Chưa có nghĩa'}
                      </p>
                    </>
                  )}
                </div>

                {!readOnly && !isEditingKanji && (
                  <button
                    type="button"
                    onClick={startEditKanji}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Sửa thông tin</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3 py-2">
                  <span className="text-slate-400 text-[11px] block">Âm On</span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-100">
                    {cleanReadingsList(item.onReadings).length > 0
                      ? cleanReadingsList(item.onReadings).join(', ')
                      : '—'}
                  </span>
                </div>
                <div className="bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3 py-2">
                  <span className="text-slate-400 text-[11px] block">Âm Kun</span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-100">
                    {cleanReadingsList(item.kunReadings).length > 0
                      ? cleanReadingsList(item.kunReadings).join(', ')
                      : '—'}
                  </span>
                </div>
              </div>

              {!readOnly && !isEditingKanji && (
                <div className="pt-1">
                  <CardStudyModeSelector
                    compact
                    value={isTwoWay ? 'both' : 'one-way'}
                    onChange={(nextMode) => updateKanjiItem(item.id, { cardMode: nextMode })}
                    label="Chế độ ôn"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Compound Words Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Danh sách từ ghép ({item.compoundWords.length})
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mỗi từ ghép sẽ tạo thành một thẻ Flashcard riêng khi ôn tập bài học.
                </p>
              </div>
              {!readOnly && onOpenBatchCompoundImport && (
                <button
                  type="button"
                  onClick={() => onOpenBatchCompoundImport(item.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>Nhập hàng loạt (Text / JSON)</span>
                </button>
              )}
            </div>

            {item.compoundWords.length === 0 ? (
              <div className="p-6 text-center bg-slate-50/70 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-500 dark:text-slate-400">
                {readOnly
                  ? `Chưa có từ ghép nào cho chữ ${item.kanji}.`
                  : (
                    <>
                      Chưa có từ ghép nào cho chữ <strong className="font-kanji">{item.kanji}</strong>. Hãy thêm từ ghép ở form bên dưới hoặc dùng nút Nhập hàng loạt.
                    </>
                  )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden bg-white dark:bg-[#131c2e]">
                {/* Compound Word Selection Header */}
                {!readOnly && (
                  <div
                    className={`px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                      selectedWordIds.length > 0
                        ? 'bg-rose-50/85 dark:bg-rose-950/45 border-b border-rose-200 dark:border-rose-800/70'
                        : 'bg-slate-50/90 dark:bg-slate-900'
                    }`}
                  >
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none font-semibold text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={allWordsSelected}
                        onChange={toggleSelectAllWords}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer"
                      />
                      <span className="tabular-nums">
                        {selectedWordIds.length > 0
                          ? `Đã chọn ${selectedWordIds.length} / ${item.compoundWords.length} từ ghép`
                          : `Chọn tất cả (${item.compoundWords.length})`}
                      </span>
                    </label>

                    {selectedWordIds.length > 0 && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!confirmBulkDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedWordIds([])}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              Bỏ chọn
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmBulkDelete(true)}
                              className="px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa đã chọn ({selectedWordIds.length})</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-xs font-semibold text-rose-900 mr-1">
                              Xóa {selectedWordIds.length} thẻ?
                            </span>
                            <button
                              type="button"
                              onClick={() => setConfirmBulkDelete(false)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={handleConfirmBulkDeleteWords}
                              className="px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                            >
                              Xác nhận xóa
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {item.compoundWords.map((cw) => {
                  const cwTwoWay = cw.cardMode === 'both';
                  const cwDue = cw.srsState.dueAt <= now;
                  const cwReverseDue = cwTwoWay && (cw.reverseSrsState?.dueAt ?? 0) <= now;
                  const isEditingThis = editingCw?.wordId === cw.id;
                  const isWordSelected = selectedWordIdSet.has(cw.id);

                  if (isEditingThis && editingCw) {
                    return (
                      <div
                        key={cw.id}
                        className="px-3.5 py-2.5 bg-teal-50/40 dark:bg-teal-950/60 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={editingCw.word}
                            onChange={(e) =>
                              setEditingCw({ ...editingCw, word: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditCw();
                              if (e.key === 'Escape') setEditingCw(null);
                            }}
                            placeholder="Từ ghép"
                            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-teal-400 rounded-lg focus:outline-none"
                            autoFocus
                          />
                          <input
                            type="text"
                            value={editingCw.reading}
                            onChange={(e) =>
                              setEditingCw({ ...editingCw, reading: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditCw();
                              if (e.key === 'Escape') setEditingCw(null);
                            }}
                            placeholder="Cách đọc"
                            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                          <input
                            type="text"
                            value={editingCw.hanViet}
                            onChange={(e) =>
                              setEditingCw({ ...editingCw, hanViet: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditCw();
                              if (e.key === 'Escape') setEditingCw(null);
                            }}
                            placeholder="Hán-Việt"
                            className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                          <input
                            type="text"
                            value={editingCw.meaning}
                            onChange={(e) =>
                              setEditingCw({ ...editingCw, meaning: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditCw();
                              if (e.key === 'Escape') setEditingCw(null);
                            }}
                            placeholder="Nghĩa tiếng Việt"
                            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                          <div className="sm:col-span-1 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={saveEditCw}
                              className="p-1.5 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg cursor-pointer"
                              title="Lưu"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCw(null)}
                              className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                              title="Hủy"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div>
                          <CardStudyModeSelector
                            compact
                            value={editingCw.cardMode}
                            onChange={(m) => setEditingCw({ ...editingCw, cardMode: m })}
                            label="Kiểu thẻ"
                          />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={cw.id}
                      className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors ${
                        isWordSelected
                          ? 'bg-teal-50/50 dark:bg-teal-950/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/60'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center flex-wrap gap-3 min-w-0">
                        {!readOnly && (
                          <input
                            type="checkbox"
                            checked={isWordSelected}
                            onChange={() => toggleSelectWord(cw.id)}
                            aria-label={`Chọn từ ghép ${cw.word}`}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer shrink-0"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => speakJapanese(cw.word)}
                          className="font-kanji font-bold text-base text-teal-900 dark:text-teal-200 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer flex items-center gap-1.5"
                          title="Nghe phát âm"
                        >
                          <span>{cw.word}</span>
                          <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        {cw.reading && (
                          <span className="font-mono text-slate-600 dark:text-slate-300">{cw.reading}</span>
                        )}
                        {cw.hanViet && (
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{cw.hanViet}</span>
                        )}
                        <span className="text-slate-600 dark:text-slate-300">{cw.meaning}</span>
                      </div>

                      {!readOnly && (
                        <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                          <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 mr-1">
                            {cwTwoWay ? (
                              <>
                                <span className={cwDue ? 'text-amber-700 font-medium' : 'text-emerald-700 dark:text-emerald-400'}>
                                  Thuận: {cwDue ? 'Đến hạn' : formatIntervalLabel(cw.srsState.intervalMinutes)}
                                </span>
                                {' · '}
                                <span className={cwReverseDue ? 'text-amber-700 font-medium' : 'text-emerald-700 dark:text-emerald-400'}>
                                  Đảo:{' '}
                                  {cwReverseDue
                                    ? 'Đến hạn'
                                    : formatIntervalLabel(cw.reverseSrsState?.intervalMinutes ?? 0)}
                                </span>
                              </>
                            ) : cwDue ? (
                              'Đến hạn ôn'
                            ) : (
                              `Ôn sau ${formatIntervalLabel(cw.srsState.intervalMinutes)}`
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCompoundWord(item.id, cw.id, {
                                cardMode: cwTwoWay ? 'one-way' : 'both',
                              })
                            }
                            className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              cwTwoWay
                                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                                : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                            }`}
                            title={
                              cwTwoWay
                                ? 'Đang bật ôn 2 chiều (nhấp để đổi về 1 chiều)'
                                : 'Đang ôn 1 chiều (nhấp để bật 2 chiều đảo mặt)'
                            }
                          >
                            {cwTwoWay ? '2 chiều' : '1 chiều'}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditCw(cw)}
                            className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg cursor-pointer"
                            title="Sửa từ ghép"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCompoundWord(item.id, cw.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                            title="Xóa từ ghép"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add New Compound Word Form */}
            {!readOnly && (
              <form
                onSubmit={handleAddCompoundSubmit}
                className="space-y-2.5 pt-1"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="Từ ghép (vd: 日本)"
                    className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
                    required
                  />
                  <input
                    type="text"
                    value={newReading}
                    onChange={(e) => setNewReading(e.target.value)}
                    placeholder="Cách đọc (vd: にほん)"
                    className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
                  />
                  <input
                    type="text"
                    value={newHanViet}
                    onChange={(e) => setNewHanViet(e.target.value)}
                    placeholder="Hán-Việt (vd: NHẬT BẢN)"
                    className="sm:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
                  />
                  <input
                    type="text"
                    value={newMeaning}
                    onChange={(e) => setNewMeaning(e.target.value)}
                    placeholder="Nghĩa tiếng Việt..."
                    className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
                    required
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 py-2 px-3 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
                    title="Thêm từ ghép"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <CardStudyModeSelector
                    compact
                    value={newCardMode}
                    onChange={setNewCardMode}
                    label="Kiểu thẻ từ ghép mới"
                  />
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
