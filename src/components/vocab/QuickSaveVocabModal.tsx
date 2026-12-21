import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookMarked, Check, Folder, Plus, X } from 'lucide-react';
import { useVocab } from '../../context/VocabContext';
import { useLocale } from '../../context/LocaleContext';
import { DictionaryWordEntry } from '../../services/dictionaryService';

interface QuickSaveVocabModalProps {
  isOpen: boolean;
  entry: DictionaryWordEntry | null;
  onClose: () => void;
  onSaved?: (info: { folderName: string; created: boolean }) => void;
}

export const QuickSaveVocabModal: React.FC<QuickSaveVocabModalProps> = ({
  isOpen,
  entry,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation(['vocab', 'common']);
  const { isEn } = useLocale();
  const { folders, addCard, createFolder } = useVocab();

  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [newFolderName, setNewFolderName] = useState<string>(() =>
    t('quickSave.defaultFolderName')
  );
  const [meaningInput, setMeaningInput] = useState<string>('');
  const [hanVietInput, setHanVietInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !entry) return;
    const defaultMeaning =
      entry.meaningsVi.join('; ') ||
      entry.sensesEn
        .slice(0, 2)
        .map((s) => s.glosses.slice(0, 3).join(', '))
        .join('; ');
    setMeaningInput(defaultMeaning);
    setHanVietInput(entry.hanViet || '');
    setErrorMsg(null);

    if (folders.length > 0) {
      setMode('existing');
      setSelectedFolderId((prev) =>
        prev && folders.some((f) => f.id === prev) ? prev : folders[0].id
      );
    } else {
      setMode('new');
      setNewFolderName(t('quickSave.defaultFolderName'));
    }
  }, [isOpen, entry, folders, t]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !entry) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMeaning = meaningInput.trim();
    if (!cleanMeaning) {
      setErrorMsg(t('quickSave.meaningRequired'));
      return;
    }

    let targetFolderId = selectedFolderId;
    let targetFolderName = folders.find((f) => f.id === selectedFolderId)?.name || '';

    if (mode === 'new' || !targetFolderId) {
      const cleanName = newFolderName.trim();
      if (!cleanName) {
        setErrorMsg(t('quickSave.folderNameRequired'));
        return;
      }
      const createdFolder = createFolder(
        cleanName,
        null,
        t('quickSave.defaultFolderDesc')
      );
      if (!createdFolder) {
        setErrorMsg(t('quickSave.createFolderError'));
        return;
      }
      targetFolderId = createdFolder.id;
      targetFolderName = createdFolder.name;
    }

    const firstEx = entry.examples[0];
    const result = addCard(targetFolderId, {
      word: entry.word,
      reading: entry.reading || entry.word,
      meaning: cleanMeaning,
      hanViet: hanVietInput.trim() || undefined,
      partOfSpeech: entry.partsOfSpeech[0] || undefined,
      examples: firstEx
        ? [
            {
              jp: firstEx.jp,
              kana: firstEx.kana || '',
              vi: firstEx.vi || '',
            },
          ]
        : undefined,
    });

    if (!result.card) {
      setErrorMsg(t('quickSave.saveCardError'));
      return;
    }

    onSaved?.({ folderName: targetFolderName, created: result.created });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSave.dialogAria')}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <BookMarked className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t('quickSave.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                <span className="font-kanji font-bold text-slate-800 dark:text-slate-100">{entry.word}</span>
                {entry.reading && entry.reading !== entry.word && ` · ${entry.reading}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t('quickSave.meaningLabel')}
            </label>
            <input
              type="text"
              value={meaningInput}
              onChange={(e) => setMeaningInput(e.target.value)}
              placeholder={t('quickSave.meaningPlaceholder')}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {!isEn && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {t('quickSave.hanVietLabel')}
              </label>
              <input
                type="text"
                value={hanVietInput}
                onChange={(e) => setHanVietInput(e.target.value)}
                placeholder={t('quickSave.hanVietPlaceholder')}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 text-sm text-slate-900 dark:text-slate-100 uppercase"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {t('quickSave.chooseFolder')}
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setMode('existing')}
                  disabled={folders.length === 0}
                  className={`px-2.5 py-1 rounded-md cursor-pointer disabled:opacity-40 ${
                    mode === 'existing' ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('quickSave.existingTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('new')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    mode === 'new' ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('quickSave.newTab')}
                </button>
              </div>
            </div>

            {mode === 'existing' && folders.length > 0 ? (
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700/80 divide-y divide-slate-100 dark:divide-slate-800">
                {folders.map((folder) => {
                  const selected = folder.id === selectedFolderId;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSelectedFolderId(folder.id)}
                      className={`w-full px-3 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selected ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Folder className={`w-4 h-4 shrink-0 ${selected ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      {selected && <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="relative">
                <Plus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder={t('quickSave.newFolderPlaceholder')}
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {t('common:cancel')}
          </button>
          <button
            type="submit"
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>{t('quickSave.saveBtn')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
