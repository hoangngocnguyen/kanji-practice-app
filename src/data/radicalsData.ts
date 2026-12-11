import { RadicalInfo, KanjiDecomposition, RadicalPositionType, RadicalComponent } from '../types/radical';
import { parseKanjiVgSvgXml as extractSubElementsFromSvg, findRadicalInfo } from '../utils/kanjiSubElementParser';
import { SINO_VIETNAMESE_MAP } from './kanjiDictionary';

import { RADICALS_LIST } from './radicalsList';

export { RADICALS_LIST };

/**
 * Bản đồ phân bóc tách Kanji chi tiết và Mẹo nhớ (Mnemonics) mẫu cho JLPT
 */
export const KANJI_DECOMPOSITIONS: Record<string, KanjiDecomposition> = {
  見: {
    kanji: '見',
    hanViet: 'KIẾN',
    primaryRadical: '見 (Kiến - 7 nét)',
    isSelfRadical: true,
    directComponents: [
      {
        radical: '目',
        hanViet: 'MỤC',
        meaning: 'Con mắt quan sát, thị giác',
        strokeCount: 5,
        actualPathCount: 5,
        pathIndices: [1, 2, 3, 4, 5],
        positionType: 'kanmuri',
        positionName: 'Phía trên (Kanmuri)',
        depth: 1,
      },
      {
        radical: '儿',
        hanViet: 'NHI',
        meaning: 'Tượng hình người đang đứng/bước đi, đôi chân người',
        strokeCount: 2,
        actualPathCount: 2,
        pathIndices: [6, 7],
        positionType: 'ashi',
        positionName: 'Phía dưới (Ashi)',
        depth: 1,
      },
    ],
    components: [
      {
        radical: '目',
        hanViet: 'MỤC',
        meaning: 'Con mắt quan sát, thị giác',
        strokeCount: 5,
        actualPathCount: 5,
        pathIndices: [1, 2, 3, 4, 5],
        positionType: 'kanmuri',
        positionName: 'Phía trên (Kanmuri)',
        depth: 1,
      },
      {
        radical: '儿',
        hanViet: 'NHI',
        meaning: 'Tượng hình người đang đứng/bước đi, đôi chân người',
        strokeCount: 2,
        actualPathCount: 2,
        pathIndices: [6, 7],
        positionType: 'ashi',
        positionName: 'Phía dưới (Ashi)',
        depth: 1,
      },
    ],
    mnemonicStory: 'Mắt to (目 - Mục) đặt trên đôi chân người đi (儿 - Nhi): Người đang hướng mắt trông thấy (見 - Kiến).',
  },
  待: {
    kanji: '待',
    hanViet: 'ĐÃI',
    primaryRadical: '彳 (Xích - 3 nét)',
    isSelfRadical: false,
    directComponents: [
      {
        radical: '彳',
        hanViet: 'XÍCH',
        meaning: 'Bước chân ngắn bên trái, hành trình đi lại',
        strokeCount: 3,
        actualPathCount: 3,
        pathIndices: [1, 2, 3],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền, nơi tôn nghiêm thanh tịnh',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [4, 5, 6, 7, 8, 9],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
        subComponents: [
          {
            radical: '土',
            hanViet: 'THỔ',
            meaning: 'Đất đai, thổ nhưỡng',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [4, 5, 6],
            positionType: 'kanmuri',
            positionName: 'Phía trên',
            depth: 2,
          },
          {
            radical: '寸',
            hanViet: 'THỐN',
            meaning: 'Một tấc, khuôn phép mực thước',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [7, 8, 9],
            positionType: 'ashi',
            positionName: 'Phía dưới',
            depth: 2,
          },
        ],
      },
    ],
    components: [
      {
        radical: '彳',
        hanViet: 'XÍCH',
        meaning: 'Bước chân ngắn bên trái, hành trình đi lại',
        strokeCount: 3,
        actualPathCount: 3,
        pathIndices: [1, 2, 3],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền, nơi tôn nghiêm',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [4, 5, 6, 7, 8, 9],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
        subComponents: [
          {
            radical: '土',
            hanViet: 'THỔ',
            meaning: 'Đất đai, thổ nhưỡng',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [4, 5, 6],
            positionType: 'kanmuri',
            positionName: 'Phía trên',
            depth: 2,
          },
          {
            radical: '寸',
            hanViet: 'THỐN',
            meaning: 'Một tấc, khuôn thước',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [7, 8, 9],
            positionType: 'ashi',
            positionName: 'Phía dưới',
            depth: 2,
          },
        ],
      },
    ],
    mnemonicStory: 'Bước chân (彳) dừng lại trước cửa Chùa (寺): Đứng chờ đợi (待 - Đãi) một ai đó.',
  },
  持: {
    kanji: '持',
    hanViet: 'TRÌ',
    primaryRadical: '扌 (Thủ - 3 nét)',
    isSelfRadical: false,
    directComponents: [
      {
        radical: '扌',
        variant: '手',
        hanViet: 'THỦ',
        meaning: 'Bàn tay nắm cầm, động tác bằng tay',
        strokeCount: 3,
        actualPathCount: 3,
        pathIndices: [1, 2, 3],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền, nơi tôn nghiêm thanh tịnh',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [4, 5, 6, 7, 8, 9],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
        subComponents: [
          {
            radical: '土',
            hanViet: 'THỔ',
            meaning: 'Đất đai',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [4, 5, 6],
            positionType: 'kanmuri',
            positionName: 'Phía trên',
            depth: 2,
          },
          {
            radical: '寸',
            hanViet: 'THỐN',
            meaning: 'Một tấc',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [7, 8, 9],
            positionType: 'ashi',
            positionName: 'Phía dưới',
            depth: 2,
          },
        ],
      },
    ],
    components: [
      {
        radical: '扌',
        variant: '手',
        hanViet: 'THỦ',
        meaning: 'Bàn tay nắm cầm',
        strokeCount: 3,
        actualPathCount: 3,
        pathIndices: [1, 2, 3],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [4, 5, 6, 7, 8, 9],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
      },
    ],
    mnemonicStory: 'Dùng Bàn tay (扌) giữ gìn kinh sách ở Chùa (寺): Cầm nắm, gìn giữ, duy trì (持 - Trì).',
  },
  特: {
    kanji: '特',
    hanViet: 'ĐẶC',
    primaryRadical: '牜 (Ngưu - 4 nét)',
    isSelfRadical: false,
    directComponents: [
      {
        radical: '牜',
        variant: '牛',
        hanViet: 'NGƯU',
        meaning: 'Con trâu, con bò quý dùng làm lễ vật',
        strokeCount: 4,
        actualPathCount: 4,
        pathIndices: [1, 2, 3, 4],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền, nơi tôn nghiêm thanh tịnh',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [5, 6, 7, 8, 9, 10],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
        subComponents: [
          {
            radical: '土',
            hanViet: 'THỔ',
            meaning: 'Đất đai',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [5, 6, 7],
            positionType: 'kanmuri',
            positionName: 'Phía trên',
            depth: 2,
          },
          {
            radical: '寸',
            hanViet: 'THỐN',
            meaning: 'Một tấc',
            strokeCount: 3,
            actualPathCount: 3,
            pathIndices: [8, 9, 10],
            positionType: 'ashi',
            positionName: 'Phía dưới',
            depth: 2,
          },
        ],
      },
    ],
    components: [
      {
        radical: '牜',
        variant: '牛',
        hanViet: 'NGƯU',
        meaning: 'Con trâu, con bò quý',
        strokeCount: 4,
        actualPathCount: 4,
        pathIndices: [1, 2, 3, 4],
        positionType: 'hen',
        positionName: 'Bên trái (Hen)',
        isPrimaryRadical: true,
        depth: 1,
      },
      {
        radical: '寺',
        hanViet: 'TỰ',
        meaning: 'Chùa chiền',
        strokeCount: 6,
        actualPathCount: 6,
        pathIndices: [5, 6, 7, 8, 9, 10],
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
      },
    ],
    mnemonicStory: 'Con trâu (牜) được dâng tế riêng tại Chùa (寺): Con vật đặc biệt, riêng biệt (特 - Đặc).',
  },
  能: {
    kanji: '能',
    hanViet: 'NĂNG',
    primaryRadical: '月 (Nguyệt / Nhục - 4 nét)',
    directComponents: [
      { radical: '月', hanViet: 'NGUYỆT / NHỤC', meaning: 'Cơ thể, bắp thịt, sức vóc', strokeCount: 4, positionType: 'hen', positionName: 'Bên trái (Hen)', depth: 1, isPrimaryRadical: true },
      { radical: '厶', hanViet: 'TƯ', meaning: 'Riêng tư, tự thân', strokeCount: 2, positionType: 'kanmuri', positionName: 'Giữa trên', depth: 1 },
      { radical: '匕', hanViet: 'CHỦY', meaning: 'Cái thìa, con dao nhỏ', strokeCount: 2, positionType: 'tsukuri', positionName: 'Trên phải', depth: 1 },
      { radical: '匕', hanViet: 'CHỦY', meaning: 'Cái thìa, con dao nhỏ', strokeCount: 2, positionType: 'ashi', positionName: 'Dưới phải', depth: 1 },
    ],
    components: [
      { radical: '月', hanViet: 'NGUYỆT / NHỤC', meaning: 'Cơ thể, thịt, sức vóc', strokeCount: 4, positionType: 'hen', positionName: 'Bên trái (Hen)', depth: 1, isPrimaryRadical: true },
      { radical: '厶', hanViet: 'TƯ', meaning: 'Riêng tư, tự thân', strokeCount: 2, positionType: 'kanmuri', positionName: 'Giữa trên', depth: 1 },
      { radical: '匕', hanViet: 'CHỦY', meaning: 'Cái thìa, con dao nhỏ', strokeCount: 2, positionType: 'tsukuri', positionName: 'Trên phải', depth: 1 },
      { radical: '匕', hanViet: 'CHỦY', meaning: 'Cái thìa, con dao nhỏ', strokeCount: 2, positionType: 'ashi', positionName: 'Dưới phải', depth: 1 },
    ],
    mnemonicStory: 'Dùng CƠ THỂ (月) và ý chí BẢN THÂN (厶) rèn luyện với 2 KHÍ CỤ (匕 匕) để khẳng định NĂNG LỰC (能).',
  },
  語: {
    kanji: '語',
    hanViet: 'NGỮ',
    primaryRadical: '言 (Ngôn - 7 nét)',
    directComponents: [
      { radical: '言', hanViet: 'NGÔN', meaning: 'Lời nói, ngôn ngữ', strokeCount: 7, positionType: 'hen', positionName: 'Bên trái (Hen)', depth: 1, isPrimaryRadical: true },
      {
        radical: '吾',
        hanViet: 'NGÔ',
        meaning: 'Ta, bản thân ta',
        strokeCount: 7,
        positionType: 'tsukuri',
        positionName: 'Bên phải (Tsukuri)',
        depth: 1,
        subComponents: [
          { radical: '五', hanViet: 'NGŨ', meaning: 'Số năm', strokeCount: 4, positionType: 'kanmuri', positionName: 'Phía trên', depth: 2 },
          { radical: '口', hanViet: 'KHẨU', meaning: 'Cái miệng', strokeCount: 3, positionType: 'ashi', positionName: 'Phía dưới', depth: 2 },
        ],
      },
    ],
    components: [
      { radical: '言', hanViet: 'NGÔN', meaning: 'Lời nói, ngôn ngữ', strokeCount: 7, positionType: 'hen', positionName: 'Bên trái (Hen)', depth: 1, isPrimaryRadical: true },
      { radical: '吾', hanViet: 'NGÔ', meaning: 'Ta, bản thân ta', strokeCount: 7, positionType: 'tsukuri', positionName: 'Bên phải (Tsukuri)', depth: 1 },
    ],
    mnemonicStory: 'Dùng LỜI NÓI (言) để biểu đạt chính BẢN THÂN TA (吾 = 五 + 口): Đó chính là NGÔN NGỮ (語).',
  },
};

