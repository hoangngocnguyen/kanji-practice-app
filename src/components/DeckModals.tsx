import React, { useState } from 'react';
import {
  X,
  Upload,
  Cloud,
  Check,
  Copy,
  Globe,
  RefreshCw,
  LogOut,
  AlertCircle,
  ExternalLink,
  FolderPlus,
  FolderInput,
  Pencil,
  Trash2,
  Folder,
  ListTree,
} from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { FolderTreeNodeInput, useDecks } from '../context/DeckContext';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import { KanjiDeckExportBundle, StudyFolder } from '../types/deck';

interface JsonImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JsonImportModal: React.FC<JsonImportModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation(['srs', 'common']);
  const { brandName } = useLocale();
  const { folders, detectImportConflicts, importDeckBundle } = useDecks();
  const [bundle, setBundle] = useState<KanjiDeckExportBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [targetParentId, setTargetParentId] = useState<string>('');
  const [resetSrs, setResetSrs] = useState<boolean>(true);
  const [conflictMode, setConflictMode] = useState<'merge' | 'copy'>('merge');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const conflicts = bundle ? detectImportConflicts(bundle, targetParentId || null) : [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !parsed ||
          parsed.appName !== 'LuyenKanji' ||
          !Array.isArray(parsed.folders) ||
          !Array.isArray(parsed.items)
        ) {
          setError(t('srs:deckModals.import.invalidFormat', { brandName }));
          setBundle(null);
          return;
        }
        setBundle(parsed as KanjiDeckExportBundle);
      } catch {
        setError(t('srs:deckModals.import.invalidRead'));
        setBundle(null);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    if (!bundle) return;
    const res = importDeckBundle(
      bundle,
      targetParentId || null,
      resetSrs,
      conflicts.length > 0 ? conflictMode : 'copy'
    );
    setSuccessMsg(
      res.importedFolders > 0
        ? t('srs:deckModals.import.importedMsg', { folders: res.importedFolders, kanji: res.importedKanji })
        : t('srs:deckModals.import.mergedMsg', { kanji: res.importedKanji })
    );
    setTimeout(() => {
      setBundle(null);
      setSuccessMsg(null);
      onClose();
    }, 900);
  };

  const rootFolderInBundle = bundle?.folders.find((f) => f.id === bundle.rootFolderId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Upload className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>{t('srs:deckModals.import.title')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block border-2 border-dashed border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50/70 dark:bg-slate-900">
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-6 h-6 text-teal-700 dark:text-teal-400 mx-auto mb-1.5" />
            <span className="font-semibold text-slate-800 dark:text-slate-100 block">
              {t('srs:deckModals.import.dropLabel')}
            </span>
            <span className="text-slate-400 text-[11px]">
              {t('srs:deckModals.import.dropDesc')}
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {bundle && (
            <div className="p-3 rounded-xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 space-y-2">
              <div className="font-bold text-teal-950 dark:text-teal-100">
                {t('srs:deckModals.import.bundleLabel')}{' '}
                {bundle.rootFolderId === '__ALL__'
                  ? t('srs:deckModals.import.allFoldersBundle', { count: bundle.folders.length })
                  : rootFolderInBundle?.name || t('srs:deckModals.import.importFolderDefault')}
              </div>
              <div className="text-slate-600 dark:text-slate-300 tabular-nums">
                <Trans
                  ns="srs"
                  i18nKey="deckModals.import.summaryCount"
                  values={{ folders: bundle.folders.length, kanji: bundle.items.length }}
                  components={{ bold: <strong /> }}
                />
              </div>

              <label className="block space-y-1 pt-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">{t('srs:deckModals.import.targetPosition')}</span>
                <select
                  value={targetParentId}
                  onChange={(e) => setTargetParentId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs"
                >
                  <option value="">{t('srs:deckModals.import.rootOption')}</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {t('srs:deckModals.import.insideOption', { name: f.name })}
                    </option>
                  ))}
                </select>
              </label>

              {conflicts.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100 space-y-2">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{t('srs:deckModals.import.conflictDetected', { name: conflicts[0] })}</span>
                  </div>
                  <div className="space-y-1.5 pl-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="import-conflict-mode"
                        checked={conflictMode === 'merge'}
                        onChange={() => setConflictMode('merge')}
                        className="text-teal-700 dark:text-teal-400"
                      />
                      <span>{t('srs:deckModals.import.conflictMerge')}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="import-conflict-mode"
                        checked={conflictMode === 'copy'}
                        onChange={() => setConflictMode('copy')}
                        className="text-teal-700 dark:text-teal-400"
                      />
                      <span>{t('srs:deckModals.import.conflictCopy')}</span>
                    </label>
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetSrs}
                  onChange={(e) => setResetSrs(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                />
                <span className="text-slate-700 dark:text-slate-200">
                  {t('srs:deckModals.import.resetSrs')}
                </span>
              </label>
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t('common:close')}
          </button>
          <button
            type="button"
            disabled={!bundle}
            onClick={handleImport}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl cursor-pointer disabled:cursor-not-allowed"
          >
            {t('srs:deckModals.import.confirmImport')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SupabaseCloudModalProps {
  isOpen: boolean;
  shareFolderId: string | null;
  onClose: () => void;
}

export const SupabaseCloudModal: React.FC<SupabaseCloudModalProps> = ({
  isOpen,
  shareFolderId,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { isEn, toLocalePath } = useLocale();
  const {
    folders,
    supabaseEnabled,
    cloudUser,
    isSyncing,
    lastSyncedAt,
    lastSyncedVersion,
    syncError,
    triggerAnkiSync,
    resolveConflictPush,
    resolveConflictPull,
    logoutCloud,
    publishFolderPublicly,
    unpublishFolderPublicly,
  } = useDecks();
  const { displayName, openAuthModal } = useAuth();

  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetFolder = shareFolderId ? folders.find((f) => f.id === shareFolderId) : null;
  const shareUrl = targetFolder?.shareSlug
    ? `${window.location.origin}${toLocalePath(`/share/${targetFolder.shareSlug}`)}`
    : '';

  const handleToggleShare = async () => {
    if (!targetFolder) return;
    setAuthError(null);
    try {
      if (targetFolder.isPublic) {
        await unpublishFolderPublicly(targetFolder.id);
        setStatusMsg(t('srs:deckModals.cloud.shareOffSuccess'));
      } else {
        await publishFolderPublicly(targetFolder.id);
        setStatusMsg(t('srs:deckModals.cloud.shareOnSuccess'));
      }
    } catch (err: any) {
      setAuthError(err?.message || t('srs:deckModals.cloud.shareToggleError'));
    }
  };

  const handleCopyShareUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Cloud className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>
              {targetFolder
                ? t('srs:deckModals.cloud.shareTitle', { name: targetFolder.name })
                : t('srs:deckModals.cloud.defaultTitle')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!supabaseEnabled ? (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 space-y-1.5">
              <p className="font-bold">{t('srs:deckModals.cloud.offlineHeading')}</p>
              <p>
                <Trans
                  ns="srs"
                  i18nKey="deckModals.cloud.offlineDesc"
                  components={{ bold: <strong /> }}
                />
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
              <p className="font-bold text-slate-800 dark:text-slate-100">{t('srs:deckModals.cloud.setupHeading')}</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  <Trans
                    ns="srs"
                    i18nKey="deckModals.cloud.setupStep1"
                    components={{ code: <code>docs/supabase_decks_schema.sql</code> }}
                  />
                </li>
                <li>
                  <Trans
                    ns="srs"
                    i18nKey="deckModals.cloud.setupStep2"
                    components={{
                      c1: <code>VITE_SUPABASE_URL</code>,
                      c2: <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>,
                      c3: <code>SUPABASE_URL</code>,
                      c4: <code>SUPABASE_SECRET_KEY</code>,
                      c5: <code>.env</code>,
                    }}
                  />
                </li>
              </ol>
            </div>
          </div>
        ) : !cloudUser ? (
          <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed">
              {t('srs:deckModals.cloud.loginPrompt')}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal('login');
              }}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl cursor-pointer transition-colors"
            >
              {t('srs:deckModals.cloud.loginBtn')}
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">{displayName}</div>
                <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                  {lastSyncedAt
                    ? t('srs:deckModals.cloud.syncVersion', {
                        version: lastSyncedVersion,
                        time: new Date(lastSyncedAt).toLocaleTimeString(isEn ? 'en-US' : 'vi-VN'),
                      })
                    : t('srs:deckModals.cloud.readySync')}
                </div>
              </div>
              <button
                type="button"
                onClick={logoutCloud}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                title={t('srs:deckModals.cloud.logoutTitle')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isSyncing}
              onClick={() =>
                triggerAnkiSync().then((res) => {
                  if (res === 'synced') setStatusMsg(t('srs:deckModals.cloud.syncedMsg'));
                  if (res === 'conflict') onClose();
                })
              }
              className="w-full py-2.5 px-3 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{t('srs:deckModals.cloud.syncNowBtn')}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => resolveConflictPush().then(() => setStatusMsg(t('srs:deckModals.cloud.pushSuccess')))}
                className="py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('srs:deckModals.cloud.pushCloudBtn')}</span>
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => resolveConflictPull().then(() => setStatusMsg(t('srs:deckModals.cloud.pullSuccess')))}
                className="py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{t('srs:deckModals.cloud.pullCloudBtn')}</span>
              </button>
            </div>

            {targetFolder && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>{t('srs:deckModals.cloud.publicShareLabel')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleShare}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      targetFolder.isPublic
                        ? 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70'
                        : 'bg-teal-700 text-white'
                    }`}
                  >
                    {targetFolder.isPublic ? t('srs:deckModals.cloud.turnOffShare') : t('srs:deckModals.cloud.turnOnShare')}
                  </button>
                </div>

                {targetFolder.isPublic && shareUrl && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={handleCopyShareUrl}
                      className="px-2.5 py-1.5 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 rounded-lg font-semibold cursor-pointer flex items-center gap-1"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? t('common:copied') : t('common:copy')}</span>
                    </button>
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                      title={t('srs:deckModals.cloud.openShareTitle')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {(syncError || authError) && (
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400">
                {syncError || authError}
              </div>
            )}
            {statusMsg && (
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400">
                {statusMsg}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function parseFolderTreeText(raw: string): FolderTreeNodeInput[] {
  const roots: FolderTreeNodeInput[] = [];
  const stack: { indent: number; node: FolderTreeNodeInput }[] = [];

  const insertPath = (segments: string[]) => {
    let currentList = roots;
    for (const seg of segments) {
      const clean = seg.trim();
      if (!clean) continue;
      let existing = currentList.find(
        (n) => n.name.toLowerCase() === clean.toLowerCase()
      );
      if (!existing) {
        existing = { name: clean, children: [] };
        currentList.push(existing);
      }
      currentList = existing.children;
    }
  };

  const lines = raw.split(/\r?\n/);
  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

    // Normalize tabs to 2 spaces for consistent indentation calculation
    const expanded = rawLine.replace(/\t/g, '  ');
    const leadingSpaces = expanded.match(/^(\s*)/)?.[1].length || 0;
    const stripped = expanded
      .trim()
      .replace(/^(?:[-*•]+|[├└│─]+)\s*/, '')
      .trim();

    if (!stripped) continue;

    // Support slash path syntax: "JLPT N5 / Bài 1 / Phần A"
    if (stripped.includes('/') && leadingSpaces === 0) {
      const segments = stripped.split('/').map((s) => s.trim()).filter(Boolean);
      if (segments.length > 0) {
        insertPath(segments);
        stack.length = 0;
      }
      continue;
    }

    const newNode: FolderTreeNodeInput = { name: stripped, children: [] };

    while (stack.length > 0 && stack[stack.length - 1].indent >= leadingSpaces) {
      stack.pop();
    }

    if (stack.length === 0) {
      roots.push(newNode);
    } else {
      stack[stack.length - 1].node.children.push(newNode);
    }

    stack.push({ indent: leadingSpaces, node: newNode });
  }

  return roots;
}

function countTreeNodes(nodes: FolderTreeNodeInput[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countTreeNodes(n.children), 0);
}

interface FolderFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'rename';
  parentId: string | null;
  folder?: StudyFolder | null;
  onClose: () => void;
}

export const FolderFormModal: React.FC<FolderFormModalProps> = ({
  isOpen,
  mode,
  parentId,
  folder,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const sampleTreeText = t('srs:deckModals.folderForm.sampleTreeText');
  const {
    folders,
    isDuplicateFolderName,
    createFolder,
    createFolderTree,
    renameFolder,
  } = useDecks();
  const [createTab, setCreateTab] = useState<'single' | 'tree'>('single');
  const [name, setName] = useState(mode === 'rename' && folder ? folder.name : '');
  const [treeText, setTreeText] = useState('');
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setCreateTab('single');
      setName(mode === 'rename' && folder ? folder.name : '');
      setTreeText('');
      setError(null);
    }
  }, [isOpen, mode, folder]);

  const parsedTree = React.useMemo(
    () => (createTab === 'tree' ? parseFolderTreeText(treeText) : []),
    [createTab, treeText]
  );
  const totalTreeNodes = React.useMemo(
    () => countTreeNodes(parsedTree),
    [parsedTree]
  );

  if (!isOpen) return null;

  const targetParentId = mode === 'rename' && folder ? folder.parentId : parentId;
  const parentFolder = targetParentId
    ? folders.find((f) => f.id === targetParentId)
    : null;
  const isLiveDuplicate = isDuplicateFolderName(
    name,
    targetParentId,
    mode === 'rename' && folder ? folder.id : undefined
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      if (createTab === 'tree') {
        if (totalTreeNodes === 0) return;
        createFolderTree(parentId, parsedTree);
        onClose();
        return;
      }
      const res = createFolder(name, parentId);
      if (!res.ok) {
        setError(res.error || t('srs:deckModals.folderForm.createFailed'));
        return;
      }
    } else if (folder) {
      const res = renameFolder(folder.id, name);
      if (!res.ok) {
        setError(res.error || t('srs:deckModals.folderForm.renameFailed'));
        return;
      }
    }
    onClose();
  };

  const renderTreePreview = (nodes: FolderTreeNodeInput[], depth = 0): React.ReactNode =>
    nodes.map((node, idx) => (
      <React.Fragment key={`${depth}-${idx}-${node.name}`}>
        <div
          className="flex items-center gap-1.5 py-1 text-xs text-slate-700 dark:text-slate-200"
          style={{ paddingLeft: `${depth * 18 + 8}px` }}
        >
          <Folder className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
          <span className="truncate font-medium">{node.name}</span>
        </div>
        {node.children.length > 0 && renderTreePreview(node.children, depth + 1)}
      </React.Fragment>
    ));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className={`bg-white dark:bg-[#131c2e] rounded-2xl w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4 transition-all ${
          mode === 'create' && createTab === 'tree' ? 'max-w-lg' : 'max-w-md'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {mode === 'create' ? (
              <FolderPlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            ) : (
              <Pencil className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            )}
            <span>
              {mode === 'create'
                ? parentFolder
                  ? t('srs:deckModals.folderForm.createInTitle', { name: parentFolder.name })
                  : t('srs:deckModals.folderForm.createNewTitle')
                : t('srs:deckModals.folderForm.renameTitle')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'create' && (
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setCreateTab('single');
                setError(null);
              }}
              className={`py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                createTab === 'single'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderPlus className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('srs:deckModals.folderForm.tabSingle')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateTab('tree');
                setError(null);
              }}
              className={`py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                createTab === 'tree'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ListTree className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('srs:deckModals.folderForm.tabTree')}</span>
            </button>
          </div>
        )}

        {mode === 'create' && createTab === 'tree' ? (
          <div className="space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3 py-2">
              <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                <div>
                  <Trans
                    ns="srs"
                    i18nKey="deckModals.folderForm.treeHint"
                    components={{
                      code1: <code className="font-mono font-semibold text-teal-800 dark:text-teal-300" />,
                      code2: <code className="font-mono" />,
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTreeText(sampleTreeText)}
                className="px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-lg cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {t('srs:deckModals.folderForm.insertSampleBtn')}
              </button>
            </div>

            <textarea
              value={treeText}
              onChange={(e) => setTreeText(e.target.value)}
              rows={6}
              placeholder={sampleTreeText}
              autoFocus
              className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 leading-relaxed"
            />

            {totalTreeNodes > 0 && (
              <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <span>{t('srs:deckModals.folderForm.treePreviewTitle')}</span>
                  <span className="text-teal-700 dark:text-teal-400 tabular-nums">
                    {t('srs:deckModals.folderForm.folderCount', { count: totalTreeNodes })}
                  </span>
                </div>
                <div className="max-h-36 overflow-y-auto py-1.5 px-1 bg-white dark:bg-[#131c2e]">
                  {renderTreePreview(parsedTree)}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            <label className="block space-y-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-200 block">{t('srs:deckModals.folderForm.nameLabel')}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder={t('srs:deckModals.folderForm.namePlaceholder')}
                autoFocus
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
            </label>

            {(isLiveDuplicate || error) && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  {error || t('srs:deckModals.folderForm.duplicateError', { name: name.trim() })}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t('common:cancel')}
          </button>
          <button
            type="submit"
            disabled={
              mode === 'create' && createTab === 'tree'
                ? totalTreeNodes === 0
                : !name.trim() || isLiveDuplicate
            }
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl cursor-pointer disabled:cursor-not-allowed"
          >
            {mode === 'create'
              ? createTab === 'tree'
                ? totalTreeNodes > 0
                  ? t('srs:deckModals.folderForm.createCountBtn', { count: totalTreeNodes })
                  : t('srs:deckModals.folderForm.createCountBtnEmpty')
                : t('srs:deckModals.folderForm.createBtn')
              : t('common:saveChanges')}
          </button>
        </div>
      </form>
    </div>
  );
};

interface MoveFolderModalProps {
  isOpen: boolean;
  folder: StudyFolder | null;
  onClose: () => void;
}

export const MoveFolderModal: React.FC<MoveFolderModalProps> = ({
  isOpen,
  folder,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { folders, getDescendantFolderIds, moveFolder } = useDecks();
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen && folder) {
      setSelectedTarget(folder.parentId ?? '');
      setError(null);
    }
  }, [isOpen, folder]);

  if (!isOpen || !folder) return null;

  const excludedIds = new Set(getDescendantFolderIds(folder.id));

  // Build flat indented list of valid destination folders
  const buildTargetOptions = (
    parentId: string | null = null,
    depth = 0
  ): { id: string; label: string; depth: number }[] => {
    const children = folders
      .filter((f) => f.parentId === parentId && !excludedIds.has(f.id))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const out: { id: string; label: string; depth: number }[] = [];
    for (const c of children) {
      out.push({ id: c.id, label: c.name, depth });
      out.push(...buildTargetOptions(c.id, depth + 1));
    }
    return out;
  };

  const options = buildTargetOptions(null, 0);

  const handleConfirmMove = () => {
    const targetParentId = selectedTarget === '' ? null : selectedTarget;
    const res = moveFolder(folder.id, targetParentId);
    if (!res.ok) {
      setError(res.error || t('srs:deckModals.moveFolder.moveError'));
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderInput className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span className="truncate">{t('srs:deckModals.moveFolder.title', { name: folder.name })}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <p className="text-slate-500 dark:text-slate-400">{t('srs:deckModals.moveFolder.selectTarget')}</p>
          <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            <label className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer">
              <input
                type="radio"
                name="move-target"
                checked={selectedTarget === ''}
                onChange={() => {
                  setSelectedTarget('');
                  setError(null);
                }}
                className="text-teal-700 dark:text-teal-400"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {t('srs:deckModals.moveFolder.rootOption')}
              </span>
            </label>

            {options.map((opt) => (
              <label
                key={opt.id}
                className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                style={{ paddingLeft: `${opt.depth * 16 + 12}px` }}
              >
                <input
                  type="radio"
                  name="move-target"
                  checked={selectedTarget === opt.id}
                  onChange={() => {
                    setSelectedTarget(opt.id);
                    setError(null);
                  }}
                  className="text-teal-700 dark:text-teal-400"
                />
                <span className="text-slate-700 dark:text-slate-200 truncate">{opt.label}</span>
              </label>
            ))}
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirmMove}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
          >
            {t('srs:deckModals.moveFolder.confirmBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteFolderConfirmModalProps {
  isOpen: boolean;
  folder: StudyFolder | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export const DeleteFolderConfirmModal: React.FC<DeleteFolderConfirmModalProps> = ({
  isOpen,
  folder,
  onClose,
  onDeleted,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { getDescendantFolderIds, getItemsForFolderRecursive, deleteFolder } = useDecks();

  if (!isOpen || !folder) return null;

  const subCount = Math.max(0, getDescendantFolderIds(folder.id).length - 1);
  const kanjiCount = getItemsForFolderRecursive(folder.id).length;

  const handleConfirm = () => {
    deleteFolder(folder.id);
    onClose();
    if (onDeleted) onDeleted();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-sm w-full p-5 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <span>{t('srs:deckModals.deleteFolder.title')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t('srs:deckModals.deleteFolder.confirmPrefix')}{' '}
          <strong className="text-slate-900 dark:text-slate-100">"{folder.name}"</strong>
          {subCount > 0 ? t('srs:deckModals.deleteFolder.subCountPart', { count: subCount }) : ''}
          {kanjiCount > 0 ? t('srs:deckModals.deleteFolder.kanjiCountPart', { count: kanjiCount }) : ''}
          {t('srs:deckModals.deleteFolder.confirmSuffix')}
        </p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
          >
            {t('srs:deckModals.deleteFolder.deleteForeverBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
