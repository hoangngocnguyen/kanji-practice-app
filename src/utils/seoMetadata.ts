import {
  getJlptCanonicalPath,
  getKanjiCanonicalUrl,
  getOgImageUrl,
  getRadicalCanonicalPath,
  JlptLevelUpper,
  PUBLIC_ROBOTS,
  RadicalWithSlug,
  SITE_ORIGIN,
} from './seoSlug';

export interface KanjiSeoInput {
  kanji: string;
  hanViet: string;
  meanings: string[];
  on: string[];
  kun: string[];
  strokeCount: number;
  jlpt: JlptLevelUpper;
  radicalsSummary: string;
}

export interface ComputedSeoPayload {
  title: string;
  description: string;
  h1: string;
  canonicalUrl: string;
  ogImageUrl: string;
  robots: string;
  jsonLdSchemas: Record<string, unknown>[];
}

export const JLPT_SEO_DESCRIPTIONS: Record<
  JlptLevelUpper,
  { count: number; label: string; summary: string }
> = {
  N5: {
    count: 111,
    label: 'JLPT N5',
    summary:
      '111 chữ Kanji sơ cấp nền tảng JLPT N5 về số đếm, thời gian, gia đình, thiên nhiên và sinh hoạt hàng ngày.',
  },
  N4: {
    count: 216,
    label: 'JLPT N4',
    summary:
      '216 chữ Kanji sơ trung cấp JLPT N4 thường gặp trong giao tiếp, công việc, trường học và đời sống.',
  },
  N3: {
    count: 376,
    label: 'JLPT N3',
    summary:
      '376 chữ Kanji trung cấp JLPT N3 phục vụ đọc hiểu báo chí, văn bản hành chính và tin tức phổ thông.',
  },
  N2: {
    count: 504,
    label: 'JLPT N2',
    summary:
      '504 chữ Kanji trung cao cấp JLPT N2 sử dụng trong môi trường học thuật, kinh tế, xã hội và công sở.',
  },
  N1: {
    count: 929,
    label: 'JLPT N1',
    summary:
      '929 chữ Kanji cao cấp JLPT N1 hoàn thiện trọn bộ 2.136 chữ Jōyō Kanji chuẩn Bộ Giáo dục Nhật Bản.',
  },
};

function normalizeTextList(items: string[], fallback: string): string {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  return clean.length > 0 ? clean.join(', ') : fallback;
}