/**
 * Tra cứu thông tin đầy đủ của bộ thủ theo ký tự hoặc biến thể
 */
export function findRadicalByChar(char: string): RadicalInfo | undefined {
  if (!char) return undefined;
  return RADICALS_LIST.find(
    (r) => r.character === char || (r.variant && r.variant.includes(char))
  );
}

/**
 * Tìm số thứ tự bộ thủ theo ký tự
 */
export function getRadicalNumber(char: string): number | null {
  const r = findRadicalByChar(char);
  return r ? r.number : null;
}

/**
 * Tìm hoặc tạo tự động bóc tách bộ thủ cho chữ Kanji bất kỳ
 */
export function getKanjiDecomposition(
  kanji: string,
  hanVietName?: string,
  svgContent?: string
): KanjiDecomposition {
  if (KANJI_DECOMPOSITIONS[kanji]) {
    return KANJI_DECOMPOSITIONS[kanji];
  }

  const resolvedHv = hanVietName || SINO_VIETNAMESE_MAP[kanji] || '';

  if (svgContent) {
    const parsed = extractSubElementsFromSvg(svgContent, kanji);
    const comps = parsed.directComponents.length > 0 ? parsed.directComponents : parsed.allComponents;
    if (comps.length > 0) {
      const storyParts = comps
        .filter((c) => c.meaning || c.hanViet)
        .map((c) => '[' + c.radical + (c.hanViet ? ' - ' + c.hanViet : '') + (c.meaning ? ': ' + c.meaning : '') + ']');

      return {
        kanji,
        hanViet: resolvedHv,
        primaryRadical:
          parsed.primaryRadicalName ||
          (comps[0]?.radical ? comps[0].radical + (comps[0].hanViet ? ' (' + comps[0].hanViet + ')' : '') : 'Cơ bản'),
        isSelfRadical: parsed.isSelfRadical,
        directComponents: parsed.directComponents,
        components: comps,
        mnemonicStory:
          'Ghi nhớ chữ ' + kanji + (resolvedHv ? ' (' + resolvedHv + ')' : '') + ' bằng cách ghép các bộ thủ: ' + storyParts.join(', ') + '.',
      };
    }
  }

  // Fallback: Kiểm tra xem chính chữ đó có phải là một trong 214 Bộ thủ không
  const selfRadical = RADICALS_LIST.find((r) => r.character === kanji);
  if (selfRadical) {
    return {
      kanji,
      hanViet: resolvedHv || selfRadical.hanViet,
      primaryRadical: selfRadical.character + ' (' + selfRadical.hanViet + ' - ' + selfRadical.strokeCount + ' nét)',
      isSelfRadical: true,
      directComponents: [
        {
          radical: kanji,
          hanViet: resolvedHv || selfRadical.hanViet,
          meaning: selfRadical.meaning,
          strokeCount: selfRadical.strokeCount,
          actualPathCount: selfRadical.strokeCount,
          isPrimaryRadical: true,
          positionType: 'center',
          positionName: 'Toàn phần',
          depth: 1,
        },
      ],
      components: [
        {
          radical: kanji,
          hanViet: resolvedHv || selfRadical.hanViet,
          meaning: selfRadical.meaning,
          strokeCount: selfRadical.strokeCount,
          actualPathCount: selfRadical.strokeCount,
          isPrimaryRadical: true,
          positionType: 'center',
          positionName: 'Toàn phần',
          depth: 1,
        },
      ],
      mnemonicStory: 'Chữ ' + kanji + (resolvedHv ? ' (' + resolvedHv + ')' : '') + ' là một trong 214 Bộ thủ Khang Hy độc lập: ' + selfRadical.meaning + '.',
    };
  }

  // Fallback scan against 214 Kangxi Radicals list (chỉ ghép nếu chữ CHỨA bộ thủ)
  const matchingRadicals = RADICALS_LIST.filter(
    (r) =>
      (r.character.length === 1 && kanji.includes(r.character)) ||
      (r.variant && r.variant.split('/').some((v) => kanji.includes(v.trim())))
  );

  const primaryRadical =
    matchingRadicals.length > 0
      ? matchingRadicals[0].character + ' (' + matchingRadicals[0].hanViet + ')'
      : 'Cơ bản';

  const components: RadicalComponent[] =
    matchingRadicals.length > 0
      ? matchingRadicals.slice(0, 3).map((r, idx) => ({
          radical: r.character,
          variant: r.variant,
          hanViet: r.hanViet,
          meaning: r.meaning,
          strokeCount: r.strokeCount,
          actualPathCount: r.strokeCount,
          positionType: r.positionType || (idx === 0 ? 'hen' : 'tsukuri'),
          positionName: r.positionName || (idx === 0 ? 'Bên trái' : 'Thành phần'),
          depth: 1,
          isPrimaryRadical: idx === 0,
        }))
      : [
          {
            radical: kanji,
            hanViet: resolvedHv,
            meaning: '',
            strokeCount: kanji.length,
            actualPathCount: kanji.length,
            positionType: 'center' as RadicalPositionType,
            positionName: 'Gốc',
            depth: 1,
            isPrimaryRadical: true,
          },
        ];

  return {
    kanji,
    hanViet: resolvedHv,
    primaryRadical,
    directComponents: components,
    components,
    mnemonicStory: 'Mẹo nhớ chữ ' + kanji + (resolvedHv ? ' (' + resolvedHv + ')' : '') + ': Kết hợp hình thái các bộ thủ để ghi nhớ lâu dài.',
  };
}
