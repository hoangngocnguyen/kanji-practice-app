import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const JOYO_PATH = path.join(rootDir, 'public/data/kanji_joyo_levels.json');
const SENTENCES_PATH = path.join(rootDir, 'public/data/kanji_sentences_static.json');
const DICT_TS_PATH = path.join(rootDir, 'src/data/kanjiDictionary.ts');
const OUT_PATH = path.join(rootDir, 'public/data/kanji_compounds_static.json');

const HAN_REGEX = /\p{Script=Han}/u;
const KANA_ONLY_REGEX = /^[\u3040-\u30ffー・\s]+$/;

function parseSinoVietnameseMap(dictTsText, joyoEntries) {
  const map = new Map();
  // First seed from joyoEntries (lower priority)
  for (const e of joyoEntries) {
    if (e.c && e.hv) {
      const primary = String(e.hv).split(/[\/,;]/)[0].trim().toUpperCase();
      if (primary && primary !== 'CHƯA RÕ') map.set(e.c, primary);
    }
  }
  // Then override with SINO_VIETNAMESE_MAP from kanjiDictionary.ts
  const startIdx = dictTsText.indexOf('export const SINO_VIETNAMESE_MAP');
  const endIdx = dictTsText.indexOf('export function getKanjiInfo', startIdx);
  if (startIdx !== -1) {
    const slice = dictTsText.slice(startIdx, endIdx !== -1 ? endIdx : undefined);
    const entryRe = /['"]([\u4e00-\u9faf\u3400-\u4dbf])['"]\s*:\s*['"]([^'"]+)['"]/g;
    let m;
    while ((m = entryRe.exec(slice)) !== null) {
      const primary = m[2].split(/[\/,;]/)[0].trim().toUpperCase();
      if (primary && primary !== 'CHƯA RÕ') map.set(m[1], primary);
    }
  }
  return map;
}

function parseCuratedExamples(dictTsText) {
  const curated = new Map();
  const dictStart = dictTsText.indexOf('export const KANJI_DICTIONARY');
  const dictEnd = dictTsText.indexOf('export const SINO_VIETNAMESE_MAP');
  const slice = dictTsText.slice(dictStart, dictEnd);

  // Match each top-level kanji block
  const blockRe = /^\s{2}['"]?([\u4e00-\u9faf])['"]?\s*:\s*\{([\s\S]*?)^\s{2}\},/gm;
  let m;
  while ((m = blockRe.exec(slice)) !== null) {
    const ch = m[1];
    const body = m[2];
    const exMatch = body.match(/examples:\s*\[([\s\S]*?)\]/);
    if (!exMatch) continue;
    const items = [];
    const itemRe = /\{\s*word:\s*['"]([^'"]+)['"]\s*,\s*reading:\s*['"]([^'"]*)['"]\s*,\s*hanViet:\s*['"]([^'"]*)['"]\s*,\s*meaning:\s*['"]([^'"]+)['"][^}]*\}/g;
    let im;
    while ((im = itemRe.exec(exMatch[1])) !== null) {
      items.push({
        w: im[1].trim(),
        r: im[2].trim(),
        hv: im[3].trim().toUpperCase(),
        m: im[4].trim(),
      });
    }
    if (items.length > 0) curated.set(ch, items.slice(0, 4));
  }
  return curated;
}

function computeCompoundHanViet(word, hvMap) {
  const parts = [];
  for (const ch of Array.from(word)) {
    if (HAN_REGEX.test(ch)) {
      const hv = hvMap.get(ch);
      if (hv) parts.push(hv);
      else return ''; // Avoid partial inaccurate Hán-Việt
    }
  }
  return parts.join(' ');
}

function buildSentenceTextCorpus(sentencesObj) {
  // Concatenate all Japanese sentences per kanji + globally so we know common learner words
  const globalText = [];
  for (const pairs of Object.values(sentencesObj)) {
    if (!Array.isArray(pairs)) continue;
    for (const p of pairs) {
      if (p?.jp) globalText.push(p.jp);
    }
  }
  return globalText.join('\n');
}

const OBSCURE_GLOSS_RE =
  /\b(archaic|obsolete|obscure|vulgar|derogatory|slang|brothel|prostitut|shogun|feudal|ancient|buddhist|shinto|taxonomy|genus|species|isotope|chemical|electoral|prefecture|ministry|bureau|commission|committee|diplomatic|imperial court|court rank|surname|given name|place name|era name|station master|test firing|experiment station|reagent|dialect)\b/i;

function scoreAndPickCommonWords(wordsData, targetKanji, sentenceCorpus, limit = 4) {
  const seen = new Set();
  const candidates = [];

  for (const entry of wordsData) {
    const variants = Array.isArray(entry?.variants) ? entry.variants : [];
    const meanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
    if (variants.length === 0 || meanings.length === 0) continue;

    let bestVariant = null;
    let bestVarScore = -1e9;

    for (const v of variants) {
      const written = String(v?.written || '').trim();
      if (!written || !written.includes(targetKanji)) continue;
      if (KANA_ONLY_REGEX.test(written)) continue;
      if (/[々〇ヶ]/.test(written) && Array.from(written).length > 3) continue;

      const priorities = Array.isArray(v?.priorities) ? v.priorities : [];
      const chars = Array.from(written);
      const len = chars.length;

      // Reject overly long compound words unless they are top everyday words
      if (len > 4 && !priorities.includes('ichi1') && !priorities.includes('spec1')) continue;
      if (len > 5) continue;

      let s = 0;
      if (priorities.includes('ichi1')) s += 220;
      if (priorities.includes('spec1')) s += 150;
      if (priorities.includes('news1')) s += 95;
      if (priorities.includes('ichi2')) s += 85;
      if (priorities.includes('spec2')) s += 45;
      if (priorities.includes('news2')) s += 20;

      for (const tag of priorities) {
        const nf = tag.match(/^nf(\d\d)$/);
        if (nf) {
          const rank = parseInt(nf[1], 10);
          s += Math.max(0, 75 - rank * 2.5);
        }
      }

      if (len === 2) s += 65;
      else if (len === 3) s += 45;
      else if (len === 4) s += 15;
      else if (len === 1) s += 8;
      else s -= 40;

      const kanjiCount = chars.filter((c) => HAN_REGEX.test(c)).length;
      if (kanjiCount >= 2 && kanjiCount <= 3) s += 18;

      if (s > bestVarScore) {
        bestVarScore = s;
        bestVariant = v;
      }
    }

    if (!bestVariant) continue;
    const written = String(bestVariant.written || '').trim();
    if (!written || seen.has(written)) continue;

    const pronounced = String(bestVariant.pronounced || '').trim();
    if (!pronounced || !/^[\u3040-\u30ffー]+$/.test(pronounced)) continue;

    const glosses = Array.isArray(meanings[0]?.glosses)
      ? meanings[0].glosses.map((g) => String(g || '').trim()).filter(Boolean)
      : [];
    if (glosses.length === 0) continue;

    const rawGloss = glosses.slice(0, 2).join('; ');
    if (OBSCURE_GLOSS_RE.test(rawGloss)) continue;

    const priorities = Array.isArray(bestVariant.priorities) ? bestVariant.priorities : [];
    let score = bestVarScore;

    // Strong boost if this word actually appears in learner example sentences
    if (written.length >= 2 && sentenceCorpus.includes(written)) {
      score += 110;
    }

    // Prefer genuine compounds (>= 2 chars) over single-char entry unless single char is top ichi1
    const len = Array.from(written).length;
    if (len === 1 && !priorities.includes('ichi1')) {
      score -= 45;
    }

    seen.add(written);
    candidates.push({
      score,
      hasPriority: priorities.length > 0 || (len >= 2 && sentenceCorpus.includes(written)),
      w: written,
      r: pronounced,
      en: rawGloss,
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  const prioritized = candidates.filter((c) => c.hasPriority);
  if (prioritized.length >= 3) {
    return prioritized.slice(0, limit);
  }
  if (prioritized.length >= 2) {
    // Keep top prioritized words plus at most 1 clean fallback (length 2-3)
    const extras = candidates.filter((c) => !c.hasPriority && Array.from(c.w).length <= 3);
    return [...prioritized, ...extras].slice(0, Math.min(limit, 3));
  }
  return candidates.slice(0, Math.min(limit, 3));
}

function cleanVietnameseMeaning(rawMean) {
  if (!rawMean || typeof rawMean !== 'string') return '';
  let text = rawMean.trim();
  // Reject English prompt-leak explanations
  if (/means\s+["'`]|in vietnamese|translate|example:/i.test(text)) return '';
  if (text.includes('`')) return '';

  // Remove domain tags like <HóA>, <TOÁN>, [cũ], etc.
  text = text
    .replace(/<[^>]{1,20}>/g, ' ')
    .replace(/\[[^\]]{1,25}\]/g, ' ')
    .replace(/\([^)]{35,}\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep up to 2 concise senses separated by ;
  const rawParts = text
    .split(/[;；]/)
    .map((p) => p.replace(/\.+$/, '').trim())
    .filter((p) => p && !/means\s+["']/i.test(p) && p.length <= 42);

  const unique = [];
  const seenLower = new Set();
  for (const p of rawParts) {
    const low = p.toLowerCase();
    if (seenLower.has(low)) continue;
    seenLower.add(low);
    unique.push(p);
    if (unique.length >= 2) break;
  }

  if (unique.length === 0) {
    const fallback = text.split(/[;；,]/)[0]?.replace(/\.+$/, '').trim() || '';
    if (!fallback || fallback.length > 60) return '';
    return fallback.charAt(0).toUpperCase() + fallback.slice(1);
  }

  const joined = unique.join('; ');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

function cleanEnglishFallback(en) {
  const parts = String(en || '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/[;,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 2);
  const s = parts.join('; ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

async function fetchJsonWithRetry(url, options, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return await res.json();
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
        continue;
      }
      return null;
    } catch {
      await new Promise((r) => setTimeout(r, 300 * (i + 1)));
    }
  }
  return null;
}

async function runPool(items, concurrency, fn) {
  let index = 0;
  const results = new Array(items.length);
  const workers = Array.from({ length: concurrency }, async () => {
    while (index < items.length) {
      const cur = index++;
      results[cur] = await fn(items[cur], cur);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const joyo = JSON.parse(fs.readFileSync(JOYO_PATH, 'utf8'));
  const sentences = JSON.parse(fs.readFileSync(SENTENCES_PATH, 'utf8'));
  const dictTsText = fs.readFileSync(DICT_TS_PATH, 'utf8');

  const hvMap = parseSinoVietnameseMap(dictTsText, joyo);
  const curatedMap = parseCuratedExamples(dictTsText);
  const sentenceCorpus = buildSentenceTextCorpus(sentences);

  console.log(`Loaded ${joyo.length} Joyo, ${hvMap.size} Hán-Việt entries, ${curatedMap.size} curated Kanji.`);

  // Load existing output if resuming
  let existingOut = {};
  if (fs.existsSync(OUT_PATH)) {
    try {
      existingOut = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    } catch {
      existingOut = {};
    }
  }

  const targetKanji = joyo.filter((e) => !curatedMap.has(e.c));
  console.log(`Fetching common compound candidates from kanjiapi.dev for ${targetKanji.length} Kanji...`);

  const rawByKanji = new Map();
  let fetchedCount = 0;

  await runPool(targetKanji, 22, async (entry) => {
    const ch = entry.c;
    // If already cleanly built with >= 2 Vietnamese entries, keep
    if (Array.isArray(existingOut[ch]) && existingOut[ch].length >= 2) {
      rawByKanji.set(ch, existingOut[ch].map((x) => ({ w: x.w, r: x.r, en: '', viPre: x.m })));
      fetchedCount++;
      return;
    }
    const data = await fetchJsonWithRetry(
      `https://kanjiapi.dev/v1/words/${encodeURIComponent(ch)}`,
      {},
      3
    );
    if (Array.isArray(data)) {
      const picked = scoreAndPickCommonWords(data, ch, sentenceCorpus, 4);
      rawByKanji.set(ch, picked);
    } else {
      rawByKanji.set(ch, []);
    }
    fetchedCount++;
    if (fetchedCount % 250 === 0) {
      console.log(`  kanjiapi progress: ${fetchedCount}/${targetKanji.length}`);
    }
  });

  // Collect all unique words needing Vietnamese meaning lookup
  const uniqueWords = new Set();
  for (const [, list] of rawByKanji.entries()) {
    for (const item of list) {
      if (!item.viPre && item.w) uniqueWords.add(item.w);
    }
  }
  const wordList = Array.from(uniqueWords);
  console.log(`Looking up Vietnamese meanings on Mazii for ${wordList.length} unique common words...`);

  const viMeaningByWord = new Map();
  let wordDone = 0;

  await runPool(wordList, 18, async (word) => {
    const data = await fetchJsonWithRetry(
      'https://mazii.net/api/search',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dict: 'javi', type: 'word', query: word, limit: 4, page: 1 }),
      },
      3
    );
    if (data && Array.isArray(data.data)) {
      const exact = data.data.find(
        (x) =>
          x.word === word ||
          (typeof x.word === 'string' && x.word.split('/').map((s) => s.trim()).includes(word))
      );
      if (exact) {
        const cleaned =
          cleanVietnameseMeaning(exact.short_mean) ||
          cleanVietnameseMeaning(exact.means?.[0]?.mean);
        if (cleaned) {
          viMeaningByWord.set(word, cleaned);
        }
      }
    }
    wordDone++;
    if (wordDone % 500 === 0) {
      console.log(`  Mazii word progress: ${wordDone}/${wordList.length} (hits: ${viMeaningByWord.size})`);
    }
  });

  // Fallback for any word still missing Vietnamese: try MyMemory en->vi
  const missedWords = [];
  for (const [, list] of rawByKanji.entries()) {
    for (const item of list) {
      if (!item.viPre && !viMeaningByWord.has(item.w) && item.en) {
        missedWords.push(item);
      }
    }
  }
  const uniqueMissed = new Map();
  for (const m of missedWords) {
    if (!uniqueMissed.has(m.w)) uniqueMissed.set(m.w, m.en);
  }
  const missedArr = Array.from(uniqueMissed.entries());
  if (missedArr.length > 0) {
    console.log(`Translating ${missedArr.length} remaining words via MyMemory...`);
    await runPool(missedArr, 8, async ([w, en]) => {
      const cleanEn = cleanEnglishFallback(en);
      if (!cleanEn) return;
      const res = await fetchJsonWithRetry(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleanEn)}&langpair=en|vi`,
        {},
        2
      );
      const tr = res?.responseData?.translatedText;
      if (tr && !/MYMEMORY WARNING/i.test(tr)) {
        const cleaned = cleanVietnameseMeaning(tr);
        if (cleaned) viMeaningByWord.set(w, cleaned);
      }
    });
  }

  // Assemble final 2,136 dictionary keyed by joyo order
  const output = {};
  let coveredCount = 0;
  let totalCompounds = 0;
  let missingViCount = 0;

  for (const entry of joyo) {
    const ch = entry.c;
    if (curatedMap.has(ch)) {
      const arr = curatedMap.get(ch).map((it) => ({
        w: it.w,
        r: it.r,
        hv: it.hv || computeCompoundHanViet(it.w, hvMap),
        m: it.m,
      }));
      output[ch] = arr;
      coveredCount++;
      totalCompounds += arr.length;
      continue;
    }

    const picked = rawByKanji.get(ch) || [];
    const arr = picked
      .map((it) => {
        const vi = it.viPre || viMeaningByWord.get(it.w) || cleanEnglishFallback(it.en);
        if (!it.viPre && !viMeaningByWord.has(it.w)) missingViCount++;
        return {
          w: it.w,
          r: it.r,
          hv: computeCompoundHanViet(it.w, hvMap),
          m: vi,
        };
      })
      .filter((it) => it.w && it.m);

    if (arr.length > 0) coveredCount++;
    totalCompounds += arr.length;
    output[ch] = arr;
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify(output), 'utf8');
  const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(
    `Done! Covered ${coveredCount}/${joyo.length} Joyo Kanji, ${totalCompounds} total compounds, ${missingViCount} English fallback, file size: ${sizeKb} KB`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
