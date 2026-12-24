import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Layers3,
  Link2,
  Volume2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  FolderPlus,
  Loader2,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { KanjiDetail } from '../types/kanji';
import { SrsMatchGradeResult, useDecks } from '../context/DeckContext';
import { useLocale } from '../context/LocaleContext';
import { RADICALS_LIST, getKanjiDecomposition } from '../data/radicalsData';
import { fetchAndDecomposeKanji } from '../utils/kanjiSubElementParser';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import {
  cleanMeaningsList,
  cleanReadingsList,
  getFullKanjiDetail,
  getQuickLocalKanjiDetails,
  isPlaceholderKanjiText,
  sanitizeKanjiDetail,
} from '../utils/kanjiApi';
import { speakJapanese } from '../utils/speech';
import { resolveBestMnemonicText } from '../services/mnemonicService';

export interface DrillCompoundSeed {
  word: string;
  reading: string;
  hanViet: string;
  meaning: string;
  kanji: string;
}

interface InteractiveDrillsModalProps {
  isOpen: boolean;
  title: string;
  folderId?: string | null;
  seedChars: string[];
  compoundSeeds?: DrillCompoundSeed[];
  initialMode?: 'radicals' | 'match';
  onSaveWrongKanji?: (details: KanjiDetail[]) => void;
  onInspectChar?: (char: string) => void;
  onClose: () => void;
}

interface RadicalPartTile {
  id: string;
  glyph: string;
  hanViet: string;
  meaning: string;
  strokeCount: number;
}

interface RadicalQuestion {
  kanji: string;
  hanViet: string;
  meaning: string;
  mnemonicStory: string;
  requiredGlyphs: string[];
  trayTiles: RadicalPartTile[];
}

