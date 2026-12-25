import {
  CuratedRadicalStudyProfile,
  RadicalThemeId,
} from '../types/radicalCluster';
import { CURATED_RADICAL_PROFILES_BATCH_2 } from './radicalClusterBatch2';
import { CURATED_RADICAL_PROFILES_BATCH_3 } from './radicalClusterBatch3';
import { CURATED_RADICAL_PROFILES_BATCH_4 } from './radicalClusterBatch4';
import { CURATED_RADICAL_PROFILES_BATCH_5 } from './radicalClusterBatch5';
import { CURATED_RADICAL_PROFILES_BATCH_6 } from './radicalClusterBatch6';

export const CORE_FEATURED_RADICAL_COUNT = 40;

export const RADICAL_THEME_META: Record<
  RadicalThemeId,
  { id: RadicalThemeId; label: string; shortLabel: string; description: string }
> = {
  people: {
    id: 'people',
    label: 'Con người & Cảm xúc',
    shortLabel: 'Con người',
    description: 'Dễ tạo chữ Hội ý nhất về gia đình, hành động cơ thể và tâm trí',
  },
  nature: {
    id: 'nature',
    label: 'Thiên nhiên & Vật chất',
    shortLabel: 'Thiên nhiên',
    description: 'Nhìn bộ thủ đoán nhanh trường nghĩa nước, cây, lửa, thời gian, đất và kim loại',
  },
  life: {
    id: 'life',
    label: 'Hành động, Lời nói & Đời sống',
    shortLabel: 'Đời sống',
    description: 'Bao phủ giao tiếp, di chuyển, nhà cửa, tiền bạc, bệnh tật và ăn uống',
  },
  other: {
    id: 'other',
    label: 'Cấu trúc nét, Số đếm & Khác',
    shortLabel: 'Cấu trúc & khác',
    description: 'Các nét cơ bản, số lượng, hướng, màu sắc và bộ thủ cổ trong hệ thống 214 bộ',
  },
};

