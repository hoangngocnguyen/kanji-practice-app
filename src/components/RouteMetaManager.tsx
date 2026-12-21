import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  extractKanjiFromSlug,
  findRadicalBySlugOrParam,
  getJlptCanonicalPath,
  getKanjiCanonicalPath,
  getRadicalCanonicalPath,
  normalizeJlptUpper,
  PUBLIC_ROBOTS,
  SITE_ORIGIN,
} from '../utils/seoSlug';
import {
  buildJlptPageSeo,
  buildKanjiPageSeo,
  buildRadicalDetailSeo,
  buildRadicalsIndexSeo,
} from '../utils/seoMetadata';
import { getKanjiInfo, KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { getKanjiDecomposition } from '../data/radicalsData';
import { loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { useTranslation } from 'react-i18next';
import { getLocaleMeta } from '../i18n/config';
import {
  BRAND_NAMES,
  isEnglishPathname,
  localizePath,
  stripLocalePrefix,
} from '../i18n/types';

const PRIVATE_ROBOTS = 'noindex, nofollow';

interface RouteSeoMeta {
  title: string;
  description: string;
  robots?: string;
  ogImage?: string;
  canonicalPath?: string;
  jsonLdSchemas?: Record<string, unknown>[];
}

const DEFAULT_SEO: RouteSeoMeta = {
  title: 'Luyện Kanji Pro – Luyện Viết Kanji & Sửa Lỗi Từng Nét',
  description:
    'Luyện viết Kanji chấm điểm, sửa lỗi từng nét; học 2.136 Jōyō Kanji N5–N1, phân tích bộ thủ, Flashcard SRS, Luyện thi JLPT và Streak cùng bạn bè.',
};

const ROUTE_SEO_MAP: Record<string, RouteSeoMeta> = {
  '/': DEFAULT_SEO,
  '/input': {
    title: 'Nhập Văn Bản & Quét Ảnh OCR Kanji | Luyện Kanji Pro',
    description:
      'Nhập văn bản tiếng Nhật với bộ gõ IME thông minh hoặc quét ảnh OCR để tách chữ Kanji, xem âm Hán-Việt và bắt đầu luyện viết sửa lỗi ngay.',
  },
  '/kanji': {
    title: 'Luyện Viết Kanji & Sửa Lỗi Từng Nét | Luyện Kanji Pro',
    description:
      'Tập viết chữ Kanji chuẩn thứ tự nét với hướng dẫn bóng mờ, chế độ viết mù, chấm điểm hình học 2 chiều phát hiện sửa lỗi từng nét và in phiếu tập viết.',
  },
  '/levels': {
    title: 'Tập Viết & Học 2.136 Kanji JLPT N5–N1 | Luyện Kanji Pro',
    description:
      'Luyện viết và tra cứu 2.136 Jōyō Kanji chuẩn hóa nghĩa Nhật - Việt theo KANJIDIC2 từ N5 đến N1, kèm âm Hán-Việt, câu ví dụ, Quiz 4 dạng và ghép bộ thủ.',
  },
  '/search': {
    title: 'Tra Cứu Kanji Ngược & Nhận Diện Vẽ Tay | Luyện Kanji Pro',
    description:
      'Tra cứu nhanh hơn 3.000 chữ Kanji theo nghĩa tiếng Việt, âm Hán-Việt, On/Kun, bộ thủ hoặc vẽ tay trực tiếp trên bảng vẽ để nhận diện và luyện viết ngay.',
  },
  '/decks': {
    title: 'Flashcard SRS 4 Chế Độ & Đồng Bộ Anki | Luyện Kanji Pro',
    description:
      'Quản lý thư mục bài học nhiều tầng, ôn Flashcard SRS với Lật thẻ, Viết mù chấm nét, Nghe, Điền câu, theo dõi Heatmap 365 ngày và đồng bộ Anki.',
  },
  '/vocab': {
    title: 'Kho Từ Vựng Theo Chủ Đề, Quiz & Cloze Anki | Luyện Kanji Pro',
    description:
      'Lưu trữ từ vựng tiếng Nhật theo chủ đề kèm câu ví dụ, nhập JSON nhanh và ôn luyện 4 chế độ: Flashcard SRS, Quiz, Điền chỗ trống và Cloze kiểu Anki.',
  },
  '/luyen-thi': {
    title: 'Luyện Thi Thử JLPT N5–N1 Chuẩn Cấu Trúc & Offline | Luyện Kanji Pro',
    description:
      'Kho đề thi thử JLPT từ N5 đến N1 chuẩn quy chế ca thi, chấm điểm liệt và đầy đủ Nghe hiểu 4–5 Mondai. Hỗ trợ tải đề về máy thi offline và xem giải thích chi tiết.',
  },
  '/luyen-thi/admin': {
    title: 'Quản Trị & Tạo Đề Thi JLPT | Luyện Kanji Pro',
    description: 'Trình tạo đề thi thử JLPT chuẩn cấu trúc N5–N1 cho Quản trị viên.',
    robots: PRIVATE_ROBOTS,
  },
  /* [DISABLED]
  '/arena': {
    title: 'Đấu Trường Kanji Trực Tuyến 1v1 & Nhóm | Luyện Kanji Pro',
    description:
      'Tạo bộ đề tùy chỉnh và thi đấu Kanji 1v1 hoặc phòng nhóm trực tuyến qua mã mời 6 ký tự với bảng xếp hạng thời gian thực hấp dẫn.',
  },
  */
  '/shares': {
    title: 'Thư Viện Bộ Thẻ Kanji Cộng Đồng | Luyện Kanji Pro',
    description:
      'Khám phá, lưu về học và chia sẻ bộ thẻ Kanji theo cấp độ JLPT từ cộng đồng người học tiếng Nhật kèm tính năng theo dõi tác giả.',
  },
  '/leaderboard': {
    title: 'Streak Bạn Bè, Băng Streak & Xếp Hạng | Luyện Kanji Pro',
    description:
      'Kết nối Streak bạn bè tối đa 6 người, dùng Băng Streak bảo vệ hoặc cứu chuỗi học cho bạn bè và theo dõi bảng xếp hạng cộng đồng mỗi ngày.',
  },
  '/radicals': {
    title: '214 Bộ Thủ Kanji Khang Hy & Ghép Chữ | Luyện Kanji Pro',
    description:
      'Học Kanji theo xưởng lắp ghép bộ thủ, cây họ thanh phù và bản đồ 214 bộ thủ Khang Hy.',
    robots: 'noindex, follow',
    canonicalPath: '/bo-thu',
  },
  '/pronunciation': {
    title: 'Phát Âm & Quiz Kanji | Luyện Kanji Pro',
    description:
      'Tra cứu quy luật chuyển âm Hán-Việt sang Onyomi, phân biệt cách đọc ON/KUN và luyện Mini-Quiz phản xạ.',
  },
  '/compare': {
    title: 'So Sánh Các Chữ Kanji Dễ Nhầm Lẫn | Luyện Kanji Pro',
    description:
      'Đối chiếu trực quan các chữ Kanji có mặt chữ gần giống nhau về nét vẽ, bộ thủ, âm Hán-Việt và nghĩa để tránh nhầm lẫn khi làm bài.',
  },
  '/romaji': {
    title: 'Đọc Văn Bản Tiếng Nhật Song Song Romaji | Luyện Kanji Pro',
    description:
      'Chuyển đổi và hiển thị văn bản tiếng Nhật song song với phiên âm Romaji chuẩn Hepburn giúp luyện đọc câu và nắm cách phát âm nhanh.',
  },
  /* [DISABLED]
  '/translate': {
    title: 'Dịch Thuật Song Ngữ Nhật Việt | Luyện Kanji Pro',
    description:
      'Dịch đoạn văn và câu tiếng Nhật sang tiếng Việt mượt mà theo ngữ cảnh thực tế, hỗ trợ bóc tách trực tiếp từ vựng và Kanji trong câu.',
  },
  */
  '/converter': {
    title: 'Chuyển Đổi Romaji, Hiragana & Katakana | Luyện Kanji Pro',
    description:
      'Công cụ chuyển đổi qua lại giữa Romaji, Hiragana và Katakana tức thì, hỗ trợ hoàn tác nhiều bước và sao chép nhanh để học bảng chữ cái.',
  },
  '/print': {
    title: 'In Phiếu Tập Viết Kanji Khổ A4 | Luyện Kanji Pro',
    description:
      'Tạo và in phiếu luyện viết Kanji khổ A4 tùy chỉnh số cột, ô lưới mờ và thông tin Hán-Việt để luyện viết tay trên giấy hiệu quả.',
  },
  '/extension': {
    title: 'Tiện Ích Chrome Luyện Kanji Nhanh | Luyện Kanji Pro',
    description:
      'Cài đặt tiện ích mở rộng Chrome Luyện Kanji để quét, tra cứu nhanh thứ tự nét và nghĩa chữ Hán ngay trên mọi trang web tiếng Nhật.',
  },
  '/history': {
    title: 'Lịch Sử Tra Cứu Kanji Cá Nhân | Luyện Kanji Pro',
    description:
      'Xem lại toàn bộ danh sách chữ Kanji đã tra cứu gần đây để ôn tập nhanh, ghim chữ quan trọng và kiểm tra lại thứ tự nét viết.',
    robots: PRIVATE_ROBOTS,
  },
  '/guide': {
    title: 'Hướng Dẫn Học & Luyện Viết Kanji | Luyện Kanji Pro',
    description:
      'Cẩm nang hướng dẫn chi tiết cách sử dụng lộ trình JLPT, Flashcard SRS, quét OCR và mẹo luyện nét viết hiệu quả.',
  },
  '/profile': {
    title: 'Hồ Sơ Học Tập & Đồng Bộ Tài Khoản | Luyện Kanji Pro',
    description:
      'Quản lý hồ sơ cá nhân, liên kết đăng nhập Google, theo dõi chuỗi Streak học tập và đồng bộ bộ thẻ Flashcard trên đám mây.',
    robots: PRIVATE_ROBOTS,
  },
};

function setMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function syncDynamicJsonLd(schemas?: Record<string, unknown>[]) {
  const existing = document.head.querySelectorAll('script[data-dynamic-seo-ld="true"]');
  existing.forEach((node) => node.remove());
  if (!schemas || schemas.length === 0) return;

  for (const schema of schemas) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-dynamic-seo-ld', 'true');
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
}

async function resolveSeoForPathAsync(pathname: string): Promise<RouteSeoMeta> {
  if (ROUTE_SEO_MAP[pathname]) {
    return ROUTE_SEO_MAP[pathname];
  }

  // Programmatic SEO: /kanji/:slug
  if (pathname.startsWith('/kanji/')) {
    const rawSlug = pathname.slice('/kanji/'.length);
    const kanji = extractKanjiFromSlug(rawSlug);
    if (kanji) {
      const catalog = await loadKanjiJoyoCatalog().catch(() => []);
      const entry = catalog.find((e) => e.c === kanji);
      const dict = KANJI_DICTIONARY[kanji] || getKanjiInfo(kanji);
      const hanViet =
        entry?.hv || dict?.hanViet || SINO_VIETNAMESE_MAP[kanji] || 'CHƯA RÕ';
      const decomp = getKanjiDecomposition(kanji, hanViet);
      const radicalsSummary =
        decomp.components.length > 0
          ? decomp.components
              .map((c) => (c.hanViet ? `${c.radical} (${c.hanViet})` : c.radical))
              .join(', ')
          : decomp.primaryRadical;

      const computed = buildKanjiPageSeo({
        kanji,
        hanViet,
        meanings: dict?.meanings?.length ? dict.meanings : entry?.vi || [],
        on: dict?.on?.length ? dict.on : entry?.on || [],
        kun: dict?.kun?.length ? dict.kun : entry?.kun || [],
        strokeCount: entry?.st || dict?.strokeCount || 1,
        jlpt: (entry?.lv || (dict?.jlpt as any) || 'N5'),
        radicalsSummary,
      });

      return {
        title: computed.title,
        description: computed.description,
        robots: computed.robots,
        ogImage: computed.ogImageUrl,
        canonicalPath: getKanjiCanonicalPath(kanji),
        jsonLdSchemas: computed.jsonLdSchemas,
      };
    }
  }

  // Programmatic SEO: /jlpt/:level
  if (pathname.startsWith('/jlpt/')) {
    const rawLevel = pathname.slice('/jlpt/'.length).split('/')[0];
    const upper = normalizeJlptUpper(rawLevel);
    if (upper) {
      const catalog = await loadKanjiJoyoCatalog().catch(() => []);
      const count = catalog.filter((e) => e.lv === upper).length;
      const computed = buildJlptPageSeo(upper, count);
      return {
        title: computed.title,
        description: computed.description,
        robots: computed.robots,
        ogImage: computed.ogImageUrl,
        canonicalPath: getJlptCanonicalPath(upper),
        jsonLdSchemas: computed.jsonLdSchemas,
      };
    }
  }

  // Programmatic SEO: /bo-thu and /bo-thu/:slug
  if (pathname === '/bo-thu') {
    const computed = buildRadicalsIndexSeo();
    return {
      title: computed.title,
      description: computed.description,
      robots: computed.robots,
      ogImage: computed.ogImageUrl,
      canonicalPath: '/bo-thu',
      jsonLdSchemas: computed.jsonLdSchemas,
    };
  }

  if (pathname.startsWith('/bo-thu/')) {
    const rawSlug = pathname.slice('/bo-thu/'.length).split('/')[0];
    const rad = findRadicalBySlugOrParam(rawSlug);
    if (rad) {
      const catalog = await loadKanjiJoyoCatalog().catch(() => []);
      const relatedCount = Math.max(
        rad.examples.length,
        catalog.filter((e) => rad.examples.includes(e.c)).length
      );
      const computed = buildRadicalDetailSeo(rad, relatedCount);
      return {
        title: computed.title,
        description: computed.description,
        robots: computed.robots,
        ogImage: computed.ogImageUrl,
        canonicalPath: getRadicalCanonicalPath(rad),
        jsonLdSchemas: computed.jsonLdSchemas,
      };
    }
  }

  if (pathname.startsWith('/decks/')) {
    return {
      title: 'Chi Tiết Bộ Thẻ Flashcard SRS | Luyện Kanji Pro',
      description:
        'Xem danh sách Kanji, từ ghép và bắt đầu phiên ôn tập Flashcard SRS với 4 chế độ luyện trí nhớ ngay trong thư mục bài học.',
      robots: PRIVATE_ROBOTS,
    };
  }
  if (pathname.startsWith('/vocab/')) {
    return {
      title: 'Chi Tiết Bộ Từ Vựng Chủ Đề & Ôn Cloze | Luyện Kanji Pro',
      description:
        'Quản lý từ vựng, câu ví dụ, nhập xuất JSON/CSV và ôn tập Flashcard, Quiz, Điền vào chỗ trống, Cloze kiểu Anki.',
      robots: PRIVATE_ROBOTS,
    };
  }
  if (pathname.startsWith('/luyen-thi/')) {
    return {
      title: 'Phòng Thi Thử JLPT & Chữa Bài Chi Tiết | Luyện Kanji Pro',
      description:
        'Làm bài thi thử JLPT chuẩn ca thi hoặc luyện từng kỹ năng, xem kết quả điểm liệt, script nghe và giải thích chi tiết.',
      robots: PRIVATE_ROBOTS,
    };
  }
  if (pathname.startsWith('/share/')) {
    return {
      title: 'Bộ Thẻ Kanji Chia Sẻ Công Khai | Luyện Kanji Pro',
      description:
        'Xem trước nội dung bộ thẻ Kanji được chia sẻ từ cộng đồng và nhân bản về kho học tập cá nhân chỉ với một lần bấm.',
    };
  }
  if (pathname.startsWith('/u/')) {
    return {
      title: 'Hồ Sơ Người Học Cộng Đồng | Luyện Kanji Pro',
      description:
        'Xem thông tin hồ sơ, chuỗi Streak học tập và các bộ thẻ Kanji công khai được chia sẻ bởi thành viên trong cộng đồng.',
    };
  }
  if (pathname.startsWith('/invite/')) {
    return {
      title: 'Lời Mời Nối Streak Bạn Bè | Luyện Kanji Pro',
      description:
        'Chấp nhận lời mời kết nối Streak bạn bè để cùng nhau duy trì chuỗi ngày học Kanji và bảo vệ chuỗi bằng Băng Streak.',
      robots: PRIVATE_ROBOTS,
    };
  }
  return DEFAULT_SEO;
}

function setAlternateHreflang(hreflang: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(
    `link[rel="alternate"][hreflang="${hreflang}"]`
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

type SeoKey =
  | 'homeTitle'
  | 'homeDesc'
  | 'inputTitle'
  | 'inputDesc'
  | 'searchTitle'
  | 'searchDesc'
  | 'strokesTitle'
  | 'strokesDesc'
  | 'levelsTitle'
  | 'levelsDesc'
  | 'decksTitle'
  | 'decksDesc'
  | 'vocabTitle'
  | 'vocabDesc'
  | 'jlptExamsTitle'
  | 'jlptExamsDesc'
  | 'sharesTitle'
  | 'sharesDesc'
  | 'leaderboardTitle'
  | 'leaderboardDesc'
  | 'radicalsTitle'
  | 'radicalsDesc'
  | 'pronunciationTitle'
  | 'pronunciationDesc'
  | 'compareTitle'
  | 'compareDesc'
  | 'romajiTitle'
  | 'romajiDesc'
  | 'converterTitle'
  | 'converterDesc'
  | 'printTitle'
  | 'printDesc'
  | 'extensionTitle'
  | 'extensionDesc'
  | 'historyTitle'
  | 'historyDesc'
  | 'guideTitle'
  | 'guideDesc'
  | 'profileTitle'
  | 'profileDesc';

function buildEnRouteSeoMap(t: (key: SeoKey) => string): Record<string, RouteSeoMeta> {
  return {
    '/': {
      title: t('homeTitle'),
      description: t('homeDesc'),
    },
    '/input': {
      title: t('inputTitle'),
      description: t('inputDesc'),
    },
    '/search': {
      title: t('searchTitle'),
      description: t('searchDesc'),
    },
    '/kanji': {
      title: t('strokesTitle'),
      description: t('strokesDesc'),
    },
    '/levels': {
      title: t('levelsTitle'),
      description: t('levelsDesc'),
    },
    '/decks': {
      title: t('decksTitle'),
      description: t('decksDesc'),
      robots: PRIVATE_ROBOTS,
    },
    '/vocab': {
      title: t('vocabTitle'),
      description: t('vocabDesc'),
      robots: PRIVATE_ROBOTS,
    },
    '/luyen-thi': {
      title: t('jlptExamsTitle'),
      description: t('jlptExamsDesc'),
      canonicalPath: '/en/jlpt-exams',
    },
    '/jlpt-exams': {
      title: t('jlptExamsTitle'),
      description: t('jlptExamsDesc'),
      canonicalPath: '/en/jlpt-exams',
    },
    '/shares': {
      title: t('sharesTitle'),
      description: t('sharesDesc'),
    },
    '/leaderboard': {
      title: t('leaderboardTitle'),
      description: t('leaderboardDesc'),
    },
    '/bo-thu': {
      title: t('radicalsTitle'),
      description: t('radicalsDesc'),
      canonicalPath: '/en/radicals',
    },
    '/radicals': {
      title: t('radicalsTitle'),
      description: t('radicalsDesc'),
      canonicalPath: '/en/radicals',
    },
    '/pronunciation': {
      title: t('pronunciationTitle'),
      description: t('pronunciationDesc'),
    },
    '/compare': {
      title: t('compareTitle'),
      description: t('compareDesc'),
    },
    '/romaji': {
      title: t('romajiTitle'),
      description: t('romajiDesc'),
    },
    '/converter': {
      title: t('converterTitle'),
      description: t('converterDesc'),
    },
    '/print': {
      title: t('printTitle'),
      description: t('printDesc'),
    },
    '/extension': {
      title: t('extensionTitle'),
      description: t('extensionDesc'),
    },
    '/history': {
      title: t('historyTitle'),
      description: t('historyDesc'),
      robots: PRIVATE_ROBOTS,
    },
    '/guide': {
      title: t('guideTitle'),
      description: t('guideDesc'),
    },
    '/profile': {
      title: t('profileTitle'),
      description: t('profileDesc'),
      robots: PRIVATE_ROBOTS,
    },
  };
}

export function RouteMetaManager() {
  const { pathname } = useLocation();
  const { i18n, ready } = useTranslation('seo');

  useEffect(() => {
    let active = true;
    const isEn = isEnglishPathname(pathname);
    const barePath = stripLocalePrefix(pathname);
    const activeMeta = getLocaleMeta(isEn ? 'en' : 'vi');
    const altMeta = getLocaleMeta(isEn ? 'vi' : 'en');

    const resolve = async (): Promise<RouteSeoMeta> => {
      if (isEn) {
        const enSeoMap = buildEnRouteSeoMap((k) => String(i18n.t(k, { ns: 'seo', lng: 'en' })));
        if (enSeoMap[barePath]) {
          return {
            ...enSeoMap[barePath],
            canonicalPath: enSeoMap[barePath].canonicalPath ?? (barePath === '/' ? '/en' : `/en${barePath}`),
          };
        }
        if (barePath.startsWith('/kanji/')) {
          const slug = barePath.slice('/kanji/'.length).split('/')[0];
          const ch = extractKanjiFromSlug(slug);
          if (ch) {
            return {
              title: `${ch} – Stroke Order, Readings & Meanings | ${BRAND_NAMES.en}`,
              description: `Learn how to write the Japanese kanji ${ch} with animated stroke order, On/Kun readings, radical breakdown, example compounds, and writing practice.`,
              canonicalPath: `/en/kanji/${encodeURIComponent(ch)}`,
              jsonLdSchemas: [
                {
                  '@context': 'https://schema.org',
                  '@type': 'DefinedTerm',
                  name: `Kanji ${ch}`,
                  termCode: ch,
                  inLanguage: 'en',
                  url: `${SITE_ORIGIN}/en/kanji/${encodeURIComponent(ch)}`,
                  inDefinedTermSet: {
                    '@type': 'DefinedTermSet',
                    name: `Jōyō Kanji Dictionary - ${BRAND_NAMES.en}`,
                    url: `${SITE_ORIGIN}/en/levels`,
                  },
                },
              ],
            };
          }
        }
        if (barePath.startsWith('/jlpt/')) {
          const rawLevel = barePath.slice('/jlpt/'.length).split('/')[0];
          const upper = normalizeJlptUpper(rawLevel);
          if (upper) {
            const catalog = await loadKanjiJoyoCatalog().catch(() => []);
            const count = catalog.filter((e) => e.lv === upper).length;
            return {
              title: `JLPT ${upper} Kanji List${count > 0 ? ` (${count} Characters)` : ''} & Writing Practice | ${BRAND_NAMES.en}`,
              description: `Browse and practice all ${count > 0 ? `${count} ` : ''}JLPT ${upper} kanji with English meanings, On/Kun readings, stroke animations, and writing drills on ${BRAND_NAMES.en}.`,
              canonicalPath: `/en/jlpt/${upper.toLowerCase()}`,
            };
          }
        }
        if (barePath.startsWith('/radicals/') || barePath.startsWith('/bo-thu/')) {
          const prefix = barePath.startsWith('/radicals/') ? '/radicals/' : '/bo-thu/';
          const rawSlug = barePath.slice(prefix.length).split('/')[0];
          const rad = findRadicalBySlugOrParam(rawSlug);
          if (rad) {
            const readingLabel = rad.hiragana ? ` (${rad.hiragana})` : '';
            return {
              title: `Radical #${rad.number}: ${rad.character}${readingLabel} – Strokes & Kanji List | ${BRAND_NAMES.en}`,
              description: `Explore Kangxi radical #${rad.number} (${rad.character}${rad.variant ? `, variant ${rad.variant}` : ''}, ${rad.strokeCount} strokes) and browse kanji built with this radical.`,
              canonicalPath: `/en/radicals/${rad.slug}`,
            };
          }
        }
        if (barePath.startsWith('/decks/')) {
          return {
            title: `Deck Details & SRS Flashcards | ${BRAND_NAMES.en}`,
            description: 'Review kanji lists, compounds, and start focused 4-mode SRS study sessions.',
            robots: PRIVATE_ROBOTS,
            canonicalPath: `/en${barePath}`,
          };
        }
        if (barePath.startsWith('/vocab/')) {
          return {
            title: `Vocabulary Deck & Cloze Drills | ${BRAND_NAMES.en}`,
            description: 'Manage vocabulary items, example sentences, and study with Flashcards, Quiz, Fill-in, and Cloze modes.',
            robots: PRIVATE_ROBOTS,
            canonicalPath: `/en${barePath}`,
          };
        }
        if (barePath.startsWith('/jlpt-exams/') || barePath.startsWith('/luyen-thi/')) {
          return {
            title: `JLPT Mock Test Runner & Answer Review | ${BRAND_NAMES.en}`,
            description: 'Take timed JLPT mock exams, review listening audio scripts, and check detailed section scores.',
            robots: PRIVATE_ROBOTS,
            canonicalPath: `/en${barePath}`,
          };
        }
        if (barePath.startsWith('/share/')) {
          return {
            title: `Shared Community Kanji Deck | ${BRAND_NAMES.en}`,
            description: 'Preview a community-shared kanji deck and save a copy to your study library.',
            canonicalPath: `/en${barePath}`,
          };
        }
        if (barePath.startsWith('/u/')) {
          return {
            title: `Community Learner Profile | ${BRAND_NAMES.en}`,
            description: 'Inspect learner streak milestones and public kanji flashcard decks.',
            canonicalPath: `/en${barePath}`,
          };
        }
        if (barePath.startsWith('/invite/')) {
          return {
            title: `Friend Streak Invite | ${BRAND_NAMES.en}`,
            description: 'Accept a friend streak invite to keep daily kanji study momentum together.',
            robots: PRIVATE_ROBOTS,
            canonicalPath: `/en${barePath}`,
          };
        }
        return {
          title: String(i18n.t('homeTitle', { ns: 'seo', lng: 'en' })),
          description: String(i18n.t('homeDesc', { ns: 'seo', lng: 'en' })),
          canonicalPath: barePath === '/' ? '/en' : `/en${barePath}`,
        };
      }
      return resolveSeoForPathAsync(barePath);
    };

    resolve().then((seo) => {
      if (!active) return;

      const resolvedPath =
        seo.canonicalPath !== undefined
          ? seo.canonicalPath
          : pathname === '/'
            ? '/'
            : pathname;
      const canonicalUrl = `${SITE_ORIGIN}${resolvedPath}`;
      const ogImage = seo.ogImage || `${SITE_ORIGIN}/og-image.png`;
      const viAlternate = `${SITE_ORIGIN}${localizePath(barePath, 'vi')}`;
      const enAlternate = `${SITE_ORIGIN}${localizePath(barePath, 'en')}`;

      document.title = seo.title;
      setMetaTag('name', 'description', seo.description);
      setMetaTag('name', 'robots', seo.robots || PUBLIC_ROBOTS);
      setCanonicalLink(canonicalUrl);

      setAlternateHreflang('vi', viAlternate);
      setAlternateHreflang('en', enAlternate);
      setAlternateHreflang('x-default', enAlternate);

      setMetaTag('property', 'og:site_name', activeMeta.brandName);
      setMetaTag('property', 'og:locale', activeMeta.ogLocale);
      setMetaTag('property', 'og:locale:alternate', altMeta.ogLocale);
      setMetaTag('property', 'og:title', seo.title);
      setMetaTag('property', 'og:description', seo.description);
      setMetaTag('property', 'og:url', canonicalUrl);
      setMetaTag('property', 'og:image', ogImage);

      setMetaTag('name', 'twitter:title', seo.title);
      setMetaTag('name', 'twitter:description', seo.description);
      setMetaTag('name', 'twitter:url', canonicalUrl);
      setMetaTag('name', 'twitter:image', ogImage);

      syncDynamicJsonLd(seo.jsonLdSchemas);
    });

    return () => {
      active = false;
    };
  }, [pathname, i18n, ready]);

  return null;
}
