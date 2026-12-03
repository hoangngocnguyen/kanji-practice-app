import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Layers3,
  PenTool,
  Puzzle,
  Search,
  Volume2,
} from 'lucide-react';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../../data/kanjiDictionary';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../../services/kanjiLevelService';
import { getKanjiFamilyContext } from '../../services/kanjiFamilyService';
import { speakJapanese } from '../../utils/speech';
import { DecoderQuizPanel } from '../radicals/DecoderQuizPanel';

interface PronunciationPageProps {
  onSelectKanji?: (kanji: string) => void;
}

type PronunciationTab = 'rules' | 'quiz';

interface GoldenRuleItem {
  id: string;
  codaLabel: string;
  onyomiTail: string;
  shortDesc: string;
  samples: Array<{ kanji: string; hv: string; on: string }>;
}

const GOLDEN_RULES: GoldenRuleItem[] = [
  {
    id: 'c_ch',
    codaLabel: 'Đuôi -c / -ch',
    onyomiTail: '→ -ク / -キ',
    shortDesc: 'Âm nhập thanh kết thúc -c/-ch chuyển thành 2 nhịp đuôi -ku hoặc -ki.',
    samples: [
      { kanji: '学', hv: 'HỌC', on: 'ガク' },
      { kanji: '読', hv: 'ĐỘC', on: 'ドク' },
      { kanji: '白', hv: 'BẠCH', on: 'ハク' },
      { kanji: '百', hv: 'BÁCH', on: 'ヒャク' },
    ],
  },
  {
    id: 't',
    codaLabel: 'Đuôi -t',
    onyomiTail: '→ -ツ / -チ',
    shortDesc: 'Âm nhập thanh kết thúc -t tương ứng đều với đuôi -tsu hoặc -chi.',
    samples: [
      { kanji: '日', hv: 'NHẬT', on: 'ニチ' },
      { kanji: '発', hv: 'PHÁT', on: 'ハツ' },
      { kanji: '出', hv: 'XUẤT', on: 'シュツ' },
      { kanji: '失', hv: 'THẤT', on: 'シツ' },
    ],
  },
  {
    id: 'p',
    codaLabel: 'Đuôi -p',
    onyomiTail: '→ -ウ (trường âm)',
    shortDesc: 'Âm môi cổ -p rụng phụ âm thành trường âm -ウ trong tiếng Nhật hiện đại.',
    samples: [
      { kanji: '合', hv: 'HỢP', on: 'ゴウ' },
      { kanji: '入', hv: 'NHẬP', on: 'ニュウ' },
      { kanji: '習', hv: 'TẬP', on: 'シュウ' },
      { kanji: '吸', hv: 'HẤP', on: 'キュウ' },
    ],
  },
  {
    id: 'm_n',
    codaLabel: 'Đuôi -m / -n',
    onyomiTail: '→ -ン',
    shortDesc: 'Cả âm mũi -m và -n đều quy về một âm mũi duy nhất là -ン.',
    samples: [
      { kanji: '心', hv: 'TÂM', on: 'シン' },
      { kanji: '山', hv: 'SƠN', on: 'サン' },
      { kanji: '文', hv: 'VĂN', on: 'ブン' },
      { kanji: '根', hv: 'CĂN', on: 'コン' },
    ],
  },
  {
    id: 'ng_nh',
    codaLabel: 'Đuôi -ng / -nh',
    onyomiTail: '→ -ウ / -イ',
    shortDesc: 'Vần -ng/-nh nguyên âm hóa thành trường âm dài (ō, ū, ei) thay vì -ン.',
    samples: [
      { kanji: '東', hv: 'ĐÔNG', on: 'トウ' },
      { kanji: '清', hv: 'THANH', on: 'セイ' },
      { kanji: '明', hv: 'MINH', on: 'メイ' },
      { kanji: '江', hv: 'GIANG', on: 'コウ' },
    ],
  },
];

