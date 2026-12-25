import { CuratedRadicalStudyProfile } from '../types/radicalCluster';

/**
 * Batch 2: 20 high-productivity Jōyō radicals expanding curated coverage from 20 → 40.
 * Structured strictly into the 4 pedagogical groups (Hội ý, Hình thanh, Cấu phần khác, Dễ nhìn nhầm).
 */
export const CURATED_RADICAL_PROFILES_BATCH_2: CuratedRadicalStudyProfile[] = [
  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 1: CON NGƯỜI, CƠ THỂ & GIÁC QUAN (BỔ SUNG 6 BỘ)
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '足',
    theme: 'people',
    hanViet: 'TÚC',
    coreMeaning: 'Đôi chân, bước đi, chạy nhảy và đủ đầy',
    cognitiveTip:
      'Đứng bên trái thu gọn nhẹ (nét đáy hất lên). Gặp 足 hầu như đều liên quan động tác đôi chân (bước, nhảy, chạy, giẫm) hoặc nghĩa đủ đầy.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bước chân, đường đi và trạng thái đủ đầy',
        items: [
          { kanji: '足', formula: 'Chữ gốc', note: 'Chân, đủ đầy (túc).', jlptFallback: 'N5' },
          { kanji: '路', formula: '足 (chân) + 各 (mỗi người)', note: 'Nơi mỗi người đặt chân → con đường.', jlptFallback: 'N3' },
          { kanji: '跡', formula: '足 (chân) + 亦', note: 'Dấu chân để lại → vết tích, dấu vết.', jlptFallback: 'N2' },
          { kanji: '踊', formula: '足 + 甬 (nhô lên)', note: 'Nhún nhảy theo nhịp → khiêu vũ, nhảy múa.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuyển động mạnh bằng chân và khoảng cách',
        items: [
          { kanji: '距', formula: '足 + 巨 (âm キョ)', note: 'Khoảng cách (cự ly).', jlptFallback: 'N2' },
          { kanji: '踏', formula: '足 + 沓 (âm トウ)', note: 'Giẫm lên, dẫm bước.', jlptFallback: 'N2' },
          { kanji: '跳', formula: '足 + 兆 (âm チョウ)', note: 'Nhảy bật lên, nảy.', jlptFallback: 'N2' },
          { kanji: '蹴', formula: '足 + 就', note: 'Đá, sút bóng.', usageTag: 'Từ vựng đời sống' },
          { kanji: '跨', formula: '足 + 夸', note: 'Bước qua, vắt qua.', usageTag: 'Hay gặp N2–N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dáng 足 nằm bên dưới chữ diễn tả sự thúc giục',
        items: [
          { kanji: '促', formula: '亻 (người) + 足 (chân)', note: 'Giục giã, thúc đẩy (bộ gốc 人).', jlptFallback: 'N1' },
          { kanji: '捉', formula: '扌 (tay) + 足 (chân)', note: 'Nắm bắt, túm lấy (bộ gốc 手).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt phần dưới của 足 (止) với 走 (Tẩu – có 土 trên đầu)',
        items: [
          { kanji: '走', formula: 'Đỉnh là 土 (Thổ), không phải 口', note: 'Thuộc bộ 走 (Tẩu) — chạy nhanh.', trueRadical: '走', trueRadicalName: 'Tẩu (走)', jlptFallback: 'N4' },
          { kanji: '起', formula: 'Mang chân 走 (Tẩu), không phải 足', note: 'Thuộc bộ 走 (Tẩu) — thức dậy, khởi phát.', trueRadical: '走', trueRadicalName: 'Tẩu (走)', jlptFallback: 'N4' },
          { kanji: '定', formula: 'Dưới là 止 biến thể giống chân 足', note: 'Thuộc bộ 宀 (Miên) — ổn định, quy định.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '耳',
    theme: 'people',
    hanViet: 'NHĨ',
    coreMeaning: 'Đôi tai, lắng nghe và nắm giữ thông tin',
    cognitiveTip:
      'Tượng hình vành tai. Chữ có 耳 thường xoay quanh thính giác, nghe hiểu, nghề nghiệp hoặc mối liên kết.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lắng nghe, nắm bắt và lấy lại',
        items: [
          { kanji: '耳', formula: 'Chữ gốc', note: 'Cái tai.', jlptFallback: 'N5' },
          { kanji: '聞', formula: '門 (cổng) + 耳 (tai)', note: 'Ghép tai sát cổng nghe → nghe, hỏi.', jlptFallback: 'N5' },
          { kanji: '取', formula: '耳 (tai) + 又 (bàn tay)', note: 'Cầm lấy, thu nhận.', jlptFallback: 'N3' },
          { kanji: '最', formula: '冃 + 取', note: 'Đạt mức cao nhất → tối đa, nhất.', jlptFallback: 'N3' },
          { kanji: '恥', formula: '耳 (tai) + 心 (tim)', note: 'Tai đỏ bừng vì ngại → xấu hổ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Âm thanh, lắng nghe và chức vụ',
        items: [
          { kanji: '聴', formula: '耳 + 恵/心 (lắng tâm nghe)', note: 'Lắng nghe chăm chú (thính).', jlptFallback: 'N2' },
          { kanji: '職', formula: '耳 + 音 + 戈', note: 'Chức vụ, nghề nghiệp.', jlptFallback: 'N3' },
          { kanji: '聖', formula: '耳 + 口 + 王', note: 'Nghe thấu hiểu sâu → thánh, thiêng liêng.', jlptFallback: 'N1' },
          { kanji: '聯', formula: '耳 + 絲 (dạng cũ của 連)', note: 'Liên kết (bản Nhật dùng 連).', usageTag: 'Hay gặp tên riêng' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Các chữ mượn khối 耳/取 ở phần phải',
        items: [
          { kanji: '趣', formula: '走 + 取 (có 耳)', note: 'Sở thích, thú vị (bộ gốc 走).', jlptFallback: 'N2' },
          { kanji: '撮', formula: '扌 + 最 (có 耳)', note: 'Chụp ảnh, quay phim (bộ gốc 手).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 耳 (vành tai có 2 gạch trong) với 目 (Mục) hay 敢',
        items: [
          { kanji: '目', formula: 'Khung khép kín cả 4 phía', note: 'Thuộc bộ 目 (Mục) — con mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
          { kanji: '身', formula: 'Dáng thon nghiêng có nét phẩy xiên dài', note: 'Thuộc bộ 身 (Thân) — thân thể.', trueRadical: '身', trueRadicalName: 'Thân (身)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '力',
    theme: 'people',
    hanViet: 'LỰC',
    coreMeaning: 'Sức mạnh, nỗ lực và sự tác động',
    cognitiveTip:
      'Gốc từ hình cái cày/cơ bắp gồng lên. Chữ chứa 力 thường mang sắc thái nỗ lực, giúp đỡ, vận động, công lao hoặc áp chế.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dùng sức để làm việc, giúp đỡ và hợp lực',
        items: [
          { kanji: '力', formula: 'Chữ gốc', note: 'Sức lực, năng lực.', jlptFallback: 'N4' },
          { kanji: '男', formula: '田 (ruộng) + 力 (sức)', note: 'Người dùng sức ngoài ruộng → đàn ông.', jlptFallback: 'N5' },
          { kanji: '協', formula: '十 + ba 力', note: 'Nhiều sức hợp lại → hợp tác, hiệp lực.', jlptFallback: 'N2' },
          { kanji: '劣', formula: '少 (ít) + 力 (sức)', note: 'Ít sức kém hơn → thua kém.', jlptFallback: 'N1' },
          { kanji: '労', formula: 'Đèn lửa trên đầu + 力', note: 'Lao động vất vả.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hành động mạnh, hỗ trợ và chiến thắng',
        items: [
          { kanji: '動', formula: '重 (nặng) + 力 (sức)', note: 'Vận động, chuyển động.', jlptFallback: 'N4' },
          { kanji: '助', formula: '且 + 力 (âm ジョ)', note: 'Giúp đỡ, hỗ trợ.', jlptFallback: 'N3' },
          { kanji: '努', formula: '奴 + 力 (âm ド)', note: 'Cố gắng, nỗ lực.', jlptFallback: 'N3' },
          { kanji: '効', formula: '交 + 力 (âm コウ)', note: 'Hiệu quả, tác dụng.', jlptFallback: 'N2' },
          { kanji: '功', formula: '工 + 力 (âm コウ)', note: 'Công lao, thành công.', jlptFallback: 'N3' },
          { kanji: '勝', formula: '朕 + 力 (âm ショウ)', note: 'Chiến thắng.', jlptFallback: 'N3' },
          { kanji: '加', formula: '力 + 口 (âm カ)', note: 'Thêm vào, gia nhập.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng chứa 力 ở góc hoặc bên trong',
        items: [
          { kanji: '働', formula: '亻 + 動 (có 力)', note: 'Làm việc (bộ gốc 人).', jlptFallback: 'N4' },
          { kanji: '筋', formula: '竹 + 月 + 力', note: 'Cơ bắp, gân, mạch truyện.', jlptFallback: 'N2' },
          { kanji: '務', formula: '矛 + 攵 + 力', note: 'Nhiệm vụ, công việc.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt nét phẩy xuyên đầu của 力 (Lực) với 刀 (Đao) và 九 (Cửu)',
        items: [
          { kanji: '刀', formula: 'Nét ngang gập KHÔNG nhô lên đầu', note: 'Thuộc bộ 刀 (Đao) — con dao.', trueRadical: '刀', trueRadicalName: 'Đao (刀)', jlptFallback: 'N2' },
          { kanji: '九', formula: 'Đuôi móc cong sang phải', note: 'Thuộc bộ 乙 (Ất) — số chín.', trueRadical: '乙', trueRadicalName: 'Ất (乙)', jlptFallback: 'N5' },
          { kanji: '万', formula: 'Nét ngang trên cùng độc lập', note: 'Thuộc bộ 一 (Nhất) — mười nghìn.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '立',
    theme: 'people',
    hanViet: 'LẬP',
    coreMeaning: 'Đứng thẳng, dựng nên, vị trí và sự ngay ngắn',
    cognitiveTip:
      'Tượng hình người dang tay đứng trên mặt đất. Gặp 立 thường gợi sự thiết lập, vị trí, điểm kết hoặc tính chính trực.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đứng vững, đối diện và kết thúc',
        items: [
          { kanji: '立', formula: 'Chữ gốc', note: 'Đứng, thành lập.', jlptFallback: 'N4' },
          { kanji: '位', formula: '亻 (người) + 立 (đứng)', note: 'Chỗ đứng → vị trí, hạng (bộ gốc 人).', jlptFallback: 'N3' },
          { kanji: '泣', formula: '氵 (nước) + 立 (đứng)', note: 'Đứng khóc (bộ gốc 水).', jlptFallback: 'N3' },
          { kanji: '端', formula: '立 + 耑', note: 'Đầu mút, rìa, mép.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dựng nên, cạnh tranh, chương mục và đứa trẻ',
        items: [
          { kanji: '駅', formula: '馬 + 尺 (cũ viết 驛)', note: 'Nhà ga (lưu ý dễ nhầm bên phải).', usageTag: 'Chú ý Shinjitai', jlptFallback: 'N5' },
          { kanji: '競', formula: 'Hai 立 + 兄', note: 'Đứng ngang hàng tranh tài → cạnh tranh.', jlptFallback: 'N2' },
          { kanji: '章', formula: '音 + 十 (gốc 立)', note: 'Chương sách, huy hiệu.', jlptFallback: 'N2' },
          { kanji: '童', formula: '立 + 里 (âm ドウ)', note: 'Đứa trẻ, thiếu nhi.', jlptFallback: 'N2' },
          { kanji: '翌', formula: '羽 (cánh) + 立', note: 'Ngày hôm sau, kế tiếp.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '立 nằm phía trên tạo thành chữ mới rất quen',
        items: [
          { kanji: '音', formula: '立 + 日', note: 'Âm thanh (bộ gốc 音).', jlptFallback: 'N4' },
          { kanji: '意', formula: '音 + 心', note: 'Ý nghĩa, ý định (bộ gốc 心).', jlptFallback: 'N4' },
          { kanji: '親', formula: '立 + 木 + 見', note: 'Bố mẹ, thân thiết (bộ gốc 見).', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 立 (Lập) với 辛 (Tân – thêm gạch và sổ dưới) và 言',
        items: [
          { kanji: '辛', formula: 'Thêm 十 phía dưới 立', note: 'Thuộc bộ 辛 (Tân) — cay, vất vả.', trueRadical: '辛', trueRadicalName: 'Tân (辛)', jlptFallback: 'N3' },
          { kanji: '言', formula: 'Phía dưới là 口 (Khẩu)', note: 'Thuộc bộ 言 (Ngôn) — lời nói.', trueRadical: '言', trueRadicalName: 'Ngôn (言)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '見',
    theme: 'people',
    hanViet: 'KIẾN',
    coreMeaning: 'Nhìn thấy, quan sát, xem xét và gặp gỡ',
    cognitiveTip:
      'Gồm 目 (mắt) đặt trên 儿 (chân người). Hễ thấy 見 bên phải thường nói về việc quan sát, nhận thức, quy tắc hoặc nhận diện.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nhìn nhận, thân thuộc và hiểu biết',
        items: [
          { kanji: '見', formula: '目 (mắt) + 儿 (chân)', note: 'Nhìn thấy, gặp gỡ.', jlptFallback: 'N5' },
          { kanji: '覚', formula: 'Mái học + 見 (nhìn ra)', note: 'Nhìn ra và ghi nhớ → nhớ, tỉnh giấc.', jlptFallback: 'N3' },
          { kanji: '親', formula: '立 + 木 + 見', note: 'Đứng cạnh cây trông ngóng → bố mẹ, thân quen.', jlptFallback: 'N4' },
          { kanji: '規', formula: '夫 + 見', note: 'Nhìn chuẩn theo khuôn → quy tắc, quy định.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Quan sát kỹ, tầm nhìn và tham quan',
        items: [
          { kanji: '観', formula: '雚 (con chim nhìn) + 見', note: 'Quan sát, cảnh quan, quan điểm.', jlptFallback: 'N3' },
          { kanji: '視', formula: '示 + 見 (âm シ)', note: 'Thị lực, nhìn nhận, coi trọng.', jlptFallback: 'N2' },
          { kanji: '覧', formula: '監 (dạng giản) + 見', note: 'Xem toàn cảnh (trong 一覧, 展覧).', jlptFallback: 'N2' },
          { kanji: '現', formula: '王 (ngọc) + 見 (âm ゲン)', note: 'Hiện ra rõ ràng → hiện tại, xuất hiện.', jlptFallback: 'N3' },
          { kanji: '覗', formula: '司 + 見', note: 'Nhìn trộm, ghé mắt nhìn.', usageTag: 'Hay gặp giao tiếp' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng bên trái hiếm hơn hoặc kết hợp thành từ quen thuộc',
        items: [
          { kanji: '寛', formula: '宀 + 艹 + 見', note: 'Rộng lượng, bao dung (bộ gốc 宀).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt chân của 見 (儿 có móc) với 貝 (ハ hai nét tách)',
        items: [
          { kanji: '貝', formula: 'Hai nét chân tách kiểu ハ', note: 'Thuộc bộ 貝 (Bối) — vỏ sò, tiền bạc.', trueRadical: '貝', trueRadicalName: 'Bối (貝)', jlptFallback: 'N2' },
          { kanji: '頁', formula: 'Đầu có 一/丿 + chân tách ハ', note: 'Thuộc bộ 頁 (Hiệt) — đầu, trang sách.', trueRadical: '頁', trueRadicalName: 'Hiệt (頁)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '頁',
    theme: 'people',
    hanViet: 'HIỆT',
    coreMeaning: 'Cái đầu, khuôn mặt và trang giấy',
    cognitiveTip:
      'Gần như luôn nằm bên phải. Nghĩa gốc là cái đầu người, nên sinh ra cả chùm chữ về đầu/mặt (đầu, mặt, cổ), thái độ (lãnh đạo, ngoan ngoãn) và trang mục (đề mục, loại).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bộ phận đầu, mặt và thứ tự dẫn đầu',
        items: [
          { kanji: '頭', formula: '豆 + 頁 (cái đầu)', note: 'Cái đầu, đứng đầu.', jlptFallback: 'N4' },
          { kanji: '顔', formula: '彦 + 頁 (khuôn mặt)', note: 'Gương mặt, sắc mặt.', jlptFallback: 'N4' },
          { kanji: '類', formula: '米 + 大 + 頁', note: 'Phân loại theo đặc điểm → chủng loại.', jlptFallback: 'N2' },
          { kanji: '題', formula: '是 + 頁 (trán/đầu)', note: 'Đề mục, chủ đề, bài tập.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cổ, trán, lãnh đạo, thuận theo và nguyện ước',
        items: [
          { kanji: '順', formula: '川 + 頁 (âm ジュン)', note: 'Thứ tự, thuận lợi.', jlptFallback: 'N2' },
          { kanji: '領', formula: '令 + 頁 (âm リョウ)', note: 'Lãnh đạo, lĩnh vực, biên lai.', jlptFallback: 'N2' },
          { kanji: '願', formula: '原 + 頁 (âm ガン)', note: 'Nguyện vọng, cầu xin.', jlptFallback: 'N3' },
          { kanji: '預', formula: '予 + 頁 (âm ヨ)', note: 'Gửi giữ, ký gửi.', jlptFallback: 'N2' },
          { kanji: '頼', formula: '束 + 頁 (âm ライ)', note: 'Nhờ vả, tin cậy.', jlptFallback: 'N3' },
          { kanji: '額', formula: '客 + 頁 (âm ガク)', note: 'Trán, khung tranh, số tiền.', jlptFallback: 'N2' },
          { kanji: '項', formula: '工 + 頁 (âm コウ)', note: 'Hạng mục, điều khoản.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mang sắc thái lặp lại hoặc hướng đầu',
        items: [
          { kanji: '頻', formula: '歩 + 頁 (âm ヒン)', note: 'Thường xuyên, tần suất.', jlptFallback: 'N1' },
          { kanji: '頂', formula: '丁 + 頁 (âm チョウ)', note: 'Đỉnh cao, nhận khiêm nhường (頂く).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét trên đỉnh (一/丿) để tách 頁 khỏi 貝 và 見',
        items: [
          { kanji: '貝', formula: 'Không có gạch 一 và phẩy trên đầu', note: 'Thuộc bộ 貝 (Bối) — tiền bạc, vỏ sò.', trueRadical: '貝', trueRadicalName: 'Bối (貝)', jlptFallback: 'N2' },
          { kanji: '見', formula: 'Chân móc 儿 và không có gạch trên', note: 'Thuộc bộ 見 (Kiến) — nhìn thấy.', trueRadical: '見', trueRadicalName: 'Kiến (見)', jlptFallback: 'N5' },
        ],
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 2: THIÊN NHIÊN & VẬT CHẤT (BỔ SUNG 8 BỘ)
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '艸',
    displayVariant: '艹',
    theme: 'nature',
    hanViet: 'THẢO',
    coreMeaning: 'Cỏ cây, hoa lá, rau quả và thảo mộc',
    cognitiveTip:
      'Trên đầu chữ luôn gọn thành 艹 (thảo đầu, 3 nét chuẩn Nhật). Cứ thấy 艹 trên nóc là hầu hết liên quan hoa, cỏ, trà, thuốc, rau củ hoặc phủ kín.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cây cỏ, mùa màng và thảo mộc',
        items: [
          { kanji: '草', formula: '艹 (cỏ) + 早 (mọc sớm)', note: 'Ngọn cỏ.', jlptFallback: 'N4' },
          { kanji: '花', formula: '艹 (cỏ cây) + 化 (biến hóa)', note: 'Bông hoa nở ra.', jlptFallback: 'N5' },
          { kanji: '茶', formula: '艹 + 人 + 木', note: 'Cây trà, nước trà.', jlptFallback: 'N5' },
          { kanji: '薬', formula: '艹 (thảo mộc) + 楽 (vui khỏe)', note: 'Thuốc chữa bệnh.', jlptFallback: 'N3' },
          { kanji: '落', formula: '艹 (lá cây) + 洛 (rơi nước)', note: 'Rụng xuống, rơi.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Rau củ, thực vật, hoa lá và sự che phủ',
        items: [
          { kanji: '菜', formula: '艹 + 采 (hái lượm)', note: 'Rau xanh, món ăn.', jlptFallback: 'N3' },
          { kanji: '葉', formula: '艹 + 世 + 木', note: 'Chiếc lá.', jlptFallback: 'N3' },
          { kanji: '苦', formula: '艹 + 古 (âm ク)', note: 'Vị đắng, khổ sở.', jlptFallback: 'N3' },
          { kanji: '英', formula: '艹 + 央 (âm エイ)', note: 'Hoa đẹp, tinh anh (英語).', jlptFallback: 'N4' },
          { kanji: '若', formula: '艹 + 右 (âm ジャク)', note: 'Trẻ trung, non nớt.', jlptFallback: 'N3' },
          { kanji: '荒', formula: '艹 + 亡 + 川', note: 'Hoang vắng, thô bạo, dữ dội.', jlptFallback: 'N2' },
          { kanji: '薄', formula: '艹 + 溥 (âm ハク)', note: 'Mỏng, nhạt màu.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mượn nóc 艹 dù nghĩa đã mở rộng sang thời gian/số lượng',
        items: [
          { kanji: '荷', formula: '艹 + 何', note: 'Hành lý, hàng hóa (xưa gánh bó cỏ).', jlptFallback: 'N3' },
          { kanji: '節', formula: '竹 + 即 (dễ nhầm với 艹)', note: 'Đốt tre, tiết mùa (thuộc bộ 竹).', usageTag: 'Lưu ý đầu 竹', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 艹 (Thảo đầu – 1 nét ngang xuyên 2 sổ) với 竹 (Trúc) hay 廿',
        items: [
          { kanji: '竹', formula: 'Hai nhánh riêng biệt không nối ngang', note: 'Thuộc bộ 竹 (Trúc) — cây tre.', trueRadical: '竹', trueRadicalName: 'Trúc (竹)', jlptFallback: 'N3' },
          { kanji: '甘', formula: 'Gồm nét ngang + khung đáy kín', note: 'Thuộc bộ 甘 (Cam) — ngọt ngào.', trueRadical: '甘', trueRadicalName: 'Cam (甘)', jlptFallback: 'N3' },
          { kanji: '世', formula: 'Khối liền đáy, không phải bộ cỏ trên', note: 'Thuộc bộ 一 (Nhất) — thế giới, đời.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '石',
    theme: 'nature',
    hanViet: 'THẠCH',
    coreMeaning: 'Đá, sỏi, khoáng chất và độ cứng chắc',
    cognitiveTip:
      'Gồm vách đá 厂 và hòn đá 口 ở dưới. Gặp 石 thường nói về đá khoáng, nghiền vỡ, độ cứng hoặc vật nặng chắc.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đá tự nhiên, nghiên cứu và độ chắc chắn',
        items: [
          { kanji: '石', formula: 'Chữ gốc', note: 'Hòn đá, thạch.', jlptFallback: 'N4' },
          { kanji: '岩', formula: '山 (núi) + 石 (đá)', note: 'Tảng đá lớn, vách đá.', jlptFallback: 'N2' },
          { kanji: '破', formula: '石 (đá) + 皮 (rách nát)', note: 'Đá vỡ tung → phá vỡ.', jlptFallback: 'N3' },
          { kanji: '砕', formula: '石 (đá) + 卒 (hết)', note: 'Đập vụn đá → nghiền nát.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Khoáng sản, cứng rắn và nghiên cứu mài giũa',
        items: [
          { kanji: '研', formula: '石 + 開 (mài đá)', note: 'Mài giũa, nghiên cứu (研究).', jlptFallback: 'N4' },
          { kanji: '確', formula: '石 + 鶴 (âm カク)', note: 'Chắc chắn, xác nhận.', jlptFallback: 'N3' },
          { kanji: '硬', formula: '石 + 更 (âm コウ)', note: 'Cứng rắn, khô cứng.', jlptFallback: 'N2' },
          { kanji: '砂', formula: '石 + 少 (âm サ)', note: 'Hạt cát (đá nhỏ vụn).', jlptFallback: 'N2' },
          { kanji: '鉱', formula: '金 + 広 (hay gặp cùng 石)', note: 'Quặng khoáng (lưu ý thuộc bộ 金).', usageTag: 'Cùng chủ đề khoáng', jlptFallback: 'N1' },
          { kanji: '磁', formula: '石 + 兹 (âm ジ)', note: 'Từ tính, gốm sứ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mở rộng có 石 bên trong hoặc làm nền nghĩa',
        items: [
          { kanji: '磨', formula: '麻 + 石', note: 'Mài, đánh răng, trau dồi.', jlptFallback: 'N2' },
          { kanji: '碧', formula: '王 + 白 + 石', note: 'Màu xanh ngọc bích.', usageTag: 'Jinmeiyō / văn học' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 石 (đá có vách 厂) với 右 (Hữu – nét phẩy xuyên ngang)',
        items: [
          { kanji: '右', formula: 'Nét phẩy cắt xuyên nét ngang', note: 'Thuộc bộ 口 (Khẩu) — bên phải.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N5' },
          { kanji: '原', formula: 'Dưới 厂 là 白 + 小, không phải 口', note: 'Thuộc bộ 厂 (Hán) — cánh đồng, nguyên gốc.', trueRadical: '厂', trueRadicalName: 'Hán (厂)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '山',
    theme: 'nature',
    hanViet: 'SƠN',
    coreMeaning: 'Núi non, đỉnh cao, đảo và địa hình dốc',
    cognitiveTip:
      'Ba chỏm núi nhô lên. Gặp 山 thường là địa hình cao thấp, sườn dốc, đảo núi hoặc bờ vực.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Địa hình núi đá, hòn đảo và vách núi',
        items: [
          { kanji: '山', formula: 'Chữ gốc', note: 'Ngọn núi.', jlptFallback: 'N5' },
          { kanji: '岩', formula: '山 (núi) + 石 (đá)', note: 'Đá núi lớn (bộ gốc 山).', jlptFallback: 'N2' },
          { kanji: '島', formula: '鳥 (chim) + 山 (núi giữa biển)', note: 'Hòn đảo.', jlptFallback: 'N3' },
          { kanji: '岸', formula: '山 + 厂 + 干', note: 'Bờ biển, bờ sông dốc.', jlptFallback: 'N3' },
          { kanji: '嵐', formula: '山 (núi) + 風 (gió)', note: 'Cơn bão trên núi.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Đỉnh cao, vách hiểm, thung lũng và hẻm núi',
        items: [
          { kanji: '峰', formula: '山 + 夆 (âm ホウ)', note: 'Đỉnh núi nhọn.', jlptFallback: 'N1' },
          { kanji: '峠', formula: '山 + 上 + 下 (Kokuji)', note: 'Đỉnh đèo (Quốc tự Nhật).', usageTag: 'Quốc tự Nhật', jlptFallback: 'N1' },
          { kanji: '崎', formula: '山 + 奇 (âm キ)', note: 'Mũi đất, sườn dốc (trong 長崎).', jlptFallback: 'N1' },
          { kanji: '崩', formula: '山 + 朋 (âm ホウ)', note: 'Sạt lở núi, sụp đổ.', jlptFallback: 'N1' },
          { kanji: '炭', formula: '山 + 灰 (than núi)', note: 'Than đá, than củi (bộ gốc 火).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '山 biến thành yếu tố phụ tạo chữ quen thuộc',
        items: [
          { kanji: '歳', formula: '止 + 戊 (biến thể 山 ở đỉnh)', note: 'Tuổi tác, năm.', jlptFallback: 'N4' },
          { kanji: '密', formula: '宀 + 必 + 山', note: 'Kín đáo, dày đặc (bộ gốc 宀).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 山 (3 đỉnh nhô) với 出 (Xuất – 2 khối chồng)',
        items: [
          { kanji: '出', formula: 'Hai khung 山 xếp chồng có trục giữa liền', note: 'Thuộc bộ 凵 (Khảm) — đi ra.', trueRadical: '凵', trueRadicalName: 'Khảm (凵)', jlptFallback: 'N5' },
          { kanji: '川', formula: 'Ba dòng dọc không có đáy ngang', note: 'Thuộc bộ 巛 (Xuyên) — dòng sông.', trueRadical: '巛', trueRadicalName: 'Xuyên (川)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '田',
    theme: 'nature',
    hanViet: 'ĐIỀN',
    coreMeaning: 'Ruộng đất, ô vuông, ranh giới và vùng đất',
    cognitiveTip:
      'Hình mảnh ruộng chia 4 ô. Gặp 田 thường chỉ nông nghiệp, phân chia ranh giới, vùng quê hoặc đồ vật hình ô lưới.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đồng ruộng, con người và ranh giới địa lý',
        items: [
          { kanji: '田', formula: 'Chữ gốc', note: 'Ruộng lúa.', jlptFallback: 'N5' },
          { kanji: '男', formula: '田 (ruộng) + 力 (sức)', note: 'Đàn ông, nam giới.', jlptFallback: 'N5' },
          { kanji: '界', formula: '田 (ruộng) + 介 (ngăn chia)', note: 'Ranh giới, thế giới.', jlptFallback: 'N4' },
          { kanji: '畑', formula: '火 (đốt nương) + 田 (ruộng)', note: 'Ruộng khô, vườn rau (Kokuji).', usageTag: 'Quốc tự Nhật', jlptFallback: 'N2' },
          { kanji: '畳', formula: 'Ba 田 chồng + 宜', note: 'Chiếu tatami, gấp lại.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phường xóm, bản vẽ và sự giữ lại',
        items: [
          { kanji: '町', formula: '田 + 丁 (âm チョウ)', note: 'Thị trấn, khu phố.', jlptFallback: 'N4' },
          { kanji: '番', formula: '釆 + 田 (âm バン)', note: 'Số thứ tự, lượt phiên.', jlptFallback: 'N3' },
          { kanji: '留', formula: '卯 + 田 (âm リュウ)', note: 'Ở lại, lưu giữ (留学).', jlptFallback: 'N3' },
          { kanji: '略', formula: '田 + 各 (âm リャク)', note: 'Rút gọn, lược bỏ, chiến lược.', jlptFallback: 'N2' },
          { kanji: '画', formula: 'Khung ô đất/vẽ', note: 'Bức vẽ, kế hoạch (bộ gốc 田).', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '田 nằm ở đỉnh chữ chỉ trí óc hoặc dáng vật',
        items: [
          { kanji: '思', formula: '田 (hình sọ/não) + 心 (tim)', note: 'Suy nghĩ (bộ gốc 心).', jlptFallback: 'N4' },
          { kanji: '細', formula: '糸 (sợi) + 田', note: 'Mảnh mai, chi tiết (bộ gốc 糸).', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 田 (chữ thập kín bên trong) với 由, 甲 hay 申',
        items: [
          { kanji: '由', formula: 'Nét sổ dọc vươn lên khỏi đỉnh', note: 'Thuộc bộ 田 nhưng mang nghĩa lý do, tự do.', trueRadical: '田', trueRadicalName: 'Điền (田)', jlptFallback: 'N3' },
          { kanji: '甲', formula: 'Nét sổ dọc vươn xuống dưới đáy', note: 'Thuộc bộ 田 nhưng nghĩa mai rùa, hạng nhất.', trueRadical: '田', trueRadicalName: 'Điền (田)', jlptFallback: 'N1' },
          { kanji: '車', formula: 'Khối giữa giống 田 nhưng có trục xuyên trên–dưới', note: 'Thuộc bộ 車 (Xa) — xe cộ.', trueRadical: '車', trueRadicalName: 'Xa (車)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '禾',
    theme: 'nature',
    hanViet: 'HÒA',
    coreMeaning: 'Cây lúa, ngũ cốc, mùa vụ và thuế má',
    cognitiveTip:
      'Khác bộ 木 (Mộc) đúng 1 nét phẩy nằm trên đầu (tượng hình bông lúa rũ xuống). Gặp 禾 là liên tưởng ngay đến lúa gạo, mùa thu, phân chia (khoa) và tích trữ.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Thu hoạch lúa, mùa màng và lợi ích',
        items: [
          { kanji: '秋', formula: '禾 (lúa chín) + 火 (lửa nắng)', note: 'Mùa thu.', jlptFallback: 'N4' },
          { kanji: '季', formula: '禾 (lúa) + 子 (non)', note: 'Mùa, quý trong năm (bộ gốc 子).', jlptFallback: 'N3' },
          { kanji: '利', formula: '禾 (lúa) + 刂 (dao cắt)', note: 'Gặt lúa sắc bén → có lợi, lợi ích.', jlptFallback: 'N3' },
          { kanji: '和', formula: '禾 (đủ lúa ăn) + 口 (miệng)', note: 'No ấm → hòa bình, hài hòa (bộ gốc 口).', jlptFallback: 'N3' },
          { kanji: '私', formula: '禾 (lúa riêng) + 厶', note: 'Riêng tư, tôi.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phân loại, thu thuế, cấy trồng và tích tụ',
        items: [
          { kanji: '科', formula: '禾 + 斗 (đấu đong)', note: 'Môn học, khoa, chuyên ngành.', jlptFallback: 'N4' },
          { kanji: '税', formula: '禾 + 兌 (âm ゼイ)', note: 'Thuế (xưa nộp bằng thóc).', jlptFallback: 'N2' },
          { kanji: '積', formula: '禾 + 責 (âm セキ)', note: 'Chất đống, tích lũy.', jlptFallback: 'N3' },
          { kanji: '種', formula: '禾 + 重 (âm シュ)', note: 'Hạt giống, chủng loại.', jlptFallback: 'N3' },
          { kanji: '移', formula: '禾 + 多 (âm イ)', note: 'Di chuyển, dời chỗ.', jlptFallback: 'N3' },
          { kanji: '程', formula: '禾 + 呈 (âm テイ)', note: 'Mức độ, hành trình, quá trình.', jlptFallback: 'N3' },
          { kanji: '秘', formula: '禾 + 必 (âm ヒ)', note: 'Bí mật, giữ kín.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng chứa 禾 ở phần trên/trái',
        items: [
          { kanji: '秀', formula: '禾 + 乃', note: 'Lúa trổ bông đẹp → xuất sắc, tú lệ.', jlptFallback: 'N2' },
          { kanji: '委', formula: '禾 + 女', note: 'Ủy thác, giao phó (bộ gốc 女).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét phẩy đỉnh để tách 禾 (lúa) khỏi 木 (cây gỗ)',
        items: [
          { kanji: '木', formula: 'Đỉnh thẳng không có nét phẩy ngang', note: 'Thuộc bộ 木 (Mộc) — cây cối, gỗ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
          { kanji: '米', formula: 'Có 2 chấm đối xứng hai vai', note: 'Thuộc bộ 米 (Mễ) — hạt gạo.', trueRadical: '米', trueRadicalName: 'Mễ (米)', jlptFallback: 'N3' },
          { kanji: '村', formula: 'Bên trái là 木, không phải 禾', note: 'Thuộc bộ 木 (Mộc) — ngôi làng.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '竹',
    theme: 'nature',
    hanViet: 'TRÚC',
    coreMeaning: 'Cây tre, ống, đồ đan và văn thư cổ',
    cognitiveTip:
      'Đứng trên nóc chữ biến thành cặp đôi nhánh lá tre (⺮). Ngày xưa khắc chữ lên thẻ tre nên ⺮ sinh ra hàng loạt chữ về tính toán, bút viết, trả lời, câu hỏi và đồ đan.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Văn thư, tính toán và nụ cười',
        items: [
          { kanji: '竹', formula: 'Chữ gốc', note: 'Cây tre, trúc.', jlptFallback: 'N3' },
          { kanji: '笑', formula: '⺮ + 夭 (cúi nghiêng như tre)', note: 'Cười vui, mỉm cười.', jlptFallback: 'N3' },
          { kanji: '算', formula: '⺮ + 目 + 廾', note: 'Que tính tre → tính toán.', jlptFallback: 'N3' },
          { kanji: '筆', formula: '⺮ (thân tre) + 聿 (tay cầm)', note: 'Cây bút viết.', jlptFallback: 'N3' },
          { kanji: '答', formula: '⺮ + 合', note: 'Khớp thẻ tre → trả lời, đáp án.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Ống hộp, đốt tre, thứ bậc và giản lược',
        items: [
          { kanji: '箱', formula: '⺮ + 相 (âm ソウ)', note: 'Cái hộp, thùng.', jlptFallback: 'N3' },
          { kanji: '第', formula: '⺮ + 弟 (âm ダイ)', note: 'Thứ tự (第1, 第2).', jlptFallback: 'N3' },
          { kanji: '等', formula: '⺮ + 寺 (âm トウ)', note: 'Ngang bằng, hạng mức, v.v.', jlptFallback: 'N3' },
          { kanji: '管', formula: '⺮ + 官 (âm カン)', note: 'Cái ống, quản lý.', jlptFallback: 'N2' },
          { kanji: '節', formula: '⺮ + 即 (âm セツ)', note: 'Đốt tre, tiết kiệm, lễ tiết.', jlptFallback: 'N2' },
          { kanji: '簡', formula: '⺮ + 間 (âm カン)', note: 'Đơn giản (簡潔, 簡単).', jlptFallback: 'N2' },
          { kanji: '築', formula: '⺮ + 工 + 凡 + 木', note: 'Xây dựng, kiến trúc.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mang ý nghĩa nhạc khí hoặc phép đo',
        items: [
          { kanji: '笛', formula: '⺮ + 由', note: 'Ống sáo, còi.', jlptFallback: 'N2' },
          { kanji: '筋', formula: '⺮ + 月 + 力', note: 'Sợi gân, cơ bắp, mạch truyện.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Nhớ tách đôi ⺮ (2 cụm riêng) khỏi 艹 (1 nét ngang xuyên suốt)',
        items: [
          { kanji: '草', formula: 'Nóc là 艹 (1 gạch ngang nối liền)', note: 'Thuộc bộ 艸 (Thảo) — ngọn cỏ.', trueRadical: '艸', trueRadicalName: 'Thảo (艹)', jlptFallback: 'N4' },
          { kanji: '茶', formula: 'Nóc là 艹 (Thảo), không phải ⺮', note: 'Thuộc bộ 艸 (Thảo) — trà.', trueRadical: '艸', trueRadicalName: 'Thảo (艹)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '雨',
    theme: 'nature',
    hanViet: 'VŨ',
    coreMeaning: 'Cơn mưa, mây tuyết và hiện tượng thời tiết',
    cognitiveTip:
      'Gần như luôn đặt trên nóc chữ như bầu trời có giọt mưa rơi. Cứ thấy 雨 là đoán ngay thời tiết: tuyết, mây, sấm, sương, điện.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Các hiện tượng khí tượng bầu trời',
        items: [
          { kanji: '雨', formula: 'Chữ gốc', note: 'Cơn mưa.', jlptFallback: 'N5' },
          { kanji: '雪', formula: '雨 (mưa) + 彐 (quét được)', note: 'Tuyết rơi.', jlptFallback: 'N4' },
          { kanji: '電', formula: '雨 (mưa) + 申 (tia chớp)', note: 'Điện, tia sét.', jlptFallback: 'N5' },
          { kanji: '雲', formula: '雨 (mưa) + 云 (cuộn lên)', note: 'Đám mây.', jlptFallback: 'N4' },
          { kanji: '雷', formula: '雨 (mưa) + 田 (vang rền)', note: 'Tiếng sấm.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Sương mù, ướt át, nhu cầu và số không',
        items: [
          { kanji: '零', formula: '雨 + 令 (âm レイ)', note: 'Số không, giọt rơi.', jlptFallback: 'N2' },
          { kanji: '霧', formula: '雨 + 務 (âm ム)', note: 'Sương mù dày.', jlptFallback: 'N1' },
          { kanji: '震', formula: '雨 + 辰 (âm シン)', note: 'Rung chấn, động đất (地震).', jlptFallback: 'N2' },
          { kanji: '需', formula: '雨 + 而 (âm ジュ)', note: 'Nhu cầu (cần mưa thuận).', jlptFallback: 'N2' },
          { kanji: '露', formula: '雨 + 路 (âm ロ)', note: 'Giọt sương, phơi bày.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mượn nóc 雨 gợi linh thiêng/không khí',
        items: [
          { kanji: '霊', formula: '雨 + ba 口 (rút gọn)', note: 'Linh hồn, tinh linh.', jlptFallback: 'N1' },
          { kanji: '雰', formula: '雨 + 分 (âm フン)', note: 'Bầu không khí (雰囲気).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 雨 với 两/両 (lưỡng) hay 西 (tây)',
        items: [
          { kanji: '両', formula: 'Không có 4 chấm mưa rơi', note: 'Thuộc bộ 一 (Nhất) — cả hai, đôi bên.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N3' },
          { kanji: '西', formula: 'Bên trong có nét cong, không có trục giữa', note: 'Thuộc bộ 襾 (Á) — hướng tây.', trueRadical: '襾', trueRadicalName: 'Á (襾)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '月',
    theme: 'nature',
    hanViet: 'NGUYỆT',
    coreMeaning: 'Mặt trăng, tháng — và bộ phận cơ thể (nhục 肉)',
    cognitiveTip:
      'Mẹo cực quan trọng: chữ hiện đại hợp nhất 月 (trăng/tháng) và ⺼ (thịt/cơ thể). Thấy 月 ở bên trái hầu hết đều chỉ bộ phận cơ thể (bụng, ngực, chân, tim gan, da, xương).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ánh trăng, thời gian tháng và sự sáng tỏ',
        items: [
          { kanji: '月', formula: 'Chữ gốc', note: 'Mặt trăng, tháng.', jlptFallback: 'N5' },
          { kanji: '明', formula: '日 (mặt trời) + 月 (mặt trăng)', note: 'Sáng sủa, rõ ràng (bộ gốc 日).', jlptFallback: 'N4' },
          { kanji: '有', formula: 'Tay giữ + 月 (miếng thịt)', note: 'Có, sở hữu.', jlptFallback: 'N4' },
          { kanji: '朝', formula: 'Cỏ mặt trời lên + 月', note: 'Buổi sáng.', jlptFallback: 'N4' },
          { kanji: '望', formula: '亡 + 月 + 王', note: 'Trông lên trăng → hy vọng, mong chờ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Nhóm nghĩa cơ thể (nhục 肉) & thời kỳ',
        items: [
          { kanji: '期', formula: '其 + 月 (tháng)', note: 'Kỳ hạn, thời kỳ.', jlptFallback: 'N3' },
          { kanji: '服', formula: '月 + 𠬝', note: 'Quần áo, phục tùng.', jlptFallback: 'N4' },
          { kanji: '腹', formula: '月 (thịt) + 复', note: 'Cái bụng.', jlptFallback: 'N2' },
          { kanji: '脳', formula: '月 (thịt) + 悩 giản', note: 'Bộ não.', jlptFallback: 'N2' },
          { kanji: '腕', formula: '月 (thịt) + 宛', note: 'Cánh tay, tài năng.', jlptFallback: 'N2' },
          { kanji: '腰', formula: '月 (thịt) + 要', note: 'Vùng eo, lưng dưới.', jlptFallback: 'N2' },
          { kanji: '胸', formula: '月 (thịt) + 匈', note: 'Ngực, tấm lòng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '月 đặt ở đáy chỉ bộ phận hoặc dáng thịt',
        items: [
          { kanji: '背', formula: '北 + 月 (cơ thể)', note: 'Lưng, chiều cao.', jlptFallback: 'N3' },
          { kanji: '育', formula: '云 + 月 (cơ thể lớn)', note: 'Nuôi dưỡng, giáo dục.', jlptFallback: 'N3' },
          { kanji: '能', formula: '厶 + 月 + hai 匕', note: 'Khả năng, năng lực.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 月 với 円 (Viên), 用 (Dụng) và 同 (Đồng)',
        items: [
          { kanji: '用', formula: 'Có thêm 1 trục sổ thẳng xuyên giữa', note: 'Thuộc bộ 用 (Dụng) — sử dụng.', trueRadical: '用', trueRadicalName: 'Dụng (用)', jlptFallback: 'N4' },
          { kanji: '円', formula: 'Bên trong chỉ chia chữ thập ngang', note: 'Thuộc bộ 冂 (Quynh) — đồng yên, hình tròn.', trueRadical: '冂', trueRadicalName: 'Quynh (冂)', jlptFallback: 'N5' },
        ],
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════════════
  // NHÓM 3: HÀNH ĐỘNG, LỜI NÓI & ĐỜI SỐNG (BỔ SUNG 6 BỘ)
  // ══════════════════════════════════════════════════════════════════════════
  {
    radical: '門',
    theme: 'life',
    hanViet: 'MÔN',
    coreMeaning: 'Cổng lớn, cửa ra vào, đóng mở và khoảng cách',
    cognitiveTip:
      'Tượng hình cánh cổng 2 cánh. Chữ mang 門 thường diễn tả việc đóng/mở cổng, khoảng trống ở giữa, lắng nghe qua cửa hoặc hỏi han.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đóng mở cửa, lắng nghe và hỏi han',
        items: [
          { kanji: '門', formula: 'Chữ gốc', note: 'Cánh cổng, chuyên môn.', jlptFallback: 'N4' },
          { kanji: '開', formula: '門 (cửa) + hai tay tháo chốt', note: 'Mở ra.', jlptFallback: 'N4' },
          { kanji: '閉', formula: '門 (cửa) + 才 (then cài)', note: 'Đóng lại.', jlptFallback: 'N3' },
          { kanji: '間', formula: '門 (cửa) + 日 (nắng lọt)', note: 'Khoảng giữa, thời gian.', jlptFallback: 'N5' },
          { kanji: '聞', formula: '門 (cửa) + 耳 (tai)', note: 'Nghe, hỏi.', jlptFallback: 'N5' },
          { kanji: '問', formula: '門 (cửa) + 口 (miệng)', note: 'Câu hỏi, tra vấn.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Quan hệ, nội bộ, khe hở và các từ ghép đời sống',
        items: [
          { kanji: '関', formula: '門 + 关 (then cửa)', note: 'Liên quan, cửa ải.', jlptFallback: 'N3' },
          { kanji: '閑', formula: '門 + 木', note: 'Nhàn rỗi, yên tĩnh.', jlptFallback: 'N1' },
          { kanji: '閣', formula: '門 + 各 (âm カク)', note: 'Lầu các, nội các.', jlptFallback: 'N1' },
          { kanji: '闇', formula: '門 + 音 (âm アン)', note: 'Bóng tối.', usageTag: 'Hay gặp đời sống' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mượn khối 間/開 làm thanh phù',
        items: [
          { kanji: '簡', formula: '⺮ + 間 (có 門)', note: 'Đơn giản (bộ gốc 竹).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 門 (cổng đóng kín hai cánh) với 闘 (tranh đấu)',
        items: [
          { kanji: '同', formula: 'Khung ngoài 冂 không chia 2 cánh cửa', note: 'Thuộc bộ 口 (Khẩu) — giống nhau.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N4' },
          { kanji: '周', formula: 'Khung ngoài 冂 (Quynh)', note: 'Thuộc bộ 口 (Khẩu) — xung quanh, chu kỳ.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '車',
    theme: 'life',
    hanViet: 'XA',
    coreMeaning: 'Xe cộ, bánh xe, chuyển động quay và vận chuyển',
    cognitiveTip:
      'Hình chiếc xe nhìn từ trên xuống (1 trục xuyên bánh). Thấy 車 là nghĩ ngay đến xe cộ, đường ray, sự xoay tròn và chuyên chở.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Di chuyển, nhẹ nhàng và nối xe',
        items: [
          { kanji: '車', formula: 'Chữ gốc', note: 'Chiếc xe.', jlptFallback: 'N5' },
          { kanji: '転', formula: '車 (bánh xe) + 云 (cuộn)', note: 'Lăn quay, chuyển đổi.', jlptFallback: 'N4' },
          { kanji: '軍', formula: '冖 (trại) + 車 (chiến xa)', note: 'Quân đội.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tải trọng, vòng xoay, trục và bánh xe',
        items: [
          { kanji: '軽', formula: '車 + 圣 (âm ケイ)', note: 'Nhẹ nhàng, gọn nhẹ.', jlptFallback: 'N4' },
          { kanji: '輪', formula: '車 + 侖 (âm リン)', note: 'Bánh xe, vòng tròn.', jlptFallback: 'N2' },
          { kanji: '輸', formula: '車 + 俞 (âm ユ)', note: 'Vận chuyển, xuất nhập khẩu.', jlptFallback: 'N2' },
          { kanji: '較', formula: '車 + 交 (âm カク)', note: 'So sánh (比較).', jlptFallback: 'N2' },
          { kanji: '軟', formula: '車 + 欠 (âm ナン)', note: 'Mềm dẻo, uyển chuyển.', jlptFallback: 'N2' },
          { kanji: '軸', formula: '車 + 由 (âm ジク)', note: 'Trục xoay, trung tâm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng chứa 車 ở trong',
        items: [
          { kanji: '庫', formula: '广 + 車 (kho để xe)', note: 'Nhà kho, kho chứa (bộ gốc 广).', jlptFallback: 'N2' },
          { kanji: '運', formula: '辶 + 軍 (có 車)', note: 'Vận chuyển, vận may (bộ gốc 辵).', jlptFallback: 'N4' },
          { kanji: '連', formula: '辶 + 車', note: 'Nối tiếp, dẫn theo (bộ gốc 辵).', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 車 (có trục xuyên trên–dưới) với 東 (Đông) và 重 (Trọng)',
        items: [
          { kanji: '東', formula: 'Bên trong có 木 ở đáy, chân xòe sang 2 bên', note: 'Thuộc bộ 木 (Mộc) — hướng đông.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
          { kanji: '重', formula: 'Thêm nét phẩy trên đầu + đáy 土', note: 'Thuộc bộ 里 (Lý) — nặng nề, quan trọng.', trueRadical: '里', trueRadicalName: 'Lý (里)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '刀',
    displayVariant: '刂',
    theme: 'life',
    hanViet: 'ĐAO',
    coreMeaning: 'Con dao, cắt chia, sắc bén và quyết đoán',
    cognitiveTip:
      'Đứng bên phải biến thành 刂 (đao đứng, 2 nét thẳng). Hễ gặp 刂 là liên tưởng hành động cắt, chia tách, phân biệt, khắc dấu hoặc chế định.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chia cắt, sắc bén và lợi ích gặt hái',
        items: [
          { kanji: '刀', formula: 'Chữ gốc', note: 'Thanh kiếm, con dao.', jlptFallback: 'N2' },
          { kanji: '切', formula: '七 (đứt ngang) + 刀 (dao)', note: 'Cắt đứt, thân thiết.', jlptFallback: 'N4' },
          { kanji: '分', formula: '八 (tách hai) + 刀 (dao)', note: 'Chia phần, hiểu biết, phút.', jlptFallback: 'N5' },
          { kanji: '利', formula: '禾 (lúa) + 刂 (dao)', note: 'Gặt hái sắc bén → lợi ích.', jlptFallback: 'N3' },
          { kanji: '初', formula: '衤 (vải áo) + 刀 (kéo/dao)', note: 'Cắt vải may áo mới → ban đầu.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phân tách, xóa bỏ, quy chế và chạm khắc',
        items: [
          { kanji: '別', formula: '另 + 刂', note: 'Tách biệt, khác nhau.', jlptFallback: 'N4' },
          { kanji: '割', formula: '害 + 刂', note: 'Chia cắt, tỷ lệ phần trăm.', jlptFallback: 'N3' },
          { kanji: '判', formula: '半 + 刂', note: 'Phán đoán, dấu ấn.', jlptFallback: 'N3' },
          { kanji: '刻', formula: '亥 + 刂', note: 'Khắc dấu, thời khắc.', jlptFallback: 'N2' },
          { kanji: '制', formula: 'Chế định + 刂', note: 'Chế độ, kiểm soát.', jlptFallback: 'N2' },
          { kanji: '刺', formula: '朿 + 刂', note: 'Đâm xuyên, danh thiếp (名刺).', jlptFallback: 'N2' },
          { kanji: '削', formula: '肖 + 刂', note: 'Gọt bỏ, cắt giảm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mang 刂 ở bên phải diễn đạt đích đến/hình ảnh',
        items: [
          { kanji: '前', formula: 'Đứng đầu + 刂', note: 'Phía trước, trước đây.', jlptFallback: 'N5' },
          { kanji: '到', formula: '至 + 刂', note: 'Đạt tới, đến nơi.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 刀 (không nhô đầu) với 力 (Lực – nét phẩy nhô trên)',
        items: [
          { kanji: '力', formula: 'Nét phẩy nhô vượt lên khỏi nét ngang', note: 'Thuộc bộ 力 (Lực) — sức mạnh.', trueRadical: '力', trueRadicalName: 'Lực (力)', jlptFallback: 'N4' },
          { kanji: '川', formula: 'Gồm 3 nét sổ, không phải 2 nét 刂', note: 'Thuộc bộ 巛 (Xuyên) — dòng sông.', trueRadical: '巛', trueRadicalName: 'Xuyên (川)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '衣',
    displayVariant: '衤',
    theme: 'life',
    hanViet: 'Y',
    coreMeaning: 'Quần áo, trang phục, che phủ và mặt trong/ngoài',
    cognitiveTip:
      'Đứng bên trái biến thành 衤 (2 chấm nghiêng bên trên, KHÁC 礻 chỉ 1 chấm!). Mẹo nhớ: mặc áo (衤) cần thêm 1 mảnh vải nên nhiều hơn lễ nghi (礻) đúng 1 nét.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Trang phục, mặt trong/ngoài và bắt đầu',
        items: [
          { kanji: '衣', formula: 'Chữ gốc', note: 'Áo, trang phục.', jlptFallback: 'N2' },
          { kanji: '表', formula: '毛/土 + 衣 (mặt ngoài áo)', note: 'Bề mặt, biểu thị.', jlptFallback: 'N3' },
          { kanji: '裏', formula: '衣 tách đôi ôm 里', note: 'Mặt trong, phía sau.', jlptFallback: 'N2' },
          { kanji: '初', formula: '衤 (vải) + 刀 (dao cắt)', note: 'Bước cắt vải đầu tiên → ban đầu.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vải vóc, tay áo, che chở và may mặc',
        items: [
          { kanji: '被', formula: '衤 + 皮 (âm ヒ)', note: 'Bị tác động, che phủ.', jlptFallback: 'N3' },
          { kanji: '複', formula: '衤 + 复 (âm フク)', note: 'Nhiều lớp → phức tạp, kép.', jlptFallback: 'N3' },
          { kanji: '補', formula: '衤 + 甫 (âm ホ)', note: 'Vá áo → bổ sung, bù đắp.', jlptFallback: 'N2' },
          { kanji: '袋', formula: '代 + 衣 (đáy)', note: 'Cái túi, bao.', jlptFallback: 'N2' },
          { kanji: '装', formula: '壮 + 衣 (đáy)', note: 'Trang phục, lắp đặt.', jlptFallback: 'N2' },
          { kanji: '裸', formula: '衤 + 果 (âm ラ)', note: 'Trần trụi, để lộ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ tách đôi phần đầu/chân của 衣',
        items: [
          { kanji: '製', formula: '制 + 衣', note: 'Chế tạo, sản xuất.', jlptFallback: 'N3' },
          { kanji: '哀', formula: '亠 + 口 + phần dưới 衣', note: 'Đau buồn, bi ai.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Cực dễ nhầm: 衤 (Y – 5 nét, 2 chấm vai phải) vs 礻 (Thị – 4 nét, 1 nét)',
        items: [
          { kanji: '神', formula: 'Chỉ 4 nét bên trái (bộ 礻)', note: 'Thuộc bộ 示 (Thị) — thần linh.', trueRadical: '示', trueRadicalName: 'Thị (礻)', jlptFallback: 'N3' },
          { kanji: '社', formula: 'Chỉ 4 nét bên trái (bộ 礻)', note: 'Thuộc bộ 示 (Thị) — công ty, đền thờ.', trueRadical: '示', trueRadicalName: 'Thị (礻)', jlptFallback: 'N4' },
          { kanji: '視', formula: 'Chỉ 4 nét bên trái (bộ 礻)', note: 'Thuộc bộ 見 (Kiến) — nhìn nhận.', trueRadical: '見', trueRadicalName: 'Kiến (見)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '示',
    displayVariant: '礻',
    theme: 'life',
    hanViet: 'THỊ',
    coreMeaning: 'Lễ nghi, thần linh, phúc họa và bày tỏ',
    cognitiveTip:
      'Đứng bên trái rút gọn thành 礻 (4 nét). Tượng hình bàn thờ tổ tiên → chuyên trị nhóm thần linh, lễ hội, cầu phúc, cấm đoán và lời chúc.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bàn thờ, lễ bái và lời chúc tốt lành',
        items: [
          { kanji: '示', formula: 'Chữ gốc', note: 'Chỉ ra, bày tỏ.', jlptFallback: 'N2' },
          { kanji: '社', formula: '礻 (thần) + 土 (đất)', note: 'Đền thờ thần đất → công ty, xã hội.', jlptFallback: 'N4' },
          { kanji: '祭', formula: 'Tay cầm thịt tế + 示', note: 'Lễ hội, tế lễ.', jlptFallback: 'N3' },
          { kanji: '祝', formula: '礻 + 兄 (người khấn)', note: 'Chúc mừng, lễ kỷ niệm.', jlptFallback: 'N2' },
          { kanji: '禁', formula: '林 + 示 (cấm vào rừng thờ)', note: 'Cấm đoán, cấm chỉ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Thần thánh, phúc lành, cầu nguyện và tổ tiên',
        items: [
          { kanji: '神', formula: '礻 + 申 (âm シン)', note: 'Thần linh, tinh thần.', jlptFallback: 'N3' },
          { kanji: '福', formula: '礻 + 畐 (âm フク)', note: 'Hạnh phúc, may mắn.', jlptFallback: 'N3' },
          { kanji: '礼', formula: '礻 + 乚 (âm レイ)', note: 'Lễ phép, cảm ơn.', jlptFallback: 'N3' },
          { kanji: '祖', formula: '礻 + 且 (âm ソ)', note: 'Tổ tiên, ông bà.', jlptFallback: 'N2' },
          { kanji: '祈', formula: '礻 + 斤 (âm キ)', note: 'Cầu nguyện.', jlptFallback: 'N2' },
          { kanji: '秒', formula: 'Cẩn thận: 秒 dùng bộ 禾 (lúa), không phải 礻', note: 'Chữ ví dụ dễ lầm sang nhóm 礻 (秒 thuộc bộ 禾).', usageTag: 'Không chứa 礻', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ mở rộng mang sắc thái tôn kính/tín ngưỡng',
        items: [
          { kanji: '票', formula: '要 biến thể + 示', note: 'Phiếu bầu, vé (bộ gốc 示).', jlptFallback: 'N2' },
          { kanji: '宗', formula: '宀 + 示 (bàn thờ trong nhà)', note: 'Tôn giáo, tông phái (bộ gốc 宀).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 礻 (4 nét – Lễ nghi) với 衤 (5 nét – Áo quần)',
        items: [
          { kanji: '初', formula: 'Có 2 chấm vai phải (bộ 衤 – áo)', note: 'Thuộc bộ 刀 (Đao) — ban đầu.', trueRadical: '刀', trueRadicalName: 'Đao (刀)', jlptFallback: 'N3' },
          { kanji: '被', formula: 'Có 2 chấm vai phải (bộ 衤 – áo)', note: 'Thuộc bộ 衣 (Y) — bị, che phủ.', trueRadical: '衣', trueRadicalName: 'Y (衤)', jlptFallback: 'N3' },
          { kanji: '補', formula: 'Có 2 chấm vai phải (bộ 衤 – áo)', note: 'Thuộc bộ 衣 (Y) — bổ sung.', trueRadical: '衣', trueRadicalName: 'Y (衤)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '广',
    theme: 'life',
    hanViet: 'NGHIỄM',
    coreMeaning: 'Mái hiên nhà, cửa hàng, kho bãi và không gian rộng',
    cognitiveTip:
      'Mái nhà mở lệch sang trái, chỉ có đúng 1 chấm trên đỉnh. Thấy 广 thường là công trình công cộng (cửa hàng, kho, sảnh, nhà xưởng) hoặc không gian rộng lớn.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cửa tiệm, kho chứa và công trình cộng đồng',
        items: [
          { kanji: '店', formula: '广 (mái nhà) + 占 (chiếm chỗ bán)', note: 'Cửa hàng, tiệm.', jlptFallback: 'N5' },
          { kanji: '広', formula: '广 (mái rộng) + 厶', note: 'Rộng lớn, quảng bá.', jlptFallback: 'N4' },
          { kanji: '庫', formula: '广 (mái) + 車 (xe)', note: 'Nhà kho, gara.', jlptFallback: 'N2' },
          { kanji: '席', formula: '广 + 廿 + 巾', note: 'Chỗ ngồi, ghế ngồi.', jlptFallback: 'N3' },
          { kanji: '床', formula: '广 + 木 (giường gỗ)', note: 'Sàn nhà, giường.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Độ đo, nhà xưởng, sân vườn và sảnh lớn',
        items: [
          { kanji: '度', formula: '广 + 廿 + 又', note: 'Mức độ, nhiệt độ, lần.', jlptFallback: 'N4' },
          { kanji: '庭', formula: '广 + 廷 (âm テイ)', note: 'Sân vườn, gia đình.', jlptFallback: 'N3' },
          { kanji: '庁', formula: '广 + 丁 (âm チョウ)', note: 'Cơ quan, sảnh chính.', jlptFallback: 'N2' },
          { kanji: '府', formula: '广 + 付 (âm フ)', note: 'Phủ, chính quyền (大阪・京都).', jlptFallback: 'N2' },
          { kanji: '廃', formula: '广 + 発 (âm ハイ)', note: 'Phế bỏ, hoang phế.', jlptFallback: 'N1' },
          { kanji: '座', formula: '广 + 坐 (ngồi)', note: 'Chỗ ngồi, ngồi xuống.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ ghép mở rộng chứa 广 làm mái ngoài',
        items: [
          { kanji: '応', formula: '广 + 心', note: 'Đáp ứng, ứng phó (bộ gốc 心).', jlptFallback: 'N2' },
          { kanji: '腐', formula: '府 (có 广) + 肉', note: 'Thối rữa, đậu phụ (bộ gốc 肉).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt kỹ 广 (1 chấm – nhà cửa) với 疒 (3 chấm – bệnh tật) và 厂 (không chấm)',
        items: [
          { kanji: '病', formula: 'Có thêm 2 chấm nghiêng ở sườn trái (疒)', note: 'Thuộc bộ 疒 (Nạch) — bệnh tật.', trueRadical: '疒', trueRadicalName: 'Nạch (疒)', jlptFallback: 'N4' },
          { kanji: '痛', formula: 'Có thêm 2 chấm nghiêng ở sườn trái (疒)', note: 'Thuộc bộ 疒 (Nạch) — đau nhức.', trueRadical: '疒', trueRadicalName: 'Nạch (疒)', jlptFallback: 'N3' },
          { kanji: '原', formula: 'Không có chấm trên đỉnh (bộ 厂)', note: 'Thuộc bộ 厂 (Hán) — cánh đồng, nguyên gốc.', trueRadical: '厂', trueRadicalName: 'Hán (厂)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
];
