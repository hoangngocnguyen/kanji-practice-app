import fs from 'node:fs';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resvg } from '@resvg/resvg-js';

interface JoyoEntry {
  c: string;
  lv: string;
  st: number;
  fr?: number;
  on?: string[];
  kun?: string[];
  hv: string;
  vi: string[];
}

interface RadicalSeoEntry {
  number: number;
  character: string;
  variant?: string;
  hanViet: string;
  meaning: string;
  strokeCount: number;
  slug: string;
  examplesCount?: number;
}

const HAN_CHAR_REGEX = /\p{Script=Han}/gu;

let joyoMapCache: Map<string, JoyoEntry> | null = null;
let joyoByLevelCountCache: Record<string, number> | null = null;
let radicalsBySlugCache: Map<string, RadicalSeoEntry> | null = null;
let radicalsByCharCache: Map<string, RadicalSeoEntry> | null = null;
const kanjivgPathCache = new Map<string, string[]>();

function loadJoyoData(): {
  map: Map<string, JoyoEntry>;
  levelCounts: Record<string, number>;
} {
  if (joyoMapCache && joyoByLevelCountCache) {
    return { map: joyoMapCache, levelCounts: joyoByLevelCountCache };
  }

  const map = new Map<string, JoyoEntry>();
  const levelCounts: Record<string, number> = {
    N5: 111,
    N4: 216,
    N3: 376,
    N2: 504,
    N1: 929,
  };

  try {
    const filePath = path.join(process.cwd(), 'public', 'data', 'kanji_joyo_levels.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const rows = JSON.parse(raw) as JoyoEntry[];
      if (Array.isArray(rows)) {
        const counts: Record<string, number> = { N5: 0, N4: 0, N3: 0, N2: 0, N1: 0 };
        for (const r of rows) {
          if (r?.c) {
            map.set(r.c, r);
            if (r.lv && counts[r.lv] !== undefined) counts[r.lv] += 1;
          }
        }
        if (rows.length > 0) {
          Object.assign(levelCounts, counts);
        }
      }
    }
  } catch {
    // Graceful fallback if dataset is missing
  }

  joyoMapCache = map;
  joyoByLevelCountCache = levelCounts;
  return { map, levelCounts };
}

function loadRadicalsData(): {
  bySlug: Map<string, RadicalSeoEntry>;
  byChar: Map<string, RadicalSeoEntry>;
} {
  if (radicalsBySlugCache && radicalsByCharCache) {
    return { bySlug: radicalsBySlugCache, byChar: radicalsByCharCache };
  }

  const bySlug = new Map<string, RadicalSeoEntry>();
  const byChar = new Map<string, RadicalSeoEntry>();

  try {
    const filePath = path.join(process.cwd(), 'public', 'data', 'radicals_seo.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const rows = JSON.parse(raw) as RadicalSeoEntry[];
      if (Array.isArray(rows)) {
        for (const r of rows) {
          if (r?.slug) bySlug.set(r.slug, r);
          if (r?.character) byChar.set(r.character, r);
        }
      }
    }
  } catch {
    // Graceful fallback
  }

  radicalsBySlugCache = bySlug;
  radicalsByCharCache = byChar;
  return { bySlug, byChar };
}

function escapeXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trim()}…`;
}

function wrapLines(text: string, maxLineLen: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxLineLen) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (!last.endsWith('…')) {
      lines[maxLines - 1] = truncateText(last, Math.max(8, maxLineLen - 2));
    }
  }
  return lines.slice(0, maxLines);
}

async function fetchKanjiVgPaths(char: string): Promise<string[]> {
  if (!char) return [];
  const cached = kanjivgPathCache.get(char);
  if (cached) return cached;

  const codePoint = char.codePointAt(0) ?? char.charCodeAt(0);
  const hex = codePoint.toString(16).toLowerCase().padStart(5, '0');
  const urls = [
    `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`,
    `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`,
  ];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, { signal: controller.signal }).finally(() =>
        clearTimeout(timer)
      );
      if (!res.ok) continue;
      const svgText = await res.text();
      const matches = Array.from(svgText.matchAll(/\sd="([^"]+)"/g)).map((m) => m[1]);
      if (matches.length > 0) {
        if (kanjivgPathCache.size > 600) {
          kanjivgPathCache.clear();
        }
        kanjivgPathCache.set(char, matches);
        return matches;
      }
    } catch {
      // Try next mirror
    }
  }

  return [];
}

function buildSpecimenBoxSvg(
  paths: string[],
  boxX: number,
  boxY: number,
  boxSize: number,
  fallbackCode?: string
): string {
  const half = boxX + boxSize / 2;
  const vHalf = boxY + boxSize / 2;
  const pad = Math.round(boxSize * 0.09);
  const innerSize = boxSize - pad * 2;
  const scale = (innerSize / 109).toFixed(4);
  const strokePalette = ['#0f766e', '#0f172a', '#0d9488', '#115e59'];

  const strokePathsXml =
    paths.length > 0
      ? `<g transform="translate(${boxX + pad}, ${boxY + pad}) scale(${scale})" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.4">
          ${paths
            .map(
              (d, idx) =>
                `<path d="${escapeXml(d)}" stroke="${strokePalette[idx % strokePalette.length]}" />`
            )
            .join('')}
        </g>`
      : `<text x="${half}" y="${vHalf + 12}" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="28" fill="#64748b">${escapeXml(
          fallbackCode || 'KANJI'
        )}</text>`;

  return `
    <g>
      <rect x="${boxX}" y="${boxY}" width="${boxSize}" height="${boxSize}" rx="28" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" />
      <line x1="${boxX + 14}" y1="${boxY + 14}" x2="${boxX + boxSize - 14}" y2="${boxY + boxSize - 14}" stroke="#f1f5f9" stroke-width="2" stroke-dasharray="6 8" />
      <line x1="${boxX + boxSize - 14}" y1="${boxY + 14}" x2="${boxX + 14}" y2="${boxY + boxSize - 14}" stroke="#f1f5f9" stroke-width="2" stroke-dasharray="6 8" />
      <line x1="${half}" y1="${boxY + 10}" x2="${half}" y2="${boxY + boxSize - 10}" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="7 7" />
      <line x1="${boxX + 10}" y1="${vHalf}" x2="${boxX + boxSize - 10}" y2="${vHalf}" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="7 7" />
      ${strokePathsXml}
    </g>
  `;
}

function buildKanjiOgSvg(params: {
  kanji: string;
  hex: string;
  hanViet: string;
  meanings: string[];
  jlpt: string;
  strokeCount: number;
  paths: string[];
}): string {
  const { hex, hanViet, meanings, jlpt, strokeCount, paths } = params;
  const meaningText = meanings.length > 0 ? meanings.slice(0, 4).join(', ') : 'Luyện viết Kanji chuẩn thứ tự nét';
  const meaningLines = wrapLines(meaningText, 30, 3);
  const specimenBox = buildSpecimenBoxSvg(paths, 68, 124, 382, `U+${hex.toUpperCase()}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#ecfeff" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)" />
    <rect x="0" y="0" width="1200" height="10" fill="#0f766e" />

    <!-- Header Strip -->
    <g transform="translate(68, 48)">
      <rect x="0" y="0" width="218" height="40" rx="10" fill="#0f766e" />
      <text x="109" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="16" fill="#ffffff" letter-spacing="1">LUYỆN KANJI PRO</text>
      <text x="238" y="26" font-family="Noto Sans" font-weight="600" font-size="18" fill="#475569">Luyện viết từng nét &amp; Bộ thủ Jōyō</text>
    </g>

    ${specimenBox}

    <!-- Right Content -->
    <g transform="translate(498, 134)">
      <rect x="0" y="0" width="124" height="40" rx="10" fill="#ccfbf1" stroke="#5eead4" stroke-width="1.5" />
      <text x="62" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="18" fill="#115e59">JLPT ${escapeXml(jlpt)}</text>

      <rect x="138" y="0" width="136" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
      <text x="206" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="18" fill="#334155">${strokeCount} nét</text>

      <rect x="288" y="0" width="138" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
      <text x="357" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="600" font-size="17" fill="#64748b">U+${escapeXml(hex.toUpperCase())}</text>

      <text x="0" y="102" font-family="Noto Sans" font-weight="700" font-size="22" fill="#0f766e" letter-spacing="1.2">ÂM HÁN-VIỆT</text>
      <text x="0" y="168" font-family="Noto Sans" font-weight="700" font-size="60" fill="#0f172a">${escapeXml(truncateText(hanViet.toUpperCase(), 18))}</text>

      <line x1="0" y1="202" x2="620" y2="202" stroke="#cbd5e1" stroke-width="1.5" />

      <text x="0" y="242" font-family="Noto Sans" font-weight="700" font-size="20" fill="#64748b">NGHĨA TIẾNG VIỆT</text>
      ${meaningLines
        .map(
          (line, idx) =>
            `<text x="0" y="${288 + idx * 42}" font-family="Noto Sans" font-weight="600" font-size="31" fill="#1e293b">${escapeXml(line)}</text>`
        )
        .join('')}
    </g>

    <!-- Footer Strip -->
    <g transform="translate(68, 558)">
      <line x1="0" y1="-16" x2="1064" y2="-16" stroke="#e2e8f0" stroke-width="1.5" />
      <text x="0" y="18" font-family="Noto Sans" font-weight="600" font-size="19" fill="#475569">Xem thứ tự nét · Bộ thủ · Từ ghép · Luyện viết chấm điểm miễn phí</text>
      <text x="1064" y="18" text-anchor="end" font-family="Noto Sans" font-weight="700" font-size="19" fill="#0f766e">luyenkanji.vercel.app</text>
    </g>
  </svg>`;
}

function buildJlptOgSvg(params: {
  level: string;
  count: number;
  summary: string;
  samplePathsList: string[][];
}): string {
  const { level, count, summary, samplePathsList } = params;
  const summaryLines = wrapLines(summary, 42, 3);

  const tiles = [0, 1, 2, 3].map((idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 68 + col * 198;
    const y = 128 + row * 198;
    return buildSpecimenBoxSvg(samplePathsList[idx] || [], x, y, 180, level);
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#ecfeff" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)" />
    <rect x="0" y="0" width="1200" height="10" fill="#0f766e" />

    <g transform="translate(68, 48)">
      <rect x="0" y="0" width="218" height="40" rx="10" fill="#0f766e" />
      <text x="109" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="16" fill="#ffffff" letter-spacing="1">LUYỆN KANJI PRO</text>
      <text x="238" y="26" font-family="Noto Sans" font-weight="600" font-size="18" fill="#475569">Lộ trình 2.136 Jōyō Kanji</text>
    </g>

    ${tiles.join('')}

    <g transform="translate(502, 146)">
      <rect x="0" y="0" width="196" height="42" rx="10" fill="#ccfbf1" stroke="#5eead4" stroke-width="1.5" />
      <text x="98" y="28" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="20" fill="#115e59">${count} CHỮ KANJI</text>

      <text x="0" y="118" font-family="Noto Sans" font-weight="700" font-size="68" fill="#0f172a">KANJI JLPT ${escapeXml(level)}</text>

      <line x1="0" y1="154" x2="620" y2="154" stroke="#cbd5e1" stroke-width="1.5" />

      ${summaryLines
        .map(
          (line, idx) =>
            `<text x="0" y="${214 + idx * 42}" font-family="Noto Sans" font-weight="600" font-size="28" fill="#334155">${escapeXml(line)}</text>`
        )
        .join('')}
    </g>

    <g transform="translate(68, 558)">
      <line x1="0" y1="-16" x2="1064" y2="-16" stroke="#e2e8f0" stroke-width="1.5" />
      <text x="0" y="18" font-family="Noto Sans" font-weight="600" font-size="19" fill="#475569">Âm Hán-Việt · Thứ tự nét · Từ ghép · Luyện viết miễn phí</text>
      <text x="1064" y="18" text-anchor="end" font-family="Noto Sans" font-weight="700" font-size="19" fill="#0f766e">luyenkanji.vercel.app</text>
    </g>
  </svg>`;
}

