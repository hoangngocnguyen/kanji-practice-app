import fs from 'node:fs';
import path from 'node:path';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../src/data/kanjiDictionary';
import {
  CONFUSABLE_TWIN_GROUPS,
  CONFUSION_PRESETS,
  PHONETIC_STEM_FAMILIES,
} from '../src/data/keiseiFamiliesData';
import {
  HOMOPHONE_CLUSTERS,
  ONSET_RULE_GROUPS,
  RHYME_RULE_GROUPS,
} from '../src/data/pronunciationRulesData';
import { JLPT_LEVEL_SPECS } from '../src/data/jlptExamTemplates';
import { BUILTIN_SAMPLE_N3_EXAM } from '../src/data/jlptSampleExamN3';
import {
  getJlptCanonicalPath,
  getKanjiCanonicalPath,
  getKanjiCanonicalUrl,
  getRadicalCanonicalPath,
  JLPT_LEVEL_LOWER_LIST,
  JlptLevelUpper,
  PUBLIC_ROBOTS,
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

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
}

const HAN_CHAR_REGEX = /\p{Script=Han}/u;
const PRIVATE_ROBOTS = 'noindex, nofollow';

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

function upsertMetaTag(
  html: string,
  pattern: RegExp,
  replacementTag: string
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacementTag);
  }
  return html.replace('</head>', `    ${replacementTag}\n  </head>`);
}