export const PronunciationPage: React.FC<PronunciationPageProps> = ({
  onSelectKanji,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const kanjiParam = searchParams.get('kanji');

  const [activeTab, setActiveTab] = useState<PronunciationTab>(
    tabParam === 'quiz' ? 'quiz' : 'rules'
  );
  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<string>(GOLDEN_RULES[0].id);
  const [lookupInput, setLookupInput] = useState<string>('');
  const [activeKanji, setActiveKanji] = useState<string>(kanjiParam || '清');

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tabParam === 'quiz' || tabParam === 'rules') {
      setActiveTab(tabParam);
    }
    if (kanjiParam) {
      setActiveKanji(kanjiParam);
    }
  }, [tabParam, kanjiParam]);

  const handleSwitchTab = (tab: PronunciationTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const catalogMap = useMemo(() => {
    const map = new Map<string, KanjiCatalogEntry>();
    catalog.forEach((c) => map.set(c.c, c));
    return map;
  }, [catalog]);

  // Quick search suggestions (matches single kanji, Han-Viet, or meaning)
  const searchMatches = useMemo(() => {
    const q = lookupInput.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ kanji: string; hv: string; on: string }> = [];
    const seen = new Set<string>();

    for (const c of catalog) {
      if (results.length >= 10) break;
      const hv = c.hv || '';
      if (
        c.c === q ||
        hv.toLowerCase().includes(q) ||
        c.vi.some((v) => v.toLowerCase().includes(q))
      ) {
        seen.add(c.c);
        results.push({ kanji: c.c, hv, on: c.on[0] || '' });
      }
    }
    return results;
  }, [lookupInput, catalog]);

  const activeEntry = catalogMap.get(activeKanji);
  const activeDict = KANJI_DICTIONARY[activeKanji];
  const activeHv =
    activeEntry?.hv || activeDict?.hanViet || SINO_VIETNAMESE_MAP[activeKanji] || '—';
  const activeOn = activeEntry?.on || activeDict?.on || [];
  const activeKun = activeEntry?.kun || activeDict?.kun || [];
  const activeMeaning =
    (activeEntry?.vi && activeEntry.vi.slice(0, 3).join(', ')) ||
    (activeDict?.meanings && activeDict.meanings.slice(0, 3).join(', ')) ||
    'Đang cập nhật nghĩa';

  const familyCtx = useMemo(
    () =>
      getKanjiFamilyContext(activeKanji, {
        hanViet: activeHv,
        on: activeOn,
        kun: activeKun,
      }),
    [activeKanji, activeHv, activeOn, activeKun]
  );

  const activeRule =
    GOLDEN_RULES.find((r) => r.id === selectedRuleId) || GOLDEN_RULES[0];
  const bestMatch = familyCtx.phonology.bestMatch;

  return (
    <div className="max-w-6xl mx-auto w-full space-y-5 pb-10 animate-in fade-in duration-150">
      {/* Compact Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/radicals')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Bộ thủ</span>
          </button>

          <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
            Mẹo Phát Âm Kanji
          </h1>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg border border-slate-200 w-fit">
          <button
            type="button"
            onClick={() => handleSwitchTab('rules')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'rules'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Quy luật âm</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTab('quiz')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'quiz'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Puzzle className="w-3.5 h-3.5 shrink-0" />
            <span>Luyện Quiz</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PHONOLOGY RULES & KANJI LOOKUP */}
      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: 5 Golden Rules + ON/KUN Guide */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
            <div className="space-y-3">
              <h2 className="text-sm font-extrabold text-slate-900">
                5 Quy luật Hán-Việt ↔ Onyomi
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GOLDEN_RULES.map((rule) => {
                  const isActive = rule.id === activeRule.id;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => {
                        setSelectedRuleId(rule.id);
                        setActiveKanji(rule.samples[0].kanji);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-teal-50 border-teal-400 text-teal-950'
                          : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-800'
                      }`}
                    >
                      <span className="text-xs font-extrabold block">
                        {rule.codaLabel}
                      </span>
                      <span className="font-mono text-sm font-black text-teal-700 block mt-0.5">
                        {rule.onyomiTail}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs text-slate-700 leading-relaxed">
                  {activeRule.shortDesc}
                </p>

                <div className="flex flex-wrap gap-2">
                  {activeRule.samples.map((sp) => (
                    <button
                      key={sp.kanji}
                      type="button"
                      onClick={() => setActiveKanji(sp.kanji)}
                      className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                        activeKanji === sp.kanji
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white hover:bg-teal-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <span className="font-kanji text-base font-black">{sp.kanji}</span>
                      <span className="font-bold">
                        {sp.hv} → {sp.on}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Clean ON vs KUN summary separated by hairline */}
            <div className="pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-extrabold text-sky-800 block">
                  Khi nào đọc ON?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Từ ghép 2+ chữ Hán liên tiếp (VD: 学生, 時間, 読書).
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-extrabold text-emerald-800 block">
                  Khi nào đọc KUN?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Đứng riêng lẻ hoặc có đuôi Hiragana theo sau (VD: 学ぶ, 読む).
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live Kanji Phonology Lookup */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Nhập chữ Kanji hoặc Hán-Việt để giải mã âm..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600"
              />
            </div>

            {searchMatches.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {searchMatches.map((m) => (
                  <button
                    key={m.kanji}
                    type="button"
                    onClick={() => {
                      setActiveKanji(m.kanji);
                      setLookupInput('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="font-kanji text-base font-black">{m.kanji}</span>
                    <span>{m.hv}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Selected Kanji Analysis */}
            <div className="pt-2 border-t border-slate-100 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center shrink-0">
                  <span className="font-kanji text-4xl font-black text-slate-900 leading-none">
                    {activeKanji}
                  </span>
                  <span className="text-[11px] font-extrabold text-teal-700 mt-1">
                    {activeHv}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 truncate">
                    {activeMeaning}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-kanji">
                    <span className="text-slate-600">
                      ON:{' '}
                      <strong className="text-sky-800">
                        {activeOn.length > 0 ? activeOn.join('、') : '—'}
                      </strong>
                    </span>
                    <span className="text-slate-600">
                      KUN:{' '}
                      <strong className="text-emerald-800">
                        {activeKun.length > 0 ? activeKun.join('、') : '—'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {bestMatch ? (
                <div className="space-y-1.5 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                      {bestMatch.formula}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        bestMatch.confidence === 'exact_rule'
                          ? 'text-emerald-700'
                          : bestMatch.confidence === 'historical_shift'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {bestMatch.confidenceLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {bestMatch.explanation}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                  {familyCtx.phonology.usageTip.summary}
                </p>
              )}

              {familyCtx.phonology.usageTip.soundChangeAlert && (
                <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
                  <strong>Biến âm:</strong> {familyCtx.phonology.usageTip.soundChangeAlert}
                </p>
              )}

              {/* Sample ON/KUN words with audio */}
              {(familyCtx.memberInfo?.sampleOnWord || familyCtx.memberInfo?.sampleKunWord) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                  {familyCtx.memberInfo?.sampleOnWord && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-sky-800 block">
                          Mẫu ON
                        </span>
                        <span className="font-kanji font-bold text-slate-900 truncate block">
                          {familyCtx.memberInfo.sampleOnWord.word} 【
                          {familyCtx.memberInfo.sampleOnWord.reading}】
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(familyCtx.memberInfo!.sampleOnWord!.word)}
                        className="p-2 rounded-lg bg-white hover:bg-teal-50 text-slate-500 hover:text-teal-700 border border-slate-200 cursor-pointer shrink-0"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {familyCtx.memberInfo?.sampleKunWord && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-emerald-800 block">
                          Mẫu KUN
                        </span>
                        <span className="font-kanji font-bold text-slate-900 truncate block">
                          {familyCtx.memberInfo.sampleKunWord.word} 【
                          {familyCtx.memberInfo.sampleKunWord.reading}】
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(familyCtx.memberInfo!.sampleKunWord!.word)}
                        className="p-2 rounded-lg bg-white hover:bg-teal-50 text-slate-500 hover:text-teal-700 border border-slate-200 cursor-pointer shrink-0"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Same Phonetic Stem relatives */}
              {familyCtx.stemFamily && familyCtx.sameStemKanji.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">
                    Cùng Thanh phù {familyCtx.stemFamily.stem} ({familyCtx.stemFamily.coreOnyomi[0]})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {familyCtx.sameStemKanji.map((rel) => (
                      <button
                        key={rel.kanji}
                        type="button"
                        onClick={() => setActiveKanji(rel.kanji)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="font-kanji text-base font-black text-slate-900">
                          {rel.kanji}
                        </span>
                        <span className="font-mono text-sky-800 font-bold">
                          {rel.on[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const params = new URLSearchParams({ tab: 'workshop', kanji: activeKanji });
                    if (familyCtx.stemFamily) {
                      params.set('stem', familyCtx.stemFamily.stem);
                    }
                    navigate(`/radicals?${params.toString()}`);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-800 hover:text-teal-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers3 className="w-4 h-4 text-teal-700" />
                  <span>Ghép bộ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {onSelectKanji && (
                  <button
                    type="button"
                    onClick={() => onSelectKanji(activeKanji)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>Chi tiết</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MINI-QUIZ */}
      {activeTab === 'quiz' && (
        <DecoderQuizPanel catalog={catalog} onInspectKanji={onSelectKanji} />
      )}
    </div>
  );
};