function buildRadicalOgSvg(params: {
  rad?: RadicalSeoEntry | null;
  paths: string[];
}): string {
  const rad = params.rad;
  if (!rad) {
    return buildJlptOgSvg({
      level: '214 BỘ THỦ',
      count: 214,
      summary:
        'Danh mục 214 bộ thủ Kanji Khang Hy phân nhóm từ 1 đến 17 nét kèm biến thể, âm Hán-Việt và chữ ghép.',
      samplePathsList: [[], [], [], []],
    }).replace('KANJI JLPT 214 BỘ THỦ', '214 BỘ THỦ KHANG HY');
  }

  const specimenBox = buildSpecimenBoxSvg(params.paths, 68, 124, 382, `#${rad.number}`);
  const meaningLines = wrapLines(rad.meaning || 'Bộ thủ Khang Hy cơ bản', 30, 3);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#ecfeff" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)" />
    <rect x="0" y="0" width="1200" height="10" fill="#0f766e" />

    <g transform="translate(68, 48)">
      <rect x="0" y="0" width="218" height="40" rx="10" fill="#0f766e" />
      <text x="109" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="16" fill="#ffffff" letter-spacing="1">LUYỆN KANJI PRO</text>
      <text x="238" y="26" font-family="Noto Sans" font-weight="600" font-size="18" fill="#475569">214 Bộ thủ Kanji Khang Hy</text>
    </g>

    ${specimenBox}

    <g transform="translate(498, 134)">
      <rect x="0" y="0" width="136" height="40" rx="10" fill="#ccfbf1" stroke="#5eead4" stroke-width="1.5" />
      <text x="68" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="18" fill="#115e59">BỘ #${rad.number}</text>

      <rect x="150" y="0" width="136" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
      <text x="218" y="26" text-anchor="middle" font-family="Noto Sans" font-weight="700" font-size="18" fill="#334155">${rad.strokeCount} nét</text>

      <text x="0" y="102" font-family="Noto Sans" font-weight="700" font-size="22" fill="#0f766e" letter-spacing="1.2">BỘ THỦ HÁN-VIỆT</text>
      <text x="0" y="168" font-family="Noto Sans" font-weight="700" font-size="58" fill="#0f172a">${escapeXml(truncateText(rad.hanViet.toUpperCase(), 18))}</text>

      <line x1="0" y1="202" x2="620" y2="202" stroke="#cbd5e1" stroke-width="1.5" />

      <text x="0" y="242" font-family="Noto Sans" font-weight="700" font-size="20" fill="#64748b">Ý NGHĨA BỘ THỦ</text>
      ${meaningLines
        .map(
          (line, idx) =>
            `<text x="0" y="${288 + idx * 42}" font-family="Noto Sans" font-weight="600" font-size="31" fill="#1e293b">${escapeXml(line)}</text>`
        )
        .join('')}
    </g>

    <g transform="translate(68, 558)">
      <line x1="0" y1="-16" x2="1064" y2="-16" stroke="#e2e8f0" stroke-width="1.5" />
      <text x="0" y="18" font-family="Noto Sans" font-weight="600" font-size="19" fill="#475569">Biến thể · Vị trí bộ · Danh sách chữ Kanji cấu thành</text>
      <text x="1064" y="18" text-anchor="end" font-family="Noto Sans" font-weight="700" font-size="19" fill="#0f766e">luyenkanji.vercel.app</text>
    </g>
  </svg>`;
}

const JLPT_SUMMARY_MAP: Record<string, string> = {
  N5: 'Bộ chữ Hán sơ cấp nền tảng JLPT N5 về số đếm, thời gian, gia đình và sinh hoạt hàng ngày.',
  N4: 'Bộ chữ Hán sơ trung cấp JLPT N4 thường gặp trong giao tiếp, công việc và trường học.',
  N3: 'Bộ chữ Hán trung cấp JLPT N3 phục vụ đọc hiểu báo chí, văn bản hành chính và tin tức.',
  N2: 'Bộ chữ Hán trung cao cấp JLPT N2 sử dụng trong môi trường học thuật, kinh tế và công sở.',
  N1: 'Bộ chữ Hán cao cấp JLPT N1 hoàn thiện trọn bộ 2.136 Jōyō Kanji chuẩn Bộ Giáo dục Nhật Bản.',
};

const JLPT_SAMPLE_CHARS: Record<string, string[]> = {
  N5: ['日', '月', '人', '木'],
  N4: ['会', '社', '歩', '思'],
  N3: ['決', '勝', '続', '連'],
  N2: ['域', '構', '象', '総'],
  N1: ['曖', '繊', '緻', '顕'],
};

function renderPngFromSvg(svgString: string): Buffer {
  const regularFont = path.join(process.cwd(), 'api', '_assets', 'fonts', 'NotoSans-Regular.ttf');
  const boldFont = path.join(process.cwd(), 'api', '_assets', 'fonts', 'NotoSans-Bold.ttf');
  const fontFiles = [regularFont, boldFont].filter((p) => fs.existsSync(p));

  const resvg = new Resvg(svgString, {
    fitTo: {
      mode: 'width',
      value: 1200,
    },
    font: {
      fontFiles,
      loadSystemFonts: fontFiles.length === 0,
      defaultFontFamily: 'Noto Sans',
    },
  });

  const pngData = resvg.render();
  return pngData.asPng();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const rawType = String(req.query?.type || '').trim().toLowerCase();
    const rawChar = String(req.query?.c || req.query?.kanji || req.query?.slug || '').trim();
    const rawLevel = String(req.query?.level || '').trim().toUpperCase();
    const rawRadSlug = String(req.query?.slug || '').trim().toLowerCase();

    const { map: joyoMap, levelCounts } = loadJoyoData();
    let svgString = '';

    if (rawType === 'jlpt' && ['N5', 'N4', 'N3', 'N2', 'N1'].includes(rawLevel)) {
      const sampleChars = JLPT_SAMPLE_CHARS[rawLevel] || ['日', '月', '人', '木'];
      const samplePathsList = await Promise.all(sampleChars.map((ch) => fetchKanjiVgPaths(ch)));
      svgString = buildJlptOgSvg({
        level: rawLevel,
        count: levelCounts[rawLevel] || 111,
        summary: JLPT_SUMMARY_MAP[rawLevel] || JLPT_SUMMARY_MAP.N5,
        samplePathsList,
      });
    } else if (rawType === 'radical' || rawType === 'radicals') {
      const { bySlug } = loadRadicalsData();
      const matchedRad = rawType === 'radical' ? bySlug.get(rawRadSlug) || null : null;
      const radPaths = matchedRad ? await fetchKanjiVgPaths(matchedRad.character) : [];
      if (!matchedRad && rawType === 'radicals') {
        const samplePathsList = await Promise.all(['人', '水', '心', '言'].map((c) => fetchKanjiVgPaths(c)));
        svgString = buildJlptOgSvg({
          level: '214',
          count: 214,
          summary:
            'Tra cứu toàn bộ 214 bộ thủ Kanji Khang Hy phân nhóm từ 1 đến 17 nét kèm biến thể, âm Hán-Việt và chữ ghép.',
          samplePathsList,
        }).replace('KANJI JLPT 214', '214 BỘ THỦ KHANG HY');
      } else {
        svgString = buildRadicalOgSvg({ rad: matchedRad, paths: radPaths });
      }
    } else {
      const hanMatches = rawChar.match(HAN_CHAR_REGEX);
      const kanji = hanMatches && hanMatches.length > 0 ? hanMatches[hanMatches.length - 1] : '休';
      const entry = joyoMap.get(kanji);
      const codePoint = kanji.codePointAt(0) ?? kanji.charCodeAt(0);
      const hex = codePoint.toString(16).toLowerCase().padStart(5, '0');
      const paths = await fetchKanjiVgPaths(kanji);

      svgString = buildKanjiOgSvg({
        kanji,
        hex,
        hanViet: entry?.hv || `KANJI U+${hex.toUpperCase()}`,
        meanings: entry?.vi || ['Luyện viết Kanji chuẩn thứ tự nét'],
        jlpt: entry?.lv || 'N5',
        strokeCount: entry?.st || paths.length || 1,
        paths,
      });
    }

    const pngBuffer = renderPngFromSvg(svgString);

    res.setHeader('Content-Type', 'image/png');
    res.setHeader(
      'Cache-Control',
      'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400'
    );
    if (req.method === 'HEAD') {
      res.setHeader('Content-Length', String(pngBuffer.length));
      return res.status(200).end();
    }
    return res.status(200).send(pngBuffer);
  } catch (err) {
    console.error('Lỗi sinh ảnh Open Graph:', err);
    return res.status(500).json({ error: 'Không thể tạo ảnh Open Graph lúc này.' });
  }
}