function replaceOrInjectHead(
  templateHtml: string,
  seo: ComputedSeoPayload,
  bodyHtml: string,
  options?: { omitCanonical?: boolean }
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

  // Replace or inject meta description
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`
  );

  // Replace or inject meta robots
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']robots["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`
  );

  // Strip any existing canonical first, then inject clean canonical if enabled
  html = html.replace(/<link\s+rel=["']canonical["'][^>]*\/?>\s*/gi, '');
  if (!options?.omitCanonical && seo.canonicalUrl) {
    html = html.replace(
      '</head>',
      `    <link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />\n  </head>`
    );
  }

  // OpenGraph tags
  html = upsertMetaTag(
    html,
    /<meta\s+property=["']og:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+property=["']og:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+property=["']og:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+property=["']og:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImageUrl)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+property=["']og:image:alt["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.h1)}" />`
  );

  // Twitter tags
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']twitter:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']twitter:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']twitter:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
  );
  html = upsertMetaTag(
    html,
    /<meta\s+name=["']twitter:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImageUrl)}" />`
  );

  if (seo.jsonLdSchemas.length > 0) {
    const jsonLdTags = seo.jsonLdSchemas
      .map(
        (schema) =>
          `    <script type="application/ld+json">${escapeJsonLd(schema)}</script>`
      )
      .join('\n');
    html = html.replace('</head>', `${jsonLdTags}\n  </head>`);
  }

  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);

  return html;
}

function renderSeoFooterHub(): string {
  return `<footer style="margin-top:36px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:13px;color:#475569;">
    <div style="font-weight:700;color:#0f172a;margin-bottom:10px;">Khám phá hệ sinh thái Luyện Kanji Pro</div>
    <nav aria-label="Điều hướng học tập" style="display:flex;flex-wrap:wrap;gap:8px 14px;">
      <a href="/" style="color:#0f766e;text-decoration:none;font-weight:600;">Trang chủ</a>
      <a href="/kanji" style="color:#0f766e;text-decoration:none;font-weight:600;">Luyện viết Kanji</a>
      <a href="/luyen-thi" style="color:#0f766e;text-decoration:none;font-weight:600;">Luyện thi thử JLPT</a>
      <a href="/levels" style="color:#0f766e;text-decoration:none;font-weight:600;">2.136 Jōyō Kanji</a>
      <a href="/jlpt/n5" style="color:#0f766e;text-decoration:none;font-weight:600;">Kanji N5</a>
      <a href="/jlpt/n4" style="color:#0f766e;text-decoration:none;font-weight:600;">Kanji N4</a>
      <a href="/jlpt/n3" style="color:#0f766e;text-decoration:none;font-weight:600;">Kanji N3</a>
      <a href="/jlpt/n2" style="color:#0f766e;text-decoration:none;font-weight:600;">Kanji N2</a>
      <a href="/jlpt/n1" style="color:#0f766e;text-decoration:none;font-weight:600;">Kanji N1</a>
      <a href="/bo-thu" style="color:#0f766e;text-decoration:none;font-weight:600;">214 Bộ thủ Khang Hy</a>
      <a href="/compare" style="color:#0f766e;text-decoration:none;font-weight:600;">So sánh Kanji</a>
      <a href="/pronunciation" style="color:#0f766e;text-decoration:none;font-weight:600;">Quy luật Âm Hán-Việt &amp; On</a>
      <a href="/decks" style="color:#0f766e;text-decoration:none;font-weight:600;">Flashcard SRS</a>
      <a href="/search" style="color:#0f766e;text-decoration:none;font-weight:600;">Tra cứu vẽ tay</a>
      <a href="/guide" style="color:#0f766e;text-decoration:none;font-weight:600;">Hướng dẫn học</a>
    </nav>
  </footer>`;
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

function buildKanjiEnrichmentIndexes() {
  const phoneticByKanji = new Map<
    string,
    {
      family: (typeof PHONETIC_STEM_FAMILIES)[number];
      member: (typeof PHONETIC_STEM_FAMILIES)[number]['members'][number];
    }
  >();
  for (const family of PHONETIC_STEM_FAMILIES) {
    for (const member of family.members) {
      if (!phoneticByKanji.has(member.kanji)) {
        phoneticByKanji.set(member.kanji, { family, member });
      }
    }
  }

  const confusableByKanji = new Map<
    string,
    Array<{
      title: string;
      tip: string;
      chars: Array<{ kanji: string; hv?: string; meaning?: string }>;
    }>
  >();

  const appendConfusable = (
    char: string,
    group: {
      title: string;
      tip: string;
      chars: Array<{ kanji: string; hv?: string; meaning?: string }>;
    }
  ) => {
    const existing = confusableByKanji.get(char) || [];
    if (!existing.some((g) => g.title === group.title)) {
      existing.push(group);
      confusableByKanji.set(char, existing);
    }
  };

  for (const grp of CONFUSABLE_TWIN_GROUPS) {
    const mapped = {
      title: grp.title,
      tip: grp.tip,
      chars: grp.items.map((it) => ({
        kanji: it.kanji,
        hv: it.hanViet,
        meaning: it.meaning,
      })),
    };
    for (const it of grp.items) {
      appendConfusable(it.kanji, mapped);
    }
  }

  for (const preset of CONFUSION_PRESETS) {
    const mapped = {
      title: `${preset.label} (${preset.name})`,
      tip: preset.desc,
      chars: preset.chars.map((k) => ({ kanji: k })),
    };
    for (const k of preset.chars) {
      appendConfusable(k, mapped);
    }
  }

  const pronNoteByKanji = new Map<string, string[]>();
  const addPronNote = (kanji: string, note: string) => {
    const list = pronNoteByKanji.get(kanji) || [];
    if (!list.includes(note)) {
      list.push(note);
      pronNoteByKanji.set(kanji, list);
    }
  };

  for (const grp of ONSET_RULE_GROUPS) {
    for (const s of grp.samples) {
      addPronNote(
        s.kanji,
        `Âm đầu Hán-Việt ${grp.hvLabel} → Nhật đọc ${grp.jpLabel} (${s.hv} ${s.kanji} → ${s.kana})`
      );
    }
  }

  for (const cl of HOMOPHONE_CLUSTERS) {
    for (const it of cl.items) {
      addPronNote(
        it.kanji,
        `Thuộc ${cl.title}: ${cl.tip}`
      );
    }
  }

  return { phoneticByKanji, confusableByKanji, pronNoteByKanji };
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
  phoneticMatch?: {
    family: (typeof PHONETIC_STEM_FAMILIES)[number];
    member: (typeof PHONETIC_STEM_FAMILIES)[number]['members'][number];
  };
  confusableGroups: Array<{
    title: string;
    tip: string;
    chars: Array<{ kanji: string; hv?: string; meaning?: string }>;
  }>;
  pronNotes: string[];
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
    phoneticMatch,
    confusableGroups,
    pronNotes,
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

  const phoneticHtml = phoneticMatch
    ? `<section style="margin-top:24px;padding:16px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:14px;">
        <h2 style="margin-top:0;">Họ Thanh Phù ${escapeHtml(phoneticMatch.family.stem)} (${escapeHtml(
        phoneticMatch.family.stemHanViet
      )}) &amp; Quy Luật Âm On</h2>
        <p>${escapeHtml(phoneticMatch.member.explanation)}</p>
        <p><strong>Quy luật nhóm:</strong> ${escapeHtml(
          phoneticMatch.family.phoneticRuleSummary
        )} (${escapeHtml(phoneticMatch.family.coreOnyomi.join(' / '))}). ${escapeHtml(
        phoneticMatch.family.confusableNote
      )}</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          ${phoneticMatch.family.members
            .map(
              (m) =>
                `<a href="${escapeHtml(getKanjiCanonicalPath(m.kanji))}" style="display:inline-block;padding:6px 10px;border:1px solid #5eead4;border-radius:8px;background:#ffffff;text-decoration:none;color:#0f172a;"><strong>${escapeHtml(
                  m.kanji
                )}</strong> ${escapeHtml(m.hanViet)} (${escapeHtml(m.on.join('/'))})</a>`
            )
            .join('')}
          <a href="/pronunciation" style="display:inline-block;padding:6px 10px;border:1px solid #0f766e;border-radius:8px;color:#0f766e;text-decoration:none;font-weight:700;">Xem bảng quy luật Âm On &rarr;</a>
        </div>
      </section>`
    : pronNotes.length > 0
      ? `<section style="margin-top:24px;padding:14px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:14px;">
          <h2 style="margin-top:0;">Quy luật chuyển âm Hán-Việt &rarr; Onyomi</h2>
          <ul>
            ${pronNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>
          <p><a href="/pronunciation" style="color:#0f766e;font-weight:700;text-decoration:none;">Mở công cụ tra cứu quy luật âm Hán-Việt &rarr;</a></p>
        </section>`
      : '';

  const confusableHtml =
    confusableGroups.length > 0
      ? `<section style="margin-top:24px;padding:16px;background:#fff7ed;border:1px solid #fed7aa;border-radius:14px;">
          <h2 style="margin-top:0;">Chữ Kanji dễ nhầm lẫn với ${escapeHtml(entry.c)}</h2>
          ${confusableGroups
            .map((grp) => {
              const charList = grp.chars.map((c) => c.kanji).join('');
              return `<div style="margin-bottom:12px;">
                <p style="margin:4px 0;"><strong>${escapeHtml(grp.title)}:</strong> ${escapeHtml(grp.tip)}</p>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                  ${grp.chars
                    .map(
                      (item) =>
                        `<a href="${escapeHtml(getKanjiCanonicalPath(item.kanji))}" style="display:inline-block;padding:5px 10px;border:1px solid #fdba74;border-radius:8px;background:#ffffff;text-decoration:none;color:#0f172a;"><strong>${escapeHtml(
                          item.kanji
                        )}</strong>${item.hv ? ` ${escapeHtml(item.hv)}` : ''}${
                          item.meaning ? ` (${escapeHtml(item.meaning)})` : ''
                        }</a>`
                    )
                    .join('')}
                  <a href="/compare?kanji=${encodeURIComponent(
                    charList
                  )}" style="display:inline-block;padding:5px 10px;border:1px solid #ea580c;border-radius:8px;color:#c2410c;text-decoration:none;font-weight:700;">So sánh trực quan &rarr;</a>
                </div>
              </div>`;
            })
            .join('')}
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
      ${phoneticHtml}
      ${confusableHtml}
      <section style="margin-top:24px;margin-bottom:24px;">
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
          <dd style="margin:4px 0 8px;">Chữ ${escapeHtml(entry.c)} gồm ${entry.st} nét chuẩn thứ tự KanjiVG, thuộc danh mục <a href="${escapeHtml(jlptPath)}">JLPT ${escapeHtml(entry.lv)}</a>.</dd>
          <dt style="font-weight:700;margin-top:10px;">Bộ thủ và âm On, âm Kun của chữ ${escapeHtml(entry.c)} là gì?</dt>
          <dd style="margin:4px 0 8px;">Bộ thủ: ${escapeHtml(radicalsSummary)}. Âm Onyomi: ${escapeHtml(onText)}; Âm Kunyomi: ${escapeHtml(kunText)}.</dd>
          ${
            phoneticMatch
              ? `<dt style="font-weight:700;margin-top:10px;">Chữ ${escapeHtml(entry.c)} thuộc họ thanh phù nào?</dt>
                 <dd style="margin:4px 0 8px;">Chữ ${escapeHtml(entry.c)} thuộc họ thanh phù ${escapeHtml(phoneticMatch.family.stem)} (${escapeHtml(phoneticMatch.family.stemHanViet)}), đọc Onyomi chính ${escapeHtml(phoneticMatch.family.coreOnyomi.join(', '))}.</dd>`
              : ''
          }
        </dl>
      </section>
      <section style="margin-top:24px;">
        <h2>Chữ Kanji JLPT ${escapeHtml(entry.lv)} liên quan</h2>
        <div>${relatedLinksHtml}</div>
      </section>
      <section style="margin-top:24px;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
        <strong>Luyện tập thêm:</strong>
        <a href="/luyen-thi" style="margin-left:8px;color:#0f766e;font-weight:700;">Luyện thi thử JLPT ${escapeHtml(entry.lv)}</a> ·
        <a href="/kanji" style="color:#0f766e;font-weight:700;">Luyện viết sửa lỗi nét</a> ·
        <a href="/compare?kanji=${encodeURIComponent(entry.c)}" style="color:#0f766e;font-weight:700;">So sánh chữ ${escapeHtml(entry.c)}</a>
      </section>
    </article>
    ${renderSeoFooterHub()}
  </main>`;
}

function renderJlptBodyHtml(
  level: JlptLevelUpper,
  entries: JoyoEntry[],
  seo: ComputedSeoPayload
): string {
  const info = JLPT_SEO_DESCRIPTIONS[level];
  const examSpec = JLPT_LEVEL_SPECS[level];

  const buckets: Array<{ id: string; label: string; items: JoyoEntry[] }> = [
    { id: 'net-1-5', label: 'Nhóm 1 – 5 nét', items: entries.filter((e) => e.st <= 5) },
    { id: 'net-6-9', label: 'Nhóm 6 – 9 nét', items: entries.filter((e) => e.st >= 6 && e.st <= 9) },
    { id: 'net-10-13', label: 'Nhóm 10 – 13 nét', items: entries.filter((e) => e.st >= 10 && e.st <= 13) },
    { id: 'net-14-plus', label: 'Nhóm từ 14 nét trở lên', items: entries.filter((e) => e.st >= 14) },
  ].filter((b) => b.items.length > 0);

  return `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
    <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
      <a href="/">Trang chủ</a> &rsaquo; <a href="/levels">2.136 Jōyō Kanji</a> &rsaquo; <span>${escapeHtml(info.label)}</span>
    </nav>
    <h1 style="font-size:28px;font-weight:800;margin:0 0 8px;">${escapeHtml(seo.h1)}</h1>
    <p style="color:#475569;margin-bottom:16px;">${escapeHtml(info.summary)} Đề thi chính thức ${escapeHtml(info.label)} kéo dài ${examSpec.totalMinutes} phút (${examSpec.sessions.length} ca thi), điểm đỗ ${examSpec.totalPassScore}/${examSpec.totalMaxScore} điểm.</p>
    <nav style="margin-bottom:16px;display:flex;flex-wrap:wrap;gap:8px;">
      ${JLPT_LEVEL_LOWER_LIST.map(
        (l) =>
          `<a href="/jlpt/${l}" style="display:inline-block;padding:6px 12px;border:1px solid ${l.toUpperCase() === level ? '#0f766e' : '#cbd5e1'};border-radius:10px;text-decoration:none;color:${l.toUpperCase() === level ? '#0f766e' : '#0f172a'};font-weight:${l.toUpperCase() === level ? '700' : '500'};">JLPT ${l.toUpperCase()}</a>`
      ).join('')}
      <a href="/luyen-thi" style="display:inline-block;padding:6px 12px;border:1px solid #0f766e;border-radius:10px;text-decoration:none;color:#0f766e;font-weight:700;">Thi thử ${escapeHtml(info.label)}</a>
      <a href="/bo-thu" style="display:inline-block;padding:6px 12px;border:1px solid #cbd5e1;border-radius:10px;text-decoration:none;color:#0f172a;">214 Bộ thủ</a>
    </nav>
    <div style="margin-bottom:20px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:13px;">
      <strong>Nhảy nhanh theo số nét:</strong>
      ${buckets
        .map(
          (b) =>
            `<a href="#${b.id}" style="margin-left:10px;color:#0f766e;font-weight:600;text-decoration:none;">${escapeHtml(b.label)} (${b.items.length})</a>`
        )
        .join('')}
    </div>
    ${buckets
      .map(
        (b) => `<section id="${b.id}" style="margin-bottom:28px;">
          <h2 style="font-size:20px;font-weight:800;margin:0 0 12px;">${escapeHtml(info.label)} — ${escapeHtml(b.label)} (${b.items.length} chữ)</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:10px;">
            ${b.items
              .map(
                (e) =>
                  `<a href="${escapeHtml(getKanjiCanonicalPath(e.c))}" style="display:block;padding:10px;border:1px solid #e2e8f0;border-radius:12px;text-decoration:none;color:#0f172a;background:#ffffff;">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;">
                      <span style="font-size:28px;font-weight:900;">${escapeHtml(e.c)}</span>
                      <span style="font-size:11px;color:#64748b;">${e.st} nét</span>
                    </div>
                    <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(e.hv)}</div>
                    <div style="font-size:11px;color:#475569;">${escapeHtml(e.vi.slice(0, 2).join(', '))}</div>
                  </a>`
              )
              .join('')}
          </div>
        </section>`
      )
      .join('')}
    ${renderSeoFooterHub()}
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
    ${renderSeoFooterHub()}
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
    ${renderSeoFooterHub()}
  </main>`;
}

interface StaticCoreRouteDef {
  outFile: string;
  path: string;
  canonicalPath?: string;
  robots: string;
  title: string;
  description: string;
  h1: string;
  ogImage?: string;
  jsonLdSchemas?: Record<string, unknown>[];
  renderBody: (ctx: {
    catalog: JoyoEntry[];
    levelGroups: Record<JlptLevelUpper, JoyoEntry[]>;
  }) => string;
}

function buildStaticCoreRoutes(): StaticCoreRouteDef[] {
  return [
    {
      outFile: 'index.html',
      path: '/',
      canonicalPath: '/',
      robots: PUBLIC_ROBOTS,
      title: 'Luyện Kanji Pro – Luyện Viết Kanji & Sửa Lỗi Từng Nét',
      description:
        'Luyện viết Kanji chấm điểm, sửa lỗi từng nét; học 2.136 Jōyō Kanji N5–N1, 214 bộ thủ, Flashcard SRS, Luyện thi thử JLPT và Streak cùng bạn bè.',
      h1: 'Luyện Kanji Pro – Luyện viết Kanji chấm điểm nét & Luyện thi thử JLPT',
      jsonLdSchemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Luyện Kanji Pro',
          alternateName: ['Luyện Kanji', 'Luyen Kanji Pro'],
          url: `${SITE_ORIGIN}/`,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${SITE_ORIGIN}/search?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Luyện Kanji Pro',
          url: `${SITE_ORIGIN}/`,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'All',
          inLanguage: 'vi',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' },
        },
      ],
      renderBody: ({ levelGroups }) => `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:32px;font-weight:800;margin:0 0 10px;">Luyện Kanji Pro – Luyện Viết Kanji &amp; Sửa Lỗi Từng Nét</h1>
        <p style="font-size:16px;color:#475569;margin-bottom:22px;">Nền tảng học tiếng Nhật miễn phí tích hợp chấm điểm nét vẽ Kanji theo chuẩn KanjiVG, học 2.136 chữ Jōyō Kanji N5–N1, 214 bộ thủ Khang Hy, Flashcard SRS đồng bộ Anki và kho đề Luyện thi thử JLPT 3 ca thi offline.</p>
        <section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-bottom:28px;">
          <a href="/kanji" style="display:block;padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;text-decoration:none;color:#0f172a;">
            <h2 style="margin:0 0 6px;font-size:18px;color:#0f766e;">Luyện viết Kanji chấm điểm</h2>
            <p style="margin:0;font-size:14px;color:#475569;">3 chế độ Bóng mờ, Viết mù và Tự do phát hiện sai thứ tự, ngược chiều nét ngay trên màn hình.</p>
          </a>
          <a href="/luyen-thi" style="display:block;padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;text-decoration:none;color:#0f172a;">
            <h2 style="margin:0 0 6px;font-size:18px;color:#0f766e;">Luyện thi thử JLPT N5–N1</h2>
            <p style="margin:0;font-size:14px;color:#475569;">Phòng thi chuẩn quy chế ca thi, Nghe hiểu 4–5 Mondai, chấm điểm liệt và giải thích đáp án.</p>
          </a>
          <a href="/bo-thu" style="display:block;padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;text-decoration:none;color:#0f172a;">
            <h2 style="margin:0 0 6px;font-size:18px;color:#0f766e;">214 Bộ thủ Khang Hy</h2>
            <p style="margin:0;font-size:14px;color:#475569;">Xưởng lắp ghép bộ thủ, cây họ thanh phù và tra cứu biến thể bộ thủ từ 1 đến 17 nét.</p>
          </a>
          <a href="/decks" style="display:block;padding:16px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;text-decoration:none;color:#0f172a;">
            <h2 style="margin:0 0 6px;font-size:18px;color:#0f766e;">Flashcard SRS &amp; Anki</h2>
            <p style="margin:0;font-size:14px;color:#475569;">Lặp lại ngắt quãng 4 chế độ ôn tập, nhập xuất thẻ Anki (.apkg) và Heatmap 365 ngày.</p>
          </a>
        </section>
        <section style="margin-bottom:24px;">
          <h2 style="font-size:22px;font-weight:800;margin:0 0 12px;">Lộ trình 2.136 Jōyō Kanji theo cấp độ JLPT</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
            ${JLPT_LEVEL_LOWER_LIST.map((l) => {
              const upper = l.toUpperCase() as JlptLevelUpper;
              const cnt = levelGroups[upper]?.length || JLPT_SEO_DESCRIPTIONS[upper].count;
              return `<a href="/jlpt/${l}" style="display:block;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;text-decoration:none;color:#0f172a;">
                <strong style="color:#0f766e;font-size:16px;">JLPT ${upper}</strong>
                <div style="font-size:13px;color:#475569;margin-top:4px;">${cnt} chữ Kanji chuẩn</div>
              </a>`;
            }).join('')}
          </div>
        </section>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'luyen-thi.html',
      path: '/luyen-thi',
      canonicalPath: '/luyen-thi',
      robots: PUBLIC_ROBOTS,
      title: 'Luyện Thi Thử JLPT N5–N1 Chuẩn Cấu Trúc & Offline | Luyện Kanji Pro',
      description:
        'Kho đề thi thử JLPT từ N5 đến N1 chuẩn quy chế ca thi, chấm điểm liệt và đầy đủ Nghe hiểu 4–5 Mondai. Hỗ trợ tải đề về máy thi offline và xem giải thích chi tiết.',
      h1: 'Luyện thi thử JLPT N5–N1 chuẩn quy chế & hỗ trợ thi offline',
      jsonLdSchemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: 'Luyện Thi Thử JLPT N5–N1 Chuẩn Cấu Trúc',
          description:
            'Kho đề thi thử JLPT N5, N4, N3, N2, N1 chuẩn quy chế 2–3 ca thi, chấm điểm liệt 19/60 và Nghe hiểu 4–5 Mondai hỗ trợ thi offline.',
          provider: {
            '@type': 'Organization',
            name: 'Luyện Kanji Pro',
            sameAs: SITE_ORIGIN,
          },
          inLanguage: 'vi',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Phòng thi thử JLPT tại Luyện Kanji Pro chia ca và tính điểm liệt thế nào?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'N5, N4, N3 chia 3 ca thi riêng biệt; N2 và N1 chia 2 ca thi chuẩn quy chế jlpt.jp. Hệ thống tự động áp dụng ngưỡng điểm đỗ 80–100/180 và điểm liệt từng đầu điểm 19/60 (hoặc 38/120 ở N5–N4).',
              },
            },
            {
              '@type': 'Question',
              name: 'Có thể tải đề thi thử JLPT về làm bài khi mất mạng không?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Có. Bạn có thể bấm Lưu offline từng bộ đề (bao gồm cả file âm thanh Nghe hiểu) ngay trong thư viện đề để thi thử mọi lúc không cần kết nối mạng.',
              },
            },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: SITE_ORIGIN },
            { '@type': 'ListItem', position: 2, name: 'Luyện thi thử JLPT', item: `${SITE_ORIGIN}/luyen-thi` },
          ],
        },
      ],
      renderBody: () => {
        const levels: JlptLevelUpper[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
        return `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
          <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
            <a href="/">Trang chủ</a> &rsaquo; <span>Luyện thi thử JLPT N5–N1</span>
          </nav>
          <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Luyện Thi Thử JLPT N5–N1 Chuẩn Cấu Trúc &amp; Offline</h1>
          <p style="color:#475569;margin-bottom:20px;">Mô phỏng phòng thi thật chuẩn quy chế JLPT chính thức: chia ca thi độc lập, đếm ngược thời gian từng ca, bảng nháp trực tiếp, nghe hiểu 4–5 Mondai và chấm điểm liệt chi tiết từng phần.</p>
          <section style="margin-bottom:24px;padding:16px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:14px;">
            <h2 style="margin:0 0 6px;font-size:20px;">Đề thi mẫu tích hợp sẵn: ${escapeHtml(BUILTIN_SAMPLE_N3_EXAM.title)}</h2>
            <p style="margin:0 0 8px;">${escapeHtml(BUILTIN_SAMPLE_N3_EXAM.subtitle || 'Đề thi thử JLPT N3 đầy đủ 3 ca Từ vựng, Ngữ pháp – Đọc hiểu và Nghe hiểu 5 Mondai kèm giải thích từng câu.')}</p>
            <p style="margin:0;font-size:14px;color:#0f766e;font-weight:700;">Thời gian: ${BUILTIN_SAMPLE_N3_EXAM.totalMinutes} phút · Điểm đạt: ${BUILTIN_SAMPLE_N3_EXAM.passScore}/180 · Hỗ trợ lưu offline toàn bộ âm thanh</p>
          </section>
          <section style="margin-bottom:24px;">
            <h2 style="font-size:22px;font-weight:800;margin:0 0 12px;">Cấu trúc ca thi và thang điểm liệt JLPT N5 – N1</h2>
            <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px;">
              <thead>
                <tr style="background:#f8fafc;text-align:left;">
                  <th style="padding:10px;border-bottom:1px solid #e2e8f0;">Cấp độ</th>
                  <th style="padding:10px;border-bottom:1px solid #e2e8f0;">Số ca thi &amp; Thời lượng</th>
                  <th style="padding:10px;border-bottom:1px solid #e2e8f0;">Điểm đỗ / Tối đa</th>
                  <th style="padding:10px;border-bottom:1px solid #e2e8f0;">Nghe hiểu</th>
                  <th style="padding:10px;border-bottom:1px solid #e2e8f0;">Ôn Kanji</th>
                </tr>
              </thead>
              <tbody>
                ${levels
                  .map((lv) => {
                    const spec = JLPT_LEVEL_SPECS[lv];
                    const cutoffs = spec.scoringSections
                      .map((s) => `${s.titleVi}: ≥${s.cutoffScore}/${s.maxScore}`)
                      .join('; ');
                    return `<tr>
                      <td style="padding:10px;border-bottom:1px solid #f1f5f9;font-weight:800;color:#0f766e;">JLPT ${lv}</td>
                      <td style="padding:10px;border-bottom:1px solid #f1f5f9;">${spec.sessions.length} ca (${spec.totalMinutes} phút)</td>
                      <td style="padding:10px;border-bottom:1px solid #f1f5f9;">${spec.totalPassScore}/${spec.totalMaxScore} (${escapeHtml(cutoffs)})</td>
                      <td style="padding:10px;border-bottom:1px solid #f1f5f9;">${spec.listeningMondaiCount} Mondai</td>
                      <td style="padding:10px;border-bottom:1px solid #f1f5f9;"><a href="/jlpt/${lv.toLowerCase()}" style="color:#0f766e;font-weight:700;">Danh sách Kanji ${lv}</a></td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </section>
          ${renderSeoFooterHub()}
        </main>`;
      },
    },
    {
      outFile: 'kanji.html',
      path: '/kanji',
      canonicalPath: '/kanji',
      robots: PUBLIC_ROBOTS,
      title: 'Luyện Viết Kanji & Sửa Lỗi Từng Nét | Luyện Kanji Pro',
      description:
        'Tập viết chữ Kanji chuẩn thứ tự nét với hướng dẫn bóng mờ, chế độ viết mù, chấm điểm hình học 2 chiều phát hiện sửa lỗi từng nét và in phiếu tập viết.',
      h1: 'Luyện viết Kanji chuẩn thứ tự nét & Sửa lỗi từng nét',
      renderBody: ({ catalog }) => `<main id="seo-prerender-content" style="max-width:1024px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
          <a href="/">Trang chủ</a> &rsaquo; <span>Luyện viết Kanji</span>
        </nav>
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Luyện Viết Kanji &amp; Sửa Lỗi Từng Nét</h1>
        <p style="color:#475569;margin-bottom:20px;">Hệ thống chấm điểm nét vẽ hình học 2 chiều dựa trên chuẩn KanjiVG, phát hiện chính xác nét viết ngược chiều, sai thứ tự hoặc lệch tỷ lệ khung chữ qua 3 chế độ: Bóng mờ, Viết mù và Tự do.</p>
        <section>
          <h2>Một số chữ Kanji N5–N4 phổ biến để bắt đầu luyện viết</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;">
            ${catalog
              .slice(0, 24)
              .map(
                (e) =>
                  `<a href="${escapeHtml(getKanjiCanonicalPath(e.c))}" style="display:block;padding:10px;border:1px solid #e2e8f0;border-radius:12px;text-decoration:none;color:#0f172a;background:#fff;">
                    <div style="font-size:26px;font-weight:900;">${escapeHtml(e.c)}</div>
                    <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(e.hv)}</div>
                    <div style="font-size:11px;color:#475569;">${escapeHtml(e.vi.slice(0, 2).join(', '))}</div>
                  </a>`
              )
              .join('')}
          </div>
        </section>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'levels.html',
      path: '/levels',
      canonicalPath: '/levels',
      robots: PUBLIC_ROBOTS,
      title: 'Tập Viết & Học 2.136 Kanji JLPT N5–N1 | Luyện Kanji Pro',
      description:
        'Luyện viết và tra cứu 2.136 Jōyō Kanji chuẩn hóa nghĩa Nhật - Việt theo KANJIDIC2 từ N5 đến N1, kèm âm Hán-Việt, câu ví dụ, Quiz 4 dạng và ghép bộ thủ.',
      h1: 'Trọn bộ 2.136 chữ Jōyō Kanji theo cấp độ JLPT N5 – N1',
      renderBody: ({ catalog, levelGroups }) => `<main id="seo-prerender-content" style="max-width:1100px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
          <a href="/">Trang chủ</a> &rsaquo; <span>2.136 Jōyō Kanji</span>
        </nav>
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Tập Viết &amp; Học ${catalog.length || 2136} Jōyō Kanji JLPT N5–N1</h1>
        <p style="color:#475569;margin-bottom:20px;">Tổng hợp toàn bộ bảng chữ Hán thông dụng (Jōyō Kanji) phân chia từ N5 đến N1, đầy đủ âm Hán-Việt, nghĩa tiếng Việt theo KANJIDIC2, âm On/Kun và chế độ trắc nghiệm 4 dạng.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
          ${JLPT_LEVEL_LOWER_LIST.map((l) => {
            const upper = l.toUpperCase() as JlptLevelUpper;
            const info = JLPT_SEO_DESCRIPTIONS[upper];
            const cnt = levelGroups[upper]?.length || info.count;
            return `<a href="/jlpt/${l}" style="display:block;padding:16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:14px;text-decoration:none;color:#0f172a;">
              <div style="font-size:20px;font-weight:800;color:#0f766e;">${escapeHtml(info.label)} (${cnt} chữ)</div>
              <p style="font-size:13px;color:#475569;margin:8px 0 0;">${escapeHtml(info.summary)}</p>
            </a>`;
          }).join('')}
        </div>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'compare.html',
      path: '/compare',
      canonicalPath: '/compare',
      robots: PUBLIC_ROBOTS,
      title: 'So Sánh Các Chữ Kanji Dễ Nhầm Lẫn | Luyện Kanji Pro',
      description:
        'Đối chiếu trực quan các chữ Kanji có mặt chữ gần giống nhau về nét vẽ, bộ thủ, âm Hán-Việt và nghĩa để tránh nhầm lẫn khi làm bài.',
      h1: 'So sánh & Phân biệt các cặp chữ Kanji dễ nhầm lẫn',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:1050px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
          <a href="/">Trang chủ</a> &rsaquo; <span>So sánh Kanji</span>
        </nav>
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">So Sánh Các Chữ Kanji Dễ Nhầm Lẫn</h1>
        <p style="color:#475569;margin-bottom:20px;">Đối chiếu mặt chữ, bộ thủ cấu thành, thứ tự nét và cách đọc Onyomi của những cụm chữ Hán dễ gây nhầm lẫn nhất trong kỳ thi JLPT.</p>
        <section style="margin-bottom:24px;">
          <h2>Các cụm Kanji kinh điển thường gặp</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;">
            ${CONFUSION_PRESETS.map(
              (p) => `<div style="padding:14px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;">
                <h3 style="margin:0 0 4px;font-size:17px;color:#0f766e;">${escapeHtml(p.name)}</h3>
                <div style="font-size:13px;font-weight:700;">${escapeHtml(p.label)}</div>
                <p style="font-size:13px;color:#475569;margin:6px 0 10px;">${escapeHtml(p.desc)}</p>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${p.chars
                    .map(
                      (c) =>
                        `<a href="${escapeHtml(getKanjiCanonicalPath(c))}" style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:8px;text-decoration:none;color:#0f172a;font-weight:700;">${escapeHtml(c)}</a>`
                    )
                    .join('')}
                  <a href="/compare?kanji=${encodeURIComponent(p.chars.join(''))}" style="padding:4px 8px;color:#0f766e;font-weight:700;text-decoration:none;">So sánh &rarr;</a>
                </div>
              </div>`
            ).join('')}
          </div>
        </section>
        <section>
          <h2>Phân biệt theo nhóm Thanh Phù &amp; Bộ Thủ</h2>
          ${CONFUSABLE_TWIN_GROUPS.map(
            (grp) => `<div style="margin-bottom:14px;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
              <h3 style="margin:0 0 6px;">${escapeHtml(grp.title)} (${escapeHtml(grp.sharedOnyomi)})</h3>
              <p style="margin:0 0 8px;font-size:14px;color:#475569;">${escapeHtml(grp.tip)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${grp.items
                  .map(
                    (it) =>
                      `<a href="${escapeHtml(getKanjiCanonicalPath(it.kanji))}" style="padding:5px 10px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;text-decoration:none;color:#0f172a;"><strong>${escapeHtml(
                        it.kanji
                      )}</strong> ${escapeHtml(it.hanViet)} — ${escapeHtml(it.meaning)}</a>`
                  )
                  .join('')}
              </div>
            </div>`
          ).join('')}
        </section>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'pronunciation.html',
      path: '/pronunciation',
      canonicalPath: '/pronunciation',
      robots: PUBLIC_ROBOTS,
      title: 'Quy Luật Phát Âm Hán-Việt & Onyomi, Quiz Kanji | Luyện Kanji Pro',
      description:
        'Tra cứu quy luật chuyển âm Hán-Việt sang Onyomi, phân biệt cách đọc ON/KUN và luyện Mini-Quiz phản xạ.',
      h1: 'Quy luật chuyển âm Hán-Việt sang Onyomi & Luyện phát âm Kanji',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:1050px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:13px;color:#475569;margin-bottom:14px;">
          <a href="/">Trang chủ</a> &rsaquo; <span>Phát âm &amp; Quy luật Hán-Việt</span>
        </nav>
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Quy Luật Chuyển Âm Hán-Việt Sang Onyomi</h1>
        <p style="color:#475569;margin-bottom:20px;">Ghi nhớ nhanh hàng trăm chữ Kanji thông qua quy luật chuyển đổi âm đầu và âm cuối từ tiếng Hán-Việt sang âm Onyomi tiếng Nhật.</p>
        <section style="margin-bottom:24px;">
          <h2>1. Quy luật chuyển đổi Âm Đầu (Onset)</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;">
            ${ONSET_RULE_GROUPS.map(
              (g) => `<div style="padding:14px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;">
                <h3 style="margin:0 0 6px;color:#0f766e;">${escapeHtml(g.hvLabel)} &rarr; ${escapeHtml(g.jpLabel)}</h3>
                <p style="font-size:13px;color:#475569;margin:0 0 8px;">${escapeHtml(g.summary)}</p>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${g.samples
                    .map(
                      (s) =>
                        `<a href="${escapeHtml(getKanjiCanonicalPath(s.kanji))}" style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:8px;text-decoration:none;color:#0f172a;font-size:13px;"><strong>${escapeHtml(
                          s.kanji
                        )}</strong> (${escapeHtml(s.hv)} &rarr; ${escapeHtml(s.kana)})</a>`
                    )
                    .join('')}
                </div>
              </div>`
            ).join('')}
          </div>
        </section>
        <section style="margin-bottom:24px;">
          <h2>2. Quy luật chuyển đổi Vần &amp; Âm Cuối (Rhyme)</h2>
          ${RHYME_RULE_GROUPS.map(
            (rg) => `<div style="margin-bottom:12px;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
              <h3 style="margin:0 0 4px;">${escapeHtml(rg.codaTitle)} ${escapeHtml(rg.jpResult)}</h3>
              <p style="margin:0 0 8px;font-size:13px;color:#475569;">${escapeHtml(rg.shortDesc)}</p>
              <ul>
                ${rg.subRules
                  .map(
                    (sr) =>
                      `<li><strong>${escapeHtml(sr.hvRhyme)}</strong> &rarr; ${escapeHtml(sr.jpEnding)}: ${sr.samples
                        .map((s) => `${s.kanji} (${s.hv}: ${s.kana})`)
                        .join(', ')}</li>`
                  )
                  .join('')}
              </ul>
            </div>`
          ).join('')}
        </section>
        <section>
          <h2>3. Chùm chữ đồng âm Onyomi thường gặp</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
            ${HOMOPHONE_CLUSTERS.map(
              (cl) => `<div style="padding:14px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;">
                <h3 style="margin:0 0 4px;color:#0f766e;">${escapeHtml(cl.title)}</h3>
                <p style="margin:0 0 8px;font-size:13px;color:#475569;">${escapeHtml(cl.tip)}</p>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${cl.items
                    .map(
                      (it) =>
                        `<a href="${escapeHtml(getKanjiCanonicalPath(it.kanji))}" style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:8px;text-decoration:none;color:#0f172a;font-size:12px;"><strong>${escapeHtml(
                          it.kanji
                        )}</strong> ${escapeHtml(it.hv)}</a>`
                    )
                    .join('')}
                </div>
              </div>`
            ).join('')}
          </div>
        </section>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'search.html',
      path: '/search',
      canonicalPath: '/search',
      robots: PUBLIC_ROBOTS,
      title: 'Tra Cứu Kanji Ngược & Nhận Diện Vẽ Tay | Luyện Kanji Pro',
      description:
        'Tra cứu nhanh hơn 3.000 chữ Kanji theo nghĩa tiếng Việt, âm Hán-Việt, On/Kun, bộ thủ hoặc vẽ tay trực tiếp trên bảng vẽ để nhận diện và luyện viết ngay.',
      h1: 'Tra cứu Kanji ngược & Nhận diện vẽ tay thông minh',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Tra Cứu Kanji Ngược &amp; Nhận Diện Vẽ Tay</h1>
        <p style="color:#475569;">Tìm kiếm nhanh hơn 3.000 chữ Hán theo âm Hán-Việt, nghĩa tiếng Việt, âm On/Kun, số nét hoặc vẽ tay trực tiếp bằng chuột/cảm ứng.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'decks.html',
      path: '/decks',
      canonicalPath: '/decks',
      robots: PUBLIC_ROBOTS,
      title: 'Flashcard SRS 4 Chế Độ & Đồng Bộ Anki | Luyện Kanji Pro',
      description:
        'Quản lý thư mục bài học nhiều tầng, ôn Flashcard SRS với Lật thẻ, Viết mù chấm nét, Nghe, Điền câu, theo dõi Heatmap 365 ngày và đồng bộ Anki.',
      h1: 'Flashcard SRS 4 chế độ & Nhập xuất Anki (.apkg)',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Flashcard SRS 4 Chế Độ &amp; Đồng Bộ Anki</h1>
        <p style="color:#475569;">Thuật toán lặp lại ngắt quãng giúp ghi nhớ mặt chữ Kanji lâu dài qua Lật thẻ, Viết mù chấm nét, Luyện nghe và Điền câu. Hỗ trợ nhập/xuất tệp Anki (.apkg) và đồng bộ đám mây.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'vocab.html',
      path: '/vocab',
      canonicalPath: '/vocab',
      robots: PUBLIC_ROBOTS,
      title: 'Kho Từ Vựng Theo Chủ Đề, Quiz & Cloze Anki | Luyện Kanji Pro',
      description:
        'Lưu trữ từ vựng tiếng Nhật theo chủ đề kèm câu ví dụ, nhập JSON nhanh và ôn luyện 4 chế độ: Flashcard SRS, Quiz, Điền chỗ trống và Cloze kiểu Anki.',
      h1: 'Kho từ vựng tiếng Nhật theo chủ đề & Ôn Cloze',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Kho Từ Vựng Theo Chủ Đề, Quiz &amp; Cloze Anki</h1>
        <p style="color:#475569;">Quản lý bộ từ vựng tiếng Nhật cá nhân, nhập xuất JSON/CSV và ôn tập qua Flashcard SRS, Quiz trắc nghiệm, điền từ và Cloze ẩn từ khóa.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'shares.html',
      path: '/shares',
      canonicalPath: '/shares',
      robots: PUBLIC_ROBOTS,
      title: 'Thư Viện Bộ Thẻ Kanji Cộng Đồng | Luyện Kanji Pro',
      description:
        'Khám phá, lưu về học và chia sẻ bộ thẻ Kanji theo cấp độ JLPT từ cộng đồng người học tiếng Nhật kèm tính năng theo dõi tác giả.',
      h1: 'Thư viện bộ thẻ Kanji cộng đồng',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Thư Viện Bộ Thẻ Kanji Cộng Đồng</h1>
        <p style="color:#475569;">Khám phá các bộ thẻ Kanji chọn lọc từ giáo trình Minna no Nihongo, Soumatome, Mimikara Oboeru và lưu ngay về kho học tập cá nhân.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'leaderboard.html',
      path: '/leaderboard',
      canonicalPath: '/leaderboard',
      robots: PUBLIC_ROBOTS,
      title: 'Streak Bạn Bè, Băng Streak & Xếp Hạng | Luyện Kanji Pro',
      description:
        'Kết nối Streak bạn bè tối đa 6 người, dùng Băng Streak bảo vệ hoặc cứu chuỗi học cho bạn bè và theo dõi bảng xếp hạng cộng đồng mỗi ngày.',
      h1: 'Streak bạn bè, Băng Streak & Bảng xếp hạng học tập',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Streak Bạn Bè, Băng Streak &amp; Bảng Xếp Hạng</h1>
        <p style="color:#475569;">Duy trì động lực học tiếng Nhật mỗi ngày cùng tối đa 6 người bạn, sử dụng Băng Streak cứu chuỗi kịp thời và theo dõi thứ hạng toàn hệ thống.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'input.html',
      path: '/input',
      canonicalPath: '/input',
      robots: PUBLIC_ROBOTS,
      title: 'Nhập Văn Bản & Quét Ảnh OCR Kanji | Luyện Kanji Pro',
      description:
        'Nhập văn bản tiếng Nhật với bộ gõ IME thông minh hoặc quét ảnh OCR để tách chữ Kanji, xem âm Hán-Việt và bắt đầu luyện viết sửa lỗi ngay.',
      h1: 'Nhập văn bản tiếng Nhật & Quét ảnh OCR tách Kanji',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Nhập Văn Bản &amp; Quét Ảnh OCR Kanji</h1>
        <p style="color:#475569;">Dán đoạn văn tiếng Nhật, gõ Romaji chuyển đổi tự động hoặc tải ảnh sách báo để tách toàn bộ chữ Kanji và luyện viết từng nét.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'romaji.html',
      path: '/romaji',
      canonicalPath: '/romaji',
      robots: PUBLIC_ROBOTS,
      title: 'Đọc Văn Bản Tiếng Nhật Song Song Romaji | Luyện Kanji Pro',
      description:
        'Chuyển đổi và hiển thị văn bản tiếng Nhật song song với phiên âm Romaji chuẩn Hepburn giúp luyện đọc câu và nắm cách phát âm nhanh.',
      h1: 'Đọc văn bản tiếng Nhật song song phiên âm Romaji',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Đọc Văn Bản Tiếng Nhật Song Song Romaji</h1>
        <p style="color:#475569;">Hiển thị furigana và phiên âm Romaji chuẩn Hepburn ngay trên từng từ tiếng Nhật, hỗ trợ nghe phát âm chuẩn bản xứ.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'converter.html',
      path: '/converter',
      canonicalPath: '/converter',
      robots: PUBLIC_ROBOTS,
      title: 'Chuyển Đổi Romaji, Hiragana & Katakana | Luyện Kanji Pro',
      description:
        'Công cụ chuyển đổi qua lại giữa Romaji, Hiragana và Katakana tức thì, hỗ trợ hoàn tác nhiều bước và sao chép nhanh để học bảng chữ cái.',
      h1: 'Chuyển đổi nhanh Romaji, Hiragana & Katakana',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Chuyển Đổi Romaji, Hiragana &amp; Katakana</h1>
        <p style="color:#475569;">Chuyển đổi tức thì qua lại giữa 3 hệ chữ Romaji, Hiragana và Katakana giúp người mới học làm quen bảng chữ cái tiếng Nhật.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'print.html',
      path: '/print',
      canonicalPath: '/print',
      robots: PUBLIC_ROBOTS,
      title: 'In Phiếu Tập Viết Kanji Khổ A4 | Luyện Kanji Pro',
      description:
        'Tạo và in phiếu luyện viết Kanji khổ A4 tùy chỉnh số cột, ô lưới mờ và thông tin Hán-Việt để luyện viết tay trên giấy hiệu quả.',
      h1: 'Tạo và in phiếu tập viết Kanji khổ A4 miễn phí',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">In Phiếu Tập Viết Kanji Khổ A4</h1>
        <p style="color:#475569;">Tùy biến ô lưới tập viết Kanji, đường nét mờ hướng dẫn thứ tự nét, âm Hán-Việt và xuất PDF/in trực tiếp trên giấy A4.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'extension.html',
      path: '/extension',
      canonicalPath: '/extension',
      robots: PUBLIC_ROBOTS,
      title: 'Tiện Ích Chrome Luyện Kanji Nhanh | Luyện Kanji Pro',
      description:
        'Cài đặt tiện ích mở rộng Chrome Luyện Kanji để quét, tra cứu nhanh thứ tự nét và nghĩa chữ Hán ngay trên mọi trang web tiếng Nhật.',
      h1: 'Tiện ích mở rộng Chrome Luyện Kanji Pro',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Tiện Ích Chrome Luyện Kanji Nhanh</h1>
        <p style="color:#475569;">Cài đặt Chrome Extension để bôi đen văn bản tiếng Nhật trên bất kỳ website nào và mở nhanh bảng phân tích nét viết Kanji.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'guide.html',
      path: '/guide',
      canonicalPath: '/guide',
      robots: PUBLIC_ROBOTS,
      title: 'Hướng Dẫn Học & Luyện Viết Kanji | Luyện Kanji Pro',
      description:
        'Cẩm nang hướng dẫn chi tiết cách sử dụng lộ trình JLPT, Flashcard SRS, quét OCR và mẹo luyện nét viết hiệu quả.',
      h1: 'Hướng dẫn sử dụng & phương pháp học Kanji hiệu quả',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Hướng Dẫn Học &amp; Luyện Viết Kanji</h1>
        <p style="color:#475569;">Tổng hợp hướng dẫn chi tiết từ cách luyện nét chấm điểm, ghi nhớ 214 bộ thủ Khang Hy đến ôn thi JLPT N5–N1 bằng Flashcard SRS.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    // Consolidated & Private routes with explicit directives
    {
      outFile: 'radicals.html',
      path: '/radicals',
      canonicalPath: '/bo-thu',
      robots: 'noindex, follow',
      title: '214 Bộ Thủ Kanji Khang Hy & Ghép Chữ | Luyện Kanji Pro',
      description:
        'Học Kanji theo xưởng lắp ghép bộ thủ, cây họ thanh phù và bản đồ 214 bộ thủ Khang Hy.',
      h1: 'Xưởng ghép 214 Bộ thủ Khang Hy',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">Xưởng 214 Bộ Thủ Kanji Khang Hy</h1>
        <p style="color:#475569;">Xem danh mục chính thức tại <a href="/bo-thu" style="color:#0f766e;font-weight:700;">214 Bộ thủ Khang Hy (/bo-thu)</a>.</p>
        ${renderSeoFooterHub()}
      </main>`,
    },
    {
      outFile: 'history.html',
      path: '/history',
      robots: PRIVATE_ROBOTS,
      title: 'Lịch Sử Tra Cứu Kanji Cá Nhân | Luyện Kanji Pro',
      description: 'Xem lại lịch sử tra cứu Kanji cá nhân đã ghim và luyện tập gần đây.',
      h1: 'Lịch sử tra cứu Kanji cá nhân',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1>Lịch Sử Tra Cứu Kanji Cá Nhân</h1>
      </main>`,
    },
    {
      outFile: 'profile.html',
      path: '/profile',
      robots: PRIVATE_ROBOTS,
      title: 'Hồ Sơ Học Tập & Đồng Bộ Tài Khoản | Luyện Kanji Pro',
      description: 'Quản lý hồ sơ cá nhân và đồng bộ bộ thẻ Flashcard trên đám mây.',
      h1: 'Hồ sơ học tập cá nhân',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1>Hồ Sơ Học Tập Cá Nhân</h1>
      </main>`,
    },
    {
      outFile: 'luyen-thi/admin.html',
      path: '/luyen-thi/admin',
      robots: PRIVATE_ROBOTS,
      title: 'Quản Trị & Tạo Đề Thi JLPT | Luyện Kanji Pro',
      description: 'Trình tạo đề thi thử JLPT chuẩn cấu trúc N5–N1 cho Quản trị viên.',
      h1: 'Quản trị đề thi JLPT',
      renderBody: () => `<main id="seo-prerender-content" style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a;">
        <h1>Quản Trị Đề Thi JLPT</h1>
      </main>`,
    },
  ];
}

