import { CuratedRadicalStudyProfile } from '../types/radicalCluster';

/**
 * Curated 4-group study profiles — Batch 5 (Remaining Kangxi radicals #129–#174).
 * 35 profiles including major productive radicals: 肉(⺼), 自, 舟, 虫, 行, 襾(西), 走, 邑(阝), 酉, 里, 阜(阝), 長, 隹, 靑(青), 非.
 */
export const CURATED_RADICAL_PROFILES_BATCH_5: CuratedRadicalStudyProfile[] = [
  {
    radical: '肉',
    displayVariant: '⺼',
    theme: 'people',
    hanViet: 'NHỤC',
    coreMeaning: 'Miếng thịt, bộ phận cơ thể người (mắt nhìn giống 月!)',
    cognitiveTip:
      'BÍ QUYẾT CỰC LỚN: Khi bộ 肉 đứng bên trái/dưới biến thành 月 (nhục nguyệt)! Gặp 月 cạnh trái mà nói về cơ thể thì 99% là thịt: 腕 (cổ tay), 腹 (bụng), 胸 (ngực), 脳 (não), 肺 (phổi), 肌 (da), 胃 (dạ dày), 肩 (vai), 腰 (eo).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cơ thể con người, nội tạng và cảm nhận thể xác',
        items: [
          { kanji: '肉', formula: 'Chữ gốc', note: 'Thịt, cơ thể.', jlptFallback: 'N4' },
          { kanji: '肩', formula: '戸 + 月 (bờ vai)', note: 'Vai.', jlptFallback: 'N2' },
          { kanji: '胃', formula: '田 (túi đựng) + 月 (thịt)', note: 'Dạ dày.', jlptFallback: 'N2' },
          { kanji: '背', formula: '北 (quay lưng) + 月 (thịt)', note: 'Cái lưng, chiều cao.', jlptFallback: 'N3' },
          { kanji: '育', formula: 'Đứa trẻ + 月 (cơ thể lớn)', note: 'Nuôi dạy, giáo dục.', jlptFallback: 'N3' },
          { kanji: '能', formula: 'Con gấu khỏe (dáng ⺼)', note: 'Năng lực, khả năng.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cơ quan nội tạng, tay chân và da thịt',
        items: [
          { kanji: '腹', formula: '月 + 复 (âm フク)', note: 'Bụng.', jlptFallback: 'N2' },
          { kanji: '腕', formula: '月 + 宛 (âm ワン)', note: 'Cánh tay, tài năng.', jlptFallback: 'N2' },
          { kanji: '胸', formula: '月 + 匈 (âm キョウ)', note: 'Ngực, tấm lòng.', jlptFallback: 'N2' },
          { kanji: '脳', formula: '月 + 悩 rút gọn (âm ノウ)', note: 'Bộ não.', jlptFallback: 'N2' },
          { kanji: '腰', formula: '月 + 要 (âm ヨウ)', note: 'Vùng eo, hông.', jlptFallback: 'N2' },
          { kanji: '肌', formula: '月 + 几 (âm キ)', note: 'Làn da.', jlptFallback: 'N1' },
          { kanji: '肺', formula: '月 + 市 (âm ハイ)', note: 'Lá phổi.', jlptFallback: 'N1' },
          { kanji: '臓', formula: '月 + 蔵 (âm ゾウ)', note: 'Nội tạng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Béo, mập, thối rữa có mặt 肉',
        items: [
          { kanji: '腐', formula: '府 + 肉', note: 'Thối rữa, đậu phụ (豆腐).', jlptFallback: 'N2' },
          { kanji: '脱', formula: '月 + 兌', note: 'Cởi ra, thoát khỏi.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'So nghĩa để phân biệt 月 (Nhục – cơ thể) với 月 (Nguyệt – thời gian/ánh sáng)!',
        items: [
          { kanji: '朝', formula: 'Có mặt trăng + mặt trời sáng', note: 'Thuộc bộ 月 (Nguyệt) — buổi sáng.', trueRadical: '月', trueRadicalName: 'Nguyệt (月)', jlptFallback: 'N4' },
          { kanji: '明', formula: '日 + 月 (ánh sáng)', note: 'Thuộc bộ 日 (Nhật) — sáng rõ.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '臣',
    theme: 'people',
    hanViet: 'THẦN',
    coreMeaning: 'Con mắt cúi nhìn xuống → bề tôi trung thành, quan thần',
    cognitiveTip:
      'Gặp 臣 nghĩ đến quan lại, nhìn xuống (臨 — lâm trận/giám sát) hoặc ẩn mình (蔵 — cất giữ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bề tôi và quan sát từ trên cao',
        items: [
          { kanji: '臣', formula: 'Chữ gốc', note: 'Bề tôi, đại thần.', jlptFallback: 'N2' },
          { kanji: '臨', formula: '臣 (cúi nhìn) + 品 (đồ vật)', note: 'Đến nơi, lâm thời.', jlptFallback: 'N1' },
          { kanji: '臥', formula: '臣 + 人', note: 'Nằm xuống (ngoài Jōyō phổ biến).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Xuất hiện trong cụm 蔵, 臓, 堅, 賢',
        items: [
          { kanji: '蔵', formula: '艹 + 臧 (có 臣)', note: 'Kho chứa, cất giữ.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N2' },
          { kanji: '堅', formula: '臤 (có 臣) + 土', note: 'Vững chắc, kiên cố.', usageTag: 'Bộ chính là 土', jlptFallback: 'N1' },
          { kanji: '賢', formula: '臤 + 貝', note: 'Thông minh, khôn ngoan.', usageTag: 'Bộ chính là 貝', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 緊 (khẩn trương), 姫 (công chúa)',
        items: [
          { kanji: '緊', formula: '臤 + 糸', note: 'Căng thẳng, khẩn cấp.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 臣 (có ngăn vuông giữa) với 巨 (chữ thước vuông rỗng)',
        items: [
          { kanji: '巨', formula: 'Không có nét sổ dọc xuyên ngăn trên/dưới', note: 'Thuộc bộ 工 (Công) — to lớn.', trueRadical: '工', trueRadicalName: 'Công (工)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '自',
    theme: 'people',
    hanViet: 'TỰ',
    coreMeaning: 'Chiếc mũi (người Nhật chỉ mũi khi nói "tôi") → tự bản thân',
    cognitiveTip:
      'Có 2 vạch ngang trong (khác 白 chỉ 1 vạch!). Gặp 自 nghĩ đến bản thân, hơi thở mũi (息) hoặc mùi (臭)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bản thân, mũi ngửi và hơi thở',
        items: [
          { kanji: '自', formula: 'Hình chiếc mũi', note: 'Tự mình, từ.', jlptFallback: 'N4' },
          { kanji: '息', formula: '自 (mũi) + 心 (tim)', note: 'Hơi thở, nghỉ ngơi.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
          { kanji: '臭', formula: '自 (mũi) + 犬 (chó đánh hơi)', note: 'Mùi hôi, mùi vị.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cấu phần tạo 鼻 (cái mũi) và 暫',
        items: [
          { kanji: '鼻', formula: '自 + 田 + 廾', note: 'Cái mũi.', usageTag: 'Bộ riêng là 鼻', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 咱/夏/首 (đầu người)',
        items: [
          { kanji: '首', formula: 'Đầu tóc + 自 (mặt)', note: 'Cái cổ, đứng đầu.', usageTag: 'Bộ riêng là 首', jlptFallback: 'N4' },
          { kanji: '夏', formula: 'Chứa 自 ở thân (khuôn mặt)', note: 'Mùa hè.', usageTag: 'Bộ chính là 夊', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đếm gạch ngang bên trong: 自 = 2 gạch, 白 = 1 gạch!',
        items: [
          { kanji: '白', formula: 'Chỉ 1 vạch ngang trong', note: 'Thuộc bộ 白 (Bạch) — màu trắng.', trueRadical: '白', trueRadicalName: 'Bạch (白)', jlptFallback: 'N5' },
          { kanji: '目', formula: 'Không có nét phẩy nhỏ trên đỉnh', note: 'Thuộc bộ 目 (Mục) — con mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '至',
    theme: 'life',
    hanViet: 'CHÍ',
    coreMeaning: 'Mũi tên cắm xuống đất → đến nơi, đạt tới cùng cực',
    cognitiveTip:
      'Gặp 至 nghĩ đến đích đến, sự hoàn tất: 至 (đến), 致 (đưa đến), 到 (đến nơi), 室 (căn phòng — nơi đi tới nghỉ), 屋 (mái nhà), 倒 (đổ ngã).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đến nơi, dừng chân và đưa tới',
        items: [
          { kanji: '至', formula: 'Chữ gốc', note: 'Đến, cực kỳ.', jlptFallback: 'N1' },
          { kanji: '致', formula: '至 + 攵 (làm cho đến nơi)', note: 'Đạt tới, làm (kính ngữ).', jlptFallback: 'N1' },
          { kanji: '室', formula: '宀 + 至 (nơi trú chân)', note: 'Căn phòng.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N4' },
          { kanji: '屋', formula: '尸 + 至 (chỗ dừng nghỉ)', note: 'Ngôi nhà, cửa hiệu.', usageTag: 'Bộ chính là 尸', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm トウ / タオ trong 到, 倒',
        items: [
          { kanji: '到', formula: '至 + 刂 (âm トウ)', note: 'Đến nơi.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N2' },
          { kanji: '倒', formula: '亻 + 到 (âm トウ)', note: 'Ngã đổ, đánh bại.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 台/軽/握 (biến thể)',
        items: [
          { kanji: '握', formula: '扌 + 屋 (có 至)', note: 'Nắm giữ.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 台 (đáy là ô vuông 口, không phải 土)',
        items: [
          { kanji: '台', formula: 'Đáy là khung vuông 口', note: 'Thuộc bộ 口 (Khẩu) — bệ, cái máy.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '臼',
    theme: 'life',
    hanViet: 'CỐI',
    coreMeaning: 'Cái cối giã gạo rỗng lòng (dáng đôi tay nâng hai bên)',
    cognitiveTip:
      'Trong Jōyō hiện đại hay gặp biến thể ở đầu chữ 興 (hưng thịnh), 挙 (giơ lên), 旧 (cũ — bản rút gọn).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cối giã và nâng lên',
        items: [
          { kanji: '臼', formula: 'Chữ gốc', note: 'Cái cối.', jlptFallback: 'N1' },
          { kanji: '興', formula: 'Hai tay nâng vật cùng làm', note: 'Hưng thịnh, hứng thú.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp dạng biến thể ở 毀, 稲',
        items: [
          { kanji: '毀', formula: '臼 + 工 + 殳', note: 'Phá hủy.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 旧 (xưa cũ), 児 (trẻ nhỏ)',
        items: [
          { kanji: '旧', formula: '丨 + 日 (dạng gọn chữ 舊)', note: 'Cũ, trước đây.', usageTag: 'Bộ chính là 日', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 臼 (2 bên hở giữa) với 白 (liền giữa) và 日',
        items: [
          { kanji: '白', formula: 'Đường ngang nối liền hai bên', note: 'Thuộc bộ 白 (Bạch) — màu trắng.', trueRadical: '白', trueRadicalName: 'Bạch (白)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '舌',
    theme: 'people',
    hanViet: 'THIỆT',
    coreMeaning: 'Cái lưỡi thò ra khỏi miệng → nếm vị, lời nói, liếm',
    cognitiveTip:
      'Chỉ cần nhớ bộ tứ cực dễ đoán: 舌 (lưỡi), 話 (nói chuyện), 辞 (từ ngữ/từ chức), 乱 (loạn), 舎 (nhà nghỉ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cái lưỡi, lời nói và nghỉ chân',
        items: [
          { kanji: '舌', formula: '千 (lưỡi) + 口 (miệng)', note: 'Cái lưỡi.', jlptFallback: 'N1' },
          { kanji: '辞', formula: '舌 (lời nói) + 辛 (rạch ròi)', note: 'Từ vựng, từ chức.', jlptFallback: 'N3' },
          { kanji: '舎', formula: 'Mái nhà + 舌 biến thể', note: 'Nhà cửa, ký túc xá.', jlptFallback: 'N2' },
          { kanji: '乱', formula: '舌 + 乚 (bản gọn)', note: 'Loạn lạc.', usageTag: 'Bộ chính là 乙', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hoạt động nói/sống',
        items: [
          { kanji: '話', formula: '言 + 舌 (lời qua lưỡi)', note: 'Nói chuyện.', usageTag: 'Bộ chính là 言', jlptFallback: 'N5' },
          { kanji: '活', formula: '氵 + 舌 (âm カツ)', note: 'Hoạt động, sinh sống.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 館 (dinh thự — cạnh 食)',
        items: [
          { kanji: '敵', formula: '啇 (khác 舌!)', note: 'Kẻ địch.', usageTag: 'Bộ chính là 攴', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 舌 (trên là 千) với 古 (trên là 十)!',
        items: [
          { kanji: '古', formula: 'Đỉnh là 十 (không có phẩy nghiêng)', note: 'Thuộc bộ 口 (Khẩu) — cũ xưa.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N4' },
          { kanji: '吉', formula: 'Đỉnh là 士 (kẻ sĩ)', note: 'Thuộc bộ 口 (Khẩu) — tốt lành.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '舛',
    theme: 'people',
    hanViet: 'SUYỄN',
    coreMeaning: 'Hai bàn chân bước ngược chiều nhau → múa, sai lệch',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ tuyệt đẹp: 舞 (nhảy múa — người cầm tua múa bước chân 舛)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Điệu múa xoay chân',
        items: [
          { kanji: '舞', formula: '無 (đồ múa) + 舛 (bước chân múa)', note: 'Nhảy múa, sân khấu.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp ở 瞬 (chớp mắt — dáng giống)',
        items: [
          { kanji: '瞬', formula: '目 + 舜 (đáy có 舛)', note: 'Khoảnh khắc, chớp mắt.', usageTag: 'Bộ chính là 目', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ít gặp ngoài cụm 舞/瞬',
        items: [
          { kanji: '隣', formula: '阝 + 米 + 舛 (hàng xóm)', note: 'Bên cạnh, hàng xóm.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Nửa trái 舛 rất giống 夕',
        items: [
          { kanji: '多', formula: 'Hai chữ 夕 xếp chồng dọc', note: 'Thuộc bộ 夕 (Tịch) — nhiều.', trueRadical: '夕', trueRadicalName: 'Tịch (夕)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '舟',
    theme: 'life',
    hanViet: 'CHU',
    coreMeaning: 'Con thuyền gỗ → tàu thủy, hàng hải, vận chuyển',
    cognitiveTip:
      'Gặp 舟 bên trái là 100% liên quan thuyền bè, hàng hải, đi lại trên biển: 船 (tàu), 航 (hàng hải), 艇 (thuyền nhỏ), 艦 (chiến hạm), 盤 (khay/cái bàn), 般 (chung).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con thuyền và vận chuyển',
        items: [
          { kanji: '舟', formula: 'Chữ gốc', note: 'Thuyền nhỏ.', jlptFallback: 'N1' },
          { kanji: '船', formula: '舟 + 鉛 rút gọn', note: 'Tàu thủy.', jlptFallback: 'N3' },
          { kanji: '般', formula: '舟 + 殳 (quay thuyền/chở)', note: 'Chung, vận chuyển (一般).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các loại tàu và hải trình',
        items: [
          { kanji: '航', formula: '舟 + 亢 (âm コウ)', note: 'Hàng hải, hàng không.', jlptFallback: 'N2' },
          { kanji: '艦', formula: '舟 + 監 (âm カン)', note: 'Chiến hạm.', jlptFallback: 'N1' },
          { kanji: '艇', formula: '舟 + 廷 (âm テイ)', note: 'Thuyền, ca nô.', jlptFallback: 'N1' },
          { kanji: '舶', formula: '舟 + 白 (âm ハク)', note: 'Tàu lớn viễn dương.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở đỉnh chữ 盤 (đĩa) và 搬 (chuyển)',
        items: [
          { kanji: '搬', formula: '扌 + 般 (có 舟)', note: 'Vận chuyển.', usageTag: 'Bộ chính là 手', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 舟 (có chấm trên, ngang cắt giữa) với 月 (mặt trăng)',
        items: [
          { kanji: '月', formula: 'Không có chấm đỉnh, 2 ngang trong', note: 'Thuộc bộ 月 (Nguyệt) — mặt trăng.', trueRadical: '月', trueRadicalName: 'Nguyệt (月)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '艮',
    theme: 'other',
    hanViet: 'CẤN',
    coreMeaning: 'Quay mắt nhìn lại → dừng lại, kiên cố, gốc rễ',
    cognitiveTip:
      'Siêu hay làm âm phù コン / ガン / ギン! Thấy 艮 nghĩ ngay chuỗi chữ: 銀 (bạc), 根 (rễ), 限 (giới hạn), 眼 (con mắt), 退 (lùi), 良 (tốt).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tốt đẹp và rút lui',
        items: [
          { kanji: '良', formula: 'Vật chọn lọc tốt (dáng 艮)', note: 'Tốt lành.', jlptFallback: 'N3' },
          { kanji: '退', formula: '辶 + 艮 (quay lại lùi bước)', note: 'Rút lui, rời đi.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi chữ âm コン / ガン / ギン cực kỳ hữu ích!',
        items: [
          { kanji: '銀', formula: '金 + 艮 (âm ギン)', note: 'Bạc, ngân hàng.', usageTag: 'Bộ chính là 金', jlptFallback: 'N4' },
          { kanji: '根', formula: '木 + 艮 (âm コン)', note: 'Rễ cây, căn nguyên.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
          { kanji: '限', formula: '阝 + 艮 (âm ゲン)', note: 'Giới hạn.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N2' },
          { kanji: '眼', formula: '目 + 艮 (âm ガン)', note: 'Con mắt.', usageTag: 'Bộ chính là 目', jlptFallback: 'N2' },
          { kanji: '恨', formula: '忄 + 艮 (âm コン)', note: 'Oán hận.', usageTag: 'Bộ chính là 心', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 即, 既, 食',
        items: [
          { kanji: '食', formula: 'Mái 人 + 良/艮 (bát cơm)', note: 'Ăn uống.', usageTag: 'Bộ riêng là 食', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 艮 (không có chấm đỉnh) với 良 (có chấm trên đỉnh!)',
        items: [
          { kanji: '娘', formula: '女 + 良 (có chấm trên đỉnh)', note: 'Thuộc bộ 女 (Nữ) — con gái.', trueRadical: '女', trueRadicalName: 'Nữ (女)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '色',
    theme: 'other',
    hanViet: 'SẮC',
    coreMeaning: 'Màu sắc, sắc thái khuôn mặt, vẻ ngoài',
    cognitiveTip:
      'Quen thuộc ở mức N4: 色 (màu sắc). Cẩn thận đừng nhầm phần dưới là 巴 chứ không phải 巳.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Màu sắc và vẻ mặt',
        items: [
          { kanji: '色', formula: '人 (trên) + 巴 (dưới)', note: 'Màu sắc, sắc thái.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Xuất hiện ở 絶 (tuyệt đối — đứt lìa sắc tơ)',
        items: [
          { kanji: '絶', formula: '糸 + 色 (tơ đứt lìa)', note: 'Tuyệt đối, chấm dứt.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không nhiều chữ Jōyō khác chứa 色',
        items: [
          { kanji: '艶', formula: '豊 + 色 (ngoài nhóm N5–N2)', note: 'Bóng mượt, quyến rũ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phần đầu 色 là ク (khác 免 hay 兔)',
        items: [
          { kanji: '免', formula: 'Bên dưới là 儿 (hai chân)', note: 'Thuộc bộ 儿 (Nhi) — miễn trừ.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '虍',
    theme: 'nature',
    hanViet: 'HÔ',
    coreMeaning: 'Đầu và vằn da con hổ → uy mãnh, dữ dội, hư ảo',
    cognitiveTip:
      'Bao che trên trái của 虎 (con hổ), 虐 (ngược đãi), 虚 (hư ảo/trống rỗng), 虜 (tù binh), 慮 (suy nghĩ/lo lắng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sức mạnh hổ dữ và bóc lột',
        items: [
          { kanji: '虎', formula: '虍 + 儿 (chân hổ)', note: 'Con hổ.', jlptFallback: 'N1' },
          { kanji: '虐', formula: '虍 + móng vuốt', note: 'Ngược đãi, tàn bạo.', jlptFallback: 'N1' },
          { kanji: '虚', formula: '虍 + 丘 (đồi hoang)', note: 'Trống rỗng, hư ảo.', jlptFallback: 'N1' },
          { kanji: '虜', formula: '虍 + 男 (bắt giữ)', note: 'Tù binh.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dùng 虍 tạo dáng chữ suy tư/diễn trò',
        items: [
          { kanji: '慮', formula: '虍 + 思 (cân nhắc)', note: 'Suy xét, lo lắng.', usageTag: 'Bộ chính là 心', jlptFallback: 'N1' },
          { kanji: '劇', formula: '虍 + 豕 + 刂', note: 'Kịch, mãnh liệt.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 戯 (trò đùa)',
        items: [
          { kanji: '戯', formula: '虚 + 戈', note: 'Chơi đùa.', usageTag: 'Bộ chính là 戈', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 虍 (có đầu ⺊ và móc 乛) với 厂/广',
        items: [
          { kanji: '処', formula: 'Không có đầu 虍 ở đỉnh', note: 'Thuộc bộ 几 (Kỷ) — xử lý.', trueRadical: '几', trueRadicalName: 'Kỷ (几)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '虫',
    theme: 'nature',
    hanViet: 'TRÙNG',
    coreMeaning: 'Sâu bọ, côn trùng, rắn, cua, loài nhỏ',
    cognitiveTip:
      'Siêu dễ nhận diện! Gặp 虫 bên trái hay đáy là nghĩ ngay tới côn trùng, bò sát hoặc sinh vật nhỏ: 虫 (côn trùng), 蚊 (muỗi), 蛇 (rắn), 蜂 (ong), 虹 (cầu vồng — xưa coi như rồng rắn trên trời!), 蛍 (đom đóm).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sâu bọ, loài bò sát và mật ong',
        items: [
          { kanji: '虫', formula: 'Chữ gốc', note: 'Côn trùng, sâu bọ.', jlptFallback: 'N2' },
          { kanji: '蜜', formula: 'Mái + 虫 (mật ong)', note: 'Mật ong.', jlptFallback: 'N1' },
          { kanji: '蛍', formula: 'Lửa sáng + 虫', note: 'Con đom đóm.', jlptFallback: 'N1' },
          { kanji: '蚕', formula: '天 + 虫 (côn trùng trời ban)', note: 'Con tằm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Muỗi, rắn, ong, cầu vồng',
        items: [
          { kanji: '蚊', formula: '虫 + 文 (âm ブン)', note: 'Con muỗi.', jlptFallback: 'N1' },
          { kanji: '蛇', formula: '虫 + 它 (âm ダ)', note: 'Con rắn.', jlptFallback: 'N1' },
          { kanji: '蜂', formula: '虫 + 夆 (âm ホウ)', note: 'Con ong.', jlptFallback: 'N1' },
          { kanji: '虹', formula: '虫 + 工 (âm コウ)', note: 'Cầu vồng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 強 (mạnh), 風 (gió), 独 (độc lập)',
        items: [
          { kanji: '風', formula: '几 + 虫 (gió sinh côn trùng)', note: 'Gió, phong cách.', usageTag: 'Bộ riêng là 風', jlptFallback: 'N4' },
          { kanji: '強', formula: '弓 + 虫', note: 'Mạnh mẽ.', usageTag: 'Bộ chính là 弓', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 虫 với 中 (không có đáy hất chấm)',
        items: [
          { kanji: '中', formula: 'Chữ nhật xuyên thẳng không có đáy 厶', note: 'Thuộc bộ 丨 (Cổn) — bên trong.', trueRadical: '丨', trueRadicalName: 'Cổn (丨)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '血',
    theme: 'people',
    hanViet: 'HUYẾT',
    coreMeaning: 'Giọt máu rơi vào đĩa tế → máu, huyết thống, sinh mệnh',
    cognitiveTip:
      'Chính là cái đĩa 皿 có thêm 1 chấm máu trên đỉnh! Nhớ ngay cặp 血 (máu) và 衆 (đám đông — bản cổ có 血 ở đỉnh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Máu và huyết thống',
        items: [
          { kanji: '血', formula: '丶 (máu) + 皿 (đĩa)', note: 'Máu.', jlptFallback: 'N3' },
          { kanji: '衆', formula: '血 + 众 (nhóm người)', note: 'Đám đông, công chúng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn ít trong chữ hiện đại',
        items: [
          { kanji: '恤', formula: '忄 + 血 (xót thương)', note: 'Thương xót (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 盤/盟 (dùng 皿, không phải 血)',
        items: [
          { kanji: '盟', formula: '明 + 皿 (không phải 血)', note: 'Đồng minh.', usageTag: 'Bộ chính là 皿', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Có chấm trên đỉnh = 血 (máu); phẳng đỉnh = 皿 (đĩa)!',
        items: [
          { kanji: '皿', formula: 'Không có chấm phẩy trên đỉnh', note: 'Thuộc bộ 皿 (Mãnh) — cái đĩa.', trueRadical: '皿', trueRadicalName: 'Mãnh (皿)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '行',
    theme: 'life',
    hanViet: 'HÀNH',
    coreMeaning: 'Ngã tư đường lớn → đi lại, thực hiện, phố xá, bảo vệ',
    cognitiveTip:
      'Gồm 彳 (bên trái) + 亍 (bên phải) kẹp phần giữa! Cực dễ đoán: 行 (đi/làm), 街 (phố), 術 (kỹ thuật), 衛 (bảo vệ), 衝 (va chạm).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con đường, kỹ thuật và phố xá',
        items: [
          { kanji: '行', formula: 'Chữ gốc', note: 'Đi, thực hiện, hàng/dòng.', jlptFallback: 'N5' },
          { kanji: '街', formula: '彳 + 圭 + 亍', note: 'Con phố, khu phố.', jlptFallback: 'N2' },
          { kanji: '術', formula: '彳 + 术 + 亍', note: 'Kỹ thuật, nghệ thuật.', jlptFallback: 'N2' },
          { kanji: '衛', formula: '彳 + 韋 + 亍 (đi tuần canh)', note: 'Bảo vệ, vệ tinh.', jlptFallback: 'N2' },
          { kanji: '衝', formula: '彳 + 重 + 亍', note: 'Va chạm, xung đột.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Thước đo cân bằng',
        items: [
          { kanji: '衡', formula: '行 bao quanh 大 + 角', note: 'Cân bằng, thăng bằng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nửa trái 彳 đứng riêng làm 1 bộ lớn',
        items: [
          { kanji: '待', formula: '彳 + 寺 (nửa trái của 行)', note: 'Chờ đợi.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 行 (kẹp chữ giữa 彳 và 亍) với 彳 (chỉ đứng trái)',
        items: [
          { kanji: '後', formula: 'Chỉ có nửa trái 彳', note: 'Thuộc bộ 彳 (Xích) — phía sau.', trueRadical: '彳', trueRadicalName: 'Xích (彳)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '襾',
    displayVariant: '西',
    theme: 'other',
    hanViet: 'Á',
    coreMeaning: 'Cái nắp đậy úp xuống, phương Tây (tổ chim chiều tối)',
    cognitiveTip:
      'Trong Jōyō Kanji gần như chỉ gặp biến thể 西 (phía Tây) và 覀 (trên đầu): 西 (tây), 要 (cần thiết), 覆 (che phủ), 覇 (bá quyền).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Phương Tây, thiết yếu và che phủ',
        items: [
          { kanji: '西', formula: 'Chim về tổ lúc hoàng hôn', note: 'Hướng Tây.', jlptFallback: 'N5' },
          { kanji: '要', formula: '覀 + 女 (eo lưng/cốt yếu)', note: 'Cần thiết, trọng yếu.', jlptFallback: 'N3' },
          { kanji: '覆', formula: '覀 + 復 (úp phủ lại)', note: 'Bao phủ, lật ngược.', jlptFallback: 'N1' },
          { kanji: '覇', formula: '覀 + 革 + 月', note: 'Bá chủ, thống trị.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp ở cụm chữ chứa 覀 trên đỉnh',
        items: [
          { kanji: '票', formula: '覀 + 示 (tờ phiếu)', note: 'Phiếu bầu, vé.', usageTag: 'Bộ chính là 示', jlptFallback: 'N2' },
          { kanji: '腰', formula: '月 + 要', note: 'Vùng eo.', usageTag: 'Bộ chính là 肉', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 煙 (khói), 栗 (hạt dẻ)',
        items: [
          { kanji: '煙', formula: '火 + 覀 + 土', note: 'Khói.', usageTag: 'Bộ chính là 火', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 西 (đóng kín 4 cạnh) với 酒 (bên phải là 酉 — có thêm 1 vạch ngang!)',
        items: [
          { kanji: '酒', formula: 'Bên phải là 酉 (có thêm gạch ngang trong)', note: 'Thuộc bộ 酉 (Dậu) — rượu.', trueRadical: '酉', trueRadicalName: 'Dậu (酉)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '角',
    theme: 'nature',
    hanViet: 'GIÁC',
    coreMeaning: 'Cái sừng nhọn của động vật → góc cạnh, giải thích, sờ chạm',
    cognitiveTip:
      'Chỉ cần nhớ bộ ba siêu quan trọng: 角 (góc/sừng), 解 (giải thích — lấy dao mổ sừng bò!), 触 (chạm vào).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Góc cạnh, tháo gỡ và chạm tới',
        items: [
          { kanji: '角', formula: 'Chữ gốc', note: 'Góc, cái sừng.', jlptFallback: 'N3' },
          { kanji: '解', formula: '角 + 刀 + 牛 (tháo tách sừng bò)', note: 'Giải thích, tháo gỡ.', jlptFallback: 'N3' },
          { kanji: '触', formula: '角 + 蜀 (sừng va chạm)', note: 'Chạm vào, tiếp xúc.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ ghép hiếm gặp hơn',
        items: [
          { kanji: '確', formula: '石 + 隺 (không chứa 角)', note: 'Chắc chắn.', usageTag: 'Bộ chính là 石', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 衡 (thăng bằng)',
        items: [
          { kanji: '衡', formula: '行 + 角 + 大', note: 'Cân bằng.', usageTag: 'Bộ chính là 行', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 角 (có đầu ク) với 用 (đỉnh phẳng)',
        items: [
          { kanji: '用', formula: 'Đỉnh phẳng, không có ク', note: 'Thuộc bộ 用 (Dụng) — sử dụng.', trueRadical: '用', trueRadicalName: 'Dụng (用)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '谷',
    theme: 'nature',
    hanViet: 'CỐC',
    coreMeaning: 'Khe núi/thung lũng chảy nước → khoảng mở rộng',
    cognitiveTip:
      'Quen thuộc ở tên địa danh Nhật (渋谷 Shibuya) và chữ 欲 (ham muốn — lòng rộng như thung lũng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Thung lũng giữa hai sườn núi',
        items: [
          { kanji: '谷', formula: 'Nước chảy giữa vách núi', note: 'Thung lũng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ヨク / ゾク trong 欲, 浴, 俗, 容',
        items: [
          { kanji: '欲', formula: '谷 + 欠 (âm ヨク)', note: 'Ham muốn.', usageTag: 'Bộ chính là 欠', jlptFallback: 'N2' },
          { kanji: '浴', formula: '氵 + 谷 (âm ヨク)', note: 'Tắm.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
          { kanji: '容', formula: '宀 + 谷 (âm ヨウ)', note: 'Chứa đựng, dung mạo.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N2' },
          { kanji: '俗', formula: '亻 + 谷 (âm ゾク)', note: 'Phong tục, trần tục.', usageTag: 'Bộ chính là 人', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 裕 (dư dả)',
        items: [
          { kanji: '裕', formula: '衤 + 谷', note: 'Dư dả, rộng rãi.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 各 (đầu là 夂) và 名 (đầu là 夕)',
        items: [
          { kanji: '各', formula: 'Phần trên là 夂 (đi chậm)', note: 'Thuộc bộ 口 (Khẩu) — mỗi.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '豆',
    theme: 'nature',
    hanViet: 'ĐẬU',
    coreMeaning: 'Hạt đậu / cái mâm chân cao đựng lễ vật',
    cognitiveTip:
      'Gặp 豆 trong 豆 (đậu), 豊 (phong phú — mâm đầy!), 短 (ngắn), 登 (leo lên), 頭 (cái đầu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đồ dâng lễ và mùa màng bội thu',
        items: [
          { kanji: '豆', formula: 'Chữ gốc', note: 'Hạt đậu.', jlptFallback: 'N2' },
          { kanji: '豊', formula: '曲 (đầy ắp) + 豆 (mâm)', note: 'Phong phú, bội thu.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm トウ / ズ trong 頭, 闘, 短',
        items: [
          { kanji: '頭', formula: '豆 + 頁 (âm トウ/ズ)', note: 'Cái đầu.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N4' },
          { kanji: '短', formula: '矢 + 豆', note: 'Ngắn.', usageTag: 'Bộ chính là 矢', jlptFallback: 'N4' },
          { kanji: '登', formula: '癶 + 豆 (đưa chân lên bệ)', note: 'Leo lên, đăng ký.', usageTag: 'Bộ chính là 癶', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 樹 (cây cổ thụ)',
        items: [
          { kanji: '樹', formula: '木 + 壴 (có 豆) + 寸', note: 'Cây lớn.', usageTag: 'Bộ chính là 木', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 豆 với 亜 (không có 2 chấm dưới)',
        items: [
          { kanji: '亜', formula: 'Dáng khung đối xứng vuông', note: 'Thuộc bộ 二 (Nhị) — châu Á.', trueRadical: '二', trueRadicalName: 'Nhị (二)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '豕',
    theme: 'nature',
    hanViet: 'THỈ',
    coreMeaning: 'Con lợn/heo bốn chân ngắn',
    cognitiveTip:
      'Bí mật cực thú vị: chữ 家 (nhà) chính là 宀 (mái nhà) + 豕 (con lợn nuôi dưới mái — xưa nhà có nuôi heo mới là gia đình)! Cũng gặp ở 豚 (heo), 象 (voi), 豪 (hào hùng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lợn, voi và sự oai hùng',
        items: [
          { kanji: '豚', formula: '月 (thịt) + 豕 (heo)', note: 'Con heo, thịt heo.', jlptFallback: 'N2' },
          { kanji: '象', formula: 'Hình con voi vòi dài', note: 'Con voi, hình tượng.', jlptFallback: 'N2' },
          { kanji: '豪', formula: 'Mái cao + 豕', note: 'Hào hùng, xa hoa.', jlptFallback: 'N1' },
          { kanji: '家', formula: '宀 + 豕 (nuôi heo dưới mái)', note: 'Ngôi nhà, gia đình.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép mở rộng từ 象 / 隊',
        items: [
          { kanji: '像', formula: '亻 + 象 (âm ゾウ)', note: 'Bức tượng, hình ảnh.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
          { kanji: '隊', formula: '阝 + 豚 biến thể', note: 'Đội ngũ.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 縁 (duyên phận)',
        items: [
          { kanji: '縁', formula: '糸 + 彖 (có 豕)', note: 'Duyên phận, viền.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét cuối: 豕 (đáy không có nét đứng xuyên như 象 có đầu)',
        items: [
          { kanji: '犬', formula: 'Hình chữ 大 + chấm vai phải', note: 'Thuộc bộ 犬 (Khuyển) — con chó.', trueRadical: '犬', trueRadicalName: 'Khuyển (犬)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '豸',
    theme: 'nature',
    hanViet: 'TRÃI',
    coreMeaning: 'Loài thú săn mồi lưng dài (không có sừng)',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ hay gặp: 貌 (diện mạo, hình dáng — 年齢・容貌).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hình dáng và vẻ mặt',
        items: [
          { kanji: '貌', formula: '豸 + 兒 (vẻ ngoài thú/người)', note: 'Diện mạo, hình dáng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ tên thú hiếm gặp',
        items: [
          { kanji: '豹', formula: '豸 + 勺', note: 'Con báo (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Cấu phần cổ ít gặp',
        items: [
          { kanji: '墾', formula: '豸 + 艮 + 土 (khai hoang)', note: 'Khai khẩn.', usageTag: 'Bộ chính là 土', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 犭 (bộ Khuyển chỉ 3 nét gọn hơn)',
        items: [
          { kanji: '猫', formula: 'Bên trái là 犭 (chỉ 3 nét)', note: 'Thuộc bộ 犬 (Khuyển) — con mèo.', trueRadical: '犬', trueRadicalName: 'Khuyển (犭)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '赤',
    theme: 'nature',
    hanViet: 'XÍCH',
    coreMeaning: 'Màu đỏ của lửa hồng (土 + 火 biến dạng) → rực rỡ, tha thứ',
    cognitiveTip:
      'Chỉ cần nhớ cặp 赤 (màu đỏ — em bé sơ sinh 赤ちゃん) và 赦 (ân xá, tha thứ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Màu đỏ, sự ấm áp và tha thứ',
        items: [
          { kanji: '赤', formula: '大 + 火 (đỏ rực)', note: 'Màu đỏ.', jlptFallback: 'N5' },
          { kanji: '赦', formula: '赤 + 攵 (xóa bỏ tội đỏ)', note: 'Ân xá, tha thứ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp ở 跡 (dấu vết — mượn âm セキ)',
        items: [
          { kanji: '跡', formula: '足 + 亦 (gần dáng 赤)', note: 'Dấu vết.', usageTag: 'Bộ chính là 足', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ít gặp ngoài cụm âm セキ',
        items: [
          { kanji: '嚇', formula: '口 + 赤 + 赤 (dọa nạt)', note: 'Hăm dọa.', usageTag: 'Bộ chính là 口', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 赤 (đáy là đôi nét chéo + 2 chấm) với 亦',
        items: [
          { kanji: '恋', formula: 'Đỉnh là 亦 (không phải 赤)', note: 'Thuộc bộ 心 (Tâm) — tình yêu.', trueRadical: '心', trueRadicalName: 'Tâm (心)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '走',
    theme: 'life',
    hanViet: 'TẨU',
    coreMeaning: 'Vung tay sải bước chạy nhanh → vượt qua, đứng dậy, chạy trốn',
    cognitiveTip:
      'Luôn ôm góc TRÁI & ĐÁY chữ! Rất quen: 走 (chạy), 起 (thức dậy/xảy ra), 越 (vượt qua), 超 (siêu/vượt), 趣 (hứng thú), 赴 (lên đường).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chạy, đứng lên và vượt lên trước',
        items: [
          { kanji: '走', formula: 'Chữ gốc', note: 'Chạy.', jlptFallback: 'N4' },
          { kanji: '起', formula: '走 + 己 (bật dậy)', note: 'Thức dậy, xảy ra.', jlptFallback: 'N4' },
          { kanji: '越', formula: '走 + 戉 (vượt qua rào)', note: 'Vượt qua.', jlptFallback: 'N2' },
          { kanji: '超', formula: '走 + 召 (vượt xa)', note: 'Siêu, vượt mức.', jlptFallback: 'N2' },
          { kanji: '赴', formula: '走 + 卜', note: 'Tiến tới, nhậm chức.', jlptFallback: 'N1' },
          { kanji: '趣', formula: '走 + 取 (hướng về niềm vui)', note: 'Hứng thú, phong vị.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Xuất hiện ở 徒 (rút gọn đi bộ)',
        items: [
          { kanji: '徒', formula: '彳 + 走 (đi bộ)', note: 'Học trò, đi bộ.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không nhiều chữ khác mượn làm bộ phụ',
        items: [
          { kanji: '趙', formula: 'Họ Triệu cổ', note: 'Tên riêng.', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 走 (ôm lấy phần phải bên đáy) với 足 (đứng gọn bên trái)',
        items: [
          { kanji: '路', formula: 'Bên trái gọn là 足 (bàn chân)', note: 'Thuộc bộ 足 (Túc) — con đường.', trueRadical: '足', trueRadicalName: 'Túc (足)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '身',
    theme: 'people',
    hanViet: 'THÂN',
    coreMeaning: 'Thân thể con người (hình bụng mang bầu) → bản thân, bắn',
    cognitiveTip:
      'Chữ đơn 身 (cơ thể, bản thân — 出身) và quen trong 射 (bắn tên — ngày xưa nhầm mũi tên với thân).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cơ thể và bản thân',
        items: [
          { kanji: '身', formula: 'Chữ gốc', note: 'Thân thể, bản thân.', jlptFallback: 'N3' },
          { kanji: '射', formula: '身 + 寸 (kéo cung bắn)', note: 'Bắn tên, chiếu sáng.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp ở 謝 (cảm ơn/xin lỗi — mượn âm từ 射)',
        items: [
          { kanji: '謝', formula: '言 + 射 (có 身)', note: 'Cảm ơn, xin lỗi.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 窮 (cùng đường — thân co trong hang)',
        items: [
          { kanji: '窮', formula: '穴 + 身 + 弓', note: 'Cùng cực.', usageTag: 'Bộ chính là 穴', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 身 (có nét phẩy dài xuyên xuống) với 自',
        items: [
          { kanji: '自', formula: 'Đóng kín đáy phẳng', note: 'Thuộc bộ 自 (Tự) — bản thân.', trueRadical: '自', trueRadicalName: 'Tự (自)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '辛',
    theme: 'life',
    hanViet: 'TÂN',
    coreMeaning: 'Kim xăm tội nhân → cay đắng, vất vả, rạch ròi',
    cognitiveTip:
      'Vị cay (辛い = karai) và nỗi vất vả (辛い = tsurai)! Cũng gặp ở 辞 (từ chức/từ vựng), 幸 (hạnh phúc — khác nét đầu!).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cay đắng, vất vả và phân định rõ ràng',
        items: [
          { kanji: '辛', formula: 'Chữ gốc', note: 'Cay, vất vả.', jlptFallback: 'N2' },
          { kanji: '辞', formula: '舌 + 辛', note: 'Từ vựng, từ chức.', usageTag: 'Bộ chính là 舌', jlptFallback: 'N3' },
          { kanji: '弁', formula: 'Bản gọn của 辨/辯 (có 辛)', note: 'Phân biệt, phát ngôn.', usageTag: 'Bộ chính là 廾', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong 親, 新 (chứa phần 立+木 gần 辛)',
        items: [
          { kanji: '宰', formula: '宀 + 辛', note: 'Chủ trì, tể tướng.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 壁 (bức tường), 避 (tránh)',
        items: [
          { kanji: '避', formula: '辶 + 辟 (chứa 辛)', note: 'Né tránh.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N2' },
          { kanji: '壁', formula: '辟 (chứa 辛) + 土', note: 'Bức tường.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'CỰC DỄ NHẦM: 辛 (cay/khổ — đỉnh là 立) vs 幸 (hạnh phúc — đỉnh là 土)!',
        items: [
          { kanji: '幸', formula: 'Đỉnh chữ là 土 (dấu thập)', note: 'Thuộc bộ 干 (Can) — hạnh phúc.', trueRadical: '干', trueRadicalName: 'Can (干)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '辰',
    theme: 'nature',
    hanViet: 'THẦN',
    coreMeaning: 'Vỏ sò làm cuốc nông nghiệp → làm nông, chấn động, giờ Thìn',
    cognitiveTip:
      'Gốc của chữ 農 (nông nghiệp)! Cũng làm âm phù trong 振 (vẫy/rung), 震 (động đất), 唇 (môi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Làm nông, cày xới đất đai',
        items: [
          { kanji: '農', formula: '曲 + 辰 (dụng cụ nông nghiệp)', note: 'Nông nghiệp.', jlptFallback: 'N3' },
          { kanji: '辱', formula: '辰 + 寸 (xấu hổ)', note: 'Sỉ nhục.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi chữ âm シン siêu dễ thuộc!',
        items: [
          { kanji: '振', formula: '扌 + 辰 (âm シン)', note: 'Vẫy, rung, chuyển khoản.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
          { kanji: '震', formula: '雨 + 辰 (âm シン)', note: 'Động đất, run.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N2' },
          { kanji: '唇', formula: '辰 + 口 (âm シン)', note: 'Đôi môi.', usageTag: 'Bộ chính là 口', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 晨 (sáng sớm)',
        items: [
          { kanji: '濃', formula: '氵 + 農 (chứa 辰)', note: 'Đậm đặc.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm đáy 辰 với 衣 (khác nét trái)',
        items: [
          { kanji: '衣', formula: 'Có chấm đỉnh 亠, không có vách 厂', note: 'Thuộc bộ 衣 (Y) — quần áo.', trueRadical: '衣', trueRadicalName: 'Y (衣)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '邑',
    displayVariant: '阝 (Phải)',
    theme: 'life',
    hanViet: 'ẤP',
    coreMeaning: 'Làng xóm, thành thị, khu vực, đất đai',
    cognitiveTip:
      'MẸO PHÂN BIỆT 阝 TRÁI vs 阝 PHẢI: Đứng BÊN PHẢI = 邑 (Ấp – thành phố, vùng đất: 都, 部, 郡, 郊, 郵, 郷)! Còn đứng bên trái là 阜 (gò đất/dốc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đô thị, bộ phận và quê hương',
        items: [
          { kanji: '都', formula: '者 + 阝 (thành phố lớn)', note: 'Thủ đô, đô thị.', jlptFallback: 'N4' },
          { kanji: '部', formula: '立/口 + 阝 (khu vực phân chia)', note: 'Bộ phận, phòng ban.', jlptFallback: 'N3' },
          { kanji: '郡', formula: '君 + 阝', note: 'Quận, huyện.', jlptFallback: 'N1' },
          { kanji: '郷', formula: 'Hai người ngồi ăn + 阝', note: 'Quê hương.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vùng ngoại ô, bưu điện và dinh thự',
        items: [
          { kanji: '郊', formula: '交 + 阝 (âm コウ)', note: 'Ngoại ô.', jlptFallback: 'N1' },
          { kanji: '郵', formula: '垂 + 阝 (âm ユウ)', note: 'Bưu điện.', jlptFallback: 'N2' },
          { kanji: '邪', formula: '牙 + 阝', note: 'Tà ác, cản trở.', jlptFallback: 'N2' },
          { kanji: '郎', formula: '良 + 阝', note: 'Chàng trai (tên riêng).', jlptFallback: 'N1' },
          { kanji: '邸', formula: '氐 + 阝', note: 'Dinh thự.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không đứng bên trái (trái là 阜)',
        items: [
          { kanji: '郭', formula: '享 + 阝 (tường ngoài thành)', note: 'Vòng thành.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đứng BÊN TRÁI là 阜 (gò đất/dốc), KHÁC 邑 (bên phải = thành phố)!',
        items: [
          { kanji: '阪', formula: '阝 nằm bên TRÁI (bộ 阜)', note: 'Thuộc bộ 阜 (Phụ) — con dốc.', trueRadical: '阜', trueRadicalName: 'Phụ (阝 trái)', jlptFallback: 'N2' },
          { kanji: '防', formula: '阝 nằm bên TRÁI (bộ 阜)', note: 'Thuộc bộ 阜 (Phụ) — phòng ngừa.', trueRadical: '阜', trueRadicalName: 'Phụ (阝 trái)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '酉',
    theme: 'life',
    hanViet: 'DẬU',
    coreMeaning: 'Bình gốm ủ men rượu → rượu, lên men, hương vị, say',
    cognitiveTip:
      'Gặp 酉 là nghĩ ngay đến rượu, men, vị chua/chát, phân phối (như rót rượu): 酒 (rượu), 酔 (say), 配 (phân phát), 酸 (axit/chua), 醸 (ủ men), 医 (cũ là y rượu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Rượu, say sưa và chia đều',
        items: [
          { kanji: '酒', formula: '氵 + 酉 (chất lỏng lên men)', note: 'Rượu.', jlptFallback: 'N4' },
          { kanji: '配', formula: '酉 + 己 (rót rượu chia)', note: 'Phân phát, giao hàng.', jlptFallback: 'N3' },
          { kanji: '酔', formula: '酉 + 卒', note: 'Say rượu, say xe.', jlptFallback: 'N2' },
          { kanji: '酌', formula: '酉 + 勺 (gáo múc rượu)', note: 'Rót rượu, thông cảm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vị chua, ủ men, tàn nhẫn',
        items: [
          { kanji: '酸', formula: '酉 + 夋 (âm サン)', note: 'Chua, axit.', jlptFallback: 'N2' },
          { kanji: '酪', formula: '酉 + 各 (âm ラク)', note: 'Chế phẩm sữa.', jlptFallback: 'N1' },
          { kanji: '醸', formula: '酉 + 襄 (âm ジョウ)', note: 'Ủ rượu, gây ra.', jlptFallback: 'N1' },
          { kanji: '酷', formula: '酉 + 告 (âm コク)', note: 'Khắc nghiệt.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 尊 (tôn kính — dâng rượu 2 tay)',
        items: [
          { kanji: '尊', formula: '酋 (có 酉) + 寸', note: 'Tôn kính.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 酉 (CÓ vạch ngang bên trong) với 西 (hướng Tây — không có vạch ngang)!',
        items: [
          { kanji: '西', formula: 'Không có nét ngang phụ bên trong', note: 'Thuộc bộ 襾 (Á) — hướng Tây.', trueRadical: '襾', trueRadicalName: 'Á (西)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '釆',
    theme: 'other',
    hanViet: 'BIỆN',
    coreMeaning: 'Dấu móng thú phân biệt rõ → tách ra, giải thích',
    cognitiveTip:
      'Gần giống 米 (gạo) nhưng đỉnh là nét phẩy nghiêng! Chỉ cần nhớ 2 chữ: 采 (hái/chọn) và 釈 (giải thích).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chọn lựa và giải nghĩa',
        items: [
          { kanji: '釈', formula: '釆 + 尺 (gỡ rối ý nghĩa)', note: 'Giải thích, phóng thích.', jlptFallback: 'N1' },
          { kanji: '采', formula: '爫 + 木 (gần bộ 釆)', note: 'Vẻ đẹp, chọn lựa.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn dùng ở 番 (phiên trực — dấu chân trên ruộng)',
        items: [
          { kanji: '番', formula: '釆 + 田 (mượn dáng)', note: 'Số thứ tự, lượt.', usageTag: 'Bộ chính là 田', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 審 (thẩm phán)',
        items: [
          { kanji: '審', formula: '宀 + 番', note: 'Xem xét, xét xử.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 米 (đỉnh là 2 chấm đối xứng) và 来 (đỉnh là ngang)',
        items: [
          { kanji: '米', formula: 'Đỉnh có 2 chấm rời đối xứng', note: 'Thuộc bộ 米 (Mễ) — hạt gạo.', trueRadical: '米', trueRadicalName: 'Mễ (米)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '里',
    theme: 'life',
    hanViet: 'LÝ',
    coreMeaning: 'Ruộng (田) + đất (土) → làng xóm, dặm đường, đo lường',
    cognitiveTip:
      'Gồm 4 chữ trụ cột cực quen thuộc: 里 (làng), 重 (nặng/chồng), 野 (cánh đồng), 量 (đo lường).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Làng quê, trọng lượng và cánh đồng',
        items: [
          { kanji: '里', formula: '田 + 土', note: 'Làng, dặm (đo khoảng cách).', jlptFallback: 'N2' },
          { kanji: '重', formula: 'Người vác túi nặng đứng trên đất', note: 'Nặng, quan trọng, chồng.', jlptFallback: 'N4' },
          { kanji: '野', formula: '里 + 予 (cánh đồng ngoài làng)', note: 'Cánh đồng, lĩnh vực.', jlptFallback: 'N4' },
          { kanji: '量', formula: '日 + 里 (cân đo)', note: 'Số lượng, đo lường.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm リ trong 理, 埋, 鯉',
        items: [
          { kanji: '理', formula: '王 + 里 (âm リ)', note: 'Lý do, nguyên lý.', usageTag: 'Bộ chính là 玉', jlptFallback: 'N4' },
          { kanji: '埋', formula: '土 + 里 (âm マイ)', note: 'Chôn lấp.', usageTag: 'Bộ chính là 土', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 裏 (mặt trong), 黒 (màu đen)',
        items: [
          { kanji: '裏', formula: '衣 tách đôi ôm 里', note: 'Mặt sau, bên trong.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 里 (đáy là 土) với 果 (đáy là 木)!',
        items: [
          { kanji: '果', formula: 'Bên dưới là 木 (cây gỗ)', note: 'Thuộc bộ 木 (Mộc) — kết quả, trái cây.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '阜',
    displayVariant: '阝 (Trái)',
    theme: 'nature',
    hanViet: 'PHỤ',
    coreMeaning: 'Gò đất bậc thang → dốc, cầu thang, phòng thủ, địa hình',
    cognitiveTip:
      'MẸO PHÂN BIỆT 阝 TRÁI vs 阝 PHẢI: Đứng BÊN TRÁI = 阜 (Phụ – gò đất, bậc thang, cản trở: 阪, 陸, 陽, 陰, 降, 防, 険, 階, 際, 駅)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sườn dốc, lên xuống, nắng/bóng và tầng bậc',
        items: [
          { kanji: '阪', formula: '阝 + 反 (con dốc — 大阪)', note: 'Con dốc.', jlptFallback: 'N2' },
          { kanji: '降', formula: '阝 + 夅 (bước xuống gò)', note: 'Xuống, rơi (mưa/tuyết).', jlptFallback: 'N3' },
          { kanji: '陽', formula: '阝 + 昜 (sườn núi đón nắng)', note: 'Mặt trời, dương.', jlptFallback: 'N3' },
          { kanji: '陰', formula: '阝 + 阴 (sườn núi râm)', note: 'Bóng râm, âm.', jlptFallback: 'N1' },
          { kanji: '階', formula: '阝 + 皆 (bậc thang)', note: 'Tầng lầu.', jlptFallback: 'N3' },
          { kanji: '防', formula: '阝 + 方 (đắp đê ngăn)', note: 'Phòng chống.', jlptFallback: 'N2' },
          { kanji: '険', formula: '阝 + 僉 (núi cao cheo leo)', note: 'Nguy hiểm.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Đất liền, giới hạn, ranh giới và tiếp giáp',
        items: [
          { kanji: '陸', formula: '阝 + 坴 (âm リク)', note: 'Đất liền.', jlptFallback: 'N2' },
          { kanji: '限', formula: '阝 + 艮 (âm ゲン)', note: 'Giới hạn.', jlptFallback: 'N2' },
          { kanji: '際', formula: '阝 + 祭 (âm サイ)', note: 'Khi, quốc tế, ranh giới.', jlptFallback: 'N3' },
          { kanji: '院', formula: '阝 + 完 (âm イン)', note: 'Bệnh viện, viện.', jlptFallback: 'N4' },
          { kanji: '隊', formula: '阝 + 豚 biến thể', note: 'Đội, đoàn.', jlptFallback: 'N2' },
          { kanji: '除', formula: '阝 + 余 (âm ジョ)', note: 'Loại bỏ, trừ.', jlptFallback: 'N2' },
          { kanji: '隣', formula: '阝 + 粦', note: 'Hàng xóm, bên cạnh.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ 随, 隠, 隔 cũng mang 阝 trái',
        items: [
          { kanji: '隠', formula: '阝 + 隱 rút gọn', note: 'Ẩn giấu.', jlptFallback: 'N1' },
          { kanji: '隔', formula: '阝 + 鬲', note: 'Ngăn cách.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đứng BÊN PHẢI là 邑 (thành phố/khu vực), KHÁC 阜 (bên trái = gò đất)!',
        items: [
          { kanji: '部', formula: '阝 nằm bên PHẢI (bộ 邑)', note: 'Thuộc bộ 邑 (Ấp) — bộ phận.', trueRadical: '邑', trueRadicalName: 'Ấp (阝 phải)', jlptFallback: 'N3' },
          { kanji: '都', formula: '阝 nằm bên PHẢI (bộ 邑)', note: 'Thuộc bộ 邑 (Ấp) — đô thị.', trueRadical: '邑', trueRadicalName: 'Ấp (阝 phải)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '長',
    theme: 'other',
    hanViet: 'TRƯỜNG / TRƯỞNG',
    coreMeaning: 'Tóc dài bay → dài lâu, phát triển, người đứng đầu',
    cognitiveTip:
      'Quen thuộc ở mức N5: 長 (dài, trưởng — 社長). Cũng là âm phù tạo nên 張 (căng ra), 帳 (sổ ghi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dài lâu và lãnh đạo',
        items: [
          { kanji: '長', formula: 'Chữ gốc', note: 'Dài, đứng đầu.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm チョウ trong 張, 帳',
        items: [
          { kanji: '張', formula: '弓 + 長 (âm チョウ)', note: 'Căng ra, mở.', usageTag: 'Bộ chính là 弓', jlptFallback: 'N3' },
          { kanji: '帳', formula: '巾 + 長 (âm チョウ)', note: 'Cuốn sổ.', usageTag: 'Bộ chính là 巾', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Rất hiếm xuất hiện làm cấu phần khác',
        items: [
          { kanji: '髪', formula: 'Đỉnh 長/髟 (tóc dài)', note: 'Mái tóc.', usageTag: 'Bộ chính là 髟', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 髪 (chữ tóc có bộ 髟 gồm 長 + 彡)',
        items: [
          { kanji: '衣', formula: 'Không có tầng bậc ngang trên', note: 'Thuộc bộ 衣 (Y) — quần áo.', trueRadical: '衣', trueRadicalName: 'Y (衣)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '隶',
    theme: 'life',
    hanViet: 'ĐÃI',
    coreMeaning: 'Tay vươn ra bắt giữ từ phía sau → phụ thuộc, nô lệ',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ duy nhất: 隷 (lệ thuộc, nô lệ — 奴隷).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bắt giữ và phụ thuộc',
        items: [
          { kanji: '隷', formula: '示/士 + 隶', note: 'Lệ thuộc, nô lệ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Không có thêm chữ Jōyō phổ biến',
        items: [
          { kanji: '逮', formula: '辶 + 隶 (bắt giữ)', note: 'Bắt giữ (逮捕).', usageTag: 'Bộ chính là 辶', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 康 (khỏe mạnh — dáng gần 隶)',
        items: [
          { kanji: '康', formula: '广 + 隶 (dáng lọc gạo)', note: 'Khỏe mạnh (健康).', usageTag: 'Bộ chính là 广', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 隶 với 聿 (bút lông) hay 水',
        items: [
          { kanji: '建', formula: 'Bên trong là 聿 (tay cầm bút)', note: 'Thuộc bộ 廴 (Dẫn) — xây dựng.', trueRadical: '廴', trueRadicalName: 'Dẫn (廴)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '隹',
    theme: 'nature',
    hanViet: 'CHUY',
    coreMeaning: 'Con chim nhỏ đuôi ngắn → bay tụ, rời đi, khó khăn',
    cognitiveTip:
      'Siêu năng suất ở N4–N1! Cứ thấy 隹 (nhiều vạch ngang như lông chim) nghĩ ngay đến đàn chim: 集 (tụ tập trên cây), 離 (bay xa), 難 (khó), 雑 (pha tạp), 雄 (con đực), 雅 (nhã nhặn), 雇 (thuê).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tụ họp, chia lìa và chim muông',
        items: [
          { kanji: '集', formula: '隹 (chim) + 木 (cây)', note: 'Tập trung, sưu tầm.', jlptFallback: 'N4' },
          { kanji: '離', formula: '离 + 隹 (chim bay xa)', note: 'Rời xa, tách ra.', jlptFallback: 'N2' },
          { kanji: '雑', formula: '九 + 木 + 隹 (pha trộn)', note: 'Tạp chí, phức tạp.', jlptFallback: 'N3' },
          { kanji: '難', formula: 'Đất khô + 隹 (chim gặp khó)', note: 'Khó khăn.', jlptFallback: 'N3' },
          { kanji: '雄', formula: '厷 + 隹 (chim trống)', note: 'Con đực, anh hùng.', jlptFallback: 'N1' },
          { kanji: '雅', formula: '牙 + 隹', note: 'Thanh nhã.', jlptFallback: 'N1' },
          { kanji: '雇', formula: '戸 + 隹', note: 'Thuê nhân công.', jlptFallback: 'N2' },
          { kanji: '隻', formula: '隹 + 又 (1 con chim trong tay)', note: 'Một chiếc (tàu), đơn lẻ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm スイ / イ trong 進, 準, 誰',
        items: [
          { kanji: '進', formula: '辶 + 隹 (chim bay thẳng tới)', note: 'Tiến lên.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N4' },
          { kanji: '準', formula: '氵 + 隹 + 十', note: 'Chuẩn bị, tiêu chuẩn.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
          { kanji: '誰', formula: '言 + 隹 (âm スイ)', note: 'Ai vậy?.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 確 (chắc chắn), 曜 (thứ trong tuần)',
        items: [
          { kanji: '曜', formula: '日 + 羽 + 隹', note: 'Thứ trong tuần.', usageTag: 'Bộ chính là 日', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 隹 (chỉ có 4 vạch ngang gọn) với 住 (bộ 亻 + 主)!',
        items: [
          { kanji: '住', formula: '亻 + 主 (chỉ 3 vạch ngang, có chấm)', note: 'Thuộc bộ 人 (Nhân) — cư trú.', trueRadical: '人', trueRadicalName: 'Nhân (亻)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '靑',
    displayVariant: '青',
    theme: 'nature',
    hanViet: 'THANH',
    coreMeaning: 'Màu xanh biếc của cây cỏ, bầu trời → thanh xuân, trong sạch',
    cognitiveTip:
      'Âm phù SIÊU NĂNG SUẤT (âm セイ / ショウ)! Nhớ ngay cả chùm chữ: 青 (xanh), 晴 (nắng), 清 (trong sạch), 精 (tinh túy), 静 (yên tĩnh), 請 (thỉnh cầu), 情 (tình cảm)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Màu xanh và sự tĩnh lặng',
        items: [
          { kanji: '青', formula: '生 (cỏ) + 円/丹 (màu)', note: 'Màu xanh dương/lá.', jlptFallback: 'N4' },
          { kanji: '静', formula: '青 + 争', note: 'Yên tĩnh.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi chữ âm セイ / ショウ cực dễ nhớ!',
        items: [
          { kanji: '晴', formula: '日 + 青 (âm セイ)', note: 'Trời nắng đẹp.', usageTag: 'Bộ chính là 日', jlptFallback: 'N3' },
          { kanji: '清', formula: '氵 + 青 (âm セイ)', note: 'Trong sạch.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
          { kanji: '精', formula: '米 + 青 (âm セイ)', note: 'Tinh túy, tinh thần.', usageTag: 'Bộ chính là 米', jlptFallback: 'N2' },
          { kanji: '請', formula: '言 + 青 (âm セイ)', note: 'Yêu cầu, xin phép.', usageTag: 'Bộ chính là 言', jlptFallback: 'N2' },
          { kanji: '情', formula: '忄 + 青 (âm ジョウ)', note: 'Tình cảm, thông tin.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 猜/靖 (hiếm dùng)',
        items: [
          { kanji: '鯖', formula: '魚 + 青 (cá thu xanh)', note: 'Cá thu (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm phần trên 青 (chứa 3 ngang) với 主 hay 土',
        items: [
          { kanji: '春', formula: 'Phần trên là 三 + 人 (mùa xuân)', note: 'Thuộc bộ 日 (Nhật) — mùa xuân.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '非',
    theme: 'other',
    hanViet: 'PHI',
    coreMeaning: 'Hai cánh quay ngược nhau → sai trái, không phải, phản đối',
    cognitiveTip:
      'Vừa mang nghĩa phủ định/buồn bã (非, 悲, 罪), vừa là âm phù cực khỏe âm ハイ cho 排 (loại trừ), 輩 (tiền bối), 扉 (cánh cửa), 俳 (Haiku).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sai trái và nỗi buồn',
        items: [
          { kanji: '非', formula: 'Chữ gốc', note: 'Không phải, sai trái (非常).', jlptFallback: 'N3' },
          { kanji: '悲', formula: '非 (trái ngược) + 心 (lòng)', note: 'Buồn bã.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
          { kanji: '罪', formula: '罒 + 非 (vướng lưới vì sai)', note: 'Tội lỗi.', usageTag: 'Bộ chính là 网', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi âm ハイ cực hay gặp!',
        items: [
          { kanji: '排', formula: '扌 + 非 (âm ハイ)', note: 'Bài trừ, xả thải.', usageTag: 'Bộ chính là 手', jlptFallback: 'N1' },
          { kanji: '輩', formula: '非 + 車 (âm ハイ)', note: 'Thế hệ (先輩).', usageTag: 'Bộ chính là 車', jlptFallback: 'N2' },
          { kanji: '俳', formula: '亻 + 非 (âm ハイ)', note: 'Diễn viên, thơ Haiku.', usageTag: 'Bộ chính là 人', jlptFallback: 'N1' },
          { kanji: '扉', formula: '戸 + 非 (âm ヒ)', note: 'Cánh cửa.', usageTag: 'Bộ chính là 戸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 批判 (không chứa 非 — đó là 比!)',
        items: [
          { kanji: '飛', formula: 'Dáng cánh chim (không phải 非)', note: 'Bay.', usageTag: 'Bộ riêng là 飛', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét ngang 2 bên: 非 đối xứng ngang đều, 北 quay cong lưng!',
        items: [
          { kanji: '北', formula: 'Hai đường cong đối lưng nhau', note: 'Thuộc bộ 匕 (Chủy) — hướng Bắc.', trueRadical: '匕', trueRadicalName: 'Chủy (匕)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
];
