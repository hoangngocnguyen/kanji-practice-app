#!/usr/bin/env node
/**
 * Nhập & lọc sạch từ điển Nhật–Việt từ bản dump JSONL của Kaikki / viwiktionary (CC BY-SA)
 * vào các mảnh tĩnh `public/data/dict_vi/<shard>.json` (Tầng 1) và tùy chọn đẩy mồi vào Supabase.
 *
 * Nguồn tải dump ví dụ: https://kaikki.org/viwiktionary/ (file raw wiktextract JSONL đã giải nén)
 *
 * Cách dùng:
 *   npm run import:viwiktionary -- path/to/vi-extract.jsonl
 *   npm run import:viwiktionary -- path/to/vi-extract.jsonl --dry-run
 *   npm run import:viwiktionary -- path/to/vi-extract.jsonl --seed-supabase
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.resolve(ROOT_DIR, 'public', 'data', 'dict_vi');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');
const SHARD_KEYS = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'other'];

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const SEED_SUPABASE = args.includes('--seed-supabase');
const inputArg = args.find((a) => !a.startsWith('--'));

if (!inputArg) {
  console.error(
    'Cách dùng: npm run import:viwiktionary -- <duong-dan-file.jsonl> [--dry-run] [--seed-supabase]'
  );
  process.exit(1);
}

const INPUT_PATH = path.resolve(ROOT_DIR, inputArg);
if (!fs.existsSync(INPUT_PATH)) {
  console.error(`Không tìm thấy file đầu vào: ${INPUT_PATH}`);
  process.exit(1);
}

function loadDotEnvIfExists() {
  const envPath = path.resolve(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const value = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function getShardKey(readingOrWord) {
  const clean = String(readingOrWord || '').trim();
  if (!clean) return 'other';
  const code = clean.charCodeAt(0);
  const ch =
    code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : clean[0];

  if ('あいうえおぁぃぅぇぉゔ'.includes(ch)) return 'a';
  if ('かきくけこがぎぐげご'.includes(ch)) return 'ka';
  if ('さしすせそざじずぜぞ'.includes(ch)) return 'sa';
  if ('たちつてとだぢづでどっ'.includes(ch)) return 'ta';
  if ('なにぬねの'.includes(ch)) return 'na';
  if ('はひふへほばびぶべぼぱぴぷぺぽ'.includes(ch)) return 'ha';
  if ('まみむめも'.includes(ch)) return 'ma';
  if ('やゆよゃゅょ'.includes(ch)) return 'ya';
  if ('らりるれろ'.includes(ch)) return 'ra';
  if ('わゐゑをんゎ'.includes(ch)) return 'wa';
  return 'other';
}

function sanitizeGloss(raw) {
  const cleaned = String(raw || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[;,.]+$/g, '')
    .trim();
  if (!cleaned || cleaned.length > 140) return '';
  if (/^(xem|cách viết khác|dạng|từ láy của|wikipedia)/i.test(cleaned)) return '';
  return cleaned;
}

function extractHiraganaReading(entry, word) {
  const forms = Array.isArray(entry.forms) ? entry.forms : [];
  for (const f of forms) {
    const tags = Array.isArray(f?.tags) ? f.tags : [];
    const formStr = String(f?.form || '').trim();
    if (!formStr) continue;
    if (
      (tags.includes('hiragana') || tags.includes('canonical')) &&
      /^[\u3040-\u309fー・]+$/.test(formStr)
    ) {
      return formStr;
    }
  }
  const headTemplates = Array.isArray(entry.head_templates) ? entry.head_templates : [];
  for (const tpl of headTemplates) {
    const firstArg = String(tpl?.args?.['1'] || '').trim();
    if (/^[\u3040-\u309fー・]+$/.test(firstArg)) return firstArg;
  }
  if (/^[\u3040-\u30ffー・]+$/.test(word)) return word;
  return word;
}

function readExistingShards() {
  const shards = Object.fromEntries(SHARD_KEYS.map((k) => [k, {}]));
  if (!fs.existsSync(OUT_DIR)) return shards;

  for (const key of SHARD_KEYS) {
    const filePath = path.join(OUT_DIR, `${key}.json`);
    if (!fs.existsSync(filePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') shards[key] = parsed;
    } catch {
      // ignore corrupted shard
    }
  }
  return shards;
}

function sortObjectKeys(obj) {
  const sorted = {};
  for (const key of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
    sorted[key] = obj[key];
  }
  return sorted;
}

async function main() {
  loadDotEnvIfExists();
  const shards = readExistingShards();
  const importedRows = [];
  const seen = new Set();

  const rl = readline.createInterface({
    input: fs.createReadStream(INPUT_PATH, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let scanned = 0;
  let kept = 0;

  for await (const line of rl) {
    if (!line.trim()) continue;
    scanned += 1;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }

    if (entry?.lang_code !== 'ja') continue;
    const word = String(entry?.word || '').trim();
    if (!word || word.length > 30 || !/[\u3040-\u30ff\u4e00-\u9faf]/.test(word)) continue;

    const reading = extractHiraganaReading(entry, word);
    const key = `${word}|${reading}`;
    if (seen.has(key)) continue;

    const senses = Array.isArray(entry.senses) ? entry.senses : [];
    const glossList = [];
    for (const s of senses) {
      const rawGlosses = Array.isArray(s?.glosses) ? s.glosses : [];
      for (const g of rawGlosses) {
        const clean = sanitizeGloss(g);
        if (clean && !glossList.includes(clean)) {
          glossList.push(clean);
        }
        if (glossList.length >= 4) break;
      }
      if (glossList.length >= 4) break;
    }

    if (glossList.length === 0) continue;
    seen.add(key);

    const shortVi = glossList.slice(0, 2).join(', ').slice(0, 120);
    const shardKey = getShardKey(reading || word);

    if (!shards[shardKey][key]) {
      shards[shardKey][key] =
        glossList.length === 1 && glossList[0] === shortVi ? [shortVi] : [shortVi, glossList];
      importedRows.push({
        word_key: key,
        word,
        reading,
        short_vi: shortVi,
        senses_vi: glossList,
        source: 'viwiktionary',
      });
      kept += 1;
    }
  }

  const shardCounts = {};
  let total = 0;
  for (const key of SHARD_KEYS) {
    const count = Object.keys(shards[key]).length;
    if (count > 0) {
      shardCounts[key] = count;
      total += count;
    }
  }

  console.log(`Đã quét ${scanned} dòng · giữ lại ${kept} mục Nhật–Việt mới · tổng ${total} mục.`);

  if (DRY_RUN) {
    console.log('[DRY RUN] Không ghi file hoặc đẩy Supabase.');
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const key of SHARD_KEYS) {
    if (!shardCounts[key]) continue;
    fs.writeFileSync(
      path.join(OUT_DIR, `${key}.json`),
      JSON.stringify(sortObjectKeys(shards[key]), null, 2) + '\n',
      'utf8'
    );
  }
  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      { version: 1, updatedAt: new Date().toISOString(), total, shards: shardCounts },
      null,
      2
    ) + '\n',
    'utf8'
  );
  console.log('Đã cập nhật xong các mảnh tĩnh trong public/data/dict_vi/.');

  if (SEED_SUPABASE && importedRows.length > 0) {
    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const secretKey = (process.env.SUPABASE_SECRET_KEY || '').trim();
    if (!supabaseUrl || !secretKey) {
      console.warn('Bỏ qua --seed-supabase vì thiếu SUPABASE_URL / SUPABASE_SECRET_KEY.');
      return;
    }
    const supabase = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const chunkSize = 500;
    for (let i = 0; i < importedRows.length; i += chunkSize) {
      const chunk = importedRows.slice(i, i + chunkSize);
      const { error } = await supabase
        .from('dict_vi_cache')
        .upsert(chunk, { onConflict: 'word_key', ignoreDuplicates: true });
      if (error) {
        console.warn(`Lỗi upsert batch ${i}-${i + chunk.length}: ${error.message}`);
      }
    }
    console.log(`Đã đẩy mồi ${importedRows.length} mục viwiktionary lên Supabase.`);
  }
}

main().catch((err) => {
  console.error('Import viwiktionary thất bại:', err?.message || err);
  process.exit(1);
});