export function buildKanjiPageSeo(input: KanjiSeoInput): ComputedSeoPayload {
  const cleanKanji = Array.from(input.kanji.trim())[0] || input.kanji;
  const hanViet = (input.hanViet || 'CHƯA RÕ').trim().toUpperCase();
  const meaningText = normalizeTextList(input.meanings.slice(0, 4), 'Đang cập nhật');
  const radicalsText = (input.radicalsSummary || 'Cơ bản').trim();
  const onText = normalizeTextList(input.on.slice(0, 4), 'Không có');
  const kunText = normalizeTextList(input.kun.slice(0, 4), 'Không có');
  const strokes = input.strokeCount || 1;
  const jlpt = input.jlpt || 'N5';

  const title = `Chữ ${cleanKanji} (${hanViet}) - Nghĩa, Cách viết, Bộ thủ & Từ vựng | Luyện Kanji Pro`;
  const description = `Học cách viết chữ ${cleanKanji} (${hanViet} - nghĩa: ${meaningText}) theo đúng thứ tự nét. Phân tích bộ thủ ${radicalsText}, âm On ${onText}, âm Kun ${kunText} và luyện viết trực tiếp miễn phí.`;
  const h1 = `Cách viết và ý nghĩa chữ ${cleanKanji} (${hanViet})`;

  const canonicalUrl = getKanjiCanonicalUrl(cleanKanji);
  const ogImageUrl = getOgImageUrl({ type: 'kanji', kanji: cleanKanji });
  const jlptUrl = `${SITE_ORIGIN}${getJlptCanonicalPath(jlpt)}`;

  const definedTermSchema = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: `Chữ ${cleanKanji} (${hanViet})`,
    termCode: cleanKanji,
    description: `Nghĩa tiếng Việt: ${meaningText}. Âm Hán-Việt: ${hanViet}. Số nét: ${strokes}. Cấp độ: JLPT ${jlpt}. Bộ thủ: ${radicalsText}. Âm On: ${onText}. Âm Kun: ${kunText}.`,
    url: canonicalUrl,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: '2.136 Jōyō Kanji - Luyện Kanji Pro',
      url: `${SITE_ORIGIN}/levels`,
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Chữ ${cleanKanji} (${hanViet}) có nghĩa là gì?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Chữ ${cleanKanji} có âm Hán-Việt là ${hanViet}, mang nghĩa tiếng Việt là: ${meaningText}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Chữ ${cleanKanji} có bao nhiêu nét và cách viết như thế nào?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Chữ ${cleanKanji} gồm ${strokes} nét chuẩn thứ tự KanjiVG. Bạn có thể xem hoạt ảnh từng nét và luyện viết chấm điểm trực tiếp ngay trên trang chữ ${cleanKanji}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Chữ ${cleanKanji} thuộc JLPT N mấy?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Chữ ${cleanKanji} (${hanViet}) nằm trong danh mục JLPT ${jlpt} thuộc bộ 2.136 chữ Jōyō Kanji thông dụng.`,
        },
      },
      {
        '@type': 'Question',
        name: `Bộ thủ và âm On, âm Kun của chữ ${cleanKanji} là gì?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Chữ ${cleanKanji} có cấu tạo bộ thủ ${radicalsText}. Âm Onyomi: ${onText}; âm Kunyomi: ${kunText}.`,
        },
      },
    ],
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: SITE_ORIGIN,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: `JLPT ${jlpt}`,
        item: jlptUrl,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `Chữ ${cleanKanji} (${hanViet})`,
        item: canonicalUrl,
      },
    ],
  };

  return {
    title,
    description,
    h1,
    canonicalUrl,
    ogImageUrl,
    robots: PUBLIC_ROBOTS,
    jsonLdSchemas: [definedTermSchema, faqSchema, breadcrumbSchema],
  };
}

export function buildJlptPageSeo(
  level: JlptLevelUpper,
  actualCount?: number,
  locale: 'vi' | 'en' = 'vi'
): ComputedSeoPayload {
  const meta = JLPT_SEO_DESCRIPTIONS[level];
  const count = actualCount && actualCount > 0 ? actualCount : meta.count;
  const canonicalPath = getJlptCanonicalPath(level);
  const canonicalUrl =
    locale === 'en' ? `${SITE_ORIGIN}/en${canonicalPath}` : `${SITE_ORIGIN}${canonicalPath}`;
  const ogImageUrl = getOgImageUrl({ type: 'jlpt', level });

  const isEn = locale === 'en';
  const title = isEn
    ? `Complete List of ${count} JLPT ${level} Kanji – Meanings, Readings & Strokes | KanjiFlow`
    : `Danh Sách ${count} Chữ Kanji ${meta.label} Đầy Đủ - Nghĩa, Cách Viết & Từ Vựng | Luyện Kanji Pro`;
  const description = isEn
    ? `Browse all ${count} JLPT ${level} kanji with English meanings, On/Kun readings, stroke counts, and interactive stroke-order writing practice on KanjiFlow.`
    : `Tra cứu trọn bộ ${count} chữ Kanji ${meta.label} kèm âm Hán-Việt, nghĩa tiếng Việt, số nét, âm On/Kun và luyện viết từng nét miễn phí tại Luyện Kanji Pro.`;
  const h1 = isEn
    ? `Complete ${count} JLPT ${level} Kanji List`
    : `Danh sách ${count} chữ Kanji ${meta.label} đầy đủ`;

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: h1,
    description,
    url: canonicalUrl,
    inLanguage: locale,
    isPartOf: {
      '@type': 'WebSite',
      name: isEn ? 'KanjiFlow' : 'Luyện Kanji Pro',
      url: isEn ? `${SITE_ORIGIN}/en` : SITE_ORIGIN,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isEn ? 'Home' : 'Trang chủ',
        item: isEn ? `${SITE_ORIGIN}/en` : SITE_ORIGIN,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isEn ? '2,136 Jōyō Kanji' : '2.136 Jōyō Kanji',
        item: isEn ? `${SITE_ORIGIN}/en/levels` : `${SITE_ORIGIN}/levels`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: meta.label,
        item: canonicalUrl,
      },
    ],
  };

  return {
    title,
    description,
    h1,
    canonicalUrl,
    ogImageUrl,
    robots: PUBLIC_ROBOTS,
    jsonLdSchemas: [collectionSchema, breadcrumbSchema],
  };
}

export function buildRadicalsIndexSeo(): ComputedSeoPayload {
  const canonicalUrl = `${SITE_ORIGIN}/bo-thu`;
  const ogImageUrl = getOgImageUrl({ type: 'radicals' });
  const title = '214 Bộ Thủ Kanji Khang Hy Đầy Đủ - Ý Nghĩa, Số Nét & Chữ Ghép | Luyện Kanji Pro';
  const description =
    'Tra cứu toàn bộ 214 bộ thủ Kanji Khang Hy phân nhóm từ 1 đến 17 nét kèm biến thể, âm Hán-Việt, cách đọc và danh sách chữ Kanji cấu thành.';
  const h1 = 'Danh mục 214 Bộ thủ Kanji Khang Hy';

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: h1,
    description,
    url: canonicalUrl,
    inLanguage: 'vi',
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: SITE_ORIGIN,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: '214 Bộ thủ Khang Hy',
        item: canonicalUrl,
      },
    ],
  };

  return {
    title,
    description,
    h1,
    canonicalUrl,
    ogImageUrl,
    robots: PUBLIC_ROBOTS,
    jsonLdSchemas: [collectionSchema, breadcrumbSchema],
  };
}

export function buildRadicalDetailSeo(
  radical: RadicalWithSlug,
  kanjiCount: number
): ComputedSeoPayload {
  const canonicalUrl = `${SITE_ORIGIN}${getRadicalCanonicalPath(radical)}`;
  const ogImageUrl = getOgImageUrl({ type: 'radical', slug: radical.slug });
  const hv = radical.hanViet.trim().toUpperCase();
  const variantNote = radical.variant ? ` (biến thể ${radical.variant})` : '';

  const title = `Bộ ${radical.character} (${hv}) - Bộ Thủ #${radical.number}: Ý Nghĩa, Số Nét & Các Chữ Chứa Bộ ${hv} | Luyện Kanji Pro`;
  const description = `Tìm hiểu bộ thủ #${radical.number} ${radical.character}${variantNote} (${hv}) gồm ${radical.strokeCount} nét, nghĩa là "${radical.meaning}" và danh sách ${kanjiCount} chữ Kanji thường gặp chứa bộ ${hv}.`;
  const h1 = `Bộ thủ ${radical.character} (${hv}) — Bộ #${radical.number} (${radical.strokeCount} nét)`;

  const definedTermSchema = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: `Bộ ${radical.character} (${hv})`,
    termCode: radical.character,
    description: `Bộ thủ Khang Hy số ${radical.number}, ${radical.strokeCount} nét, Hán-Việt: ${hv}, nghĩa: ${radical.meaning}.`,
    url: canonicalUrl,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: '214 Bộ thủ Khang Hy - Luyện Kanji Pro',
      url: `${SITE_ORIGIN}/bo-thu`,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: SITE_ORIGIN,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: '214 Bộ thủ',
        item: `${SITE_ORIGIN}/bo-thu`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `Bộ ${radical.character} (${hv})`,
        item: canonicalUrl,
      },
    ],
  };

  return {
    title,
    description,
    h1,
    canonicalUrl,
    ogImageUrl,
    robots: PUBLIC_ROBOTS,
    jsonLdSchemas: [definedTermSchema, breadcrumbSchema],
  };
}
