import { CuratedRadicalStudyProfile } from '../types/radicalCluster';

/**
 * Curated 4-group study profiles — Batch 6 (Final Kangxi radicals #175–#214).
 * 38 profiles completing 214/214 (100%) coverage of all Kangxi radicals.
 */
export const CURATED_RADICAL_PROFILES_BATCH_6: CuratedRadicalStudyProfile[] = [
  {
    radical: '面',
    theme: 'people',
    hanViet: 'DIỆN',
    coreMeaning: 'Khuôn mặt, bề mặt phẳng, phương diện',
    cognitiveTip:
      'Tượng hình khuôn mặt đóng khung. Dùng trực tiếp ở mức N4: 面 (mặt, diện tích, 面白い).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khuôn mặt và bề mặt',
        items: [
          { kanji: '面', formula: 'Chữ gốc', note: 'Khuôn mặt, bề mặt, phương diện.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm メン trong 麺 (mì — rút gọn của 麵)',
        items: [
          { kanji: '麺', formula: '麦 + 面 (âm メン)', note: 'Sợi mì (ラーメン).', usageTag: 'Bộ chính là 麥', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ít xuất hiện làm cấu phần phụ khác',
        items: [
          { kanji: '画', formula: 'Khung vẽ khác với 面', note: 'Bức tranh.', usageTag: 'Bộ chính là 田', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 面 (có ô vuông giữa nhiều nét) với 而 (chỉ 2 vạch sổ)',
        items: [
          { kanji: '耐', formula: 'Bên trái là 而 (không có khung đáy kín)', note: 'Thuộc bộ 而 (Nhi) — chịu đựng.', trueRadical: '而', trueRadicalName: 'Nhi (而)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '革',
    theme: 'life',
    hanViet: 'CÁCH',
    coreMeaning: 'Tấm da thú căng phơi → đồ da, giày, cải cách đổi mới',
    cognitiveTip:
      'Gặp 革 nghĩ ngay tới da thuộc, giày dép (靴 = giày) hoặc đổi mới (革 = cải cách).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đồ da và đổi mới',
        items: [
          { kanji: '革', formula: 'Chữ gốc', note: 'Da thuộc, cải cách.', jlptFallback: 'N2' },
          { kanji: '靴', formula: '革 + 化 (giày da)', note: 'Đôi giày.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép cổ về đồ da/yên ngựa',
        items: [
          { kanji: '鞄', formula: '革 + 包 (cặp da)', note: 'Cái cặp, túi xách.', usageTag: 'Ngoài Jōyō thường gặp', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 覇 (bá quyền)',
        items: [
          { kanji: '覇', formula: '覀 + 革 + 月', note: 'Bá chủ.', usageTag: 'Bộ chính là 襾', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 韋 (da mềm) và 単 (không có 廿 trên)',
        items: [
          { kanji: '単', formula: 'Đỉnh là ⺌, không có ngang nối', note: 'Thuộc bộ 十 (Thập) — đơn giản.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '韋',
    theme: 'life',
    hanViet: 'VI',
    coreMeaning: 'Tấm da thuộc mềm quấn quanh → bao vây, bảo vệ',
    cognitiveTip:
      'Trong Jōyō Kanji hiện đại hầu như chỉ gặp làm phần giữa hoặc âm phù trong 偉 (vĩ đại), 違 (khác), 衛 (bảo vệ), 韓 (Hàn Quốc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bao bọc bảo vệ',
        items: [
          { kanji: '衛', formula: '彳 + 韋 + 亍', note: 'Bảo vệ, vệ sinh.', usageTag: 'Bộ chính là 行', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi âm イ siêu hay gặp!',
        items: [
          { kanji: '違', formula: '辶 + 韋 (âm イ)', note: 'Khác nhau, vi phạm.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N3' },
          { kanji: '偉', formula: '亻 + 韋 (âm イ)', note: 'Vĩ đại.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
          { kanji: '緯', formula: '糸 + 韋 (âm イ)', note: 'Vĩ độ.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
          { kanji: '韓', formula: '倝 + 韋 (âm カン)', note: 'Hàn Quốc.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ít gặp đứng riêng làm chữ',
        items: [
          { kanji: '囲', formula: 'Bản gọn của 圍 (囗 + 韋)', note: 'Bao quanh.', usageTag: 'Bộ chính là 囗', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 韋 (có 口 ở giữa) với 革 (có 中/日 ở giữa)',
        items: [
          { kanji: '革', formula: 'Đỉnh là 廿 + khung ngang giữa', note: 'Thuộc bộ 革 (Cách) — da thuộc.', trueRadical: '革', trueRadicalName: 'Cách (革)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '韭',
    theme: 'nature',
    hanViet: 'CỬU',
    coreMeaning: 'Bụi cây rau hẹ mọc đều trên mặt đất',
    cognitiveTip:
      'Bộ cổ hiếm gặp, gần như không xuất hiện trong 2.136 Jōyō Kanji — chỉ cần biết mặt chữ khi tra từ điển ẩm thực (韮 = lá hẹ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bụi rau hẹ mọc trên đất',
        items: [
          { kanji: '韭', formula: 'Chữ gốc', note: 'Rau hẹ (bản cổ của 韮).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hiếm khi dùng tạo chữ mới',
        items: [
          { kanji: '韮', formula: '艹 + 韭', note: 'Rau hẹ (dùng trong ẩm thực).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dễ nhận ra nét đối xứng giống 非',
        items: [
          { kanji: '非', formula: 'Không có nét ngang đáy 一', note: 'Không phải.', usageTag: 'Bộ riêng là 非', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đáy: 韭 có nét ngang nền đất 一 bên dưới 非',
        items: [
          { kanji: '非', formula: 'Không có nét ngang nối ở đáy', note: 'Thuộc bộ 非 (Phi) — sai trái.', trueRadical: '非', trueRadicalName: 'Phi (非)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '音',
    theme: 'life',
    hanViet: 'ÂM',
    coreMeaning: 'Âm thanh phát ra từ miệng → tiếng động, âm nhạc, ý nghĩ',
    cognitiveTip:
      'Gồm 立 + 日 (thực chất là 言 rút gọn)! Quá dễ nhớ: 音 (âm thanh), 響 (vang vọng), 韻 (vần), 暗 (tối — âm mặt trời khuất), 意 (ý nghĩ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tiếng vang, âm điệu và tâm ý',
        items: [
          { kanji: '音', formula: 'Chữ gốc', note: 'Âm thanh.', jlptFallback: 'N4' },
          { kanji: '響', formula: '郷 + 音 (âm thanh vang xa)', note: 'Tiếng vang, ảnh hưởng.', jlptFallback: 'N2' },
          { kanji: '韻', formula: '音 + 員', note: 'Vần điệu.', jlptFallback: 'N1' },
          { kanji: '意', formula: '音 + 心 (tiếng lòng)', note: 'Ý nghĩa, ý định.', usageTag: 'Bộ chính là 心', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm アン / イン trong 暗, 憶',
        items: [
          { kanji: '暗', formula: '日 + 音 (âm アン)', note: 'Tối tăm.', usageTag: 'Bộ chính là 日', jlptFallback: 'N4' },
          { kanji: '鏡', formula: '金 + 竟 (có 音)', note: 'Cái gương.', usageTag: 'Bộ chính là 金', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 境 (ranh giới), 億 (100 triệu), 識 (kiến thức)',
        items: [
          { kanji: '境', formula: '土 + 竟', note: 'Biên giới, môi trường.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
          { kanji: '識', formula: '言 + 音 + 戈', note: 'Kiến thức, nhận thức.', usageTag: 'Bộ chính là 言', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm đáy 音 (là 日 — có 1 ngang trong) với 言 (là 口 — rỗng giữa)!',
        items: [
          { kanji: '言', formula: 'Đáy là 口 (không có gạch giữa)', note: 'Thuộc bộ 言 (Ngôn) — lời nói.', trueRadical: '言', trueRadicalName: 'Ngôn (言)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '風',
    theme: 'nature',
    hanViet: 'PHONG',
    coreMeaning: 'Ngọn gió → thời tiết, phong cách, phong tục, bệnh cảm',
    cognitiveTip:
      'Quen thuộc ngay từ N4: 風 (gió, kiểu cách). Thực chất gồm khung 几 + 虫 (xưa tin gió thổi sinh sâu bọ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Gió, bão và phong cách',
        items: [
          { kanji: '風', formula: 'Chữ gốc', note: 'Gió, phong cách (お風呂).', jlptFallback: 'N4' },
          { kanji: '嵐', formula: '山 + 風 (gió núi)', note: 'Cơn bão.', usageTag: 'Bộ chính là 山', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm フウ / ホウ',
        items: [
          { kanji: '諷', formula: '言 + 風', note: 'Châm biếm (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép thông dụng: 台風 (bão), 風景 (phong cảnh)',
        items: [
          { kanji: '台', formula: 'Đi cặp với 風 trong 台風', note: 'Cơn bão (từ ghép).', usageTag: 'Bộ chính là 口', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 几 (không có ruột 虫 bên trong)',
        items: [
          { kanji: '凡', formula: 'Bên trong chỉ 1 dấu chấm', note: 'Thuộc bộ 几 (Kỷ) — bình thường.', trueRadical: '几', trueRadicalName: 'Kỷ (几)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '飛',
    theme: 'nature',
    hanViet: 'PHI',
    coreMeaning: 'Đôi cánh chim bay liệng trên bầu trời',
    cognitiveTip:
      'Quen thuộc ở mức N4: 飛 (bay, nhảy). Hai nét cánh bên phải uốn ra giống hệt con chim sải cánh!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bay lượn trên không',
        items: [
          { kanji: '飛', formula: 'Chữ gốc', note: 'Bay, phi hành (飛行機).', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ đồng nghĩa bay/lật là 翻',
        items: [
          { kanji: '翻', formula: '番 + 羽 (lật cánh)', note: 'Lật, phiên dịch.', usageTag: 'Bộ chính là 羽', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không dùng làm cấu phần phụ trong Jōyō khác',
        items: [
          { kanji: '機', formula: 'Đi cùng 飛 trong 飛行機', note: 'Máy bay (từ ghép).', usageTag: 'Bộ chính là 木', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 飛 (đường cong chữ 乙 ôm phải) với 非',
        items: [
          { kanji: '非', formula: 'Hai cột thẳng đối xứng', note: 'Thuộc bộ 非 (Phi) — không phải.', trueRadical: '非', trueRadicalName: 'Phi (非)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '首',
    theme: 'people',
    hanViet: 'THỦ',
    coreMeaning: 'Cái đầu và cổ → thủ lĩnh, đứng đầu, bài thơ',
    cognitiveTip:
      'Quen thuộc ngay từ N4: 首 (cái cổ, đứng đầu — 首都) và làm phần ruột trong 道 (con đường — người dẫn đầu đi trước!).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đầu, cổ và người dẫn đường',
        items: [
          { kanji: '首', formula: 'Tóc/lông + 自 (mặt)', note: 'Cái cổ, đứng đầu.', jlptFallback: 'N4' },
          { kanji: '道', formula: '辶 + 首 (đi đầu mở đường)', note: 'Con đường, đạo lý.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong 導 (dẫn dắt)',
        items: [
          { kanji: '導', formula: '道 (có 首) + 寸', note: 'Hướng dẫn, dẫn dắt.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Soi nét đầu để phân biệt với 頁',
        items: [
          { kanji: '頁', formula: 'Cũng chỉ đầu/trang giấy', note: 'Trang sách, cái đầu.', usageTag: 'Bộ riêng là 頁', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 首 (đỉnh có 丷 + ngang) với 自 (không có 丷 ngang)',
        items: [
          { kanji: '自', formula: 'Chỉ có 1 nét phẩy nhỏ trên đỉnh', note: 'Thuộc bộ 自 (Tự) — bản thân.', trueRadical: '自', trueRadicalName: 'Tự (自)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '香',
    theme: 'nature',
    hanViet: 'HƯƠNG',
    coreMeaning: 'Mùi thơm ngọt ngào của lúa nếp chín (禾 + 日)',
    cognitiveTip:
      'Gồm 禾 (lúa) + 日 (mặt trời chiếu thơm nức). Gặp 香 là nghĩ ngay tới mùi hương, nước hoa (香水), nước tương (醤油).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mùi thơm lúa chín',
        items: [
          { kanji: '香', formula: '禾 (lúa) + 日 (nắng)', note: 'Hương thơm.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép quen thuộc: 香港, 香水, 香り',
        items: [
          { kanji: '港', formula: 'Đi cùng 香 trong 香港', note: 'Cảng biển.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Rất ít chữ Jōyō khác chứa 香',
        items: [
          { kanji: '春', formula: 'Đừng nhầm với đỉnh 香', note: 'Mùa xuân.', usageTag: 'Bộ chính là 日', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 香 (đỉnh là 禾) với 音 (đỉnh là 立)',
        items: [
          { kanji: '音', formula: 'Đỉnh là 立 (không có sổ xuyên)', note: 'Thuộc bộ 音 (Âm) — âm thanh.', trueRadical: '音', trueRadicalName: 'Âm (音)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '馬',
    theme: 'nature',
    hanViet: 'MÃ',
    coreMeaning: 'Con ngựa bốn vó phi nhanh → giao thông, nhà ga, thi cử, kinh ngạc',
    cognitiveTip:
      'Dễ nhớ vì 4 chấm phía dưới là 4 cái chân ngựa! Gom cả chùm chữ N4–N1: 馬 (ngựa), 駅 (nhà ga — xưa là trạm đổi ngựa!), 駐 (đậu xe), 駆 (phi nhanh), 騒 (ồn ào), 験 (thí nghiệm), 驚 (kinh ngạc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ngựa, trạm dừng và tốc độ',
        items: [
          { kanji: '馬', formula: 'Chữ gốc', note: 'Con ngựa.', jlptFallback: 'N2' },
          { kanji: '駅', formula: '馬 + 尺 (trạm ngựa cũ)', note: 'Nhà ga.', jlptFallback: 'N4' },
          { kanji: '駐', formula: '馬 + 主 (buộc ngựa nghỉ)', note: 'Đỗ xe, cư trú.', jlptFallback: 'N2' },
          { kanji: '騎', formula: '馬 + 奇 (cưỡi ngựa)', note: 'Cưỡi ngựa, kỵ sĩ.', jlptFallback: 'N1' },
          { kanji: '驚', formula: '敬 + 馬 (ngựa hoảng)', note: 'Kinh ngạc.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Ồn ào, kiểm tra, lừa gạt và chạy đua',
        items: [
          { kanji: '験', formula: '馬 + 僉 (âm ケン)', note: 'Kỳ thi, trải nghiệm.', jlptFallback: 'N4' },
          { kanji: '騒', formula: '馬 + 蚤 (âm ソウ)', note: 'Ồn ào, náo động.', jlptFallback: 'N2' },
          { kanji: '駆', formula: '馬 + 区 (âm ク)', note: 'Phi nhanh, thúc đẩy.', jlptFallback: 'N1' },
          { kanji: '駿', formula: '馬 + 俊', note: 'Tuấn mã (hay gặp tên riêng).', jlptFallback: 'N1' },
          { kanji: '騰', formula: '月 + 券 + 馬', note: 'Tăng vọt.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: 駐車場 (bãi đỗ xe)',
        items: [
          { kanji: '鳥', formula: 'Hình gần 馬 nhưng chỉ có 1 đường cổ + 4 chấm', note: 'Con chim.', usageTag: 'Bộ riêng là 鳥', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 馬 (lưng vuông có 3 ngang) với 鳥 (có mỏ/mắt trên đầu)!',
        items: [
          { kanji: '鳥', formula: 'Có hình mắt 白/日 trên đầu chim', note: 'Thuộc bộ 鳥 (Điểu) — con chim.', trueRadical: '鳥', trueRadicalName: 'Điểu (鳥)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '骨',
    theme: 'people',
    hanViet: 'CỐT',
    coreMeaning: 'Khung xương nâng đỡ cơ thể → cốt lõi, kiên cường',
    cognitiveTip:
      'Phần dưới là 月 (nhục — thịt bám vào xương!). Nhớ ngay chữ 骨 (xương) và 髄 (tủy).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Xương cốt và phần lõi',
        items: [
          { kanji: '骨', formula: 'Khớp xương + 月 (thịt)', note: 'Xương, cốt cách.', jlptFallback: 'N2' },
          { kanji: '髄', formula: '骨 + 随', note: 'Tủy xương, tinh túy.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm コツ trong 滑 (trơn trượt)',
        items: [
          { kanji: '滑', formula: '氵 + 骨 (âm カツ)', note: 'Trơn trượt, lưu loát.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: 骨折 (gãy xương), 体/骨',
        items: [
          { kanji: '体', formula: 'Dùng từ 體 cũ có 骨 bên trái', note: 'Cơ thể.', usageTag: 'Bộ chính là 人', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 肖 (trên là ⺌) và 背 (trên là 北)',
        items: [
          { kanji: '背', formula: 'Phần trên là 北 (quay lưng)', note: 'Thuộc bộ 肉 (Nhục) — cái lưng.', trueRadical: '肉', trueRadicalName: 'Nhục (月)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '高',
    theme: 'other',
    hanViet: 'CAO',
    coreMeaning: 'Tòa lầu cao có mái và cổng → chiều cao, thanh cao, cao cấp',
    cognitiveTip:
      'Quá quen thuộc ngay từ N5: 高 (cao, đắt). Không nhiều chữ khác mượn làm bộ chính.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lầu cao',
        items: [
          { kanji: '高', formula: 'Chữ gốc', note: 'Cao, đắt đỏ.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm コウ trong 稿 (bản thảo)',
        items: [
          { kanji: '稿', formula: '禾 + 高 (âm コウ)', note: 'Bản thảo, bài viết.', usageTag: 'Bộ chính là 禾', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chú ý đừng nhầm với 京 (kinh đô — gọn hơn)',
        items: [
          { kanji: '京', formula: 'Chỉ 1 口 và đáy 小', note: 'Kinh đô.', usageTag: 'Bộ chính là 亠', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 高 (2 ô 口 xếp tầng) với 亭 (lầu nghỉ)',
        items: [
          { kanji: '亭', formula: 'Đáy là 丁 thay vì khung 口', note: 'Thuộc bộ 亠 (Đầu) — chòi nghỉ.', trueRadical: '亠', trueRadicalName: 'Đầu (亠)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '髟',
    theme: 'people',
    hanViet: 'TIÊU',
    coreMeaning: 'Mái tóc dài bay (長 + 彡) → tóc, râu',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ siêu quen thuộc: 髪 (mái tóc — 髪の毛)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mái tóc trên đầu',
        items: [
          { kanji: '髪', formula: '髟 (tóc dài) + 友', note: 'Tóc, mái tóc.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ râu/tóc cổ ngoài Jōyō',
        items: [
          { kanji: '髭', formula: '髟 + 此', note: 'Ria mép (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chứa cả 長 (dài) và 彡 (lông tóc)',
        items: [
          { kanji: '長', formula: 'Phần trái của 髟', note: 'Dài.', usageTag: 'Bộ riêng là 長', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Gần như không chữ nào khác có đỉnh 髟 trong Jōyō',
        items: [
          { kanji: '形', formula: 'Chỉ có 彡 (không có 长/長)', note: 'Thuộc bộ 彡 (Sam) — hình dáng.', trueRadical: '彡', trueRadicalName: 'Sam (彡)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '鬥',
    theme: 'life',
    hanViet: 'ĐẤU',
    coreMeaning: 'Hai người cầm vũ khí đối mặt tranh đấu',
    cognitiveTip:
      'Trong Jōyō Kanji nhớ ngay 1 chữ: 闘 (đấu tranh, chiến đấu — viết gọn 闘 thay cho 鬪 có 鬥 ở ngoài)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tranh đấu, thi đấu',
        items: [
          { kanji: '闘', formula: '門 (mượn dáng 鬥) + 豆 + 寸', note: 'Đấu tranh, thi đấu.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Bản cổ 鬪, 鬧 ít gặp trong tiếng Nhật hiện đại',
        items: [
          { kanji: '戦', formula: 'Từ đồng nghĩa hay đi chung 戦闘', note: 'Chiến tranh.', usageTag: 'Bộ chính là 戈', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Trong chữ in Nhật 闘 được xếp chung vào bộ 鬥 hoặc 門',
        items: [
          { kanji: '門', formula: 'Khung cửa hai cánh', note: 'Cái cổng.', usageTag: 'Bộ riêng là 門', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 闘 (đánh nhau) với 門 (cái cổng thông thường)',
        items: [
          { kanji: '開', formula: 'Cổng hai cánh 門 + mở', note: 'Thuộc bộ 門 (Môn) — mở ra.', trueRadical: '門', trueRadicalName: 'Môn (門)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '鬯',
    theme: 'life',
    hanViet: 'SƯỞNG',
    coreMeaning: 'Rượu nếp thơm ủ cỏ thơm cúng tế thời cổ',
    cognitiveTip:
      'Chỉ cần biết đúng 1 chữ siêu khó (được đưa vào Jōyō năm 2010!): 鬱 (u uất, trầm cảm — 鬱病)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Rậm rạp, bế tắc → u uất',
        items: [
          { kanji: '鬱', formula: '木 + 缶 + 木 + 冖 + 鬯 + 彡', note: 'U uất, trầm cảm (29 nét!).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Không có chữ thông dụng nào khác trong Jōyō',
        items: [
          { kanji: '林', formula: 'Nhớ mẹo: 林 + 缶 ở đỉnh của 鬱', note: 'Rừng thưa.', usageTag: 'Bộ chính là 木', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở chữ tên món ăn / bài thuốc cổ',
        items: [
          { kanji: '缶', formula: 'Gợi ý: ở giữa đầu 鬱 có 缶', note: 'Lon, hũ.', usageTag: 'Bộ riêng là 缶', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Hiếm khi nhầm vì quá đặc biệt (29 nét!)',
        items: [
          { kanji: '森', formula: 'Ba cây gỗ, rất gọn nhẹ', note: 'Thuộc bộ 木 (Mộc) — rừng rậm.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '鬲',
    theme: 'life',
    hanViet: 'CÁCH',
    coreMeaning: 'Cái vạc 3 chân rỗng đáy dùng nấu lễ vật thời cổ',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ còn gặp làm phần ruột gợi âm/dáng ở 融 (tan chảy, hòa hợp) và 隔 (ngăn cách).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nấu tan và ngăn cách',
        items: [
          { kanji: '融', formula: '鬲 + 虫 (tan chảy/hòa hợp)', note: 'Dung hợp, tài chính.', usageTag: 'Bộ chính là 虫', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm カク trong 隔 (ngăn cách)',
        items: [
          { kanji: '隔', formula: '阝 + 鬲 (âm カク)', note: 'Cách biệt, ngăn cách.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không đứng riêng trong tiếng Nhật hiện đại',
        items: [
          { kanji: '鼎', formula: 'Cùng nhóm vạc 3 chân cổ', note: 'Cái đỉnh.', usageTag: 'Bộ riêng là 鼎', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Chú ý nét nhỏ bên trong khung dưới của 鬲',
        items: [
          { kanji: '南', formula: 'Bên trong có 羊 rút gọn, không có 口 trên', note: 'Thuộc bộ 十 (Thập) — hướng Nam.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '鬼',
    theme: 'other',
    hanViet: 'QUỶ',
    coreMeaning: 'Ma quỷ, linh hồn, sức quyến rũ kỳ bí',
    cognitiveTip:
      'Gặp 鬼 nghĩ ngay tới linh hồn, ma quỷ, quái dị hoặc mê hoặc: 鬼 (quỷ), 魂 (linh hồn), 魔 (ma quỷ), 魅 (mê hoặc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ma quỷ, linh hồn và quyến rũ',
        items: [
          { kanji: '鬼', formula: 'Chữ gốc', note: 'Con quỷ, ma.', jlptFallback: 'N1' },
          { kanji: '魂', formula: '云 + 鬼 (linh hồn)', note: 'Tâm hồn, linh hồn.', jlptFallback: 'N1' },
          { kanji: '魅', formula: '鬼 + 未 (bùa mê)', note: 'Mê hoặc, quyến rũ.', jlptFallback: 'N1' },
          { kanji: '魔', formula: '麻 + 鬼', note: 'Ác ma, quấy nhiễu (邪魔).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm カイ trong 塊 (cục/khối)',
        items: [
          { kanji: '塊', formula: '土 + 鬼 (âm カイ)', note: 'Khối, cục.', usageTag: 'Bộ chính là 土', jlptFallback: 'N1' },
          { kanji: '醜', formula: '酉 + 鬼 (âm シュウ)', note: 'Xấu xí.', usageTag: 'Bộ chính là 酉', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: お邪魔します (làm phiền rồi)',
        items: [
          { kanji: '邪', formula: 'Đi cùng 魔 trong 邪魔', note: 'Tà ác.', usageTag: 'Bộ chính là 邑', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 魅 và 兎 (con thỏ không có 厶 ở góc phải dưới)',
        items: [
          { kanji: '免', formula: 'Không có 厶 trong góc chân phải', note: 'Thuộc bộ 儿 (Nhi) — miễn trừ.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '魚',
    theme: 'nature',
    hanViet: 'NGƯ',
    coreMeaning: 'Con cá (4 chấm là vảy đuôi) → cá, hải sản, sự tươi ngon',
    cognitiveTip:
      'Quá dễ nhận diện! Mọi loài cá và hải sản đều mang bộ 魚 bên trái: 魚 (cá), 鮮 (tươi), 鯨 (cá voi), 鮭 (cá hồi), 鯉 (cá chép).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cá và sự tươi ngon',
        items: [
          { kanji: '魚', formula: 'Chữ gốc', note: 'Con cá.', jlptFallback: 'N5' },
          { kanji: '鮮', formula: '魚 (cá) + 羊 (cừu) → tươi ngon', note: 'Tươi mới, rõ nét.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các loài cá nổi tiếng trong văn hóa Nhật',
        items: [
          { kanji: '鯨', formula: '魚 + 京 (âm ゲイ)', note: 'Cá voi.', jlptFallback: 'N1' },
          { kanji: '鮭', formula: '魚 + 圭', note: 'Cá hồi (ngoài Jōyō, rất hay gặp).', usageTag: 'Thực phẩm', jlptFallback: 'N2' },
          { kanji: '鯉', formula: '魚 + 里', note: 'Cá chép (ngoài Jōyō).', usageTag: 'Thực phẩm', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 漁 (đánh bắt cá — có thêm 氵)',
        items: [
          { kanji: '漁', formula: '氵 + 魚', note: 'Đánh bắt cá, ngư nghiệp.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 魚 (có đầu ク + 田 + 灬) với 鳥/馬',
        items: [
          { kanji: '馬', formula: 'Không có bụng 田', note: 'Thuộc bộ 馬 (Mã) — con ngựa.', trueRadical: '馬', trueRadicalName: 'Mã (馬)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '鳥',
    theme: 'nature',
    hanViet: 'ĐIỂU',
    coreMeaning: 'Con chim (có mắt, mỏ, lông đuôi) → loài chim, tiếng hót, đảo',
    cognitiveTip:
      'Đứng bên phải hay trái đều rõ nét! Nhớ ngay: 鳥 (chim), 鳴 (kêu/hót), 鶏 (con gà), 鳩 (bồ câu), 島 (hòn đảo — núi giữa biển có chim đậu!).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Loài chim, tiếng hót và hòn đảo',
        items: [
          { kanji: '鳥', formula: 'Chữ gốc', note: 'Con chim.', jlptFallback: 'N4' },
          { kanji: '鳴', formula: '口 (miệng) + 鳥 (chim)', note: 'Hót, kêu, vang.', jlptFallback: 'N3' },
          { kanji: '島', formula: '鳥 (chim đậu) + 山 (núi)', note: 'Hòn đảo.', usageTag: 'Bộ chính là 山', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các loài chim trong Jōyō Kanji',
        items: [
          { kanji: '鶏', formula: '奚 + 鳥 (âm ケイ)', note: 'Con gà.', jlptFallback: 'N2' },
          { kanji: '鳩', formula: '九 + 鳥 (âm キュウ)', note: 'Chim bồ câu.', jlptFallback: 'N1' },
          { kanji: '鶴', formula: '隺 + 鳥', note: 'Chim hạc (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 烏 (con quạ — mất 1 nét mắt!)',
        items: [
          { kanji: '烏', formula: 'Thiếu 1 vạch mắt của 鳥', note: 'Con quạ (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'CỰC DỄ NHẦM: 鳥 (chim — có vạch mắt trong) vs 馬 (ngựa — không có mắt)',
        items: [
          { kanji: '馬', formula: 'Đỉnh phẳng có 3 tầng ngang đều', note: 'Thuộc bộ 馬 (Mã) — con ngựa.', trueRadical: '馬', trueRadicalName: 'Mã (馬)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '鹵',
    theme: 'nature',
    hanViet: 'LỖ',
    coreMeaning: 'Đất mặn ven biển kết tinh muối hạt',
    cognitiveTip:
      'Gốc cổ của chữ 塩 (muối — xưa viết là 鹽 có 鹵). Hầu như không đứng độc lập trong tiếng Nhật hiện đại.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Muối mặn thời cổ',
        items: [
          { kanji: '塩', formula: 'Bản đơn giản của 鹽 (chứa 鹵)', note: 'Muối.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hiếm khi dùng trong chữ hiện đại',
        items: [
          { kanji: '鹵', formula: 'Chữ gốc', note: 'Đất mặn, muối thô.', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép hiện đại đều dùng 塩',
        items: [
          { kanji: '海', formula: 'Nguồn làm muối biển', note: 'Biển.', usageTag: 'Bộ chính là 水', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm với 占 hoặc 凶',
        items: [
          { kanji: '凶', formula: 'Hở miệng trên, chỉ 2 nét X trong', note: 'Thuộc bộ 凵 (Khảm) — điềm xấu.', trueRadical: '凵', trueRadicalName: 'Khảm (凵)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '鹿',
    theme: 'nature',
    hanViet: 'LỘC',
    coreMeaning: 'Con hươu có cặp sừng đẹp → điềm lành, vẻ mỹ lệ',
    cognitiveTip:
      'Quen thuộc ở chữ 鹿 (con hươu — công viên Nara!) và chữ 麗 (tuyệt đẹp — cặp sừng hươu cân xứng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con hươu và vẻ đẹp thanh tao',
        items: [
          { kanji: '鹿', formula: 'Chữ gốc', note: 'Con hươu, nai.', jlptFallback: 'N1' },
          { kanji: '麗', formula: 'Hai sừng đẹp + 鹿', note: 'Xinh đẹp, hoa lệ (綺麗).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ cổ hiếm gặp (麟 = kỳ lân)',
        items: [
          { kanji: '麒', formula: '鹿 + 其', note: 'Kỳ lân (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép rất quen: 鹿児島 (Kagoshima), 綺麗 (đẹp)',
        items: [
          { kanji: '慶', formula: 'Khung gần giống 鹿 + 心', note: 'Chúc mừng.', usageTag: 'Bộ chính là 心', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm đáy 鹿 (có 匕) với 広 hay 麻',
        items: [
          { kanji: '麻', formula: 'Dưới mái 广 là hai cây 林', note: 'Thuộc bộ 麻 (Ma) — cây gai.', trueRadical: '麻', trueRadicalName: 'Ma (麻)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '麥',
    displayVariant: '麦',
    theme: 'nature',
    hanViet: 'MẠCH',
    coreMeaning: 'Cây lúa mạch/lúa mì → bánh mì, mì sợi',
    cognitiveTip:
      'Trong tiếng Nhật hiện đại viết gọn thành 麦 (bỏ nhiều nét!). Nhớ cặp 麦 (lúa mạch/mì) và 麺 (sợi mì).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lúa mì và sợi mì',
        items: [
          { kanji: '麦', formula: 'Chữ gốc (bản gọn)', note: 'Lúa mạch, lúa mì.', jlptFallback: 'N2' },
          { kanji: '麺', formula: '麦 + 面', note: 'Sợi mì.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép đời sống: 麦茶 (trà lúa mạch), 小麦粉 (bột mì)',
        items: [
          { kanji: '粉', formula: 'Đi cùng 麦 trong 小麦粉', note: 'Bột.', usageTag: 'Bộ chính là 米', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đừng nhầm đáy 麦 (夂) với 来 (木)',
        items: [
          { kanji: '来', formula: 'Bản gốc hình cây lúa mì', note: 'Đến.', usageTag: 'Bộ chính là 木', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đỉnh 麦 giống 青, đáy là 夂 (đi chậm)!',
        items: [
          { kanji: '表', formula: 'Đáy là 衣 (không phải 夂)', note: 'Thuộc bộ 衣 (Y) — bề mặt.', trueRadical: '衣', trueRadicalName: 'Y (衣)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '麻',
    theme: 'nature',
    hanViet: 'MA',
    coreMeaning: 'Cây gai dầu phơi dưới mái nhà → sợi gai, tê dại, hỗn loạn',
    cognitiveTip:
      'Cực dễ nhớ: 广 (mái nhà) + 林 (2 cây gai)! Gặp trong 麻 (gai/tê), 磨 (mài/đánh răng), 摩 (ma sát), 魔 (ma quỷ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cây gai, mài giũa và ma sát',
        items: [
          { kanji: '麻', formula: '广 + 林', note: 'Cây gai, gây tê.', jlptFallback: 'N1' },
          { kanji: '磨', formula: '麻 + 石 (mài bằng đá)', note: 'Mài giũa, đánh răng.', usageTag: 'Bộ chính là 石', jlptFallback: 'N2' },
          { kanji: '摩', formula: '麻 + 手 (chà xát tay)', note: 'Ma sát, xoa bóp.', usageTag: 'Bộ chính là 手', jlptFallback: 'N1' },
          { kanji: '魔', formula: '麻 + 鬼 (âm マ)', note: 'Ác ma, quấy rối.', usageTag: 'Bộ chính là 鬼', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tất cả đều mang âm On マ / バ rất đồng nhất!',
        items: [
          { kanji: '暦', formula: 'Dáng gần 麻 nhưng đỉnh là 厂 (không có chấm)', note: 'Tờ lịch.', usageTag: 'Bộ chính là 日', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: 歯磨き (đánh răng), 邪魔 (phiền phức)',
        items: [
          { kanji: '床', formula: '广 + 木 (chỉ 1 cây!)', note: 'Sàn nhà, giường.', usageTag: 'Bộ chính là 广', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đếm cây dưới mái 广: 麻 = 2 cây (林), 床 = 1 cây (木)!',
        items: [
          { kanji: '床', formula: 'Dưới mái chỉ có 1 chữ 木', note: 'Thuộc bộ 广 (Nghiễm) — sàn nhà.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '黃',
    displayVariant: '黄',
    theme: 'nature',
    hanViet: 'HOÀNG',
    coreMeaning: 'Màu vàng của đất hoàng thổ, vàng son',
    cognitiveTip:
      'Quen thuộc ở mức N2: 黄 (màu vàng — 黄色). Làm âm phù và cấu phần cho 横 (ngang)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Màu vàng đất quý',
        items: [
          { kanji: '黄', formula: 'Chữ gốc (bản gọn)', note: 'Màu vàng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm オウ / コウ trong 横 (bên ngang)',
        items: [
          { kanji: '横', formula: '木 + 黄 (âm オウ)', note: 'Nằm ngang, bên cạnh.', usageTag: 'Bộ chính là 木', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Rất ít chữ Jōyō khác chứa 黄',
        items: [
          { kanji: '広', formula: 'Dạng cổ 廣 có 黃', note: 'Rộng rãi.', usageTag: 'Bộ chính là 广', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 黄 (có thân 由) với 共 (chỉ có 2 ngang + 八)',
        items: [
          { kanji: '共', formula: 'Không có khung vuông giữa', note: 'Thuộc bộ 八 (Bát) — cùng nhau.', trueRadical: '八', trueRadicalName: 'Bát (八)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '黍',
    theme: 'nature',
    hanViet: 'THỬ',
    coreMeaning: 'Hạt kê dính dùng ủ rượu nếp',
    cognitiveTip:
      'Bộ cổ hiếm gặp — không xuất hiện trực tiếp thành chữ đơn trong 2.136 Jōyō Kanji, chỉ gặp dạng biến thể rất mờ trong 黎 (bình minh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cây kê ngũ cốc cổ',
        items: [
          { kanji: '黍', formula: 'Chữ gốc', note: 'Hạt kê (ngoài Jōyō).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong từ cổ 黎明 (rạng đông)',
        items: [
          { kanji: '黎', formula: 'Chữ cổ ngoài Jōyō thường gặp', note: 'Đen sẫm, bình minh.', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đỉnh giống 禾 (lúa)',
        items: [
          { kanji: '禾', formula: 'Cây lúa thông dụng hơn', note: 'Lúa.', usageTag: 'Bộ riêng là 禾', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 香 (đáy là 日) và 利',
        items: [
          { kanji: '香', formula: 'Phần dưới là 日 (mặt trời)', note: 'Thuộc bộ 香 (Hương) — mùi thơm.', trueRadical: '香', trueRadicalName: 'Hương (香)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '黑',
    displayVariant: '黒',
    theme: 'nature',
    hanViet: 'HẮC',
    coreMeaning: 'Muội than bám trên ống bếp → màu đen, bóng tối, im lặng',
    cognitiveTip:
      'Trong Jōyō Nhật viết gọn thành 黒 (trên 里 + dưới 灬 4 chấm lửa!). Nhớ ngay 2 chữ: 黒 (đen) và 黙 (im lặng — đen tối lặng thinh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Màu đen, khói muội và im lặng',
        items: [
          { kanji: '黒', formula: '里 (ống khói) + 灬 (lửa)', note: 'Màu đen.', jlptFallback: 'N4' },
          { kanji: '黙', formula: '黒 + 犬 (chó lặng lẽ)', note: 'Im lặng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp ở 墨 (mực tàu — đất + đen!)',
        items: [
          { kanji: '墨', formula: '黒 + 土', note: 'Mực đen (bút lông).', usageTag: 'Bộ chính là 土', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chú ý 黒 khác 薫 (xông khói)',
        items: [
          { kanji: '点', formula: 'Chữ gốc có 黒 nhưng nay bỏ gọn thành 占', note: 'Điểm, chấm.', usageTag: 'Bộ chính là 火', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 黒 (có 4 chấm 灬 dưới đáy) với 里 (không có 灬)',
        items: [
          { kanji: '里', formula: 'Không có 4 chấm lửa phía dưới', note: 'Thuộc bộ 里 (Lý) — làng quê.', trueRadical: '里', trueRadicalName: 'Lý (里)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '黹',
    theme: 'life',
    hanViet: 'CHỈ',
    coreMeaning: 'Đường kim mũi chỉ thêu hoa văn tinh xảo',
    cognitiveTip:
      'Bộ cổ rất hiếm — không có chữ nào trong 2.136 Jōyō Kanji. Chỉ cần nhớ mặt chữ khi nghiên cứu từ điển Hán tự cổ.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nghề thêu thời xưa',
        items: [
          { kanji: '黹', formula: 'Chữ gốc', note: 'May thêu hoa văn (ngoài Jōyō).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Không phát sinh chữ hiện đại',
        items: [
          { kanji: '糸', formula: 'Bộ hiện đại thay thế cho thêu dệt', note: 'Sợi tơ.', usageTag: 'Bộ riêng là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong các từ cổ điển',
        items: [
          { kanji: '布', formula: 'Dùng thay trong đời sống', note: 'Vải vóc.', usageTag: 'Bộ chính là 巾', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 業 (làm việc — đáy là 木)',
        items: [
          { kanji: '業', formula: 'Phần dưới là 木', note: 'Thuộc bộ 木 (Mộc) — nghề nghiệp.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '黽',
    theme: 'nature',
    hanViet: 'MÃNH',
    coreMeaning: 'Con ếch / con cóc lớn → nỗ lực hết mình',
    cognitiveTip:
      'Bộ cổ hiếm gặp trong Jōyō hiện đại (trước đây có mặt trong dạng cũ của 縄 — sợi dây, nay viết rút gọn!).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hình con ếch',
        items: [
          { kanji: '黽', formula: 'Chữ gốc', note: 'Con ếch (ngoài Jōyō).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp bản giản lược ở chữ 縄 (dây thừng)',
        items: [
          { kanji: '縄', formula: '糸 + 黽 rút gọn thành 黾', note: 'Sợi dây thừng (沖縄).', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: 沖縄 (Okinawa)',
        items: [
          { kanji: '沖', formula: 'Đi cùng 縄 trong 沖縄', note: 'Ngoài khơi.', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm phần ruột rút gọn của 縄 với 電',
        items: [
          { kanji: '電', formula: 'Có bộ 雨 (mưa) ở đỉnh', note: 'Thuộc bộ 雨 (Vũ) — điện.', trueRadical: '雨', trueRadicalName: 'Vũ (雨)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '鼎',
    theme: 'life',
    hanViet: 'ĐỈNH',
    coreMeaning: 'Cái vạc đồng 3 chân 2 quai → biểu tượng quyền lực cổ',
    cognitiveTip:
      'Bộ cổ 13 nét hiếm gặp — không xuất hiện trực tiếp trong 2.136 Jōyō Kanji.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vạc đồng tế lễ',
        items: [
          { kanji: '鼎', formula: 'Chữ gốc', note: 'Cái vạc đồng 3 chân (ngoài Jōyō).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hiếm khi dùng trong tiếng Nhật hiện đại',
        items: [
          { kanji: '頂', formula: 'Đỉnh cao dùng chữ 頂', note: 'Đỉnh (dùng thay nghĩa).', usageTag: 'Bộ chính là 頁', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Tương tự bộ 鬲 về nguồn gốc đồ đồng',
        items: [
          { kanji: '貝', formula: 'Cùng nét vuông trên nhưng gọn hơn', note: 'Vỏ sò.', usageTag: 'Bộ riêng là 貝', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đỉnh đầu có hình 目 ở giữa hai chân đối xứng',
        items: [
          { kanji: '目', formula: 'Đơn giản chỉ 1 khung mắt', note: 'Thuộc bộ 目 (Mục) — mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '鼓',
    theme: 'life',
    hanViet: 'CỔ',
    coreMeaning: 'Cái trống căng da và tay cầm dùi gõ → cổ vũ, vang dội',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ có 1 chữ duy nhất và rất hay gặp: 鼓 (cái trống — 太鼓 taiko, 鼓舞 cổ vũ)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cái trống lễ hội',
        items: [
          { kanji: '鼓', formula: '壴 (trống đặt trên bệ) + 支 (tay gõ)', note: 'Cái trống, cổ vũ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép văn hóa Nhật nổi tiếng: 太鼓 (trống Taiko)',
        items: [
          { kanji: '太', formula: 'Đi cùng 鼓 trong 太鼓', note: 'Lớn, dày.', usageTag: 'Bộ chính là 大', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nửa trái có dáng 喜 (vui mừng — tiếng trống hội)',
        items: [
          { kanji: '喜', formula: '壴 (trống) + 口 (hát cười)', note: 'Vui mừng.', usageTag: 'Bộ chính là 口', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm nửa trái của 鼓 với 喜 hay 樹',
        items: [
          { kanji: '樹', formula: 'Có 木 bên trái và 寸 bên phải', note: 'Thuộc bộ 木 (Mộc) — cây cổ thụ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '鼠',
    theme: 'nature',
    hanViet: 'THỬ',
    coreMeaning: 'Con chuột có hàm răng gặm nhấm và đuôi dài',
    cognitiveTip:
      'Gần như chỉ gặp trong tên loài gặm nhấm/chuột ngoài đời (đặc biệt trong 12 con giáp — 鼠年 năm Tý).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con chuột nhanh nhẹn',
        items: [
          { kanji: '鼠', formula: 'Chữ gốc', note: 'Con chuột (ngoài Jōyō).', usageTag: '12 con giáp', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Ít gặp trong văn bản phổ thông',
        items: [
          { kanji: '狩', formula: 'Nhóm thú săn bắn dùng 犭', note: 'Săn bắn.', usageTag: 'Bộ chính là 犬', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Phần đầu giống 臼 (răng hàm)',
        items: [
          { kanji: '臼', formula: 'Cũng là đỉnh hàm/cối', note: 'Cái cối.', usageTag: 'Bộ riêng là 臼', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm với 鹿 (hươu) hay 象 (voi)',
        items: [
          { kanji: '象', formula: 'Thân có 豕 (heo), đầu vòi dài', note: 'Thuộc bộ 豕 (Thỉ) — con voi.', trueRadical: '豕', trueRadicalName: 'Thỉ (豕)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '鼻',
    theme: 'people',
    hanViet: 'TỊ',
    coreMeaning: 'Cái mũi con người (đỉnh là 自 — mũi gốc!)',
    cognitiveTip:
      'Quen thuộc ở mức N2: 鼻 (cái mũi — 鼻が高い = tự hào). Nhớ mẹo: chữ 自 nằm ngay trên đỉnh!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cái mũi và khứu giác',
        items: [
          { kanji: '鼻', formula: '自 (mũi) + 田 + 廾', note: 'Cái mũi.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ đơn 鼻 bao hàm mọi từ mũi trong tiếng Nhật',
        items: [
          { kanji: '臭', formula: 'Đi cùng nghĩa mùi hương', note: 'Mùi hôi, mùi vị.', usageTag: 'Bộ chính là 自', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Rất hiếm làm cấu phần phụ khác',
        items: [
          { kanji: '自', formula: 'Phần trên của 鼻', note: 'Tự mình.', usageTag: 'Bộ riêng là 自', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm phần dưới 鼻 với 界 (có 介 dưới 田)',
        items: [
          { kanji: '界', formula: 'Đỉnh chỉ là 田, đáy là 介', note: 'Thuộc bộ 田 (Điền) — thế giới.', trueRadical: '田', trueRadicalName: 'Điền (田)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '齊',
    displayVariant: '斉',
    theme: 'other',
    hanViet: 'TỀ',
    coreMeaning: 'Những bông lúa trổ đều tăm tắp → đồng đều, chỉnh tề',
    cognitiveTip:
      'Trong Jōyō Nhật rút gọn thành 斉 (dễ viết gấp đôi)! Nhớ ngay 3 chữ: 斉 (đều), 剤 (thuốc/chế phẩm), 済 (xong xuôi, kinh tế).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đồng đều, ngăn nắp',
        items: [
          { kanji: '斉', formula: 'Chữ gốc (bản gọn)', note: 'Đồng đều, ngang bằng.', jlptFallback: 'N1' },
          { kanji: '斎', formula: '斉 rút gọn + 示 (tịnh tâm)', note: 'Trai giới, phòng sách.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm サイ / ザイ siêu hữu ích!',
        items: [
          { kanji: '済', formula: '氵 + 斉 (âm サイ)', note: 'Kinh tế, xong xuôi.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
          { kanji: '剤', formula: '斉 + 刂 (âm ザイ)', note: 'Thuốc, chất phụ gia.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép cực quen: 経済 (kinh tế), 一斉 (đồng loạt)',
        items: [
          { kanji: '経', formula: 'Đi cùng 済 trong 経済', note: 'Kinh qua.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 斉 (đỉnh là 文 + đáy 2 vạch đều) với 交',
        items: [
          { kanji: '交', formula: 'Đáy chéo chữ X, không có 2 cột song song', note: 'Thuộc bộ 亠 (Đầu) — giao lưu.', trueRadical: '亠', trueRadicalName: 'Đầu (亠)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '齒',
    displayVariant: '歯',
    theme: 'people',
    hanViet: 'XỈ',
    coreMeaning: 'Hàm răng trong miệng → răng, tuổi tác',
    cognitiveTip:
      'Trong tiếng Nhật rút gọn thành 歯 (trên là 止 + dưới là 凵 chứa 米 = hàm răng!). Quá quen thuộc qua 歯 (răng) và 齢 (tuổi tác).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hàm răng và độ tuổi',
        items: [
          { kanji: '歯', formula: '止 + 凵 chứa 米', note: 'Cái răng.', jlptFallback: 'N2' },
          { kanji: '齢', formula: '歯 + 令 (xem răng đoán tuổi)', note: 'Tuổi tác (年齢).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép đời sống: 歯医者 (nha sĩ), 歯ブラシ (bàn chải)',
        items: [
          { kanji: '医', formula: 'Đi cùng 歯 trong 歯医者', note: 'Bác sĩ.', usageTag: 'Bộ chính là 匚', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Bản cổ 齒 15 nét vẫn thấy trên biển hiệu cổ',
        items: [
          { kanji: '米', formula: 'Bốn hạt răng nhỏ trong miệng 歯', note: 'Gạo.', usageTag: 'Bộ riêng là 米', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm ruột 歯 (米) với 凶 (dấu X)',
        items: [
          { kanji: '凶', formula: 'Không có 止 phía trên, ruột là メ', note: 'Thuộc bộ 凵 (Khảm) — điềm xấu.', trueRadical: '凵', trueRadicalName: 'Khảm (凵)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '龍',
    displayVariant: '竜',
    theme: 'nature',
    hanViet: 'LONG',
    coreMeaning: 'Con rồng thiêng → uy quyền, kỳ vĩ, thác nước',
    cognitiveTip:
      'Trong Jōyō Nhật rút gọn thành 竜 (立 + 日 + 乚 — dễ nhớ gấp bội so với bản cổ 16 nét 龍!). Cũng gặp trong 滝 (thác nước).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con rồng và thác nước như rồng đổ xuống',
        items: [
          { kanji: '竜', formula: 'Chữ gốc (bản gọn)', note: 'Con rồng.', jlptFallback: 'N1' },
          { kanji: '滝', formula: '氵 + 竜 (bản gọn của 瀧)', note: 'Thác nước.', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong 襲 (tập kích — bản cổ 龍)',
        items: [
          { kanji: '襲', formula: '龍 + 衣 (mặc áo rồng/tập kích)', note: 'Tấn công, kế thừa.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Bản cổ 龍 rất hay gặp trong tên riêng & đền chùa',
        items: [
          { kanji: '電', formula: 'Khác nguồn gốc dù đáy đều có 乚', note: 'Điện.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 竜 (đỉnh 立 + thân 日 + 乚) với 亀 (đầu ク + thân 日 + 乚)!',
        items: [
          { kanji: '亀', formula: 'Đỉnh là ク (đầu rùa), không phải 立', note: 'Thuộc bộ 龜 (Quy) — con rùa.', trueRadical: '龜', trueRadicalName: 'Quy (亀)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '龜',
    displayVariant: '亀',
    theme: 'nature',
    hanViet: 'QUY',
    coreMeaning: 'Con rùa có mai cứng → trường thọ, điềm bói',
    cognitiveTip:
      'Trong Jōyō Nhật rút gọn thành 亀 (được đưa vào Jōyō năm 2010 — đầu rùa ク + mai 日 + đuôi cong 乚)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con rùa trường thọ',
        items: [
          { kanji: '亀', formula: 'ク (đầu) + 申/日 (mai) + 乚 (đuôi)', note: 'Con rùa (亀裂 = vết nứt).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn dùng ở nhiều tên địa danh (亀戸 Kameido)',
        items: [
          { kanji: '電', formula: 'So sánh đuôi cong 乚 dưới đáy', note: 'Điện.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Từ ghép quen: 亀裂 (vết nứt như mai rùa)',
        items: [
          { kanji: '裂', formula: 'Đi cùng 亀 trong 亀裂', note: 'Xé rách, nứt.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh: 亀 = ク (đầu rùa), 竜 = 立 (đầu rồng)!',
        items: [
          { kanji: '竜', formula: 'Đỉnh là 立 (rồng)', note: 'Thuộc bộ 龍 (Long) — con rồng.', trueRadical: '龍', trueRadicalName: 'Long (竜)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '龠',
    theme: 'life',
    hanViet: 'DƯỢC',
    coreMeaning: 'Cây sáo trúc nhiều lỗ thổi hòa tấu âm nhạc',
    cognitiveTip:
      'Bộ cổ 17 nét — không dùng độc lập trong 2.136 Jōyō Kanji. Chữ 薬 (thuốc) có nguồn gốc khác (bộ 艸).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ống sáo hòa âm',
        items: [
          { kanji: '龠', formula: 'Chữ gốc', note: 'Cây sáo cổ (ngoài Jōyō).', usageTag: 'Ngoài Jōyō', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dạng cổ của chữ 薬 (thuốc) và 躍 (nhảy)',
        items: [
          { kanji: '躍', formula: '足 + 翟 (bản khác của 龠)', note: 'Nhảy vọt.', usageTag: 'Bộ chính là 足', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Tạo cảm hứng hòa hợp cho chữ 和/龢',
        items: [
          { kanji: '音', formula: 'Khái niệm âm thanh tương đương', note: 'Âm thanh.', usageTag: 'Bộ riêng là 音', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm nghĩa với 薬 (thuốc — có 艹 và 楽)',
        items: [
          { kanji: '薬', formula: '艹 + 楽 (cây cỏ chữa bệnh)', note: 'Thuộc bộ 艸 (Thảo) — thuốc.', trueRadical: '艸', trueRadicalName: 'Thảo (艹)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '廾',
    theme: 'people',
    hanViet: 'CỦNG',
    coreMeaning: 'Chắp hai tay nâng vật lên cao, cùng dâng, nâng đỡ',
    cognitiveTip:
      'Bộ #55 chuẩn Khang Hi (3 nét): tượng hình hai bàn tay chắp lại ở phía dưới để nâng đỡ hoặc dâng vật lên. Xuất hiện rõ ở đáy các chữ như 弁, 弄, 弊, 鼻 hay ở phần dưới của 算, 開, 異!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hai tay chắp lại, nâng đỡ, mở ra và thao tác',
        items: [
          { kanji: '弁', formula: 'Chóp mũ + 廾 (hai tay nâng)', note: 'Mũ quan cổ; trong tiếng Nhật dùng với nghĩa phân biệt, phát ngôn, hộp cơm (弁当).', usageTag: 'Bộ chính là 廾', jlptFallback: 'N2' },
          { kanji: '弄', formula: '王 (ngọc) + 廾 (hai tay)', note: 'Hai tay cầm ngọc xoay nghịch → đùa nghịch, chơi đùa, thao túng (翻弄).', usageTag: 'Bộ chính là 廾', jlptFallback: 'N1' },
          { kanji: '弊', formula: '敝 (vải rách) + 廾 (hai tay)', note: 'Tệ hại, thói xấu, khuyết điểm (弊害, 弊店).', usageTag: 'Bộ chính là 廾', jlptFallback: 'N1' },
          { kanji: '開', formula: '門 (cổng) + 开 (hai tay gỡ chốt, gốc từ 廾)', note: 'Mở cửa, mở ra, bắt đầu.', usageTag: 'Bộ chính là 門', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Động tác hai tay cầm nắm, tính toán, đặt lên đầu',
        items: [
          { kanji: '異', formula: '田 (mặt nạ) + 共/廾 (hai tay đội)', note: 'Khác biệt, dị thường (異常, 異なる).', usageTag: 'Bộ chính là 田', jlptFallback: 'N3' },
          { kanji: '算', formula: '⺮ (thẻ tre) + 目 (mắt) + 廾 (hai tay gảy)', note: 'Hai tay dùng que tre tính toán.', usageTag: 'Bộ chính là 竹', jlptFallback: 'N3' },
          { kanji: '鼻', formula: '自 (mũi) + 田 + 廾 (hai tay/nâng đỡ)', note: 'Cái mũi.', usageTag: 'Bộ riêng là 鼻', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Liên hệ dáng hai tay nâng với bộ 八/共/兵',
        items: [
          { kanji: '共', formula: '廿 + 廾 (biến dạng thành 八 dưới ngang)', note: 'Nhiều đôi tay cùng nâng → cùng nhau, cộng đồng.', usageTag: 'Bộ chính là 八', jlptFallback: 'N3' },
          { kanji: '兵', formula: '斤 (rìu) + 廾 (hai tay cầm)', note: 'Hai tay cầm vũ khí → binh lính, quân đội.', usageTag: 'Bộ chính là 八', jlptFallback: 'N2' },
          { kanji: '戒', formula: '戈 (vũ khí) + 廾 (hai tay giữ)', note: 'Hai tay nắm vũ khí canh phòng → răn đe, giới hạn.', usageTag: 'Bộ chính là 戈', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm với 艹 (Thảo — nằm trên), 廿 (20) hay 井 (cái giếng)',
        items: [
          { kanji: '井', formula: 'Khung thành giếng 4 nét (không phải 廾)', note: 'Thuộc bộ 二 (Nhị) — cái giếng.', trueRadical: '二', trueRadicalName: 'Nhị (二)', jlptFallback: 'N2' },
          { kanji: '花', formula: '艹 ở trên đầu là bộ Thảo (cây cỏ)', note: 'Thuộc bộ 艸 (Thảo) — bông hoa.', trueRadical: '艸', trueRadicalName: 'Thảo (艹)', jlptFallback: 'N5' },
          { kanji: '甘', formula: 'Có nét ngang khóa đáy (ngọt ngào)', note: 'Thuộc bộ 甘 (Cam) — ngọt.', trueRadical: '甘', trueRadicalName: 'Cam (甘)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
];
