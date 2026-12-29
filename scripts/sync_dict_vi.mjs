#!/usr/bin/env node
/**
 * Đồng bộ cache từ điển Nhật–Việt từ bảng Supabase `dict_vi_cache` về các mảnh JSON tĩnh
 * trong `public/data/dict_vi/<shard>.json` + `manifest.json` (Tầng 1 - 0ms, offline).
 *
 * Cách dùng:
 *   npm run sync:dict-vi
 *   npm run sync:dict-vi -- --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.resolve(ROOT_DIR, 'public', 'data', 'dict_vi');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');
const SOURCE_PRIORITY = { ai: 1, viwiktionary: 2, manual: 3 };
const SHARD_KEYS = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'other'];
const DRY_RUN = process.argv.includes('--dry-run');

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

function sanitizeText(value, maxLen = 220) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function readExistingShards() {
  const shards = Object.fromEntries(SHARD_KEYS.map((k) => [k, {}]));
  if (!fs.existsSync(OUT_DIR)) return shards;

  for (const key of SHARD_KEYS) {
    const filePath = path.join(OUT_DIR, `${key}.json`);
    if (!fs.existsSync(filePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        shards[key] = parsed;
      }
    } catch (err) {
      console.warn(`Không đọc được mảnh ${key}.json, sẽ tạo lại:`, err?.message || err);
    }
  }
  return shards;
}

async function fetchAllDictRows(supabase) {
  const rows = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('dict_vi_cache')
      .select('word_key, word, reading, short_vi, senses_vi, source')
      .order('word_key', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Lỗi đọc bảng dict_vi_cache: ${error.message}`);
    }
    if (!Array.isArray(data) || data.length === 0) break;

    rows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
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

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const secretKey = (process.env.SUPABASE_SECRET_KEY || '').trim();

  if (!supabaseUrl || !secretKey) {
    console.error(
      'Thiếu SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong biến môi trường (.env hoặc GitHub Secrets).'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('Đang tải dữ liệu từ Supabase dict_vi_cache...');
  const remoteRows = await fetchAllDictRows(supabase);
  console.log(`Đã tải ${remoteRows.length} bản ghi từ Supabase.`);

  const shards = readExistingShards();
  const remoteSourceRank = new Map();
  let addedCount = 0;
  let updatedCount = 0;

  for (const row of remoteRows) {
    const key = String(row.word_key || '').trim();
    const word = sanitizeText(row.word, 60);
    const reading = sanitizeText(row.reading || word, 80);
    const shortVi = sanitizeText(row.short_vi, 140);
    const sensesVi = Array.isArray(row.senses_vi)
      ? row.senses_vi.map((s) => sanitizeText(s, 220)).filter(Boolean).slice(0, 8)
      : [];

    if (!key || !key.includes('|') || (!shortVi && sensesVi.length === 0)) continue;
    const finalShort = shortVi || sensesVi[0];
    const finalSenses = sensesVi.length > 0 ? sensesVi : [finalShort];
    const rank = SOURCE_PRIORITY[String(row.source || 'ai')] || 1;
    const prevRank = remoteSourceRank.get(key) || 0;
    if (rank < prevRank) continue;
    remoteSourceRank.set(key, rank);

    const shardKey = getShardKey(reading || word);
    const existing = shards[shardKey][key];
    const tuple =
      finalSenses.length === 1 && finalSenses[0] === finalShort
        ? [finalShort]
        : [finalShort, finalSenses];

    if (!existing) {
      shards[shardKey][key] = tuple;
      addedCount += 1;
    } else if (JSON.stringify(existing) !== JSON.stringify(tuple)) {
      // Giữ mục tĩnh hiện có nếu đang đồng bộ bản AI cùng khóa chưa có ưu tiên cao hơn
      if (rank >= 2) {
        shards[shardKey][key] = tuple;
        updatedCount += 1;
      }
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

  const manifest = {
    version: 1,
    updatedAt: new Date().toISOString(),
    total,
    shards: shardCounts,
  };

  console.log(
    `Kết quả: tổng ${total} từ (${addedCount} mới, ${updatedCount} cập nhật) trên ${
      Object.keys(shardCounts).length
    } mảnh.`
  );

  if (DRY_RUN) {
    console.log('[DRY RUN] Không ghi file nào.');
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const key of SHARD_KEYS) {
    const count = shardCounts[key] || 0;
    if (count === 0) continue;
    const filePath = path.join(OUT_DIR, `${key}.json`);
    const sorted = sortObjectKeys(shards[key]);
    fs.writeFileSync(filePath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log('Đã ghi xong manifest.json và các mảnh JSON trong public/data/dict_vi/.');
}

main().catch((err) => {
  console.error('Đồng bộ thất bại:', err?.message || err);
  process.exit(1);
});