interface MatchPairItem {
  id: string;
  leftWord: string;
  rightMeaning: string;
  readingHint: string;
  kanjiChar: string;
  isCompound: boolean;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildRadicalTray(
  kanji: string,
  requiredParts: Array<{ glyph: string; hanViet: string; meaning: string; strokeCount: number }>
): RadicalPartTile[] {
  const requiredTiles: RadicalPartTile[] = requiredParts.map((p, idx) => ({
    id: `req-${idx}-${p.glyph}`,
    glyph: p.glyph,
    hanViet: p.hanViet || SINO_VIETNAMESE_MAP[p.glyph] || '',
    meaning: p.meaning || '',
    strokeCount: p.strokeCount || 1,
  }));

  const requiredGlyphSet = new Set(requiredParts.map((p) => p.glyph));
  const avgStrokes =
    requiredParts.reduce((s, p) => s + (p.strokeCount || 2), 0) /
    Math.max(1, requiredParts.length);

  const candidates = RADICALS_LIST.filter(
    (r) => !requiredGlyphSet.has(r.character) && r.character !== kanji
  ).sort(
    (a, b) =>
      Math.abs(a.strokeCount - avgStrokes) - Math.abs(b.strokeCount - avgStrokes)
  );

  const distractorPool = shuffleArray(candidates.slice(0, 28)).slice(
    0,
    Math.max(4, 8 - requiredTiles.length)
  );

  const distractorTiles: RadicalPartTile[] = distractorPool.map((r, idx) => ({
    id: `dist-${idx}-${r.character}`,
    glyph: r.character,
    hanViet: r.hanViet,
    meaning: r.meaning,
    strokeCount: r.strokeCount,
  }));

  return shuffleArray([...requiredTiles, ...distractorTiles]);
}

async function resolveCleanKanjiDetailsMap(
  chars: string[]
): Promise<Record<string, KanjiDetail>> {
  const unique = Array.from(new Set(chars));
  if (unique.length === 0) return {};

  const quickMap = await getQuickLocalKanjiDetails(unique).catch(
    () => ({} as Record<string, KanjiDetail>)
  );

  const result: Record<string, KanjiDetail> = {};
  const missingChars: string[] = [];

  for (const ch of unique) {
    const candidate = quickMap[ch] || KANJI_DICTIONARY[ch];
    if (candidate) {
      const clean = sanitizeKanjiDetail(candidate);
      result[ch] = clean;
      if (
        clean.meanings.length === 0 ||
        (clean.on.length === 0 && clean.kun.length === 0)
      ) {
        missingChars.push(ch);
      }
    } else {
      missingChars.push(ch);
    }
  }

  if (missingChars.length > 0) {
    const fetched = await Promise.all(
      missingChars.slice(0, 16).map(async (ch) => {
        try {
          const full = await getFullKanjiDetail(ch);
          return [ch, sanitizeKanjiDetail(full)] as const;
        } catch {
          return null;
        }
      })
    );

    for (const pair of fetched) {
      if (!pair) continue;
      const [ch, detail] = pair;
      const prev = result[ch];
      result[ch] = prev
        ? {
            ...prev,
            hanViet:
              prev.hanViet && prev.hanViet !== 'Chưa rõ'
                ? prev.hanViet
                : detail.hanViet,
            meanings: prev.meanings.length > 0 ? prev.meanings : detail.meanings,
            on: prev.on.length > 0 ? prev.on : detail.on,
            kun: prev.kun.length > 0 ? prev.kun : detail.kun,
            examples: prev.examples.length > 0 ? prev.examples : detail.examples,
          }
        : detail;
    }
  }

  return result;
}

const EMPTY_COMPOUND_SEEDS: DrillCompoundSeed[] = [];

export const InteractiveDrillsModal: React.FC<InteractiveDrillsModalProps> = ({
  isOpen,
  title,
  folderId = null,
  seedChars,
  compoundSeeds = EMPTY_COMPOUND_SEEDS,
  initialMode = 'radicals',
  onSaveWrongKanji,
  onInspectChar,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet } = useLocale();
  const { gradeKanjiCharSrs, gradeCompoundWordSrs } = useDecks();
  const [drillMode, setDrillMode] = useState<'radicals' | 'match'>(initialMode);
  const [isPreparing, setIsPreparing] = useState(false);

  // Radical assembly state
  const [radicalQuestions, setRadicalQuestions] = useState<RadicalQuestion[]>([]);
  const [radIdx, setRadIdx] = useState(0);
  const [pickedTiles, setPickedTiles] = useState<RadicalPartTile[]>([]);
  const [radStatus, setRadStatus] = useState<'idle' | 'correct' | 'wrong' | 'revealed'>('idle');
  const [radScore, setRadScore] = useState(0);
  const [radFinished, setRadFinished] = useState(false);
  const [radCurrentHadMistake, setRadCurrentHadMistake] = useState(false);
  const [radCurrentSrsStatus, setRadCurrentSrsStatus] = useState<SrsMatchGradeResult | null>(null);

  // Pair matching state
  const [matchRounds, setMatchRounds] = useState<MatchPairItem[][]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [rightOptions, setRightOptions] = useState<MatchPairItem[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{ left: string; right: string } | null>(null);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [matchFinished, setMatchFinished] = useState(false);
  const [lastMatchSrsNotice, setLastMatchSrsNotice] = useState<{
    word: string;
    result: SrsMatchGradeResult;
  } | null>(null);

  // Shared missed characters & SRS counters per session
  const [wrongKanjiChars, setWrongKanjiChars] = useState<string[]>([]);
  const [srsSessionCounts, setSrsSessionCounts] = useState<{ good: number; hard: number }>({
    good: 0,
    hard: 0,
  });

  const compoundSeedsRef = React.useRef<DrillCompoundSeed[]>(compoundSeeds);
  compoundSeedsRef.current = compoundSeeds;

  const prepRequestIdRef = React.useRef(0);
  const lastSessionKeyRef = React.useRef<string>('');
  const matchMistakenIdsRef = React.useRef<Set<string>>(new Set());
  const matchGradedIdsRef = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen) {
      setDrillMode(initialMode);
    } else {
      lastSessionKeyRef.current = '';
      prepRequestIdRef.current += 1;
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const seedCharsKey = useMemo(
    () => Array.from(new Set(seedChars.filter((c) => /\p{Script=Han}/u.test(c)))).join(''),
    [seedChars]
  );

  const uniqueChars = useMemo(() => Array.from(seedCharsKey), [seedCharsKey]);

  const compoundSeedsKey = useMemo(
    () =>
      compoundSeeds
        .filter((c) => c.word && c.meaning)
        .map((c) => c.word)
        .slice(0, 60)
        .join('|'),
    [compoundSeeds]
  );

  // Prepare Radical Assembly Questions
  const prepareRadicalDrill = useCallback(async () => {
    const reqId = ++prepRequestIdRef.current;
    if (uniqueChars.length === 0) {
      setRadicalQuestions([]);
      setIsPreparing(false);
      return;
    }
    setIsPreparing(true);
    setRadIdx(0);
    setPickedTiles([]);
    setRadStatus('idle');
    setRadScore(0);
    setRadFinished(false);
    setRadCurrentHadMistake(false);
    setRadCurrentSrsStatus(null);
    setWrongKanjiChars([]);
    setSrsSessionCounts({ good: 0, hard: 0 });

    try {
      const sampleChars = shuffleArray(uniqueChars).slice(0, 16);
      const [detailsMap, decomps] = await Promise.all([
        resolveCleanKanjiDetailsMap(sampleChars),
        Promise.all(
          sampleChars.map(async (char) => {
            const localHv =
              SINO_VIETNAMESE_MAP[char] || KANJI_DICTIONARY[char]?.hanViet;
            try {
              const dec = await fetchAndDecomposeKanji(char, localHv);
              return { char, dec };
            } catch {
              return { char, dec: getKanjiDecomposition(char, localHv) };
            }
          })
        ),
      ]);

      const questions: RadicalQuestion[] = [];
      for (const { char, dec } of decomps) {
        const info = detailsMap[char];
        const rawParts =
          dec.directComponents && dec.directComponents.length >= 2
            ? dec.directComponents
            : dec.components;

        const cleanParts = rawParts
          .filter((c) => c.radical && c.radical !== char)
          .slice(0, 4)
          .map((c) => ({
            glyph: c.variant || c.radical,
            hanViet: c.hanViet,
            meaning: c.meaning,
            strokeCount: c.strokeCount,
          }));

        if (cleanParts.length < 2) continue;

        const rawHv =
          dec.hanViet || info?.hanViet || SINO_VIETNAMESE_MAP[char] || '';
        const hv = !isPlaceholderKanjiText(rawHv) ? rawHv : '';
        const cleanMeanings = cleanMeaningsList(info?.meanings);
        const meaning =
          cleanMeanings.slice(0, 3).join(', ') ||
          (showHanViet && hv
            ? t('srs:drillsModal.meaningFallbackHv', { hv })
            : t('srs:drillsModal.meaningFallbackDefault'));

        const bestStory = await resolveBestMnemonicText(char, dec.mnemonicStory);

        questions.push({
          kanji: char,
          hanViet: hv,
          meaning,
          mnemonicStory: bestStory,
          requiredGlyphs: cleanParts.map((p) => p.glyph),
          trayTiles: buildRadicalTray(char, cleanParts),
        });

        if (questions.length >= 8) break;
      }

      if (reqId !== prepRequestIdRef.current) return;
      setRadicalQuestions(questions);
    } finally {
      if (reqId === prepRequestIdRef.current) {
        setIsPreparing(false);
      }
    }
  }, [uniqueChars, showHanViet, t]);

  // Prepare Pair Matching Rounds (uses real compounds if >=4, otherwise Kanji <-> Nghĩa & Hán-Việt)
  const prepareMatchDrill = useCallback(async () => {
    const reqId = ++prepRequestIdRef.current;
    setRoundIdx(0);
    setMatchedIds([]);
    setSelectedLeftId(null);
    setMismatchPair(null);
    setMatchMistakes(0);
    setMatchFinished(false);
    setLastMatchSrsNotice(null);
    setWrongKanjiChars([]);
    setSrsSessionCounts({ good: 0, hard: 0 });
    matchMistakenIdsRef.current = new Set();
    matchGradedIdsRef.current = new Set();

    const validCompounds = compoundSeedsRef.current.filter(
      (c) => c.word && c.meaning && !isPlaceholderKanjiText(c.meaning)
    );

    if (validCompounds.length >= 4) {
      const pool: MatchPairItem[] = shuffleArray(validCompounds)
        .slice(0, 15)
        .map((c, idx) => ({
          id: `cmp-${idx}-${c.word}`,
          leftWord: c.word,
          rightMeaning: c.meaning,
          readingHint: [
            !isPlaceholderKanjiText(c.reading) ? c.reading : '',
            showHanViet && !isPlaceholderKanjiText(c.hanViet) ? c.hanViet : '',
          ]
            .filter(Boolean)
            .join(' · '),
          kanjiChar: c.kanji,
          isCompound: true,
        }));

      const chunks: MatchPairItem[][] = [];
      for (let i = 0; i < pool.length; i += 4) {
        const slice = pool.slice(i, i + 4);
        if (slice.length >= 2) chunks.push(slice);
      }

      setMatchRounds(chunks);
      setRightOptions(chunks.length > 0 ? shuffleArray(chunks[0]) : []);
      setIsPreparing(false);
      return;
    }

    if (uniqueChars.length < 2) {
      setMatchRounds([]);
      setRightOptions([]);
      setIsPreparing(false);
      return;
    }

    setIsPreparing(true);
    try {
      const sampleChars = shuffleArray(uniqueChars).slice(0, 15);
      const detailsMap = await resolveCleanKanjiDetailsMap(sampleChars);

      if (reqId !== prepRequestIdRef.current) return;

      const pool: MatchPairItem[] = sampleChars
        .map((char, idx) => {
          const info = detailsMap[char];
          const rawHv = info?.hanViet || SINO_VIETNAMESE_MAP[char] || '';
          const hv = !isPlaceholderKanjiText(rawHv) ? rawHv : '';
          const cleanMeanings = cleanMeaningsList(info?.meanings);
          const mean = cleanMeanings.slice(0, 2).join(', ');
          const cleanOn = cleanReadingsList(info?.on).slice(0, 1);
          const cleanKun = cleanReadingsList(info?.kun).slice(0, 1);
          const reading = [...cleanOn, ...cleanKun].filter(Boolean).join('・');

          return {
            id: `kan-${idx}-${char}`,
            leftWord: char,
            rightMeaning: mean || (showHanViet && hv ? t('srs:drillsModal.matchFallbackHv', { hv }) : reading),
            readingHint: [showHanViet ? hv : '', reading].filter(Boolean).join(' · '),
            kanjiChar: char,
            isCompound: false,
          };
        })
        .filter((p) => Boolean(p.rightMeaning));

      const chunks: MatchPairItem[][] = [];
      for (let i = 0; i < pool.length; i += 4) {
        const slice = pool.slice(i, i + 4);
        if (slice.length >= 2) chunks.push(slice);
      }

      setMatchRounds(chunks);
      setRightOptions(chunks.length > 0 ? shuffleArray(chunks[0]) : []);
    } finally {
      if (reqId === prepRequestIdRef.current) {
        setIsPreparing(false);
      }
    }
  }, [uniqueChars, showHanViet, t]);

  useEffect(() => {
    if (!isOpen) return;
    const sessionKey = `${drillMode}::${seedCharsKey}::${compoundSeedsKey}`;
    if (lastSessionKeyRef.current === sessionKey) return;
    lastSessionKeyRef.current = sessionKey;

    if (drillMode === 'radicals') {
      void prepareRadicalDrill();
    } else {
      void prepareMatchDrill();
    }
  }, [
    isOpen,
    drillMode,
    seedCharsKey,
    compoundSeedsKey,
    prepareRadicalDrill,
    prepareMatchDrill,
  ]);

  if (!isOpen) return null;

  const currentRadQ = radicalQuestions[radIdx] || null;

  const handleToggleTile = (tile: RadicalPartTile) => {
    if (!currentRadQ || radStatus === 'correct' || radStatus === 'revealed') return;

    // Remove if already picked
    if (pickedTiles.some((t) => t.id === tile.id)) {
      setPickedTiles((prev) => prev.filter((t) => t.id !== tile.id));
      setRadStatus('idle');
      return;
    }

    if (pickedTiles.length >= currentRadQ.requiredGlyphs.length) return;

    const nextPicked = [...pickedTiles, tile];
    setPickedTiles(nextPicked);

    if (nextPicked.length === currentRadQ.requiredGlyphs.length) {
      const targetSorted = [...currentRadQ.requiredGlyphs].sort().join('|');
      const pickedSorted = nextPicked
        .map((t) => t.glyph)
        .sort()
        .join('|');

      if (targetSorted === pickedSorted) {
        setRadStatus('correct');
        if (!radCurrentHadMistake) {
          setRadScore((s) => s + 1);
          if (!radCurrentSrsStatus) {
            const res = gradeKanjiCharSrs(currentRadQ.kanji, 'good', { folderId });
            setRadCurrentSrsStatus(res);
            if (res.updatedCount > 0) {
              setSrsSessionCounts((c) => ({ ...c, good: c.good + 1 }));
            }
          }
        }
        speakJapanese(currentRadQ.kanji);
      } else {
        setRadStatus('wrong');
        if (!radCurrentHadMistake) {
          setRadCurrentHadMistake(true);
          const res = gradeKanjiCharSrs(currentRadQ.kanji, 'hard', { folderId });
          setRadCurrentSrsStatus(res);
          if (res.updatedCount > 0) {
            setSrsSessionCounts((c) => ({ ...c, hard: c.hard + 1 }));
          }
        }
        setWrongKanjiChars((prev) =>
          prev.includes(currentRadQ.kanji) ? prev : [...prev, currentRadQ.kanji]
        );
      }
    }
  };

  const handleRevealRadicalAnswer = () => {
    if (!currentRadQ || radStatus === 'correct' || radStatus === 'revealed') return;
    setRadStatus('revealed');
    if (!radCurrentHadMistake) {
      setRadCurrentHadMistake(true);
      if (!radCurrentSrsStatus) {
        const res = gradeKanjiCharSrs(currentRadQ.kanji, 'hard', { folderId });
        setRadCurrentSrsStatus(res);
        if (res.updatedCount > 0) {
          setSrsSessionCounts((c) => ({ ...c, hard: c.hard + 1 }));
        }
      }
    }
    setWrongKanjiChars((prev) =>
      prev.includes(currentRadQ.kanji) ? prev : [...prev, currentRadQ.kanji]
    );
  };

  const handleNextRadQuestion = () => {
    if (radIdx + 1 >= radicalQuestions.length) {
      setRadFinished(true);
    } else {
      setRadIdx((i) => i + 1);
      setPickedTiles([]);
      setRadStatus('idle');
      setRadCurrentHadMistake(false);
      setRadCurrentSrsStatus(null);
    }
  };

  const currentRound = matchRounds[roundIdx] || [];

  const gradeMatchPairOnce = (pair: MatchPairItem, rating: 'good' | 'hard') => {
    if (matchGradedIdsRef.current.has(pair.id)) return;
    matchGradedIdsRef.current.add(pair.id);

    const res = pair.isCompound
      ? gradeCompoundWordSrs(pair.leftWord, rating, {
          folderId,
          fallbackKanjiChar: pair.kanjiChar,
        })
      : gradeKanjiCharSrs(pair.kanjiChar, rating, { folderId });

    if (res.updatedCount > 0) {
      setSrsSessionCounts((prev) => ({
        good: prev.good + (rating === 'good' ? 1 : 0),
        hard: prev.hard + (rating === 'hard' ? 1 : 0),
      }));
      setLastMatchSrsNotice({ word: pair.leftWord, result: res });
    }
  };

  const handleSelectRightMatch = (rightItem: MatchPairItem) => {
    if (!selectedLeftId || matchedIds.includes(rightItem.id)) return;

    if (selectedLeftId === rightItem.id) {
      const nextMatched = [...matchedIds, rightItem.id];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setMismatchPair(null);
      speakJapanese(rightItem.leftWord);

      if (!matchMistakenIdsRef.current.has(rightItem.id)) {
        gradeMatchPairOnce(rightItem, 'good');
      }

      if (nextMatched.length >= currentRound.length) {
        window.setTimeout(() => {
          if (roundIdx + 1 >= matchRounds.length) {
            setMatchFinished(true);
          } else {
            const nextRoundIdx = roundIdx + 1;
            setRoundIdx(nextRoundIdx);
            setRightOptions(shuffleArray(matchRounds[nextRoundIdx]));
            setMatchedIds([]);
            setSelectedLeftId(null);
          }
        }, 550);
      }
    } else {
      const leftObj = currentRound.find((p) => p.id === selectedLeftId);
      setMatchMistakes((m) => m + 1);
      if (leftObj) {
        matchMistakenIdsRef.current.add(leftObj.id);
        gradeMatchPairOnce(leftObj, 'hard');
      }
      if (leftObj?.kanjiChar) {
        setWrongKanjiChars((prev) =>
          prev.includes(leftObj.kanjiChar) ? prev : [...prev, leftObj.kanjiChar]
        );
      }
      setMismatchPair({ left: selectedLeftId, right: rightItem.id });
      window.setTimeout(() => {
        setMismatchPair(null);
        setSelectedLeftId(null);
      }, 450);
    }
  };

  const handleExportWrong = async () => {
    if (!onSaveWrongKanji || wrongKanjiChars.length === 0) return;
    const detailsMap = await resolveCleanKanjiDetailsMap(wrongKanjiChars);
    const details = await Promise.all(
      wrongKanjiChars.map(async (ch) => {
        const resolved = detailsMap[ch];
        if (resolved && resolved.meanings.length > 0) return resolved;
        return await getFullKanjiDetail(ch);
      })
    );
    onSaveWrongKanji(details.filter(Boolean));
  };

  const showSummary =
    (drillMode === 'radicals' && radFinished) ||
    (drillMode === 'match' && matchFinished);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 max-h-[100dvh] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('srs:drillsModal.dialogAria')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[94dvh] bg-slate-50 dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              aria-label={t('common:close')}
            >
              <X className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t('srs:drillsModal.headerTitle', { title })}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {t('srs:drillsModal.headerSubtitle')}
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setDrillMode('radicals')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                drillMode === 'radicals'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('srs:drillsModal.tabRadicals')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrillMode('match')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                drillMode === 'match'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('srs:drillsModal.tabMatch')}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Stage Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
          {showSummary ? (
            <div className="max-w-lg mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-6 sm:p-8 text-center space-y-4 my-auto">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {t('srs:drillsModal.summaryTitle')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {drillMode === 'radicals'
                    ? t('srs:drillsModal.summaryRadicals', {
                        score: radScore,
                        total: radicalQuestions.length,
                      })
                    : t('srs:drillsModal.summaryMatch', {
                        rounds: matchRounds.length,
                        mistakes: matchMistakes,
                      })}
                </p>
                {srsSessionCounts.good + srsSessionCounts.hard > 0 && (
                  <p className="text-xs font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
                    {t('srs:drillsModal.summarySrs', {
                      good: srsSessionCounts.good,
                      hard: srsSessionCounts.hard,
                    })}
                  </p>
                )}
              </div>

              {wrongKanjiChars.length > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/45 border border-rose-200/80 dark:border-rose-800/70 text-left space-y-2">
                  <div className="text-xs font-bold text-rose-800 dark:text-rose-300">
                    {t('srs:drillsModal.missedHeading', { count: wrongKanjiChars.length })}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {wrongKanjiChars.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => onInspectChar?.(ch)}
                        className="px-2.5 py-1 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-rose-200 dark:border-rose-800/70 rounded-lg font-kanji text-base font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                        title={t('srs:drillsModal.inspectCharTitle', { char: ch })}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    drillMode === 'radicals'
                      ? void prepareRadicalDrill()
                      : void prepareMatchDrill()
                  }
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('srs:drillsModal.playAgainBtn')}</span>
                </button>

                {onSaveWrongKanji && wrongKanjiChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleExportWrong()}
                    className="px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>{t('srs:drillsModal.saveWrongBtn')}</span>
                  </button>
                )}
              </div>
            </div>
          ) : isPreparing ? (
            <div className="py-16 text-center space-y-2">
              <Loader2 className="w-7 h-7 animate-spin text-teal-700 dark:text-teal-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {drillMode === 'radicals'
                  ? t('srs:drillsModal.preparingRadicals')
                  : t('srs:drillsModal.preparingMatch')}
              </p>
            </div>
          ) : drillMode === 'radicals' ? (
            !currentRadQ ? (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {t('srs:drillsModal.notEnoughRadicalsTitle')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <Trans
                    ns="srs"
                    i18nKey="drillsModal.notEnoughRadicalsDesc"
                    components={{ bold: <strong /> }}
                  />
                </p>
                <button
                  type="button"
                  onClick={() => setDrillMode('match')}
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 rounded-xl cursor-pointer"
                >
                  {t('srs:drillsModal.switchToMatchBtn')}
                </button>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-5 space-y-4">
                {/* Progress & Status Header */}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums pb-2.5 border-b border-slate-100 dark:border-slate-800">
                  <span>
                    <Trans
                      ns="srs"
                      i18nKey="drillsModal.questionCount"
                      values={{ current: radIdx + 1, total: radicalQuestions.length }}
                      components={{ bold: <strong className="text-slate-900 dark:text-slate-100" /> }}
                    />
                    {' · '}
                    <Trans
                      ns="srs"
                      i18nKey="drillsModal.firstTryScore"
                      values={{ score: radScore }}
                      components={{ teal: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                  <button
                    type="button"
                    onClick={handleRevealRadicalAnswer}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer"
                  >
                    {t('srs:drillsModal.revealAnswerBtn')}
                  </button>
                </div>

                {/* 2-Zone Responsive Layout */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-center">
                  {/* Left: Meaning Clue + Assembly Equation */}
                  <div className="md:col-span-5 space-y-3.5 text-center">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                        {t('srs:drillsModal.promptEyebrow')}
                      </span>
                      {showHanViet && currentRadQ.hanViet && (
                        <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                          {currentRadQ.hanViet}
                        </div>
                      )}
                      <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                        {currentRadQ.meaning}
                      </p>
                    </div>

                    {/* Assembly Slots */}
                    <div className="flex items-center justify-center flex-wrap gap-2">
                      {currentRadQ.requiredGlyphs.map((_, slotIdx) => {
                        const tile = pickedTiles[slotIdx];
                        return (
                          <React.Fragment key={slotIdx}>
                            {slotIdx > 0 && (
                              <span className="text-sm font-black text-slate-400">+</span>
                            )}
                            <button
                              type="button"
                              onClick={() => tile && handleToggleTile(tile)}
                              disabled={!tile || radStatus === 'correct' || radStatus === 'revealed'}
                              className={`w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                                tile
                                  ? radStatus === 'wrong'
                                    ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-800 dark:text-rose-300 cursor-pointer'
                                    : radStatus === 'correct'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                    : 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-900 dark:text-teal-200 cursor-pointer'
                                  : 'bg-slate-50 dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-600 text-slate-300 dark:text-slate-600'
                              }`}
                            >
                              <span className="font-kanji text-2xl font-bold leading-none">
                                {tile ? tile.glyph : '?'}
                              </span>
                            </button>
                          </React.Fragment>
                        );
                      })}

                      <span className="text-sm font-black text-slate-400">=</span>

                      <div
                        className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center transition-all ${
                          radStatus === 'correct' || radStatus === 'revealed'
                            ? 'bg-teal-700 border-teal-800 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-400'
                        }`}
                      >
                        <span className="font-kanji text-4xl font-black leading-none">
                          {radStatus === 'correct' || radStatus === 'revealed'
                            ? currentRadQ.kanji
                            : '？'}
                        </span>
                      </div>
                    </div>

                    {/* Feedback / Mnemonic */}
                    {radStatus === 'wrong' && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span>{t('srs:drillsModal.wrongFeedback')}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPickedTiles([]);
                            setRadStatus('idle');
                          }}
                          className="font-bold underline cursor-pointer shrink-0"
                        >
                          {t('srs:drillsModal.clearSelectionBtn')}
                        </button>
                      </div>
                    )}

                    {(radStatus === 'correct' || radStatus === 'revealed') && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-left space-y-2 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>
                              {radStatus === 'correct'
                                ? t('srs:drillsModal.correctBanner', { kanji: currentRadQ.kanji })
                                : t('srs:drillsModal.revealedBanner', {
                                    kanji: currentRadQ.kanji,
                                    parts: currentRadQ.requiredGlyphs.join(' + '),
                                  })}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => speakJapanese(currentRadQ.kanji)}
                            className="p-1.5 rounded-lg bg-white dark:bg-[#131c2e] border border-emerald-200 dark:border-emerald-800/70 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 cursor-pointer"
                            title={t('common:listen')}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {currentRadQ.mnemonicStory}
                        </p>
                        {radCurrentSrsStatus && radCurrentSrsStatus.updatedCount > 0 && (
                          <div
                            className={`pt-1.5 border-t border-emerald-200/70 flex items-center gap-1.5 text-[11px] font-bold tabular-nums ${
                              radCurrentSrsStatus.rating === 'hard'
                                ? 'text-rose-800 dark:text-rose-300'
                                : 'text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            {radCurrentSrsStatus.rating === 'hard' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            <span>
                              {radCurrentSrsStatus.rating === 'hard'
                                ? t('srs:drillsModal.srsHard')
                                : t('srs:drillsModal.srsGood')}
                              {t('srs:drillsModal.srsInterval', {
                                interval: radCurrentSrsStatus.nextIntervalLabel,
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Shuffled Radical Tray */}
                  <div className="md:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('srs:drillsModal.pickInstruction', {
                        count: currentRadQ.requiredGlyphs.length,
                      })}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {currentRadQ.trayTiles.map((tile) => {
                        const isPicked = pickedTiles.some((t) => t.id === tile.id);
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            disabled={radStatus === 'correct' || radStatus === 'revealed'}
                            onClick={() => handleToggleTile(tile)}
                            className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-1 min-h-[70px] sm:min-h-[76px] ${
                              isPicked
                                ? 'bg-teal-700 text-white border-teal-800 shadow-xs'
                                : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                            }`}
                          >
                            <span className="font-kanji text-2xl font-bold leading-none">
                              {tile.glyph}
                            </span>
                            <span
                              className={`text-[11px] font-bold truncate max-w-full ${
                                isPicked ? 'text-teal-100' : 'text-teal-800 dark:text-teal-300'
                              }`}
                            >
                              {showHanViet && tile.hanViet
                                ? tile.hanViet
                                : t('srs:drillsModal.strokeTileLabel', {
                                    count: tile.strokeCount,
                                  })}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {(radStatus === 'correct' || radStatus === 'revealed') && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleNextRadQuestion}
                          className="px-4 py-2.5 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {radIdx + 1 >= radicalQuestions.length
                              ? t('srs:drillsModal.viewResultsBtn')
                              : t('srs:drillsModal.nextQuestionBtn')}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          ) : currentRound.length === 0 ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('srs:drillsModal.notEnoughMatch')}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums pb-3 border-b border-slate-100 dark:border-slate-800">
                <span>
                  <Trans
                    ns="srs"
                    i18nKey="drillsModal.roundProgress"
                    values={{ current: roundIdx + 1, total: matchRounds.length }}
                    components={{ bold: <strong className="text-slate-900 dark:text-slate-100" /> }}
                  />
                </span>
                <div className="flex items-center gap-3">
                  {lastMatchSrsNotice && lastMatchSrsNotice.result.updatedCount > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        lastMatchSrsNotice.result.rating === 'hard'
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {lastMatchSrsNotice.result.rating === 'hard' ? (
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      )}
                      <span>
                        {lastMatchSrsNotice.word}:{' '}
                        {lastMatchSrsNotice.result.rating === 'hard'
                          ? t('srs:drillsModal.matchRatingHard')
                          : t('srs:drillsModal.matchRatingGood')}{' '}
                        ({lastMatchSrsNotice.result.nextIntervalLabel})
                      </span>
                    </span>
                  )}
                  <span>
                    <Trans
                      ns="srs"
                      i18nKey="drillsModal.matchedCounter"
                      values={{ matched: matchedIds.length, total: currentRound.length }}
                      components={{ teal: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
                {/* Left Column: Japanese Words / Kanji */}
                <div className="space-y-2.5">
                  {currentRound.map((item) => {
                    const isMatched = matchedIds.includes(item.id);
                    const isSelected = selectedLeftId === item.id;
                    const isWrong = mismatchPair?.left === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => {
                          setSelectedLeftId(item.id);
                          speakJapanese(item.leftWord);
                        }}
                        className={`w-full min-h-[60px] px-4 py-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                          isMatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-900 dark:text-emerald-200 opacity-75'
                            : isWrong
                            ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200'
                            : isSelected
                            ? 'bg-teal-700 border-teal-800 text-white shadow-xs cursor-pointer'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-900 dark:text-slate-100 cursor-pointer'
                        }`}
                      >
                        <span className="font-kanji text-2xl font-black leading-none">
                          {item.leftWord}
                        </span>
                        {isMatched ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Volume2
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? 'text-teal-100' : 'text-slate-400'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Meanings + Reading Hint */}
                <div className="space-y-2.5">
                  {rightOptions.map((item) => {
                    const isMatched = matchedIds.includes(item.id);
                    const isWrong = mismatchPair?.right === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => handleSelectRightMatch(item)}
                        className={`w-full min-h-[60px] px-4 py-2.5 rounded-xl border text-left transition-all flex flex-col justify-center ${
                          isMatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-900 dark:text-emerald-200 opacity-75'
                            : isWrong
                            ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200'
                            : selectedLeftId
                            ? 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-500 text-slate-900 dark:text-slate-100 cursor-pointer'
                            : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 cursor-pointer'
                        }`}
                      >
                        <span className="text-xs sm:text-sm font-bold leading-snug">
                          {item.rightMeaning}
                        </span>
                        {item.readingHint && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                            {item.readingHint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