function buildSitemapXml(urls: SitemapEntry[]): string {
  const rows = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

function buildSitemapIndexXml(
  sitemaps: Array<{ loc: string; lastmod: string }>
): string {
  const rows = sitemaps
    .map(
      (s) =>
        `  <sitemap>\n    <loc>${escapeHtml(s.loc)}</loc>\n    <lastmod>${s.lastmod}</lastmod>\n  </sitemap>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>\n`;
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
  fs.writeFileSync(path.join(distDir, 'spa.html'), templateHtml, 'utf8');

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

  const { phoneticByKanji, confusableByKanji, pronNoteByKanji } =
    buildKanjiEnrichmentIndexes();

  let generatedCount = 0;

  // 1. Pre-render 2,136 Enriched Kanji detail pages: dist/kanji/<char>.html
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
      phoneticMatch: phoneticByKanji.get(entry.c),
      confusableGroups: confusableByKanji.get(entry.c) || [],
      pronNotes: pronNoteByKanji.get(entry.c) || [],
      seo,
    });

    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml);
    const outPath = path.join(distDir, 'kanji', `${entry.c}.html`);
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 2. Pre-render 5 Enriched JLPT level pages: dist/jlpt/n5..n1.html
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

  // 5. Pre-render Homepage (dist/home.html), all Core Tool pages, /luyen-thi, /radicals & private stubs
  const coreRoutes = buildStaticCoreRoutes();
  for (const route of coreRoutes) {
    const resolvedCanonicalPath = route.canonicalPath || route.path;
    const canonicalUrl = `${SITE_ORIGIN}${resolvedCanonicalPath}`;
    const seo: ComputedSeoPayload = {
      title: route.title,
      description: route.description,
      h1: route.h1,
      canonicalUrl,
      ogImageUrl: route.ogImage || `${SITE_ORIGIN}/og-image.png`,
      robots: route.robots,
      jsonLdSchemas: route.jsonLdSchemas || [],
    };
    const bodyHtml = route.renderBody({ catalog, levelGroups });
    const omitCanonical = route.robots === PRIVATE_ROBOTS;
    const outHtml = replaceOrInjectHead(templateHtml, seo, bodyHtml, {
      omitCanonical,
    });
    const outPath = path.join(distDir, route.outFile);
    ensureDirForFile(outPath);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    generatedCount += 1;
  }

  // 6. Generate hierarchical Sitemaps (clean, zero noindex/duplicate/disabled URLs)
  const today = new Date().toISOString().slice(0, 10);

  const coreUrls: SitemapEntry[] = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_ORIGIN}/luyen-thi`, lastmod: today, changefreq: 'daily', priority: '0.95' },
    { loc: `${SITE_ORIGIN}/kanji`, lastmod: today, changefreq: 'daily', priority: '0.95' },
    { loc: `${SITE_ORIGIN}/levels`, lastmod: today, changefreq: 'weekly', priority: '0.92' },
    { loc: `${SITE_ORIGIN}/search`, lastmod: today, changefreq: 'weekly', priority: '0.88' },
    { loc: `${SITE_ORIGIN}/decks`, lastmod: today, changefreq: 'weekly', priority: '0.88' },
    { loc: `${SITE_ORIGIN}/vocab`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/compare`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/pronunciation`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE_ORIGIN}/shares`, lastmod: today, changefreq: 'daily', priority: '0.82' },
    { loc: `${SITE_ORIGIN}/leaderboard`, lastmod: today, changefreq: 'daily', priority: '0.80' },
    { loc: `${SITE_ORIGIN}/input`, lastmod: today, changefreq: 'weekly', priority: '0.82' },
    { loc: `${SITE_ORIGIN}/romaji`, lastmod: today, changefreq: 'weekly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/converter`, lastmod: today, changefreq: 'weekly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/print`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/extension`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
    { loc: `${SITE_ORIGIN}/guide`, lastmod: today, changefreq: 'monthly', priority: '0.72' },
    ...JLPT_LEVEL_LOWER_LIST.map((lower) => ({
      loc: `${SITE_ORIGIN}/jlpt/${lower}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.92',
    })),
  ];

  const radicalsUrls: SitemapEntry[] = [
    { loc: `${SITE_ORIGIN}/bo-thu`, lastmod: today, changefreq: 'monthly', priority: '0.92' },
    ...RADICALS_WITH_SLUG.map((rad) => ({
      loc: `${SITE_ORIGIN}${getRadicalCanonicalPath(rad)}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.78',
    })),
  ];

  const kanjiN5N3Urls: SitemapEntry[] = catalog
    .filter((e) => e.lv === 'N5' || e.lv === 'N4' || e.lv === 'N3')
    .map((entry) => ({
      loc: getKanjiCanonicalUrl(entry.c),
      lastmod: today,
      changefreq: 'monthly',
      priority: entry.lv === 'N5' || entry.lv === 'N4' ? '0.88' : '0.84',
    }));

  const kanjiN2N1Urls: SitemapEntry[] = catalog
    .filter((e) => e.lv === 'N2' || e.lv === 'N1')
    .map((entry) => ({
      loc: getKanjiCanonicalUrl(entry.c),
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.80',
    }));

  const sitemapFiles: Record<string, string> = {
    'sitemap-core.xml': buildSitemapXml(coreUrls),
    'sitemap-radicals.xml': buildSitemapXml(radicalsUrls),
    'sitemap-kanji-n5-n3.xml': buildSitemapXml(kanjiN5N3Urls),
    'sitemap-kanji-n2-n1.xml': buildSitemapXml(kanjiN2N1Urls),
  };

  const sitemapIndexXml = buildSitemapIndexXml([
    { loc: `${SITE_ORIGIN}/sitemap-core.xml`, lastmod: today },
    { loc: `${SITE_ORIGIN}/sitemap-radicals.xml`, lastmod: today },
    { loc: `${SITE_ORIGIN}/sitemap-kanji-n5-n3.xml`, lastmod: today },
    { loc: `${SITE_ORIGIN}/sitemap-kanji-n2-n1.xml`, lastmod: today },
  ]);

  sitemapFiles['sitemap-index.xml'] = sitemapIndexXml;
  sitemapFiles['sitemap.xml'] = sitemapIndexXml;

  for (const [filename, xml] of Object.entries(sitemapFiles)) {
    fs.writeFileSync(path.join(distDir, filename), xml, 'utf8');
    fs.writeFileSync(path.join(rootDir, 'public', filename), xml, 'utf8');
  }

  const totalIndexedUrls =
    coreUrls.length +
    radicalsUrls.length +
    kanjiN5N3Urls.length +
    kanjiN2N1Urls.length;

  console.log(
    `[SEO Prerender] Hoàn tất: ${generatedCount} trang HTML tĩnh & ${totalIndexedUrls} URL chia vào 4 sub-sitemap (sitemap-index.xml)`
  );
}

main().catch((err) => {
  console.error('[SEO Prerender] Lỗi:', err);
  process.exit(1);
});