export const CURATED_RADICAL_PROFILES: CuratedRadicalStudyProfile[] = [
  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 1: CON NGƯỜI & CẢM XÚC
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '子',
    theme: 'people',
    hanViet: 'TỬ',
    coreMeaning: 'Đứa trẻ, con cái, mầm non',
    cognitiveTip:
      'Tượng hình em bé quấn tã dang tay. Gặp 子 thường xoay quanh con cái, học hành, sự che chở hoặc sinh trưởng nhỏ bé.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Xoay quanh con cái, học hành và sự nuôi dưỡng',
        items: [
          { kanji: '子', formula: 'Chữ gốc', note: 'Đứa trẻ, con cái.', jlptFallback: 'N5' },
          { kanji: '好', formula: '女 (mẹ) + 子 (con)', note: 'Mẹ ôm con → thích, tốt.', jlptFallback: 'N5' },
          { kanji: '字', formula: '宀 (mái nhà) + 子 (con)', note: 'Con trẻ học dưới mái nhà → chữ viết.', jlptFallback: 'N4' },
          { kanji: '学', formula: 'Mái trường + 子 (đứa trẻ)', note: 'Đứa trẻ dưới mái trường → học tập.', jlptFallback: 'N5' },
          { kanji: '孝', formula: '耂 (người già) + 子 (con)', note: 'Con nâng đỡ người già → hiếu thảo.', jlptFallback: 'N1' },
          { kanji: '教', formula: '孝 (con trẻ) + 攵 (tay cầm roi chỉ bảo)', note: 'Chỉ bảo con trẻ → dạy học.', jlptFallback: 'N4' },
          { kanji: '孫', formula: '子 (con) + 系 (nối tiếp)', note: 'Dòng nối tiếp sau con → cháu.', jlptFallback: 'N2' },
          { kanji: '孤', formula: '子 (con) + 瓜 (quả dưa lẻ loi)', note: 'Đứa trẻ lẻ loi → cô độc, mồ côi.', jlptFallback: 'N1' },
          { kanji: '存', formula: 'Bàn tay đỡ + 子 (đứa trẻ)', note: 'Nâng đỡ sự sống → tồn tại, giữ gìn.', jlptFallback: 'N3' },
          { kanji: '保', formula: '亻 (người) + bế 子 (biến dạng thành 呆)', note: 'Người che chở con → bảo vệ, giữ gìn.', jlptFallback: 'N3' },
          { kanji: '厚', formula: 'Vách đá che chở + 子 (đứa trẻ)', note: 'Che chở dày vững → dày dặn, hậu hĩnh.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Sinh nở, tuổi nhỏ, hạt giống',
        items: [
          { kanji: '季', formula: '禾 (lúa) + 子 (non)', note: 'Mùa lúa non lớn lên → mùa, quý trong năm.', jlptFallback: 'N3' },
          { kanji: '乳', formula: 'Bàn tay ấp ủ + 子 + 乚', note: 'Ấp ủ cho trẻ bú → sữa, vú.', jlptFallback: 'N2' },
          { kanji: '孔', formula: '子 + 乚', note: 'Hình khoảng hở/đường dẫn → lỗ, hang.', jlptFallback: 'N1' },
          { kanji: '妊', formula: '女 (phụ nữ) + 壬', note: 'Gợi sự mang thai (hay gặp trong 妊娠 – nhâm thần).', usageTag: 'Hay đi cặp 妊娠', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khối 子 nằm bên trong hoặc đi kèm chữ tên riêng quen thuộc',
        items: [
          { kanji: '李', formula: '木 (cây) + 子', note: 'Cây mận, họ Lý.', usageTag: 'Jinmeiyō / tên riêng' },
          { kanji: '遊', formula: '辶 (bước đi) + 斿 (cờ đuôi nheo có 子)', note: 'Rong chơi theo cờ → vui chơi, du ngoạn.', jlptFallback: 'N3' },
          { kanji: '浮', formula: '氵 (nước) + 孚 (tay nâng 子)', note: 'Nâng lên trên mặt nước → nổi lên, trôi nổi.', jlptFallback: 'N2' },
          { kanji: '腐', formula: '府 (phủ) + 肉 (thịt)', note: 'Thịt để lâu bị hư → thối rữa (thực tế không chứa 子, hay bị nhầm với họ 府/付).', usageTag: 'Không chứa 子', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Nhìn na ná 子 nhưng thực chất thuộc bộ thủ khác',
        items: [
          { kanji: '了', formula: 'Thiếu nét ngang của 子', note: 'Thuộc bộ 亅 (Quyết) — xong xuôi, kết thúc.', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N3' },
          { kanji: '予', formula: 'Khác nét móc trên', note: 'Thuộc bộ 亅 (Quyết) — dự trước (trong 予約 yoyaku).', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N3' },
          { kanji: '承', formula: 'Phần giữa giống 了', note: 'Thuộc bộ 手 (Thủ) — tiếp nhận, kế thừa.', trueRadical: '手', trueRadicalName: 'Thủ (手)', jlptFallback: 'N3' },
          { kanji: '疑', formula: 'Góc dưới phải giống 子', note: 'Thực chất là biến thể của 止 (Chỉ) — nghi ngờ.', trueRadical: '止', trueRadicalName: 'Chỉ (止)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '女',
    theme: 'people',
    hanViet: 'NỮ',
    coreMeaning: 'Phụ nữ, mẹ, gia đình',
    cognitiveTip:
      'Đứng bên trái hay làm gốc nghĩa cho chữ gia đình, cảm xúc, hôn nhân và phẩm chất.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Gia đình, tình cảm và sự bình yên',
        items: [
          { kanji: '女', formula: 'Chữ gốc', note: 'Phụ nữ, con gái.', jlptFallback: 'N5' },
          { kanji: '好', formula: '女 (mẹ) + 子 (con)', note: 'Thích, yêu quý, tốt đẹp.', jlptFallback: 'N5' },
          { kanji: '安', formula: '宀 (mái nhà) + 女 (người nữ)', note: 'Yên ổn trong nhà → an tâm, giá rẻ.', jlptFallback: 'N5' },
          { kanji: '母', formula: 'Tượng hình người mẹ', note: 'Người mẹ nuôi dưỡng con.', jlptFallback: 'N5' },
          { kanji: '妻', formula: '女 + tay cài trâm', note: 'Người vợ trong gia đình.', jlptFallback: 'N3' },
          { kanji: '妙', formula: '女 + 少 (ít/tinh tế)', note: 'Tinh tế kỳ lạ → diệu kỳ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vai vế, hôn nhân và cảm xúc tinh tế',
        items: [
          { kanji: '妹', formula: '女 + 未 (âm マイ)', note: 'Em gái.', jlptFallback: 'N4' },
          { kanji: '姉', formula: '女 + 市 (âm シ)', note: 'Chị gái.', jlptFallback: 'N4' },
          { kanji: '婚', formula: '女 + 昏 (lúc hoàng hôn)', note: 'Lễ cưới buổi chiều tối → kết hôn.', jlptFallback: 'N3' },
          { kanji: '始', formula: '女 + 台 (âm シ)', note: 'Bắt đầu, khởi đầu.', jlptFallback: 'N4' },
          { kanji: '嫌', formula: '女 + 兼 (âm ケン)', note: 'Không ưa → ghét, khó chịu.', jlptFallback: 'N3' },
          { kanji: '娘', formula: '女 + 良 (lành)', note: 'Con gái, thiếu nữ.', jlptFallback: 'N3' },
          { kanji: '姓', formula: '女 + 生 (sinh ra)', note: 'Dòng họ theo gốc sinh.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mở rộng có 女 nằm ở vị trí khác bên trong',
        items: [
          { kanji: '要', formula: '西 (biến thể) + 女', note: 'Cốt lõi → cần thiết, yếu điểm.', jlptFallback: 'N3' },
          { kanji: '数', formula: '婁 (có 女) + 攵', note: 'Đếm lặp lại → con số, đếm.', jlptFallback: 'N3' },
          { kanji: '委', formula: '禾 (lúa) + 女', note: 'Phó thác → ủy thác, giao phó.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Có nét cong giống 女 nhưng thuộc bộ khác',
        items: [
          { kanji: '毎', formula: 'Gần giống 母 nhưng thêm nét', note: 'Thuộc bộ 毋 (Vô) — mỗi, hằng ngày.', trueRadical: '毋', trueRadicalName: 'Vô (毋)', jlptFallback: 'N5' },
          { kanji: '丈', formula: 'Nét chéo giống 女', note: 'Thuộc bộ 一 (Nhất) — chiều dài, vững chãi.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '人',
    displayVariant: '亻',
    theme: 'people',
    hanViet: 'NHÂN',
    coreMeaning: 'Con người, hành động và trạng thái',
    cognitiveTip:
      'Đứng bên trái biến thành 亻 (nhân đứng). Gần như mọi chữ mang 亻 đều nói về hành động, nghề nghiệp hoặc mối quan hệ của con người.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hành động và tư thế của con người',
        items: [
          { kanji: '人', formula: 'Chữ gốc', note: 'Con người.', jlptFallback: 'N5' },
          { kanji: '休', formula: '亻 (người) + 木 (cây)', note: 'Người tựa vào cây → nghỉ ngơi.', jlptFallback: 'N5' },
          { kanji: '体', formula: '亻 (người) + 本 (gốc)', note: 'Phần gốc của người → cơ thể.', jlptFallback: 'N4' },
          { kanji: '信', formula: '亻 (người) + 言 (lời nói)', note: 'Người giữ lời nói → tin tưởng.', jlptFallback: 'N3' },
          { kanji: '働', formula: '亻 (người) + 動 (chuyển động)', note: 'Người làm việc chuyển động (Kokuji).', usageTag: 'Quốc tự Nhật', jlptFallback: 'N4' },
          { kanji: '位', formula: '亻 (người) + 立 (đứng)', note: 'Vị trí đứng của người → ngôi vị, khoảng.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Nghề nghiệp, cư trú và tác động xã hội',
        items: [
          { kanji: '作', formula: '亻 + 乍 (âm サク)', note: 'Chế tạo, làm ra.', jlptFallback: 'N4' },
          { kanji: '住', formula: '亻 + 主 (âm ジュウ)', note: 'Cư trú, sinh sống.', jlptFallback: 'N4' },
          { kanji: '倍', formula: '亻 + 否/咅 (âm バイ)', note: 'Gấp đôi, nhân bội.', jlptFallback: 'N2' },
          { kanji: '借', formula: '亻 + 昔 (âm シャク)', note: 'Mượn, vay.', jlptFallback: 'N4' },
          { kanji: '使', formula: '亻 + 吏 (âm シ)', note: 'Sử dụng, phái đi.', jlptFallback: 'N4' },
          { kanji: '保', formula: '亻 + 呆', note: 'Giữ gìn, bảo vệ.', jlptFallback: 'N3' },
          { kanji: '値', formula: '亻 + 直 (âm チ)', note: 'Giá trị, mức giá.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Biến thể 人 nằm ở đỉnh hoặc bên trong chữ',
        items: [
          { kanji: '会', formula: '亼 (mái/nhân) + 云', note: 'Tụ họp → gặp gỡ, hội họp.', jlptFallback: 'N5' },
          { kanji: '今', formula: '亼 + 𠃌', note: 'Hiện tại, hôm nay.', jlptFallback: 'N5' },
          { kanji: '全', formula: '入/人 + 王', note: 'Trọn vẹn, toàn bộ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Dễ nhầm giữa 亻 (Nhân đứng), 彳 (Xích) và 入 (Nhập)',
        items: [
          { kanji: '入', formula: 'Nét phải đè nét trái', note: 'Thuộc bộ 入 (Nhập) — đi vào (ngược dáng với 人).', trueRadical: '入', trueRadicalName: 'Nhập (入)', jlptFallback: 'N5' },
          { kanji: '行', formula: 'Bên trái có 2 nét phẩy', note: 'Thuộc bộ 行 (Hành) — đi lại, tổ chức.', trueRadical: '行', trueRadicalName: 'Hành (行)', jlptFallback: 'N5' },
          { kanji: '待', formula: 'Có 彳 (bước ngắn), không phải 亻', note: 'Thuộc bộ 彳 (Xích) — chờ đợi.', trueRadical: '彳', trueRadicalName: 'Xích (彳)', jlptFallback: 'N4' },
          { kanji: '八', formula: 'Hai nét tách rời', note: 'Thuộc bộ 八 (Bát) — số tám, chia tách.', trueRadical: '八', trueRadicalName: 'Bát (八)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '心',
    displayVariant: '忄',
    theme: 'people',
    hanViet: 'TÂM',
    coreMeaning: 'Trái tim, cảm xúc và suy nghĩ',
    cognitiveTip:
      'Đứng dưới giữ nguyên 心 (chỉ tư duy, tâm niệm); đứng bên trái biến thành 忄 (tâm đứng, chỉ cảm xúc phản xạ nhanh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cảm xúc, trí nhớ và ý chí bên trong',
        items: [
          { kanji: '心', formula: 'Chữ gốc', note: 'Trái tim, tấm lòng, tâm trí.', jlptFallback: 'N4' },
          { kanji: '思', formula: '田 (đầu óc) + 心 (tim)', note: 'Suy nghĩ, tưởng tượng.', jlptFallback: 'N4' },
          { kanji: '忘', formula: '亡 (mất đi) + 心 (tâm)', note: 'Mất khỏi tâm trí → quên.', jlptFallback: 'N3' },
          { kanji: '急', formula: '刍 (nắm chặt) + 心 (tim)', note: 'Tim thắt vội → gấp, vội vã.', jlptFallback: 'N4' },
          { kanji: '怒', formula: '奴 (nô dịch) + 心 (tim)', note: 'Tâm nổi xung → tức giận.', jlptFallback: 'N3' },
          { kanji: '感', formula: '咸 (đều/rung) + 心 (tim)', note: 'Rung động trong tim → cảm giác.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Trạng thái tâm lý có bộ 忄 bên trái',
        items: [
          { kanji: '忙', formula: '忄 + 亡 (âm ボウ)', note: 'Bận rộn, hối hả.', jlptFallback: 'N3' },
          { kanji: '快', formula: '忄 + 夬 (âm カイ)', note: 'Thoải mái, sảng khoái.', jlptFallback: 'N2' },
          { kanji: '怖', formula: '忄 + 布 (âm フ)', note: 'Sợ hãi, kinh sợ.', jlptFallback: 'N3' },
          { kanji: '情', formula: '忄 + 青 (âm ジョウ)', note: 'Tình cảm, thông tin.', jlptFallback: 'N3' },
          { kanji: '性', formula: '忄 + 生 (âm セイ)', note: 'Tính chất, bản tính.', jlptFallback: 'N3' },
          { kanji: '慢', formula: '忄 + 曼 (âm マン)', note: 'Kiêu mạn, chậm rãi (trong 我慢).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mang 心 hoặc 忄 nằm lồng ghép ở giữa/dưới',
        items: [
          { kanji: '愛', formula: '爪 + 冖 + 心 + 夂', note: 'Trái tim trân trọng → yêu thương.', jlptFallback: 'N3' },
          { kanji: '意', formula: '音 (âm thanh) + 心 (tim)', note: 'Điều vang trong lòng → ý nghĩa, ý định.', jlptFallback: 'N4' },
          { kanji: '想', formula: '相 (hình ảnh) + 心 (tim)', note: 'Hình dung trong tâm → suy tưởng.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Cẩn thận nhầm 忄 với 刂/川 hoặc nhầm 心 với 必',
        items: [
          { kanji: '必', formula: 'Nét phẩy cắt qua giữa 心', note: 'Biểu thị nhất định — bộ gốc 心 nhưng dễ vẽ sai thứ tự nét.', trueRadical: '心', trueRadicalName: 'Tâm (心)', jlptFallback: 'N3' },
          { kanji: '小', formula: 'Gần dáng với 忄 nhưng tách đều', note: 'Thuộc bộ 小 (Tiểu) — nhỏ bé.', trueRadical: '小', trueRadicalName: 'Tiểu (小)', jlptFallback: 'N5' },
          { kanji: '火', formula: 'Hai chấm hai bên giống 忄', note: 'Thuộc bộ 火 (Hỏa) — lửa.', trueRadical: '火', trueRadicalName: 'Hỏa (火)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '手',
    displayVariant: '扌',
    theme: 'people',
    hanViet: 'THỦ',
    coreMeaning: 'Bàn tay, động tác thao tác',
    cognitiveTip:
      'Gặp 扌 (tài gẩy) ở bên trái, hầu như 90% là động từ hành động bằng tay: cầm, đẩy, đánh, ném, nhặt, tìm, mở.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Động tác trực tiếp bằng đôi tay',
        items: [
          { kanji: '手', formula: 'Chữ gốc', note: 'Bàn tay, người làm.', jlptFallback: 'N5' },
          { kanji: '折', formula: '扌 (tay) + 斤 (rìu)', note: 'Chặt bẻ gãy → bẻ, gập.', jlptFallback: 'N3' },
          { kanji: '拾', formula: '扌 (tay) + 合 (gom lại)', note: 'Dùng tay gom lại → nhặt lên.', jlptFallback: 'N3' },
          { kanji: '拝', formula: 'Hai tay chắp lại', note: 'Cúi lạy, bái kiến.', jlptFallback: 'N2' },
          { kanji: '挙', formula: '与 + 手 (nâng lên)', note: 'Giơ tay lên → nêu ra, cử hành.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Động từ thao tác hàng ngày với 扌',
        items: [
          { kanji: '持', formula: '扌 + 寺 (âm ジ)', note: 'Cầm, giữ, sở hữu.', jlptFallback: 'N4' },
          { kanji: '打', formula: '扌 + 丁 (âm ダ)', note: 'Đánh, gõ, bấm.', jlptFallback: 'N3' },
          { kanji: '押', formula: '扌 + 甲 (âm オウ)', note: 'Ấn, đẩy, nhấn.', jlptFallback: 'N3' },
          { kanji: '投', formula: '扌 + 殳 (âm トウ)', note: 'Ném, bỏ phiếu, đầu tư.', jlptFallback: 'N3' },
          { kanji: '探', formula: '扌 + 罙 (âm タン)', note: 'Tìm kiếm, dò xét.', jlptFallback: 'N3' },
          { kanji: '払', formula: '扌 + 厶', note: 'Gạt bỏ, thanh toán tiền.', jlptFallback: 'N3' },
          { kanji: '指', formula: '扌 + 旨 (âm シ)', note: 'Ngón tay, chỉ trỏ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ giữ dáng 手 nguyên bản hoặc biến đổi ở giữa',
        items: [
          { kanji: '看', formula: '手 (tay che mắt) + 目 (mắt)', note: 'Lấy tay che mắt nhìn → trông nom, chăm sóc.', jlptFallback: 'N2' },
          { kanji: '承', formula: 'Hai tay tiếp đỡ', note: 'Tiếp nhận, kế thừa (thuộc bộ 手).', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Rất dễ nhầm giữa 扌 (Thủ), 才 (Tài) và 犭 (Khuyển)',
        items: [
          { kanji: '才', formula: 'Nét ngang giống 扌 nhưng đứng riêng', note: 'Thuộc bộ 手 (nhưng thường học riêng) — tài năng, tuổi.', trueRadical: '手', trueRadicalName: 'Thủ (手)', jlptFallback: 'N3' },
          { kanji: '猫', formula: 'Bên trái là 犭 (2 nét xiên), không phải 扌', note: 'Thuộc bộ 犬 (Khuyển) — con mèo.', trueRadical: '犬', trueRadicalName: 'Khuyển (犬)', jlptFallback: 'N3' },
          { kanji: '毛', formula: 'Đuôi cong sang phải ngược với 手', note: 'Thuộc bộ 毛 (Mao) — lông, tóc.', trueRadical: '毛', trueRadicalName: 'Mao (毛)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '口',
    theme: 'people',
    hanViet: 'KHẨU',
    coreMeaning: 'Miệng, tiếng nói, không gian khép kín',
    cognitiveTip:
      'Vừa chỉ hành động bằng miệng (gọi, nếm, khóc, hỏi), vừa mô tả khung cửa/hộp khép kín (hàng hóa, vòng lặp).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Giao tiếp, ăn uống và số lượng vật phẩm',
        items: [
          { kanji: '口', formula: 'Chữ gốc', note: 'Cái miệng, cửa ra vào.', jlptFallback: 'N5' },
          { kanji: '品', formula: 'Ba 口 xếp tháp', note: 'Nhiều đồ vật → hàng hóa, phẩm chất.', jlptFallback: 'N3' },
          { kanji: '問', formula: '門 (cổng) + 口 (miệng)', note: 'Mở miệng hỏi ngoài cổng → câu hỏi.', jlptFallback: 'N4' },
          { kanji: '味', formula: '口 (miệng) + 未 (âm ミ)', note: 'Nếm thử bằng miệng → hương vị.', jlptFallback: 'N4' },
          { kanji: '右', formula: 'Tay phải + 口', note: 'Bên phải.', jlptFallback: 'N5' },
          { kanji: '名', formula: '夕 (tối) + 口 (gọi tên)', note: 'Trời tối phải gọi tên → tên gọi.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Âm thanh, phát ngôn và hành động miệng',
        items: [
          { kanji: '呼', formula: '口 + 乎 (âm コ)', note: 'Gọi, hô lên, hô hấp.', jlptFallback: 'N3' },
          { kanji: '吸', formula: '口 + 及 (âm キュウ)', note: 'Hít vào, hút.', jlptFallback: 'N3' },
          { kanji: '吹', formula: '口 + 欠', note: 'Thổi hơi ra.', jlptFallback: 'N3' },
          { kanji: '叫', formula: '口 + 丩', note: 'Hét lên, la lớn.', jlptFallback: 'N2' },
          { kanji: '告', formula: '牛 + 口 (âm コク)', note: 'Báo tin, thông báo.', jlptFallback: 'N3' },
          { kanji: '喫', formula: '口 + 契 (âm キツ)', note: 'Dùng/thưởng thức (喫茶店, 喫煙).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ liên quan mật thiết hoặc lồng khối 口',
        items: [
          { kanji: '言', formula: 'Nét phát âm phía trên 口', note: 'Lời nói (bộ thủ riêng 言).', jlptFallback: 'N5' },
          { kanji: '飲', formula: '食 (ăn) + 欠 (há miệng)', note: 'Uống (thuộc bộ 食, hay đi đôi với 食べる).', jlptFallback: 'N5' },
          { kanji: '和', formula: '禾 (lúa) + 口 (miệng)', note: 'Hòa hợp, yên ấm, kiểu Nhật.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 口 (Khẩu nhỏ) với 囗 (Vi bao quanh)',
        items: [
          { kanji: '回', formula: 'Khung ngoài lớn là 囗 (Vi)', note: 'Thuộc bộ 囗 (Vi) — vòng, lần quay.', trueRadical: '囗', trueRadicalName: 'Vi (囗)', jlptFallback: 'N4' },
          { kanji: '国', formula: 'Khung bao ngoài chứa 玉', note: 'Thuộc bộ 囗 (Vi) — đất nước.', trueRadical: '囗', trueRadicalName: 'Vi (囗)', jlptFallback: 'N5' },
          { kanji: '日', formula: 'Có thêm 1 gạch ngang giữa', note: 'Thuộc bộ 日 (Nhật) — mặt trời, ngày.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '目',
    theme: 'people',
    hanViet: 'MỤC',
    coreMeaning: 'Đôi mắt, nhìn ngắm, ngủ nghỉ',
    cognitiveTip:
      'Tượng hình con mắt xoay dọc. Chữ chứa 目 xoay quanh thị giác, quan sát, giấc ngủ và sự tỉnh thức.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Quan sát, xem xét và ánh nhìn',
        items: [
          { kanji: '目', formula: 'Chữ gốc', note: 'Đôi mắt, mục tiêu.', jlptFallback: 'N5' },
          { kanji: '見', formula: '目 (mắt) + 儿 (đôi chân)', note: 'Mắt hướng tới → nhìn thấy (bộ gốc 見).', jlptFallback: 'N5' },
          { kanji: '相', formula: '木 (cây) + 目 (mắt)', note: 'Nhìn kỹ cái cây → tương hỗ, tướng mạo.', jlptFallback: 'N3' },
          { kanji: '省', formula: '少 (ít) + 目 (mắt)', note: 'Nhắm hờ mắt ngẫm lại → xem xét, tiết giảm.', jlptFallback: 'N2' },
          { kanji: '着', formula: 'Biến thể 羊 + 目', note: 'Mặc vào, đến nơi.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Ngủ nghỉ, trạng thái mắt và tầm nhìn',
        items: [
          { kanji: '眠', formula: '目 + 民 (âm ミン)', note: 'Ngủ, buồn ngủ.', jlptFallback: 'N3' },
          { kanji: '睡', formula: '目 + 垂 (mí rũ xuống)', note: 'Mí mắt trĩu xuống → ngủ gật, giấc ngủ.', jlptFallback: 'N2' },
          { kanji: '瞳', formula: '目 + 童 (âm ドウ)', note: 'Con ngươi, đồng tử.', jlptFallback: 'N1' },
          { kanji: '眺', formula: '目 + 兆 (âm チョウ)', note: 'Ngắm nhìn ra xa.', jlptFallback: 'N2' },
          { kanji: '瞬', formula: '目 + 舜 (âm シュン)', note: 'Chớp mắt, khoảnh khắc.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '目 nằm ngang hoặc ghép sâu bên trong chữ',
        items: [
          { kanji: '直', formula: '十 + 目 + L', note: 'Nhìn thẳng không lệch → ngay thẳng, sửa.', jlptFallback: 'N3' },
          { kanji: '真', formula: 'Thẳng mắt nhìn thật', note: 'Chân thật, chính giữa.', jlptFallback: 'N4' },
          { kanji: '県', formula: '目 + 系 biến thể', note: 'Tỉnh, huyện (cổ dùng treo mắt canh).', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác nhau chỉ 1 nét giữa 目 (2 gạch), 日 (1 gạch) và 自 (có phẩy đỉnh)',
        items: [
          { kanji: '自', formula: 'Có thêm nét phẩy trên đỉnh', note: 'Thuộc bộ 自 (Tự) — bản thân, tự mình.', trueRadical: '自', trueRadicalName: 'Tự (自)', jlptFallback: 'N4' },
          { kanji: '白', formula: 'Chỉ có 1 gạch giữa + nét phẩy đỉnh', note: 'Thuộc bộ 白 (Bạch) — màu trắng.', trueRadical: '白', trueRadicalName: 'Bạch (白)', jlptFallback: 'N5' },
          { kanji: '日', formula: 'Chỉ có 1 gạch ngang giữa', note: 'Thuộc bộ 日 (Nhật) — mặt trời, ngày.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N5' },
        ],
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 2: THIÊN NHIÊN & VẬT CHẤT
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '水',
    displayVariant: '氵',
    theme: 'nature',
    hanViet: 'THỦY',
    coreMeaning: 'Nước, chất lỏng, sông biển và rửa ráy',
    cognitiveTip:
      'Ba chấm thủy 氵 ở bên trái là một trong những bộ năng suất nhất tiếng Nhật (>100 chữ), hầu hết đều chỉ chất lỏng, dòng chảy hoặc trạng thái sạch/tan.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dòng chảy, giọt nước và trạng thái của nước',
        items: [
          { kanji: '水', formula: 'Chữ gốc', note: 'Nước.', jlptFallback: 'N5' },
          { kanji: '涙', formula: '氵 (nước) + 戻 (khóe mắt)', note: 'Nước mắt.', jlptFallback: 'N2' },
          { kanji: '泣', formula: '氵 (nước) + 立 (đứng)', note: 'Khóc, rơi nước mắt.', jlptFallback: 'N3' },
          { kanji: '泳', formula: '氵 (nước) + 永 (kéo dài)', note: 'Rẽ dòng nước dài → bơi lội.', jlptFallback: 'N3' },
          { kanji: '洗', formula: '氵 (nước) + 先 (chân/trước)', note: 'Rửa sạch bằng nước.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Thiên nhiên, sông biển, chất lỏng và biến đổi',
        items: [
          { kanji: '海', formula: '氵 + 毎 (âm カイ)', note: 'Biển cả.', jlptFallback: 'N4' },
          { kanji: '波', formula: '氵 + 皮 (âm ハ)', note: 'Con sóng.', jlptFallback: 'N2' },
          { kanji: '油', formula: '氵 + 由 (âm ユ)', note: 'Dầu ăn, nhiên liệu.', jlptFallback: 'N2' },
          { kanji: '消', formula: '氵 + 肖 (âm ショウ)', note: 'Tan biến, tắt, xóa.', jlptFallback: 'N3' },
          { kanji: '清', formula: '氵 + 青 (âm セイ)', note: 'Trong sạch, thanh khiết.', jlptFallback: 'N3' },
          { kanji: '流', formula: '氵 + 㐬 (âm リュウ)', note: 'Chảy, dòng chảy, phong cách.', jlptFallback: 'N3' },
          { kanji: '深', formula: '氵 + 罙 (âm シン)', note: 'Sâu sắc, độ sâu.', jlptFallback: 'N3' },
          { kanji: '池', formula: '氵 + 也 (âm チ)', note: 'Cái ao, hồ nhỏ.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Bộ Thủy dạng nguyên bản hoặc chữ có liên quan nước',
        items: [
          { kanji: '浮', formula: '氵 + 孚 (nâng 子)', note: 'Nổi lên trên mặt nước.', jlptFallback: 'N2' },
          { kanji: '港', formula: '氵 + 巷', note: 'Bến cảng.', jlptFallback: 'N3' },
          { kanji: '湯', formula: '氵 + 易 (dương/nóng)', note: 'Nước nóng, suối nước nóng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 氵 (3 chấm – Nước) với 冫 (2 chấm – Băng)',
        items: [
          { kanji: '冷', formula: 'Chỉ có 2 chấm 冫', note: 'Thuộc bộ 冫 (Băng) — lạnh lẽo, làm lạnh.', trueRadical: '冫', trueRadicalName: 'Băng (冫)', jlptFallback: 'N3' },
          { kanji: '凍', formula: 'Chỉ có 2 chấm 冫', note: 'Thuộc bộ 冫 (Băng) — đóng băng.', trueRadical: '冫', trueRadicalName: 'Băng (冫)', jlptFallback: 'N2' },
          { kanji: '次', formula: 'Bên trái là 2 chấm 冫', note: 'Thuộc bộ 欠 (Khiếm) — tiếp theo.', trueRadical: '欠', trueRadicalName: 'Khiếm (欠)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '木',
    theme: 'nature',
    hanViet: 'MỘC',
    coreMeaning: 'Cây cối, gỗ, rừng và đồ dùng bằng gỗ',
    cognitiveTip:
      'Cực kỳ năng suất cho thực vật, loài cây, bộ phận của cây, đồ nội thất và kiến trúc gỗ truyền thống.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tập hợp cây cối và vị trí trên thân cây',
        items: [
          { kanji: '木', formula: 'Chữ gốc', note: 'Cây cối, gỗ.', jlptFallback: 'N5' },
          { kanji: '林', formula: '木 + 木', note: 'Hai cây cạnh nhau → rừng thưa.', jlptFallback: 'N4' },
          { kanji: '森', formula: '木 + 木 + 木', note: 'Nhiều cây rậm rạp → rừng rậm.', jlptFallback: 'N4' },
          { kanji: '本', formula: '木 + vạch gốc dưới', note: 'Gốc rễ → sách, bản gốc.', jlptFallback: 'N5' },
          { kanji: '末', formula: '木 + vạch ngọn dài trên', note: 'Đầu ngọn → cuối cùng.', jlptFallback: 'N3' },
          { kanji: '未', formula: '木 + vạch trên ngắn', note: 'Chồi chưa lớn → chưa xảy ra.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Loài cây, công trình và vật dụng gỗ',
        items: [
          { kanji: '校', formula: '木 + 交 (âm コウ)', note: 'Trường học (xưa rào gỗ).', jlptFallback: 'N5' },
          { kanji: '机', formula: '木 + 几 (âm キ)', note: 'Cái bàn.', jlptFallback: 'N3' },
          { kanji: '橋', formula: '木 + 喬 (âm キョウ)', note: 'Cây cầu.', jlptFallback: 'N3' },
          { kanji: '桜', formula: '木 + 𠂉 + 女', note: 'Hoa anh đào.', jlptFallback: 'N3' },
          { kanji: '板', formula: '木 + 反 (âm ハン)', note: 'Tấm ván gỗ.', jlptFallback: 'N2' },
          { kanji: '村', formula: '木 + 寸 (âm ソン)', note: 'Ngôi làng.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mượn 木 làm bộ phận ghép với bộ khác',
        items: [
          { kanji: '休', formula: '亻 (người) + 木 (cây)', note: 'Nghỉ ngơi (thuộc bộ 人).', jlptFallback: 'N5' },
          { kanji: '果', formula: 'Quả mọc trên 木', note: 'Trái cây, kết quả.', jlptFallback: 'N3' },
          { kanji: '集', formula: '隹 (chim) + 木 (cây)', note: 'Chim đậu trên cây → tụ tập.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 木 (Mộc) với 禾 (Hòa – lúa) hoặc 才 (Tài)',
        items: [
          { kanji: '禾', formula: 'Có thêm nét phẩy nằm ngang trên đầu', note: 'Bộ 禾 (Hòa) — cây lúa (gặp trong 秋, 科, 私).', trueRadical: '禾', trueRadicalName: 'Hòa (禾)', jlptFallback: 'N1' },
          { kanji: '术', formula: 'Không phải 木 chuẩn trong 術', note: 'Phần giữa của 術 là 行/术, đọc ジュツ.', trueRadical: '行', trueRadicalName: 'Hành (行)', jlptFallback: 'N2' },
          { kanji: '米', formula: 'Thêm 2 chấm trên hai vai', note: 'Thuộc bộ 米 (Mễ) — hạt gạo.', trueRadical: '米', trueRadicalName: 'Mễ (米)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '火',
    displayVariant: '灬',
    theme: 'nature',
    hanViet: 'HỎA',
    coreMeaning: 'Ngọn lửa, sức nóng, ánh sáng và nấu nướng',
    cognitiveTip:
      'Nằm bên trái giữ dáng 火; nằm dưới đáy biến thành 4 chấm hỏa 灬 (tượng hình ngọn lửa liếm dưới nồi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ngọn lửa cháy, chiếu sáng và sưởi ấm',
        items: [
          { kanji: '火', formula: 'Chữ gốc', note: 'Lửa, hỏa hoạn.', jlptFallback: 'N5' },
          { kanji: '炎', formula: '火 + 火', note: 'Hai ngọn lửa chồng → viêm, ngọn lửa bùng.', jlptFallback: 'N2' },
          { kanji: '灰', formula: '厂 (mái/tay) + 火', note: 'Tàn lửa → tro bụi, màu xám.', jlptFallback: 'N2' },
          { kanji: '照', formula: '昭 (sáng rõ) + 灬 (lửa)', note: 'Ánh lửa soi rõ → chiếu sáng.', jlptFallback: 'N2' },
          { kanji: '熱', formula: '埶 + 灬 (lửa)', note: 'Nóng, nhiệt độ, đam mê.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Đốt, nướng, đèn đuốc và khói bụi',
        items: [
          { kanji: '焼', formula: '火 + 尭 (âm ショウ)', note: 'Nướng, đốt cháy.', jlptFallback: 'N3' },
          { kanji: '煙', formula: '火 + 垔 (âm エン)', note: 'Khói.', jlptFallback: 'N3' },
          { kanji: '灯', formula: '火 + 丁 (âm トウ)', note: 'Ngọn đèn.', jlptFallback: 'N2' },
          { kanji: '燃', formula: '火 + 然 (âm ネン)', note: 'Cháy, nhiên liệu.', jlptFallback: 'N2' },
          { kanji: '炒', formula: '火 + 少', note: 'Xào, rang nóng.', usageTag: 'Từ vựng ẩm thực' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ chứa 灬 ở đáy nhưng nghĩa đã mở rộng',
        items: [
          { kanji: '無', formula: 'Rừng rậm cháy biến mất + 灬', note: 'Không có, vô (rất hay gặp).', jlptFallback: 'N3' },
          { kanji: '点', formula: '占 + 灬', note: 'Dấu chấm, điểm số, thắp lên.', jlptFallback: 'N3' },
          { kanji: '黒', formula: 'Ống khói bị ám muội + 灬', note: 'Màu đen.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không phải chữ nào có 灬 ở đáy cũng nói về lửa trực tiếp',
        items: [
          { kanji: '魚', formula: '4 chấm đáy là vây/đuôi cá', note: 'Thuộc bộ 魚 (Ngư) — con cá (tượng hình).', trueRadical: '魚', trueRadicalName: 'Ngư (魚)', jlptFallback: 'N4' },
          { kanji: '鳥', formula: '4 chấm đáy là chân/lông chim', note: 'Thuộc bộ 鳥 (Điểu) — con chim.', trueRadical: '鳥', trueRadicalName: 'Điểu (鳥)', jlptFallback: 'N4' },
          { kanji: '馬', formula: '4 chấm đáy là bốn vó ngựa', note: 'Thuộc bộ 馬 (Mã) — con ngựa.', trueRadical: '馬', trueRadicalName: 'Mã (馬)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '日',
    theme: 'nature',
    hanViet: 'NHẬT',
    coreMeaning: 'Mặt trời, ngày tháng, ánh sáng và thời tiết',
    cognitiveTip:
      'Gặp 日 thường liên quan đến trục thời gian (sáng, sớm, giờ giấc) hoặc thời tiết ánh nắng (quang đãng, ấm áp, tối).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ánh sáng mặt trời và mốc thời gian trong ngày',
        items: [
          { kanji: '日', formula: 'Chữ gốc', note: 'Mặt trời, ngày.', jlptFallback: 'N5' },
          { kanji: '明', formula: '日 (mặt trời) + 月 (mặt trăng)', note: 'Hai nguồn sáng → sáng sủa, rõ ràng.', jlptFallback: 'N4' },
          { kanji: '早', formula: '日 (mặt trời) + 十 (ngọn cây)', note: 'Mặt trời mới lên → sớm.', jlptFallback: 'N4' },
          { kanji: '昼', formula: '尺 + 旦 (mặt trời trên chân trời)', note: 'Buổi trưa, ban ngày.', jlptFallback: 'N4' },
          { kanji: '晩', formula: '日 + 免 (khuất bóng)', note: 'Buổi tối, xế chiều.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Thời tiết, độ sáng và giờ giấc',
        items: [
          { kanji: '時', formula: '日 + 寺 (âm ジ)', note: 'Thời gian, giờ.', jlptFallback: 'N5' },
          { kanji: '晴', formula: '日 + 青 (âm セイ)', note: 'Trời nắng ráo, quang đãng.', jlptFallback: 'N4' },
          { kanji: '暗', formula: '日 + 音 (âm アン)', note: 'Tối tăm, âm u.', jlptFallback: 'N4' },
          { kanji: '暖', formula: '日 + 爰 (âm ダン)', note: 'Ấm áp.', jlptFallback: 'N3' },
          { kanji: '映', formula: '日 + 央 (âm エイ)', note: 'Phản chiếu, chiếu phim.', jlptFallback: 'N4' },
          { kanji: '昨', formula: '日 + 乍 (âm サク)', note: 'Hôm qua, trước đó.', jlptFallback: 'N3' },
          { kanji: '曜', formula: '日 + 翟 (âm ヨウ)', note: 'Thứ trong tuần.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mở rộng chứa 日 bên trong',
        items: [
          { kanji: '春', formula: 'Ba cây vươn dưới 日', note: 'Mùa xuân.', jlptFallback: 'N4' },
          { kanji: '間', formula: '門 (cổng) + 日 (ánh nắng lọt qua)', note: 'Khoảng giữa, thời gian.', jlptFallback: 'N5' },
          { kanji: '題', formula: '是 (có 日) + 頁', note: 'Chủ đề, đề bài.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 日 (hẹp dọc) với 曰 (bè ngang – nói) và 目 (2 gạch)',
        items: [
          { kanji: '目', formula: 'Có 2 gạch ngang bên trong', note: 'Thuộc bộ 目 (Mục) — con mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
          { kanji: '白', formula: 'Có thêm nét phẩy trên đỉnh', note: 'Thuộc bộ 白 (Bạch) — màu trắng.', trueRadical: '白', trueRadicalName: 'Bạch (白)', jlptFallback: 'N5' },
          { kanji: '書', formula: 'Phần đáy là 曰 (Viết), nét rộng hơn 日', note: 'Thuộc bộ 曰 (Viết) — viết, sách vở.', trueRadical: '曰', trueRadicalName: 'Viết (曰)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '土',
    theme: 'nature',
    hanViet: 'THỔ',
    coreMeaning: 'Đất đai, mặt nền, xây dựng và vị trí',
    cognitiveTip:
      'Chữ có 土 bên trái hoặc đáy thường mô tả địa hình (dốc, thành, hố), vị trí (nơi chốn, vùng) hoặc việc đắp/phá đất.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mặt đất, ranh giới và kiến tạo',
        items: [
          { kanji: '土', formula: 'Chữ gốc', note: 'Đất đai, thứ bảy.', jlptFallback: 'N5' },
          { kanji: '埋', formula: '土 (đất) + 里 (làng/trong)', note: 'Chôn vùi trong đất.', jlptFallback: 'N2' },
          { kanji: '圧', formula: '厂 (vách đá) + 土 (đất)', note: 'Ép đè xuống đất → áp lực.', jlptFallback: 'N2' },
          { kanji: '在', formula: 'Mầm mọc trên 土', note: 'Hiện diện, tồn tại.', jlptFallback: 'N3' },
          { kanji: '型', formula: '刑 + 土 (khuôn đất)', note: 'Khuôn mẫu, kiểu dáng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Địa lý, công trình và tác động lên nền đất',
        items: [
          { kanji: '地', formula: '土 + 也 (âm チ/ジ)', note: 'Mặt đất, khu vực, địa phương.', jlptFallback: 'N4' },
          { kanji: '場', formula: '土 + 昜 (âm ジョウ)', note: 'Nơi chốn, địa điểm.', jlptFallback: 'N4' },
          { kanji: '坂', formula: '土 + 反 (âm ハン)', note: 'Con dốc.', jlptFallback: 'N3' },
          { kanji: '城', formula: '土 + 成 (âm ジョウ)', note: 'Lâu đài, thành trì.', jlptFallback: 'N2' },
          { kanji: '壊', formula: '土 + 褱 (âm カイ)', note: 'Phá hủy, hư hỏng.', jlptFallback: 'N2' },
          { kanji: '域', formula: '土 + 或 (âm イキ)', note: 'Khu vực, vùng lãnh thổ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng làm khối nền cho chữ quen thuộc khác',
        items: [
          { kanji: '寺', formula: '土 + 寸', note: 'Ngôi chùa (rất năng suất làm thanh phù).', jlptFallback: 'N3' },
          { kanji: '均', formula: '土 + 匀', note: 'San phẳng đều → bình quân, cân đều.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Quy tắc vàng: Đất (土) đáy rộng vững — Sĩ (士) vai rộng oai',
        items: [
          { kanji: '士', formula: 'Nét trên dài hơn nét dưới', note: 'Thuộc bộ 士 (Sĩ) — học giả, võ sĩ.', trueRadical: '士', trueRadicalName: 'Sĩ (士)', jlptFallback: 'N2' },
          { kanji: '吉', formula: 'Phần trên là 士 (vai rộng), không phải 土', note: 'Thuộc bộ 口 (Khẩu) — tốt lành.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N1' },
          { kanji: '志', formula: 'Phần trên là 士 (Sĩ) + 心', note: 'Thuộc bộ 心 (Tâm) — ý chí.', trueRadical: '心', trueRadicalName: 'Tâm (心)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '金',
    displayVariant: '釒',
    theme: 'nature',
    hanViet: 'KIM',
    coreMeaning: 'Kim loại, dụng cụ cơ khí và tiền bạc',
    cognitiveTip:
      'Gặp bộ 金 bên trái, chữ gần như chắc chắn nói về tên kim loại (sắt, bạc, đồng), vật sắc/cứng (kim, chìa khóa) hoặc tiền bạc.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vật chất kim loại và giá trị tiền tệ',
        items: [
          { kanji: '金', formula: 'Chữ gốc', note: 'Vàng, kim loại, tiền bạc.', jlptFallback: 'N5' },
          { kanji: '鋭', formula: '金 (kim loại) + 兌 (sắc bén)', note: 'Sắc bén, nhạy bén.', jlptFallback: 'N1' },
          { kanji: '鈍', formula: '金 + 屯 (cùn)', note: 'Cùn, chậm chạp.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Khoáng vật, dụng cụ và tài chính',
        items: [
          { kanji: '銀', formula: '金 + 艮 (âm ギン)', note: 'Bạc (trong 銀行 – ngân hàng).', jlptFallback: 'N4' },
          { kanji: '鉄', formula: '金 + 失 (âm テツ)', note: 'Sắt, đường sắt.', jlptFallback: 'N3' },
          { kanji: '銅', formula: '金 + 同 (âm ドウ)', note: 'Kim loại đồng.', jlptFallback: 'N2' },
          { kanji: '鏡', formula: '金 + 竟 (âm キョウ)', note: 'Cái gương (xưa đúc đồng).', jlptFallback: 'N2' },
          { kanji: '針', formula: '金 + 十 (âm シン)', note: 'Cây kim, kim đồng hồ.', jlptFallback: 'N2' },
          { kanji: '鍵', formula: '金 + 建 (âm ケン)', note: 'Chìa khóa, phím đàn.', jlptFallback: 'N2' },
          { kanji: '釣', formula: '金 + 勺 (âm チョウ)', note: 'Câu cá (lưỡi câu kim loại).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ giữ âm/mượn nghĩa mở rộng từ kim loại',
        items: [
          { kanji: '鑑', formula: '金 + 監', note: 'Gương soi chuẩn → giám định, tấm gương.', jlptFallback: 'N1' },
          { kanji: '銭', formula: '金 + 戋', note: 'Đồng xu, tiền lẻ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt phần mái của 金 với 全 / 企 / 合',
        items: [
          { kanji: '全', formula: 'Dưới mái là 王 (Vương), không có 2 chấm', note: 'Thuộc bộ 入 (Nhập) — toàn bộ.', trueRadical: '入', trueRadicalName: 'Nhập (入)', jlptFallback: 'N3' },
          { kanji: '会', formula: 'Dưới mái là 云, không phải 金', note: 'Thuộc bộ 人 (Nhân) — gặp gỡ.', trueRadical: '人', trueRadicalName: 'Nhân (人)', jlptFallback: 'N5' },
        ],
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 3: HÀNH ĐỘNG, LỜI NÓI & ĐỜI SỐNG
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '言',
    displayVariant: '訁',
    theme: 'life',
    hanViet: 'NGÔN',
    coreMeaning: 'Lời nói, ngôn ngữ và giao tiếp',
    cognitiveTip:
      'Đứng bên trái biến thể nhẹ với 3 gạch trên miệng. Hầu như mọi động từ giao tiếp, ghi chép, bàn bạc hay xin lỗi đều mang 言.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lời nói chân thật, bàn luận và giao ước',
        items: [
          { kanji: '言', formula: 'Chữ gốc', note: 'Nói, lời nói.', jlptFallback: 'N5' },
          { kanji: '計', formula: '言 (lời) + 十 (đếm đủ)', note: 'Đo đạc, tính toán, kế hoạch.', jlptFallback: 'N4' },
          { kanji: '設', formula: '言 (nói) + 殳 (thao tác)', note: 'Bố trí, thiết lập.', jlptFallback: 'N2' },
          { kanji: '信', formula: '亻 (người) + 言 (lời)', note: 'Giữ lời nói → tin tưởng (bộ gốc 人).', jlptFallback: 'N3' },
          { kanji: '訳', formula: '言 + 尺 (đo giải)', note: 'Dịch thuật, lý do.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Đọc, nói, ghi chép, tranh luận và cảm ơn',
        items: [
          { kanji: '話', formula: '言 + 舌 (cái lưỡi)', note: 'Nói chuyện, câu chuyện.', jlptFallback: 'N5' },
          { kanji: '語', formula: '言 + 吾 (âm ゴ)', note: 'Ngôn ngữ, kể lại.', jlptFallback: 'N5' },
          { kanji: '読', formula: '言 + 売 (âm ドク)', note: 'Đọc sách.', jlptFallback: 'N5' },
          { kanji: '記', formula: '言 + 己 (âm キ)', note: 'Ghi chép, ký ức.', jlptFallback: 'N3' },
          { kanji: '謝', formula: '言 + 射 (âm シャ)', note: 'Cảm ơn, xin lỗi.', jlptFallback: 'N2' },
          { kanji: '試', formula: '言 + 式 (âm シ)', note: 'Thử nghiệm, kỳ thi.', jlptFallback: 'N4' },
          { kanji: '議', formula: '言 + 義 (âm ギ)', note: 'Bàn bạc, nghị luận.', jlptFallback: 'N3' },
          { kanji: '説', formula: '言 + 兌 (âm セツ)', note: 'Giải thích, thuyết minh.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '言 đặt phía dưới hoặc giữa chữ ghép',
        items: [
          { kanji: '警', formula: '敬 (cẩn trọng) + 言', note: 'Cảnh báo, cảnh sát.', jlptFallback: 'N2' },
          { kanji: '誓', formula: '折 + 言', note: 'Lời thề, cam kết.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt phần đầu 言 với 音 (Âm) và 辛 (Tân)',
        items: [
          { kanji: '音', formula: 'Đáy là 日 (một gạch), không phải 口', note: 'Thuộc bộ 音 (Âm) — âm thanh.', trueRadical: '音', trueRadicalName: 'Âm (音)', jlptFallback: 'N4' },
          { kanji: '立', formula: 'Giống nửa trên của 言 nhưng không có 口', note: 'Thuộc bộ 立 (Lập) — đứng lên.', trueRadical: '立', trueRadicalName: 'Lập (立)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '辵',
    displayVariant: '辶',
    theme: 'life',
    hanViet: 'SƯỚC',
    coreMeaning: 'Bước đi, di chuyển, khoảng cách và tiến trình',
    cognitiveTip:
      'Bao dưới và bên trái như chiếc thuyền lướt đi. Cứ gặp 辶 là nghĩ ngay đến sự dịch chuyển, đường xá, xa gần hoặc chọn lựa trên đường.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Con đường, gặp gỡ và bước tiến',
        items: [
          { kanji: '道', formula: '辶 (bước đi) + 首 (đầu)', note: 'Con đường, đạo lý.', jlptFallback: 'N4' },
          { kanji: '進', formula: '辶 (đi) + 隹 (chim bay tiến)', note: 'Tiến lên phía trước.', jlptFallback: 'N3' },
          { kanji: '送', formula: '辶 (đi) + 关', note: 'Gửi đi, tiễn đưa.', jlptFallback: 'N4' },
          { kanji: '追', formula: '辶 + 𠂤', note: 'Đuổi theo, truy tìm.', jlptFallback: 'N3' },
          { kanji: '選', formula: '辶 + 巽', note: 'Lựa chọn, tuyển chọn.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Khoảng cách, đi lại và tốc độ',
        items: [
          { kanji: '通', formula: '辶 + 甬 (âm ツウ)', note: 'Đi qua, thông suốt, giao thông.', jlptFallback: 'N4' },
          { kanji: '近', formula: '辶 + 斤 (âm キン)', note: 'Gần gũi.', jlptFallback: 'N4' },
          { kanji: '遠', formula: '辶 + 袁 (âm エン)', note: 'Xa xôi.', jlptFallback: 'N4' },
          { kanji: '速', formula: '辶 + 束 (âm ソク)', note: 'Nhanh chóng, tốc độ.', jlptFallback: 'N3' },
          { kanji: '遅', formula: '辶 + 犀 (âm チ)', note: 'Chậm trễ, muộn.', jlptFallback: 'N3' },
          { kanji: '返', formula: '辶 + 反 (âm ヘン)', note: 'Trả lại, hồi đáp.', jlptFallback: 'N3' },
          { kanji: '運', formula: '辶 + 軍 (âm ウン)', note: 'Vận chuyển, vận may.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Diễn tiến thời gian hoặc không gian trừu tượng',
        items: [
          { kanji: '週', formula: '辶 + 周 (vòng quanh)', note: 'Một tuần lễ (vòng 7 ngày).', jlptFallback: 'N5' },
          { kanji: '過', formula: '辶 + 咼 (âm カ)', note: 'Trôi qua, vượt mức, quá khứ.', jlptFallback: 'N3' },
          { kanji: '違', formula: '辶 + 韋 (âm イ)', note: 'Khác biệt, sai lệch.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt kỹ 辶 (Sước – 1 chấm) với 廴 (Dẫn – không chấm)',
        items: [
          { kanji: '建', formula: 'Chân là 廴 (Dẫn – không có chấm trên)', note: 'Thuộc bộ 廴 (Dẫn) — xây dựng.', trueRadical: '廴', trueRadicalName: 'Dẫn (廴)', jlptFallback: 'N4' },
          { kanji: '延', formula: 'Chân là 廴 (Dẫn – nét dài phẳng)', note: 'Thuộc bộ 廴 (Dẫn) — kéo dài, trì hoãn.', trueRadical: '廴', trueRadicalName: 'Dẫn (廴)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '糸',
    theme: 'life',
    hanViet: 'MỊCH',
    coreMeaning: 'Sợi tơ, vải vóc, sự kết nối và trình tự',
    cognitiveTip:
      'Từ hình ảnh bó sợi dệt vải, 糸 mở rộng sang giấy, tranh vẽ, đường kẻ, màu sắc nhuộm sợi và sự nối tiếp.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Buộc nối, đứt liền và dệt tạo',
        items: [
          { kanji: '糸', formula: 'Chữ gốc', note: 'Sợi chỉ, sợi tơ.', jlptFallback: 'N2' },
          { kanji: '結', formula: '糸 (sợi) + 吉 (tốt lành)', note: 'Thắt chặt → kết nối, kết hôn.', jlptFallback: 'N3' },
          { kanji: '組', formula: '糸 (sợi) + 且 (xếp lớp)', note: 'Đan kết → tổ chức, lắp ghép.', jlptFallback: 'N3' },
          { kanji: '絶', formula: '糸 + 刀/色 (cắt sợi)', note: 'Đứt đoạn → tuyệt đối, chấm dứt.', jlptFallback: 'N3' },
          { kanji: '細', formula: '糸 (sợi) + 田 (ô nhỏ)', note: 'Nhỏ mảnh → mảnh mai, chi tiết.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Giấy, tranh, đường dây, luyện tập và màu sắc',
        items: [
          { kanji: '紙', formula: '糸 + 氏 (âm シ)', note: 'Giấy (xưa dệt từ sợi).', jlptFallback: 'N4' },
          { kanji: '絵', formula: '糸 + 会 (âm エ)', note: 'Bức tranh (vẽ trên lụa).', jlptFallback: 'N3' },
          { kanji: '線', formula: '糸 + 泉 (âm セン)', note: 'Đường kẻ, tuyến đường.', jlptFallback: 'N3' },
          { kanji: '続', formula: '糸 + 売 (âm ゾク)', note: 'Tiếp tục, nối dài.', jlptFallback: 'N3' },
          { kanji: '練', formula: '糸 + 東 (âm レン)', note: 'Tôi luyện, luyện tập (練習).', jlptFallback: 'N3' },
          { kanji: '緑', formula: '糸 + 录 (âm リョク)', note: 'Màu xanh lá.', jlptFallback: 'N3' },
          { kanji: '終', formula: '糸 + 冬 (cuối cùng)', note: 'Kết thúc sợi chỉ → kết thúc.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng có bộ 糸 ở đáy',
        items: [
          { kanji: '緊', formula: '臤 + 糸 (kéo căng sợi)', note: 'Căng thẳng, khẩn cấp.', jlptFallback: 'N2' },
          { kanji: '系', formula: 'Nối các sợi trên xuống', note: 'Hệ thống, nối tiếp.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt phần dưới của 糸 với 小 hoặc 示',
        items: [
          { kanji: '孫', formula: 'Bên phải là 系 (có thêm phẩy đỉnh)', note: 'Thuộc bộ 子 (Tử) — cháu.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N2' },
          { kanji: '示', formula: 'Không có cuộn xoắn ở trên', note: 'Thuộc bộ 示 (Thị) — bày tỏ, chỉ ra.', trueRadical: '示', trueRadicalName: 'Thị (示)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '宀',
    theme: 'life',
    hanViet: 'MIÊN',
    coreMeaning: 'Mái nhà, nơi ở và sự che chở bên trong',
    cognitiveTip:
      'Mái nhà chỉ có đúng 1 chấm trên đầu (khác 广 có chấm trên khung lệch). Nhìn thấy 宀 là nghĩ tới gia đình, căn phòng và sự bảo bọc.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cuộc sống và sự an toàn dưới mái nhà',
        items: [
          { kanji: '家', formula: '宀 (mái nhà) + 豕 (heo nuôi)', note: 'Ngôi nhà, gia đình.', jlptFallback: 'N4' },
          { kanji: '安', formula: '宀 (mái nhà) + 女 (phụ nữ)', note: 'An yên, giá rẻ.', jlptFallback: 'N5' },
          { kanji: '字', formula: '宀 (mái nhà) + 子 (con trẻ)', note: 'Con trẻ học trong nhà → chữ viết.', jlptFallback: 'N4' },
          { kanji: '守', formula: '宀 (nhà) + 寸 (tay giữ)', note: 'Giữ gìn nhà cửa → bảo vệ, tuân thủ.', jlptFallback: 'N3' },
          { kanji: '宿', formula: '宀 + 亻 + 百', note: 'Nhà nghỉ trọ, bài tập về nhà.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phòng ốc, khách khứa và sự định cư',
        items: [
          { kanji: '室', formula: '宀 + 至 (âm シツ)', note: 'Căn phòng.', jlptFallback: 'N4' },
          { kanji: '客', formula: '宀 + 各 (âm キャク)', note: 'Vị khách ghé thăm.', jlptFallback: 'N3' },
          { kanji: '定', formula: '宀 + 正 (âm テイ)', note: 'Ổn định, quyết định.', jlptFallback: 'N3' },
          { kanji: '完', formula: '宀 + 元 (âm カン)', note: 'Hoàn tất, trọn vẹn.', jlptFallback: 'N3' },
          { kanji: '宅', formula: '宀 + 乇 (âm タク)', note: 'Nhà riêng, tư gia.', jlptFallback: 'N2' },
          { kanji: '寝', formula: '宀 + 丬 + 浸', note: 'Nằm ngủ trên giường trong nhà.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mang nghĩa trừu tượng nhưng vẫn dựa vào hình mái che',
        items: [
          { kanji: '宇', formula: '宀 (mái nhà) + 于', note: 'Mái trời, khoảng không gian (trong 宇宙).', jlptFallback: 'N2' },
          { kanji: '宙', formula: '宀 (mái nhà) + 由', note: 'Trục thời gian/không gian (trong 宇宙).', jlptFallback: 'N2' },
          { kanji: '実', formula: '宀 + 貫 (chất đầy)', note: 'Đầy ắp trong nhà → thật sự, quả thực.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt kỹ 宀 (mái nhà), 穴 (hang lỗ có 八), 冖 (không chấm) và 广',
        items: [
          { kanji: '写', formula: 'Không có chấm trên đỉnh (bộ 冖)', note: 'Thuộc bộ 冖 (Mịch trùm) — sao chép, chụp ảnh.', trueRadical: '冖', trueRadicalName: 'Mịch trùm (冖)', jlptFallback: 'N4' },
          { kanji: '空', formula: 'Dưới mái có thêm 八 tạo hang vòm (穴)', note: 'Thuộc bộ 穴 (Huyệt) — bầu trời, trống rỗng.', trueRadical: '穴', trueRadicalName: 'Huyệt (穴)', jlptFallback: 'N5' },
          { kanji: '店', formula: 'Khung 广 mở trái, không phải mái cân 宀', note: 'Thuộc bộ 广 (Nghiễm) — cửa hàng.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '貝',
    theme: 'life',
    hanViet: 'BỐI',
    coreMeaning: 'Vỏ sò, tiền tệ, mua bán và giá trị',
    cognitiveTip:
      'Thời cổ dùng vỏ sò làm tiền trao đổi. Bởi vậy hễ gặp 貝 trong Kanji là liên tưởng ngay đến tiền bạc, giao thương, giàu nghèo hoặc giá trị.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Giao dịch mua bán và giàu nghèo',
        items: [
          { kanji: '貝', formula: 'Chữ gốc', note: 'Vỏ sò, con sò.', jlptFallback: 'N2' },
          { kanji: '買', formula: '罒 (lưới/túi) + 貝 (tiền)', note: 'Dùng tiền lấy đồ → mua.', jlptFallback: 'N5' },
          { kanji: '貧', formula: '分 (chia nhỏ) + 貝 (tiền)', note: 'Tiền bị chia ít → nghèo khó.', jlptFallback: 'N2' },
          { kanji: '負', formula: 'Người cúi cõng 貝 (nợ)', note: 'Mang nợ → thua, gánh vác.', jlptFallback: 'N3' },
          { kanji: '質', formula: 'Hai cây rìu cân + 貝', note: 'Định giá vật thế chấp → chất lượng, câu hỏi.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tài chính, giá trị, khen thưởng và chi phí',
        items: [
          { kanji: '貯', formula: '貝 + 宁 (âm チョ)', note: 'Tích trữ, tiết kiệm tiền.', jlptFallback: 'N2' },
          { kanji: '貴', formula: '貝 + phần giữ tay', note: 'Đắt giá, quý trọng.', jlptFallback: 'N2' },
          { kanji: '賞', formula: '尚 (tôn cao) + 貝', note: 'Phần thưởng, giải thưởng.', jlptFallback: 'N2' },
          { kanji: '財', formula: '貝 + 才 (âm ザイ)', note: 'Tài sản, tài chính.', jlptFallback: 'N2' },
          { kanji: '費', formula: '弗 (tiêu tan) + 貝', note: 'Chi phí, tiêu dùng.', jlptFallback: 'N3' },
          { kanji: '貨', formula: '化 + 貝', note: 'Hàng hóa, tiền tệ.', jlptFallback: 'N2' },
          { kanji: '貸', formula: '代 + 貝', note: 'Cho mượn, cho vay.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Liên hệ thương mại nhưng thuộc bộ khác',
        items: [
          { kanji: '売', formula: '士 + 冖 + 儿 (rút gọn từ 賣 có 貝)', note: 'Bán hàng (bản giản hóa của Nhật bỏ mất 貝).', usageTag: 'Shinjitai lược 貝', jlptFallback: 'N4' },
          { kanji: '読', formula: '言 + 売 (âm ドク)', note: 'Đọc (phần phải giống chữ 売).', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Cẩn thận phần chân của 貝 (ハ hai nét tách) và 見 (儿 chân móc)',
        items: [
          { kanji: '見', formula: 'Chân là 儿 có nét móc lên', note: 'Thuộc bộ 見 (Kiến) — nhìn thấy.', trueRadical: '見', trueRadicalName: 'Kiến (見)', jlptFallback: 'N5' },
          { kanji: '頁', formula: 'Có thêm nét gạch trên đỉnh (一/丿)', note: 'Thuộc bộ 頁 (Hiệt) — trang sách, đầu người.', trueRadical: '頁', trueRadicalName: 'Hiệt (頁)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '疒',
    theme: 'life',
    hanViet: 'NẠCH',
    coreMeaning: 'Bệnh tật, đau ốm và chữa trị',
    cognitiveTip:
      'Mái che bên trái có thêm 2 chấm nghiêng giống người nằm trên giường bệnh. Gặp 疒 là 99% liên quan đau ốm, mệt mỏi hoặc điều trị.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Triệu chứng đau nhức và thể trạng suy yếu',
        items: [
          { kanji: '病', formula: '疒 (bệnh) + 丙 (âm ビョウ)', note: 'Bệnh tật, ốm đau.', jlptFallback: 'N4' },
          { kanji: '痛', formula: '疒 (bệnh) + 甬 (đâm xuyên)', note: 'Đau nhức.', jlptFallback: 'N3' },
          { kanji: '疲', formula: '疒 (bệnh) + 皮 (da rũ)', note: 'Mệt mỏi, rã rời.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tên triệu chứng, trị liệu và thói tật',
        items: [
          { kanji: '症', formula: '疒 + 正 (âm ショウ)', note: 'Triệu chứng, hội chứng.', jlptFallback: 'N2' },
          { kanji: '療', formula: '疒 + 尞 (âm リョウ)', note: 'Điều trị, chữa bệnh.', jlptFallback: 'N2' },
          { kanji: '癖', formula: '疒 + 辟 (âm ヘキ)', note: 'Thói quen xấu, tật.', jlptFallback: 'N1' },
          { kanji: '痩', formula: '疒 + 叟', note: 'Gầy đi, giảm cân.', usageTag: 'Hay gặp đời sống', jlptFallback: 'N1' },
          { kanji: '痢', formula: '疒 + 利 (âm リ)', note: 'Bệnh tiêu chảy (下痢).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng có gốc 疒',
        items: [
          { kanji: '痕', formula: '疒 + 艮 (âm コン)', note: 'Vết sẹo, dấu vết lưu lại.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 疒 (có 2 chấm bên sườn trái) với 广 (Nghiễm – nhà/cửa)',
        items: [
          { kanji: '広', formula: 'Chỉ có 1 chấm trên đỉnh, khung thoáng', note: 'Thuộc bộ 广 (Nghiễm) — rộng lớn.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
          { kanji: '店', formula: 'Mái 广 không có 2 chấm bên sườn', note: 'Thuộc bộ 广 (Nghiễm) — cửa hàng.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
          { kanji: '度', formula: 'Mái 广 chỉ mức độ/nhiệt độ', note: 'Thuộc bộ 广 (Nghiễm) — lần, độ.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '食',
    displayVariant: '飠',
    theme: 'life',
    hanViet: 'THỰC',
    coreMeaning: 'Ăn uống, cơm gạo và dinh dưỡng',
    cognitiveTip:
      'Đứng bên trái thu gọn thành bộ thực (飠). Gặp bộ này thường liên quan bữa ăn, thức ăn, đói no hoặc quán xá.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hoạt động ăn uống hằng ngày',
        items: [
          { kanji: '食', formula: 'Chữ gốc', note: 'Ăn, thức ăn, bữa ăn.', jlptFallback: 'N5' },
          { kanji: '飲', formula: '飠 (ăn) + 欠 (há miệng)', note: 'Uống.', jlptFallback: 'N5' },
          { kanji: '飢', formula: '飠 + 几 (trống rỗng)', note: 'Đói khát, thiếu ăn.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Món ăn, quán xá và cảm giác đói no',
        items: [
          { kanji: '飯', formula: '飠 + 反 (âm ハン)', note: 'Cơm, bữa cơm.', jlptFallback: 'N4' },
          { kanji: '館', formula: '飠 + 官 (âm カン)', note: 'Tòa nhà lớn, quán (như 図書館).', jlptFallback: 'N4' },
          { kanji: '飼', formula: '飠 + 司 (âm シ)', note: 'Cho ăn, nuôi thú.', jlptFallback: 'N2' },
          { kanji: '飽', formula: '飠 + 包 (âm ホウ)', note: 'Ăn no, chán ngấy.', jlptFallback: 'N2' },
          { kanji: '飾', formula: '飠 + 巾/饰', note: 'Trang trí, bày biện.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ giữ dáng 養/餐 của nguồn dinh dưỡng',
        items: [
          { kanji: '養', formula: '羊 (cừu) + 食', note: 'Nuôi dưỡng, bồi bổ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 食 (Thực) với 良 (Lương) và 舎 (Xá)',
        items: [
          { kanji: '良', formula: 'Không có mái 人 phía trên', note: 'Thuộc bộ 艮 (Cấn) — tốt lành.', trueRadical: '艮', trueRadicalName: 'Cấn (艮)', jlptFallback: 'N3' },
          { kanji: '舎', formula: 'Phần dưới là 口 (nhà), không phải 良', note: 'Thuộc bộ 舌 (Thiệt) — nhà cửa, ký túc xá.', trueRadical: '舌', trueRadicalName: 'Thiệt (舌)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  ...CURATED_RADICAL_PROFILES_BATCH_2,
  ...CURATED_RADICAL_PROFILES_BATCH_3,
  ...CURATED_RADICAL_PROFILES_BATCH_4,
  ...CURATED_RADICAL_PROFILES_BATCH_5,
  ...CURATED_RADICAL_PROFILES_BATCH_6,
];

export const CURATED_RADICAL_MAP = new Map<string, CuratedRadicalStudyProfile>(
  CURATED_RADICAL_PROFILES.map((p) => [p.radical, p])
);

export const FEATURED_RADICAL_ORDER: string[] = CURATED_RADICAL_PROFILES.map((p) => p.radical);
