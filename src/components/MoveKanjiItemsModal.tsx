import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDecks } from '../context/DeckContext';
import { FolderTreePickerModal } from './FolderTreePickerModal';

interface MoveKanjiItemsModalProps {
  isOpen: boolean;
  itemIds: string[];
  sourceFolderId: string;
  onClose: () => void;
  onMoved?: (result: {
    movedCount: number;
    mergedCount: number;
    targetName: string;
  }) => void;
}

export const MoveKanjiItemsModal: React.FC<MoveKanjiItemsModalProps> = ({
  isOpen,
  itemIds,
  sourceFolderId,
  onClose,
  onMoved,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { folders, items, getItemsForFolderRecursive, moveKanjiItems } = useDecks();
  const [error, setError] = useState<string | null>(null);

  const selectedItems = useMemo(() => {
    const idSet = new Set(itemIds);
    return items.filter((it) => idSet.has(it.id));
  }, [items, itemIds]);

  const itemSourceFolderIds = useMemo(
    () => new Set(selectedItems.map((it) => it.folderId)),
    [selectedItems]
  );

  const disabledIds = useMemo(() => {
    const map: Record<string, string> = {};
    if (
      itemSourceFolderIds.size === 1 &&
      itemSourceFolderIds.has(sourceFolderId)
    ) {
      map[sourceFolderId] = t('srs:moveModal.alreadyHere');
    }
    return map;
  }, [itemSourceFolderIds, sourceFolderId, t]);

  const folderOptions = useMemo(
    () =>
      folders.map((f) => ({
        id: f.id,
        name: f.name,
        parentId: f.parentId,
        sortOrder: f.sortOrder,
        createdAt: f.createdAt,
        itemCount: getItemsForFolderRecursive(f.id).length,
      })),
    [folders, getItemsForFolderRecursive]
  );

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen || itemIds.length === 0) return null;

  const handleConfirm = (targetFolderId: string | null) => {
    if (!targetFolderId) {
      setError(t('srs:moveModal.selectTargetError'));
      return;
    }
    const targetFolder = folders.find((f) => f.id === targetFolderId);
    const res = moveKanjiItems(itemIds, targetFolderId);
    if (res.movedCount === 0 && res.mergedCount === 0) {
      setError(t('srs:moveModal.alreadyInFolderError'));
      return;
    }
    onMoved?.({
      ...res,
      targetName: targetFolder?.name || t('srs:moveModal.destFallback'),
    });
    onClose();
  };

  const previewStrip =
    selectedItems.length > 0 ? (
      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex flex-wrap gap-1.5">
        {selectedItems.slice(0, 12).map((it) => (
          <span
            key={it.id}
            className="w-8 h-8 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-base font-bold text-slate-900 dark:text-slate-100"
          >
            {it.kanji}
          </span>
        ))}
        {selectedItems.length > 12 && (
          <span className="px-2.5 h-8 rounded-lg bg-slate-200/70 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            +{selectedItems.length - 12}
          </span>
        )}
      </div>
    ) : null;

  return (
    <FolderTreePickerModal
      isOpen={isOpen}
      title={t('srs:moveModal.title', { count: selectedItems.length })}
      description={t('srs:moveModal.description')}
      folders={folderOptions}
      allowRoot={false}
      initialSelectedId=""
      disabledIds={disabledIds}
      headerPreview={previewStrip}
      confirmLabel={t('srs:moveModal.confirmMove')}
      emptyText={t('srs:moveModal.noOtherFolders')}
      error={error}
      onClearError={() => setError(null)}
      onConfirm={handleConfirm}
      onClose={onClose}
    />
  );
};
