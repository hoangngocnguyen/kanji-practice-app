import fs from 'node:fs';
import path from 'node:path';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../src/data/kanjiDictionary';
import {
  getJlptCanonicalPath,
  getKanjiCanonicalPath,
  getKanjiCanonicalUrl,
  getRadicalCanonicalPath,
  JLPT_LEVEL_LOWER_LIST,
  JlptLevelUpper,
  RADICALS_WITH_SLUG,
  RadicalWithSlug,
  SITE_ORIGIN,
} from '../src/utils/seoSlug';
import {
  buildJlptPageSeo,
  buildKanjiPageSeo,
  buildRadicalDetailSeo,
  buildRadicalsIndexSeo,
  ComputedSeoPayload,
  JLPT_SEO_DESCRIPTIONS,
} from '../src/utils/seoMetadata';

interface JoyoEntry {
  c: string;
  lv: JlptLevelUpper;
  st: number;
  fr: number;
  on: string[];
  kun: string[];
  hv: string;
  vi: string[];
}

interface StaticCompound {
  w: string;
  r: string;
  hv: string;
  m: string;
}

interface StaticSentence {
  jp: string;
  kana?: string;
  vi: string;
}

const HAN_CHAR_REGEX = /\p{Script=Han}/u;

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(schema: Record<string, unknown>): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function ensureDirForFile(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function replaceOrInjectHead(
  templateHtml: string,
  seo: ComputedSeoPayload,
  bodyHtml: string
): string {
  let html = templateHtml;

  // Strip base index.html Schema.org JSON-LD blocks so each route has focused page schemas
  html = html.replace(
    /<script\s+type=["']application\/ld\+json["'][\s\S]*?<\/script>\s*/gi,
    ''
  );

  // Replace <title>
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`
  );

  // Replace meta description
  html = html.replace(
    /<meta\s+name=["']description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`
  );

  // Replace meta robots
  html = html.replace(
    /<meta\s+name=["']robots["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`
  );

  // Replace canonical
  html = html.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][\s\S]*?["']\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`
  );

  // Replace OpenGraph tags
  html = html.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImageUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:image:alt["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.h1)}" />`
  );

  // Replace Twitter tags
  html = html.replace(
    /<meta\s+name=["']twitter:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
  );
  html = html.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
  );
  html = html.replace(
    /<meta\s+name=["']twitter:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImageUrl)}" />`
  );

  const jsonLdTags = seo.jsonLdSchemas
    .map(
      (schema) =>
        `    <script type="application/ld+json">${escapeJsonLd(schema)}</script>`
    )
    .join('\n');

  html = html.replace('</head>', `${jsonLdTags}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);

  return html;
}

function findMatchingRadicals(
  char: string,
  radicalHint?: string
): RadicalWithSlug[] {
  const found: RadicalWithSlug[] = [];
  const seen = new Set<number>();

  const pushRad = (r?: RadicalWithSlug) => {
    if (r && !seen.has(r.number)) {
      seen.add(r.number);
      found.push(r);
    }
  };

  if (radicalHint) {
    for (const r of RADICALS_WITH_SLUG) {
      if (
        radicalHint.includes(r.character) ||
        radicalHint.toUpperCase().includes(r.hanViet.split(/[\/,;]/)[0].trim().toUpperCase())
      ) {
        pushRad(r);
        break;
      }
    }
  }

  for (const r of RADICALS_WITH_SLUG) {
    if (r.character === char || r.examples.includes(char)) {
      pushRad(r);
    }
    if (found.length >= 4) break;
  }

  return found;
}

function computeCompoundHanViet(
  word: string,
  catalogMap: Map<string, JoyoEntry>
): string {
  const parts: string[] = [];
  for (const ch of Array.from(word)) {
    if (!HAN_CHAR_REGEX.test(ch)) continue;
    const raw =
      SINO_VIETNAMESE_MAP[ch] ||
      KANJI_DICTIONARY[ch]?.hanViet ||
      catalogMap.get(ch)?.hv ||
      '';
    const primary = raw.split(/[\/,;]/)[0].trim().toUpperCase();
    if (!primary || primary === 'CHƯA RÕ') return '';
    parts.push(primary);
  }
  return parts.join(' ');
}

function renderKanjiBodyHtml(params: {
  entry: JoyoEntry;
  hanViet: string;
  meanings: string[];
  on: string[];
  kun: string[];
  radicals: RadicalWithSlug[];
  mnemonic: string;
  compounds: Array<{ word: string; reading: string; hanViet: string; meaning: string }>;
  sentences: StaticSentence[];
  relatedSameLevel: JoyoEntry[];
  seo: ComputedSeoPayload;
}): string {
  const {
    entry,
    hanViet,
    meanings,
    on,
    kun,
    radicals,
    mnemonic,
    compounds,
    sentences,
    relatedSameLevel,
    seo,
  } = params;

  const jlptPath = getJlptCanonicalPath(entry.lv);
  const meaningText = meanings.length > 0 ? meanings.join(', ') : 'Đang cập nhật';
  const onText = on.length > 0 ? on.join('、 ') : 'Không có';
  const kunText = kun.length > 0 ? kun.join('、 ') : 'Không có';
  const radicalsSummary =
    radicals.length > 0
      ? radicals.map((r) => `${r.character} (${r.hanViet})`).join(', ')
      : 'Cơ bản';

  const radicalLinksHtml = radicals
    .map(
      (r) =>
        `<a href="${escapeHtml(getRadicalCanonicalPath(r))}" style="display:inline-block;padding:6px 12px;margin:4px 6px 4px 0;border:1px solid #cbd5e1;border-radius:10px;text-decoration:none;color:#0f172a;background:#f8fafc;"><strong>${escapeHtml(
          r.character
        )}</strong> (${escapeHtml(r.hanViet)} — ${escapeHtml(r.meaning)})</a>`
    )
    .join('');

  const compoundsRowsHtml =
    compounds.length > 0
      ? `<table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px;">
          <thead>
            <tr style="background:#f8fafc;text-align:left;">
              <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Từ vựng</th>
              <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Cách đọc</th>
              <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Hán-Việt</th>
              <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Nghĩa tiếng Việt</th>
            </tr>
          </thead>
          <tbody>
            ${compounds
              .map(
                (ex) => `<tr>
                  <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-weight:700;">${escapeHtml(ex.word)}</td>
                  <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;">${escapeHtml(ex.reading)}</td>
                  <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;">${escapeHtml(ex.hanViet)}</td>
                  <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;">${escapeHtml(ex.meaning)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p>Chữ ${escapeHtml(entry.c)} thường sử dụng độc lập hoặc trong các từ ghép chuyên ngành.</p>`;

  const sentencesHtml =
    sentences.length > 0
      ? `<section style="margin-top:24px;">
          <h2>Câu ví dụ với chữ ${escapeHtml(entry.c)}</h2>
          <ul>
            ${sentences
              .map(
                (s) =>
                  `<li style="margin-bottom:8px;"><strong>${escapeHtml(s.jp)}</strong>${
                    s.kana ? ` (${escapeHtml(s.kana)})` : ''
                  } — ${escapeHtml(s.vi)}</li>`
              )
              .join('')}
          </ul>
        </section>`
      : '';

  const relatedLinksHtml = relatedSameLevel
    .map(
      (rel) =>
        `<a href="${escapeHtml(getKanjiCanonicalPath(rel.c))}" style="display:inline-block;padding:6px 10px;margin:4px;border:1px solid #e2e8f0;border-radius:8px;text-decoration:none;color:#0f172a;"><strong>${escapeHtml(
          rel.c
        )}</strong> ${escapeHtml(rel.hv)}</a>`
    )
    .join('');

  return `<main id="seo-prerender-content" style="max-width:1024px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
    <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
      <a href="/">Trang chủ</a> &rsaquo; <a href="${escapeHtml(jlptPath)}">JLPT ${escapeHtml(entry.lv)}</a> &rsaquo; <span>Chữ ${escapeHtml(entry.c)} (${escapeHtml(hanViet)})</span>
    </nav>
    <article>
      <h1 style="font-size:28px;font-weight:800;margin:0 0 12px;">${escapeHtml(seo.h1)}</h1>
      <div style="padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;margin-bottom:20px;">
        <div style="font-size:64px;font-weight:900;color:#0f766e;line-height:1.1;">${escapeHtml(entry.c)}</div>
        <dl style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0 0;">
          <div><dt style="font-weight:700;">Âm Hán-Việt</dt><dd style="margin:2px 0;">${escapeHtml(hanViet)}</dd></div>
          <div><dt style="font-weight:700;">Nghĩa tiếng Việt</dt><dd style="margin:2px 0;">${escapeHtml(meaningText)}</dd></div>
          <div><dt style="font-weight:700;">Cấp độ JLPT</dt><dd style="margin:2px 0;"><a href="${escapeHtml(jlptPath)}">JLPT ${escapeHtml(entry.lv)}</a></dd></div>
          <div><dt style="font-weight:700;">Số nét chuẩn</dt><dd style="margin:2px 0;">${entry.st} nét</dd></div>
          <div><dt style="font-weight:700;">Âm Onyomi</dt><dd style="margin:2px 0;">${escapeHtml(onText)}</dd></div>
          <div><dt style="font-weight:700;">Âm Kunyomi</dt><dd style="margin:2px 0;">${escapeHtml(kunText)}</dd></div>
        </dl>
      </div>
      <section style="margin-bottom:24px;">
        <h2>Phân tích bộ thủ &amp; Mẹo nhớ chữ ${escapeHtml(entry.c)}</h2>
        <div>${radicalLinksHtml || `<a href="/bo-thu">Tra 214 Bộ thủ Khang Hy</a>`}</div>
        <p style="margin-top:10px;padding:12px;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;">${escapeHtml(mnemonic)}</p>
      </section>
      <section style="margin-bottom:24px;">
        <h2>Từ ghép chứa chữ ${escapeHtml(entry.c)} phổ biến (${compounds.length})</h2>
        ${compoundsRowsHtml}
      </section>
      ${sentencesHtml}
      <section style="margin-top:24px;">
        <h2>Câu hỏi thường gặp về chữ ${escapeHtml(entry.c)} (${escapeHtml(hanViet)})</h2>
        <dl>
          <dt style="font-weight:700;margin-top:10px;">Chữ ${escapeHtml(entry.c)} (${escapeHtml(hanViet)}) có nghĩa là gì?</dt>
          <dd style="margin:4px 0 8px;">Chữ ${escapeHtml(entry.c)} có âm Hán-Việt là ${escapeHtml(hanViet)}, nghĩa tiếng Việt là: ${escapeHtml(meaningText)}.</dd>
          <dt style="font-weight:700;margin-top:10px;">Chữ ${escapeHtml(entry.c)} có bao nhiêu nét và thuộc JLPT N mấy?</dt>
          <dd style="margin:4px 0 8px;">Chữ ${escapeHtml(entry.c)} gồm ${entry.st} nét chuẩn thứ tự KanjiVG, thuộc danh mục JLPT ${escapeHtml(entry.lv)}.</dd>
          <dt style="font-weight:700;margin-top:10px;">Bộ thủ và âm On, âm Kun của chữ ${escapeHtml(entry.c)} là gì?</dt>
          <dd style="margin:4px 0 8px;">Bộ thủ: ${escapeHtml(radicalsSummary)}. Âm Onyomi: ${escapeHtml(onText)}; Âm Kunyomi: ${escapeHtml(kunText)}.</dd>
        </dl>
      </section>
      <section style="margin-top:24px;">
        <h2>Chữ Kanji JLPT ${escapeHtml(entry.lv)} liên quan</h2>
        <div>${relatedLinksHtml}</div>
      </section>
    </article>
  </main>`;
}

function renderJlptBodyHtml(
  level: JlptLevelUpper,
  entries: JoyoEntry[],
  seo: ComputedSeoPayload
): string {
  const info = JLPT_SEO_DESCRIPTIONS[level];
  return `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
    <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
      <a href="/">Trang chủ</a> &rsaquo; <a href="/levels">2.136 Jōyō Kanji</a> &rsaquo; <span>${escapeHtml(info.label)}</span>
    </nav>
    <h1 style="font-size:28px;font-weight:800;margin:0 0 8px;">${escapeHtml(seo.h1)}</h1>
    <p style="color:#475569;margin-bottom:18px;">${escapeHtml(info.summary)}</p>
    <nav style="margin-bottom:20px;">
      ${JLPT_LEVEL_LOWER_LIST.map(
        (l) =>
          `<a href="/jlpt/${l}" style="display:inline-block;padding:6px 12px;margin-right:8px;border:1px solid #cbd5e1;border-radius:10px;text-decoration:none;color:#0f172a;">JLPT ${l.toUpperCase()}</a>`
      ).join('')}
      <a href="/bo-thu" style="display:inline-block;padding:6px 12px;border:1px solid #cbd5e1;border-radius:10px;text-decoration:none;color:#0f766e;">214 Bộ thủ</a>
    </nav>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;">
      ${entries
        .map(
          (e) =>
            `<a href="${escapeHtml(getKanjiCanonicalPath(e.c))}" style="display:block;padding:10px;border:1px solid #e2e8f0;border-radius:12px;text-decoration:none;color:#0f172a;background:#ffffff;">
              <div style="font-size:28px;font-weight:900;">${escapeHtml(e.c)}</div>
              <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(e.hv)}</div>
              <div style="font-size:11px;color:#475569;">${escapeHtml(e.vi.slice(0, 2).join(', '))}</div>
            </a>`
        )
        .join('')}
    </div>
  </main>`;
}

function renderRadicalsIndexBodyHtml(seo: ComputedSeoPayload): string {
  return `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
    <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
      <a href="/">Trang chủ</a> &rsaquo; <span>214 Bộ thủ Khang Hy</span>
    </nav>
    <h1 style="font-size:28px;font-weight:800;margin:0 0 12px;">${escapeHtml(seo.h1)}</h1>
    <p style="color:#475569;margin-bottom:20px;">${escapeHtml(seo.description)}</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;">
      ${RADICALS_WITH_SLUG.map(
        (r) =>
          `<a href="${escapeHtml(getRadicalCanonicalPath(r))}" style="display:block;padding:10px;border:1px solid #e2e8f0;border-radius:12px;text-decoration:none;color:#0f172a;background:#ffffff;">
            <div style="font-size:11px;color:#64748b;">#${r.number} · ${r.strokeCount} nét</div>
            <div style="font-size:28px;font-weight:900;">${escapeHtml(r.character)}</div>
            <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(r.hanViet)}</div>
            <div style="font-size:11px;color:#475569;">${escapeHtml(r.meaning)}</div>
          </a>`
      ).join('')}
    </div>
  </main>`;
}

function renderRadicalDetailBodyHtml(
  rad: RadicalWithSlug,
  relatedKanji: Array<{ c: string; hv: string; vi: string }>,
  seo: ComputedSeoPayload
): string {
  return `<main id="seo-prerender-content" style="max-width:1024px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
    <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
      <a href="/">Trang chủ</a> &rsaquo; <a href="/bo-thu">214 Bộ thủ Khang Hy</a> &rsaquo; <span>Bộ ${escapeHtml(rad.character)} (${escapeHtml(rad.hanViet)})</span>
    </nav>
    <h1 style="font-size:28px;font-weight:800;margin:0 0 12px;">${escapeHtml(seo.h1)}</h1>
    <div style="padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;margin-bottom:20px;">
      <div style="font-size:64px;font-weight:900;color:#0f766e;">${escapeHtml(rad.character)}</div>
      <p><strong>Hán-Việt:</strong> ${escapeHtml(rad.hanViet)} · <strong>Số nét:</strong> ${rad.strokeCount} nét · <strong>Ý nghĩa:</strong> ${escapeHtml(rad.meaning)}${rad.variant ? ` · <strong>Biến thể:</strong> ${escapeHtml(rad.variant)}` : ''}</p>
    </div>
    <section>
      <h2>Các chữ Kanji chứa bộ ${escapeHtml(rad.character)} (${escapeHtml(rad.hanViet)})</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;">
        ${relatedKanji
          .map(
            (k) =>
              `<a href="${escapeHtml(getKanjiCanonicalPath(k.c))}" style="display:block;padding:10px;border:1px solid #e2e8f0;border-radius:12px;text-decoration:none;color:#0f172a;background:#ffffff;">
                <div style="font-size:26px;font-weight:900;">${escapeHtml(k.c)}</div>
                <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(k.hv)}</div>
                <div style="font-size:11px;color:#475569;">${escapeHtml(k.vi)}</div>
              </a>`
          )
          .join('')}
      </div>
    </section>
  </main>`;
}

function buildSitemapXml(urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }>): string {
  const rows = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

async function main() {
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const publicDataDir = path.join(rootDir, 'public', 'data');
  const distDataDir = path.join(distDir, 'data');

  // Always write radicals_seo.json so /api/og and runtime stay synced with seoSlug.ts
  const radicalsSeoPayload = RADICALS_WITH_SLUG.map((r) => ({
    number: r.number,
    character: r.character,
    variant: r.variant || undefined,
    hanViet: r.hanViet,
    meaning: r.meaning,
    strokeCount: r.strokeCount,
    slug: r.slug,
    examplesCount: r.examples.length,
  }));

  const publicRadSeoPath = path.join(publicDataDir, 'radicals_seo.json');
  ensureDirForFile(publicRadSeoPath);
  fs.writeFileSync(publicRadSeoPath, JSON.stringify(radicalsSeoPayload), 'utf8');

  if (!fs.existsSync(distIndexPath)) {
    console.warn('Bỏ qua pre-render HTML tĩnh vì chưa có dist/index.html.');
    return;
  }

  const distRadSeoPath = path.join(distDataDir, 'radicals_seo.json');
  ensureDirForFile(distRadSeoPath);
  fs.writeFileSync(distRadSeoPath, JSON.stringify(radicalsSeoPayload), 'utf8');

  const templateHtml = fs.readFileSync(distIndexPath, 'utf8');

  const catalog = readJsonSafe<JoyoEntry[]>(
    path.join(publicDataDir, 'kanji_joyo_levels.json'),
    []
  );
  const compoundsMap = readJsonSafe<Record<string, StaticCompound[]>>(
    path.join(publicDataDir, 'kanji_compounds_static.json'),
    {}
  );
  const sentencesMap = readJsonSafe<Record<string, StaticSentence[]>>(
    path.join(publicDataDir, 'kanji_sentences_static.json'),
    {}
  );
  const mnemonicsMap = readJsonSafe<Record<string, string>>(
    path.join(publicDataDir, 'kanji_mnemonics_static.json'),
    {}
  );
  const viMeaningsMap = readJsonSafe<Record<string, string[]>>(
    path.join(publicDataDir, 'kanji_meanings_vi.json'),
    {}
  );

  const catalogMap = new Map<string, JoyoEntry>();
  const levelGroups: Record<JlptLevelUpper, JoyoEntry[]> = {
    N5: [],
    N4: [],
    N3: [],
    N2: [],
    N1: [],
  };

  for (const entry of catalog) {
    if (!entry?.c) continue;
    catalogMap.set(entry.c, entry);
    if (levelGroups[entry.lv]) {
      levelGroups[entry.lv].push(entry);
    }
  }

  let generatedCount = 0;

  // 1. Pre-render 2,136 Kanji detail pages: dist/kanji/<char>.html
  for (let i = 0; i < catalog.length; i++) {
    const entry = catalog[i];
    const dict = KANJI_DICTIONARY[entry.c];
    const hanViet = (
      entry.hv ||
      dict?.hanViet ||
      SINO_VIETNAMESE_MAP[entry.c] ||
      'CHƯA RÕ'
    )
      .trim()
      .toUpperCase();

    const meanings =
      dict?.meanings && dict.meanings.length > 0
        ? dict.meanings
        : entry.vi && entry.vi.length > 0
          ? entry.vi
          : viMeaningsMap[entry.c] || [];

    const on = dict?.on && dict.on.length > 0 ? dict.on : entry.on || [];
    const kun = dict?.kun && dict.kun.length > 0 ? dict.kun : entry.kun || [];

    const matchedRadicals = findMatchingRadicals(entry.c, dict?.radical);
    const radicalsSummary =
      matchedRadicals.length > 0
        ? matchedRadicals.map((r) => `${r.character} (${r.hanViet})`).join(', ')
        : dict?.radical || 'Cơ bản';

    const seo = buildKanjiPageSeo({
      kanji: entry.c,
      hanViet,
      meanings,
      on,
      kun,
      strokeCount: entry.st || dict?.strokeCount || 1,
      jlpt: entry.lv || 'N5',
      radicalsSummary,
    });

    const combinedCompounds: Array<{
      word: string;
      reading: string;
      hanViet: string;
      meaning: string;
    }> = [];
    const seenWords = new Set<string>();

    if (dict?.examples) {
      for (const ex of dict.examples) {
        if (!ex.word || seenWords.has(ex.word)) continue;
        seenWords.add(ex.word);
        combinedCompounds.push({
          word: ex.word,
          reading: ex.reading,
          hanViet: ex.hanViet || computeCompoundHanViet(ex.word, catalogMap),
          meaning: ex.meaning,
        });
      }
    }

    const staticComp = compoundsMap[entry.c];
    if (Array.isArray(staticComp)) {
      for (const row of staticComp) {
        if (!row?.w || seenWords.has(row.w)) continue;
        seenWords.add(row.w);
        combinedCompounds.push({
          word: row.w,
          reading: row.r || '',
          hanViet: row.hv || computeCompoundHanViet(row.w, catalogMap),
          meaning: row.m || '',
        });
        if (combinedCompounds.length >= 10) break;
      }
    }

    const mnemonic =
      mnemonicsMap[entry.c] ||
      `Ghi nhớ chữ ${entry.c} (${hanViet}) qua bộ thủ ${radicalsSummary} và ${entry.st} nét chuẩn.`;

    const sentences = Array.isArray(sentencesMap[entry.c])
      ? sentencesMap[entry.c].slice(0, 4)
      : [];

    const lvlPool = levelGroups[entry.lv] || [];
    const idxInLvl = lvlPool.findIndex((e) => e.c === entry.c);
    const startIdx = Math.max(0, (idxInLvl >= 0 ? idxInLvl : 0) - 4);
    const relatedSameLevel = lvlPool
      .slice(startIdx, startIdx + 12)
      .filter((e) => e.c !== entry.c);

    const bodyHtml = renderKanjiBodyHtml({
      entry,
      hanViet,
      meanings,
      on,
      kun,
      radicals: matchedRadicals,
      mnemonic,
      compounds: combinedCompounds,
      sentences,
      relatedSameLevel,
      seo,
    });

    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml);
    const outPath = path.join(distDir, 'kanji', `${entry.c}.html`);
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 2. Pre-render 5 JLPT level pages: dist/jlpt/n5..n1.html
  for (const lower of JLPT_LEVEL_LOWER_LIST) {
    const upper = lower.toUpperCase() as JlptLevelUpper;
    const entries = levelGroups[upper] || [];
    const seo = buildJlptPageSeo(upper, entries.length);
    const bodyHtml = renderJlptBodyHtml(upper, entries, seo);
    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml);
    const outPath = path.join(distDir, 'jlpt', `${lower}.html`);
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 3. Pre-render /bo-thu.html directory page
  {
    const seo = buildRadicalsIndexSeo();
    const bodyHtml = renderRadicalsIndexBodyHtml(seo);
    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml);
    const outPath = path.join(distDir, 'bo-thu.html');
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 4. Pre-render 214 Kangxi Radical detail pages: dist/bo-thu/<slug>.html
  for (const rad of RADICALS_WITH_SLUG) {
    const forms = new Set<string>([rad.character]);
    if (rad.variant) {
      rad.variant
        .split(/[,/\s]+/)
        .map((v) => v.trim())
        .filter(Boolean)
        .forEach((v) => forms.add(v));
    }
    const hvPrefix = rad.hanViet.split(/[\/,;]+/)[0].trim().toUpperCase();

    const charSet = new Set<string>(rad.examples);
    for (const [k, info] of Object.entries(KANJI_DICTIONARY)) {
      if (
        (info.radical && Array.from(forms).some((f) => info.radical!.includes(f))) ||
        (hvPrefix.length >= 2 && info.radical?.toUpperCase().includes(hvPrefix))
      ) {
        charSet.add(k);
      }
    }
    for (const e of catalog) {
      if (Array.from(forms).some((f) => f.length === 1 && e.c.includes(f))) {
        charSet.add(e.c);
      }
    }

    const relatedKanji = Array.from(charSet).map((c) => {
      const cat = catalogMap.get(c);
      const dict = KANJI_DICTIONARY[c];
      return {
        c,
        hv: cat?.hv || dict?.hanViet || SINO_VIETNAMESE_MAP[c] || '',
        vi: (dict?.meanings?.[0] || cat?.vi?.[0] || '').trim(),
      };
    });

    const seo = buildRadicalDetailSeo(rad, relatedKanji.length);
    const bodyHtml = renderRadicalDetailBodyHtml(rad, relatedKanji, seo);
    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml);
    const outPath = path.join(distDir, 'bo-thu', `${rad.slug}.html`);
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 5. Generate complete sitemap.xml
  const today = new Date().toISOString().slice(0, 10);
  const sitemapEntries: Array<{
    loc: string;
    lastmod: string;
    changefreq: string;
    priority: string;
  }> = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_ORIGIN}/kanji`, lastmod: today, changefreq: 'daily', priority: '0.98' },
    { loc: `${SITE_ORIGIN}/levels`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/search`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/decks`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/vocab`, lastmod: today, changefreq: 'weekly', priority: '0.88' },
    // [DISABLED] { loc: `${SITE_ORIGIN}/arena`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/shares`, lastmod: today, changefreq: 'daily', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/input`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/radicals`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/bo-thu`, lastmod: today, changefreq: 'monthly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/pronunciation`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/compare`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/leaderboard`, lastmod: today, changefreq: 'daily', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/romaji`, lastmod: today, changefreq: 'weekly', priority: '0.75' },
    // [DISABLED] { loc: `${SITE_ORIGIN}/translate`, lastmod: today, changefreq: 'weekly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/converter`, lastmod: today, changefreq: 'weekly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/print`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/extension`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/guide`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_ORIGIN}/history`, lastmod: today, changefreq: 'monthly', priority: '0.55' },
  ];

  for (const lower of JLPT_LEVEL_LOWER_LIST) {
    sitemapEntries.push({
      loc: `${SITE_ORIGIN}/jlpt/${lower}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.92',
    });
  }

  for (const rad of RADICALS_WITH_SLUG) {
    sitemapEntries.push({
      loc: `${SITE_ORIGIN}${getRadicalCanonicalPath(rad)}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.75',
    });
  }

  for (const entry of catalog) {
    sitemapEntries.push({
      loc: getKanjiCanonicalUrl(entry.c),
      lastmod: today,
      changefreq: 'monthly',
      priority: entry.lv === 'N5' || entry.lv === 'N4' ? '0.85' : '0.8',
    });
  }

  const sitemapXml = buildSitemapXml(sitemapEntries);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(
    `[SEO Prerender] Hoàn tất: ${generatedCount} trang HTML tĩnh & ${sitemapEntries.length} URL trong sitemap.xml`
  );
}

main().catch((err) => {
  console.error('[SEO Prerender] Lỗi:', err);
  process.exit(1);
});
