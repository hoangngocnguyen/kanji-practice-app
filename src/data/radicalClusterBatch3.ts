import { CuratedRadicalStudyProfile } from '../types/radicalCluster';

/**
 * Curated 4-group study profiles — Batch 3 (Remaining Kangxi radicals #1–#62).
 * 51 profiles covering strokes 1–4 fundamentals and key core radicals.
 */
export const CURATED_RADICAL_PROFILES_BATCH_3: CuratedRadicalStudyProfile[] = [
  {
    radical: '一',
    theme: 'other',
    hanViet: 'NHẤT',
    coreMeaning: 'Số một, đường ngang, khởi nguyên, trần/đáy',
    cognitiveTip:
      'Một nét ngang duy nhất — tùy vị trí có thể là số 1, mặt đất (上), bầu trời (下/天) hoặc mái che (不).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Biểu thị số lượng, vị trí trên/dưới và khởi đầu',
        items: [
          { kanji: '一', formula: 'Chữ gốc', note: 'Số một, duy nhất.', jlptFallback: 'N5' },
          { kanji: '三', formula: '一 + 一 + 一', note: 'Số ba.', jlptFallback: 'N5' },
          { kanji: '上', formula: 'Nét chỉ phía trên 一', note: 'Ở trên, đi lên.', jlptFallback: 'N5' },
          { kanji: '下', formula: 'Nét chỉ phía dưới 一', note: 'Ở dưới, đi xuống.', jlptFallback: 'N5' },
          { kanji: '不', formula: 'Chim bay lên không đậu xuống', note: 'Không, phủ định.', jlptFallback: 'N4' },
          { kanji: '七', formula: 'Nét ngang bị cắt', note: 'Số bảy.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Đường ranh giới, số đếm và mức độ',
        items: [
          { kanji: '万', formula: 'Vẽ cách điệu số vạn', note: 'Mười nghìn (10.000).', jlptFallback: 'N5' },
          { kanji: '丈', formula: '十 + 又', note: 'Đơn vị đo chiều dài, vững chãi.', jlptFallback: 'N1' },
          { kanji: '丁', formula: 'Hình chiếc đinh/mắt phố', note: 'Phố, phường, loại D.', jlptFallback: 'N2' },
          { kanji: '両', formula: '一 + 巾 biến thể', note: 'Cả hai, toa xe.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nét ngang nằm ngang làm trụ phân cách',
        items: [
          { kanji: '与', formula: 'Biến thể cổ của 與', note: 'Ban cho, trao tặng.', jlptFallback: 'N3' },
          { kanji: '丘', formula: 'Hai gò đất trên nền 一', note: 'Ngọn đồi.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 一 (Nhất) với 乙 (Ất) và 二 (Nhị)',
        items: [
          { kanji: '二', formula: 'Hai nét ngang song song', note: 'Thuộc bộ 二 (Nhị) — số hai.', trueRadical: '二', trueRadicalName: 'Nhị (二)', jlptFallback: 'N5' },
          { kanji: '乙', formula: 'Nét cong móc lên', note: 'Thuộc bộ 乙 (Ất) — thứ hai, can Ất.', trueRadical: '乙', trueRadicalName: 'Ất (乙)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '丨',
    theme: 'other',
    hanViet: 'CỔN',
    coreMeaning: 'Nét sổ thẳng đứng, xuyên suốt trên dưới',
    cognitiveTip:
      'Một nét sổ thẳng đứng nối liền trời – đất. Hay đóng vai trò trục xuyên tâm trong các chữ như 中, 串.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Xuyên qua tâm hoặc nối liền trên dưới',
        items: [
          { kanji: '中', formula: '口 + 丨 xuyên giữa', note: 'Ở giữa, bên trong.', jlptFallback: 'N5' },
          { kanji: '串', formula: 'Hai 口 + 丨 xiên qua', note: 'Xiên que (như 串焼き).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ cổ hiếm gặp dùng bộ Cổn',
        items: [
          { kanji: '丸', formula: '九 + 丶 (xếp bộ 丶)', note: 'Hình tròn, viên, con tàu.', usageTag: 'Bộ chính là 丶', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nét sổ làm trục cân đối giữa chữ',
        items: [
          { kanji: '巾', formula: 'Khung khăn + 丨 giữa', note: 'Khăn vải.', usageTag: 'Bộ riêng là 巾', jlptFallback: 'N1' },
          { kanji: '丰', formula: 'Ba ngang + 丨 xuyên', note: 'Tươi tốt (cấu phần trong 邦, 潔).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm nét sổ thẳng 丨 với nét có móc 亅',
        items: [
          { kanji: '了', formula: 'Nét sổ có móc ngược lên', note: 'Thuộc bộ 亅 (Quyết) — xong xuôi.', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N3' },
          { kanji: '事', formula: 'Trục giữa có móc cuối', note: 'Thuộc bộ 亅 (Quyết) — sự việc.', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '丶',
    theme: 'other',
    hanViet: 'CHỦ',
    coreMeaning: 'Nét chấm, đốm sáng, điểm đánh dấu chủ thể',
    cognitiveTip:
      'Một chấm nhỏ giống ngọn đèn dầu (主) hoặc dấu nhấn làm rõ vị trí.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chấm sáng ngọn đèn và vật tròn',
        items: [
          { kanji: '主', formula: '丶 (ngọn lửa) + 王 (giá đèn)', note: 'Chủ nhân, chính yếu.', jlptFallback: 'N4' },
          { kanji: '丸', formula: 'Viên tròn lăn + 丶', note: 'Tròn, hoàn chỉnh.', jlptFallback: 'N2' },
          { kanji: '丹', formula: 'Giếng có viên thuốc đỏ 丶', note: 'Màu đỏ son, tận tâm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ giữ nét chấm phân biệt nghĩa',
        items: [
          { kanji: '丼', formula: '井 + 丶 (vật rơi xuống giếng)', note: 'Bát cơm Donburi.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nét chấm phân biệt cặp chữ dễ nhầm',
        items: [
          { kanji: '犬', formula: '大 + 丶 (đuôi/tai chó)', note: 'Con chó.', usageTag: 'Bộ riêng là 犬', jlptFallback: 'N4' },
          { kanji: '太', formula: '大 + 丶 (thêm vào → to hơn)', note: 'Béo, dày, to lớn.', usageTag: 'Bộ chính là 大', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi kỹ nét chấm để không nhầm với 大/王',
        items: [
          { kanji: '王', formula: 'Không có nét chấm đỉnh', note: 'Thuộc bộ 玉 (Ngọc/Vương) — vua.', trueRadical: '玉', trueRadicalName: 'Ngọc (玉)', jlptFallback: 'N3' },
          { kanji: '大', formula: 'Không có nét chấm dưới', note: 'Thuộc bộ 大 (Đại) — to lớn.', trueRadical: '大', trueRadicalName: 'Đại (大)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '丿',
    theme: 'other',
    hanViet: 'PHIỆT',
    coreMeaning: 'Nét phẩy nghiêng trái, động tác vuốt xuống',
    cognitiveTip:
      'Một nét phẩy cong mềm sang trái. Thường đóng vai trò bộ phân loại từ điển cho các chữ gọn nét.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Các chữ căn bản mang bộ Phiệt',
        items: [
          { kanji: '久', formula: 'Người bước đi vướng nét phẩy', note: 'Lâu dài.', jlptFallback: 'N3' },
          { kanji: '乏', formula: '正 đảo ngược + phẩy', note: 'Thiếu thốn, nghèo nàn.', jlptFallback: 'N2' },
          { kanji: '乗', formula: 'Người trèo lên cây', note: 'Đi xe, cưỡi, nhân lên.', jlptFallback: 'N3' },
          { kanji: '乃', formula: 'Hình sợi dây uốn cong', note: 'Bèn, bấy giờ (hay gặp trong tên riêng).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Rất ít chữ dùng Phiệt làm ý phù chính',
        items: [
          { kanji: '乙', formula: 'Nét phẩy uốn cong móc', note: 'Can Ất, thứ hai.', usageTag: 'Bộ chính là 乙', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nét phẩy mở đầu cho các bộ khác',
        items: [
          { kanji: '千', formula: '丿 + 十', note: 'Một nghìn.', usageTag: 'Bộ chính là 十', jlptFallback: 'N5' },
          { kanji: '午', formula: '丿 + 十 + ngang', note: 'Buổi trưa.', usageTag: 'Bộ chính là 十', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm nét phẩy丿 ở đỉnh với 厂 hoặc 广',
        items: [
          { kanji: '反', formula: 'Có nét ngang trên tạo vách', note: 'Thuộc bộ 又 (Hựu) — phản lại.', trueRadical: '又', trueRadicalName: 'Hựu (又)', jlptFallback: 'N3' },
          { kanji: '干', formula: 'Đỉnh phẳng, không phẩy', note: 'Thuộc bộ 干 (Can) — phơi khô.', trueRadical: '干', trueRadicalName: 'Can (干)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '乙',
    displayVariant: '乚',
    theme: 'other',
    hanViet: 'ẤT',
    coreMeaning: 'Mầm cây uốn cong trồi lên, thứ hai (can Ất)',
    cognitiveTip:
      'Biến thể 乚 hay nằm ở góc phải dưới của chữ (như 乳, 礼, 乱).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Số đếm, sự hỗn loạn và hành động cúi/đón',
        items: [
          { kanji: '乙', formula: 'Chữ gốc', note: 'Can Ất, thứ nhì, thú vị.', jlptFallback: 'N1' },
          { kanji: '九', formula: 'Cánh tay co lại', note: 'Số chín (9).', jlptFallback: 'N5' },
          { kanji: '乱', formula: 'Bàn tay gỡ tơ rối + 乚', note: 'Loạn lạc, bừa bộn.', jlptFallback: 'N2' },
          { kanji: '乾', formula: 'Cỏ mọc cong hướng mặt trời', note: 'Khô ráo.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép phần 乚 bên phải',
        items: [
          { kanji: '乞', formula: 'Khí uốn cong xin xỏ', note: 'Cầu xin, ăn xin.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chứa nét 乚 làm chân đỡ bên phải',
        items: [
          { kanji: '乳', formula: '爫 + 子 + 乚', note: 'Sữa, vú.', usageTag: 'Bộ chính là 乙', jlptFallback: 'N2' },
          { kanji: '礼', formula: '礻 + 乚 (cúi người)', note: 'Lễ phép, cảm ơn.', usageTag: 'Bộ chính là 示', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi kỹ nét móc cong 乚 với bộ 儿 (Nhân đi)',
        items: [
          { kanji: '札', formula: '木 + 乚 (vẽ mảnh thẻ gỗ)', note: 'Thuộc bộ 木 (Mộc) — tiền giấy, thẻ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N2' },
          { kanji: '元', formula: 'Chân cong phía dưới', note: 'Thuộc bộ 儿 (Nhi) — gốc, nguyên.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '亅',
    theme: 'other',
    hanViet: 'QUYẾT',
    coreMeaning: 'Nét móc đứng ngược lên như lưỡi câu',
    cognitiveTip:
      'Chỉ cần nhớ bộ ba cực hay gặp trong Jōyō: 了 (xong), 予 (dự trước), 事 (sự việc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Kết thúc, dự tính và công việc',
        items: [
          { kanji: '了', formula: 'Hình đứa trẻ thiếu nét ngang tay', note: 'Hoàn tất, kết thúc.', jlptFallback: 'N3' },
          { kanji: '予', formula: 'Hình hai con thoi trao đổi', note: 'Trước, dự tính (予約).', jlptFallback: 'N3' },
          { kanji: '事', formula: 'Tay cầm cờ/công cụ ghi việc', note: 'Sự việc, công việc.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ giữ nét móc cuối đặc trưng',
        items: [
          { kanji: '争', formula: '爫 + tay kéo + 亅', note: 'Tranh giành.', usageTag: 'Bộ chính là 爪', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Cấu phần dễ nhầm với 了',
        items: [
          { kanji: '承', formula: 'Hai tay đỡ đứa trẻ (dáng giữa giống 了)', note: 'Tiếp nhận, vâng.', usageTag: 'Bộ chính là 手', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Rất hay nhầm 了/予 với bộ 子 (Tử)!',
        items: [
          { kanji: '子', formula: 'Có nét ngang dài cắt giữa', note: 'Thuộc bộ 子 (Tử) — đứa trẻ.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N5' },
          { kanji: '字', formula: '宀 + 子 (có nét ngang)', note: 'Thuộc bộ 子 (Tử) — chữ viết.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '二',
    theme: 'other',
    hanViet: 'NHỊ',
    coreMeaning: 'Số hai, trời và đất, song song',
    cognitiveTip:
      'Hai vạch ngang trên – dưới tượng trưng cho trời và đất, hay xuất hiện làm bộ phân loại trong 五, 互, 亜.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Song đối, giao thoa và số đếm',
        items: [
          { kanji: '二', formula: 'Chữ gốc', note: 'Số hai.', jlptFallback: 'N5' },
          { kanji: '五', formula: 'X nằm giữa hai vạch trời đất', note: 'Số năm.', jlptFallback: 'N5' },
          { kanji: '互', formula: 'Hai mảnh đan xen vào nhau', note: 'Lẫn nhau, tương hỗ.', jlptFallback: 'N2' },
          { kanji: '井', formula: 'Thanh gỗ đan làm miệng giếng', note: 'Cái giếng.', jlptFallback: 'N1' },
          { kanji: '亜', formula: 'Mặt bằng kiến trúc đối xứng', note: 'Á, thứ hai (châu Á).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn dùng ở một vài chữ cổ/vị trí',
        items: [
          { kanji: '云', formula: '二 (tầng mây) + cuộn khí', note: 'Nói rằng (cũ), mây.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khối 二 nằm trên đầu chữ',
        items: [
          { kanji: '元', formula: '二 + 儿', note: 'Khởi nguồn, khỏe.', usageTag: 'Bộ chính là 儿', jlptFallback: 'N4' },
          { kanji: '仁', formula: '亻 + 二 (hai người đối xử tốt)', note: 'Lòng nhân ái.', usageTag: 'Bộ chính là 人', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm với 亠 (Đầu) hay 三 (thuộc 一)',
        items: [
          { kanji: '三', formula: 'Ba nét ngang', note: 'Thuộc bộ 一 (Nhất) — số ba.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
          { kanji: '工', formula: 'Có nét sổ nối giữa', note: 'Thuộc bộ 工 (Công) — công việc.', trueRadical: '工', trueRadicalName: 'Công (工)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '亠',
    theme: 'other',
    hanViet: 'ĐẦU',
    coreMeaning: 'Cái nắp, phần đỉnh cao phía trên chữ',
    cognitiveTip:
      'Một chấm đặt trên một nét ngang — không đứng độc lập thành chữ riêng, chuyên làm phần chóp cho các chữ như 京, 市, 夜, 交.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Phần chóp mái, giao điểm và đô thị',
        items: [
          { kanji: '亡', formula: 'Người trốn sau vách khuất', note: 'Mất, tử vong.', jlptFallback: 'N3' },
          { kanji: '交', formula: 'Người bắt chéo chân', note: 'Giao lưu, trao đổi.', jlptFallback: 'N3' },
          { kanji: '京', formula: 'Tòa lầu cao vút có mái 亠', note: 'Kinh đô.', jlptFallback: 'N4' },
          { kanji: '市', formula: '亠 + 巾 (nơi tụ họp buôn bán)', note: 'Thành phố, chợ.', jlptFallback: 'N4' },
          { kanji: '夜', formula: 'Mái trời 亠 + 亻 + 夕', note: 'Ban đêm.', jlptFallback: 'N4' },
          { kanji: '享', formula: 'Lầu dâng tế + 子', note: 'Hưởng thụ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép cổ còn lưu giữ bộ Đầu',
        items: [
          { kanji: '亭', formula: 'Mái đình cao', note: 'Nhà chòi, quán nghỉ.', jlptFallback: 'N1' },
          { kanji: '亡', formula: 'Làm âm phù cho 忘, 忙, 望', note: 'Gốc tạo chuỗi âm ボウ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nằm ở đỉnh nhiều chữ quen thuộc',
        items: [
          { kanji: '高', formula: 'Chữ riêng có đỉnh 亠', note: 'Cao.', usageTag: 'Bộ riêng là 高', jlptFallback: 'N5' },
          { kanji: '六', formula: '亠 + 八', note: 'Số sáu.', usageTag: 'Bộ chính là 八', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 宀 (mái nhà có 2 móc rủ hai bên)',
        items: [
          { kanji: '家', formula: 'Có mái 宀 rủ xuống', note: 'Thuộc bộ 宀 (Miên) — nhà.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N4' },
          { kanji: '字', formula: 'Có mái 宀 rủ xuống', note: 'Thuộc bộ 子 (Tử) — chữ viết.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '儿',
    theme: 'people',
    hanViet: 'NHI',
    coreMeaning: 'Đôi chân người đang bước đi, con người, đứa trẻ',
    cognitiveTip:
      'Luôn đứng ở ĐÁY chữ như hai cái chân đỡ cả chữ (元, 兄, 光, 先, 免). Khác bộ 几 (cái bàn có góc gập).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hình dáng con người và tiến về phía trước',
        items: [
          { kanji: '元', formula: 'Đầu tròn + đôi chân 儿', note: 'Khởi nguyên, khỏe mạnh.', jlptFallback: 'N4' },
          { kanji: '兄', formula: '口 (lời nói) + 儿 (người lớn)', note: 'Anh trai.', jlptFallback: 'N4' },
          { kanji: '光', formula: '火 (lửa) trên đầu người 儿', note: 'Ánh sáng.', jlptFallback: 'N4' },
          { kanji: '先', formula: '之 (bước) + 儿 (chân)', note: 'Trước tiên, thầy.', jlptFallback: 'N5' },
          { kanji: '児', formula: '旧 + 儿 (đứa trẻ)', note: 'Nhi đồng, trẻ nhỏ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ mang chân người chỉ trạng thái',
        items: [
          { kanji: '免', formula: 'Người thoát mũ/khăn', note: 'Miễn trừ, thoát khỏi.', jlptFallback: 'N2' },
          { kanji: '充', formula: 'Đứa trẻ đầy đặn', note: 'Bổ sung, đầy đủ.', jlptFallback: 'N2' },
          { kanji: '党', formula: 'Mái nhà tụ họp người', note: 'Đảng phái, phe nhóm.', jlptFallback: 'N3' },
          { kanji: '克', formula: 'Vai mang gánh nặng', note: 'Khắc phục, vượt qua.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở đáy của các chữ bộ khác',
        items: [
          { kanji: '見', formula: '目 + 儿', note: 'Nhìn thấy.', usageTag: 'Bộ riêng là 見', jlptFallback: 'N5' },
          { kanji: '説', formula: '言 + 兌 (đáy có 儿)', note: 'Giải thích.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét trên cùng: 几 nối liền bằng ngang, 儿 tách rời',
        items: [
          { kanji: '凡', formula: 'Đỉnh có nét ngang nối hai chân', note: 'Thuộc bộ 几 (Kỷ) — bình thường.', trueRadical: '几', trueRadicalName: 'Kỷ (几)', jlptFallback: 'N1' },
          { kanji: '机', formula: '木 + 几 (cái bàn)', note: 'Thuộc bộ 木 (Mộc) — cái bàn.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '入',
    theme: 'life',
    hanViet: 'NHẬP',
    coreMeaning: 'Đi vào bên trong, thâm nhập, thu nạp',
    cognitiveTip:
      'Đứng rất giống 人 (Nhân) nhưng nét PHẢI cao hơn và đè lên nét trái — mẹo: "vào nhà (入) cúi đầu sang phải".',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bước vào, bên trong và bao trùm',
        items: [
          { kanji: '入', formula: 'Chữ gốc', note: 'Đi vào, nhập vào.', jlptFallback: 'N5' },
          { kanji: '全', formula: '入 (vào) + 王 (ngọc nguyên vẹn)', note: 'Toàn bộ, hoàn toàn.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ liên quan không gian bên trong',
        items: [
          { kanji: '内', formula: '入 (vào) + 冂 (khung nhà)', note: 'Bên trong, nội bộ.', jlptFallback: 'N3' },
          { kanji: '両', formula: 'Hai bên cùng vào khung', note: 'Cả hai, đôi.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Biến thể dễ nhầm trên đầu chữ',
        items: [
          { kanji: '込', formula: '辶 + 入 (dồn vào trong)', note: 'Đông đúc, chất đầy.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt cực kỹ: 入 (Nhánh phải cao) vs 人 (Nhánh trái cao) vs 八 (Tách rời)',
        items: [
          { kanji: '人', formula: 'Nét trái dài hơn, đỡ nét phải', note: 'Thuộc bộ 人 (Nhân) — con người.', trueRadical: '人', trueRadicalName: 'Nhân (人)', jlptFallback: 'N5' },
          { kanji: '八', formula: 'Hai nét không chạm nhau', note: 'Thuộc bộ 八 (Bát) — số tám.', trueRadical: '八', trueRadicalName: 'Bát (八)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '八',
    displayVariant: '丷',
    theme: 'other',
    hanViet: 'BÁT',
    coreMeaning: 'Số tám, chia tách làm đôi, mở rộng ra hai bên',
    cognitiveTip:
      'Hai nét tách rời biểu thị sự phân chia (分, 半, 公) hoặc làm đôi chân đứng ở đáy chữ (兵, 具, 其).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chia đôi, công bằng và số lượng',
        items: [
          { kanji: '八', formula: 'Chữ gốc', note: 'Số tám (8).', jlptFallback: 'N5' },
          { kanji: '六', formula: 'Mái nhà chia đều hai bên', note: 'Số sáu (6).', jlptFallback: 'N5' },
          { kanji: '公', formula: '八 (chia đều) + 厶 (riêng tư)', note: 'Công bằng, công cộng.', jlptFallback: 'N3' },
          { kanji: '共', formula: 'Hai tay nâng cùng nhau', note: 'Cùng nhau, chung.', jlptFallback: 'N3' },
          { kanji: '兵', formula: '斤 (rìu) + hai tay cầm', note: 'Binh lính.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ chứa đôi chân 八 ở đáy',
        items: [
          { kanji: '具', formula: '目 + hai tay nâng 八', note: 'Dụng cụ, cụ thể.', jlptFallback: 'N3' },
          { kanji: '兼', formula: 'Tay giữ hai bó lúa', note: 'Kiêm nhiệm, kết hợp.', jlptFallback: 'N1' },
          { kanji: '興', formula: 'Nhiều tay khiêng vật lên', note: 'Hưng thịnh, hứng thú.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở dạng 丷 phía trên chữ (半, 並)',
        items: [
          { kanji: '分', formula: '八 (chia đôi) + 刀 (dao)', note: 'Chia phần, phút, hiểu.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N5' },
          { kanji: '半', formula: '丷 + 牛 (chia đôi con bò)', note: 'Một nửa.', usageTag: 'Bộ chính là 十', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Hai nét 八 luôn tách rời, không chụm đỉnh như 入/人',
        items: [
          { kanji: '入', formula: 'Chụm đỉnh, nét phải cao hơn', note: 'Thuộc bộ 入 (Nhập) — đi vào.', trueRadical: '入', trueRadicalName: 'Nhập (入)', jlptFallback: 'N5' },
          { kanji: '人', formula: 'Chụm đỉnh, nét trái dài hơn', note: 'Thuộc bộ 人 (Nhân) — con người.', trueRadical: '人', trueRadicalName: 'Nhân (人)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '冂',
    theme: 'other',
    hanViet: 'QUYNH',
    coreMeaning: 'Khung viền rộng mở, biên giới, không gian khép ba phía',
    cognitiveTip:
      'Khung chữ úp xuống hở đáy, giống bức tường bao lấy vật bên trong (同, 内, 再, 冊).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bao bọc không gian và lặp lại',
        items: [
          { kanji: '円', formula: 'Khung tròn cách điệu', note: 'Hình tròn, đồng Yên.', jlptFallback: 'N5' },
          { kanji: '冊', formula: 'Các thẻ tre buộc dây', note: 'Quyển, cuốn sách.', jlptFallback: 'N2' },
          { kanji: '再', formula: 'Xếp tầng lặp lại', note: 'Lại lần nữa, tái diễn.', jlptFallback: 'N3' },
          { kanji: '冒', formula: 'Mũ trùm che mắt 冒', note: 'Mạo hiểm, liều lĩnh.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ giữ dáng khung viền bên ngoài',
        items: [
          { kanji: '岡', formula: 'Sườn đồi bao khung', note: 'Ngọn đồi (tên địa danh).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Rất quen thuộc trong 同, 周, 内',
        items: [
          { kanji: '同', formula: '冂 + 一 + 口', note: 'Giống nhau, đồng.', usageTag: 'Bộ chính là 口', jlptFallback: 'N4' },
          { kanji: '周', formula: 'Khung vây quanh + 口', note: 'Xung quanh, chu vi.', usageTag: 'Bộ chính là 口', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 冂 (hở đáy) với 囗 (kín 4 mặt) và 凵 (hở đỉnh)',
        items: [
          { kanji: '回', formula: 'Đóng kín cả 4 cạnh', note: 'Thuộc bộ 囗 (Vi) — vòng, lần.', trueRadical: '囗', trueRadicalName: 'Vi (囗)', jlptFallback: 'N4' },
          { kanji: '凶', formula: 'Khung hở phía trên', note: 'Thuộc bộ 凵 (Khảm) — điềm xấu.', trueRadical: '凵', trueRadicalName: 'Khảm (凵)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '冖',
    theme: 'life',
    hanViet: 'MỊCH',
    coreMeaning: 'Khăn trùm đầu, mái che phẳng không có chấm đỉnh',
    cognitiveTip:
      'Khác bộ 宀 (Miên) đúng 1 nét chấm trên đỉnh! Mẹo nhớ: 冖 là mái bạt phẳng (写, 軍, 冠), còn 宀 là mái nhà có nóc (家, 室).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Che phủ, trùm mũ và sao chép',
        items: [
          { kanji: '写', formula: '冖 (phủ lại) + 与 (trao)', note: 'Chụp ảnh, sao chép.', jlptFallback: 'N4' },
          { kanji: '冠', formula: '冖 (khăn) + 元 (đầu) + 寸 (tay)', note: 'Vương miện, đội mũ.', jlptFallback: 'N1' },
          { kanji: '軍', formula: '冖 (vây kín) + 車 (chiến xa)', note: 'Quân đội.', jlptFallback: 'N3' },
          { kanji: '冗', formula: '冖 + 几', note: 'Rườm rà, chuyện đùa.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ giữ mái phẳng 冖 trên đầu',
        items: [
          { kanji: '冥', formula: '冖 + 日 + 六 (tối sầm)', note: 'U tối, âm phủ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện giữa chữ như 栄, 労, 学',
        items: [
          { kanji: '学', formula: 'Mái 冖 + 子', note: 'Học tập.', usageTag: 'Bộ chính là 子', jlptFallback: 'N5' },
          { kanji: '労', formula: 'ツ + 冖 + 力', note: 'Lao động, công sức.', usageTag: 'Bộ chính là 力', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh mái: có chấm là 宀, phẳng lì là 冖!',
        items: [
          { kanji: '家', formula: 'Có chấm trên đỉnh (宀)', note: 'Thuộc bộ 宀 (Miên) — nhà.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N4' },
          { kanji: '客', formula: 'Có chấm trên đỉnh (宀)', note: 'Thuộc bộ 宀 (Miên) — khách.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '冫',
    theme: 'nature',
    hanViet: 'BĂNG',
    coreMeaning: 'Băng tuyết, lạnh lẽo, đông cứng',
    cognitiveTip:
      'Chỉ có 2 nét (2 chấm băng) bên trái — KHÁC 3 chấm thủy (氵)! Gặp 冫 nghĩ ngay tới mùa đông, lạnh, đóng băng.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mùa đông, lạnh buốt và đông đặc',
        items: [
          { kanji: '冬', formula: 'Cuối mùa + 冫 (băng giá)', note: 'Mùa đông.', jlptFallback: 'N4' },
          { kanji: '氷', formula: '水 + 丶 (nước đóng băng)', note: 'Nước đá, băng.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ chỉ nhiệt độ lạnh và đông kết',
        items: [
          { kanji: '冷', formula: '冫 + 令 (âm レイ)', note: 'Lạnh lẽo, nguội.', jlptFallback: 'N3' },
          { kanji: '凍', formula: '冫 + 東 (âm トウ)', note: 'Đóng băng, đông cứng.', jlptFallback: 'N2' },
          { kanji: '涼', formula: '冫 + 京 (dáng cũ có 氵)', note: 'Mát mẻ.', usageTag: 'Thường viết 氵', jlptFallback: 'N2' },
          { kanji: '凝', formula: '冫 + 疑', note: 'Đông đặc, tập trung.', jlptFallback: 'N1' },
          { kanji: '準', formula: '氵/冫 + 隼', note: 'Tiêu chuẩn, chuẩn bị.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dáng 冫 không còn nghĩa lạnh trong chữ hiện đại',
        items: [
          { kanji: '次', formula: '冫 (hơi thở) + 欠', note: 'Tiếp theo, kế tiếp.', usageTag: 'Bộ chính là 欠', jlptFallback: 'N3' },
          { kanji: '決', formula: 'Dùng 氵 nhưng gốc gần 冫', note: 'Quyết định.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đếm chấm: 2 chấm là 冫 (Băng), 3 chấm là 氵 (Thủy)',
        items: [
          { kanji: '泳', formula: '3 chấm thủy 氵 bên trái', note: 'Thuộc bộ 水 (Thủy) — bơi lội.', trueRadical: '水', trueRadicalName: 'Thủy (氵)', jlptFallback: 'N3' },
          { kanji: '消', formula: '3 chấm thủy 氵 bên trái', note: 'Thuộc bộ 水 (Thủy) — tắt, xóa.', trueRadical: '水', trueRadicalName: 'Thủy (氵)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '几',
    theme: 'life',
    hanViet: 'KỶ',
    coreMeaning: 'Cái bàn gỗ thấp, chỗ tựa, bình thường',
    cognitiveTip:
      'Có nét ngang liền nối 2 chân cong trên đầu (几). Đừng nhầm với 儿 (Nhi – đôi chân tách rời ở đỉnh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bàn nghỉ và sự đơn giản',
        items: [
          { kanji: '凡', formula: 'Khung bàn đơn giản + 丶', note: 'Bình thường, phàm trần.', jlptFallback: 'N1' },
          { kanji: '処', formula: '夂 (đi tới) + 几 (ngồi nghỉ)', note: 'Xử lý, nơi chốn.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ kết hợp 几 thành đồ vật / trạng thái',
        items: [
          { kanji: '凱', formula: '豈 + 几', note: 'Khải hoàn, thắng lợi.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: '几 đóng vai trò khung đỡ trong nhiều chữ quen',
        items: [
          { kanji: '机', formula: '木 + 几', note: 'Cái bàn.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
          { kanji: '風', formula: 'Khung 几 + 虫', note: 'Gió.', usageTag: 'Bộ riêng là 風', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 几 (nối liền trên đỉnh) với 儿 (hở đỉnh)',
        items: [
          { kanji: '元', formula: 'Hai chân 儿 không nối liền', note: 'Thuộc bộ 儿 (Nhi) — gốc, khỏe.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N4' },
          { kanji: '兄', formula: 'Hai chân 儿 bên dưới 口', note: 'Thuộc bộ 儿 (Nhi) — anh trai.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '凵',
    theme: 'other',
    hanViet: 'KHẢM',
    coreMeaning: 'Cái hố sâu, cái khay mở miệng lên trên',
    cognitiveTip:
      'Hình chiếc hộp/hố hở miệng phía trên — xuất hiện ở đáy 出 (bước ra khỏi hang) và 凶 (rơi xuống hố).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đi ra, rơi xuống hố và hộp chứa',
        items: [
          { kanji: '出', formula: 'Chân bước lên khỏi 凵', note: 'Ra ngoài, xuất phát.', jlptFallback: 'N5' },
          { kanji: '凶', formula: 'メ (chông/ngã) trong hố 凵', note: 'Hung dữ, điềm xấu.', jlptFallback: 'N1' },
          { kanji: '凸', formula: 'Mặt nhô lên', note: 'Lồi lên.', jlptFallback: 'N1' },
          { kanji: '凹', formula: 'Mặt lõm xuống', note: 'Lõm vào.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Khay/hộp khép hở phía trên',
        items: [
          { kanji: '函', formula: 'Vật đặt trong hòm 凵', note: 'Cái hộp, hàm số.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khay đựng bên dưới các chữ quen thuộc',
        items: [
          { kanji: '画', formula: 'Một khung + 田 + 凵', note: 'Bức tranh, kế hoạch.', usageTag: 'Bộ chính là 田', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 凵 (hở trên) với 冂 (hở dưới)',
        items: [
          { kanji: '円', formula: 'Khung úp xuống hở đáy (冂)', note: 'Thuộc bộ 冂 (Quynh) — tròn, đồng Yên.', trueRadical: '冂', trueRadicalName: 'Quynh (冂)', jlptFallback: 'N5' },
          { kanji: '山', formula: 'Ba đỉnh núi nhô cao', note: 'Thuộc bộ 山 (Sơn) — ngọn núi.', trueRadical: '山', trueRadicalName: 'Sơn (山)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '勹',
    theme: 'life',
    hanViet: 'BAO',
    coreMeaning: 'Bao bọc, ôm gọn, uốn cong bao quanh',
    cognitiveTip:
      'Tượng hình người cúi lưng ôm đồ vào lòng (包, 匂, 旬, 勿).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ôm bọc, bao gói và chu kỳ',
        items: [
          { kanji: '包', formula: '勹 (ôm) + 巳 (thai nhi)', note: 'Gói lại, bao bọc.', jlptFallback: 'N3' },
          { kanji: '旬', formula: '勹 (bao trọn) + 日 (10 ngày)', note: 'Tuần (10 ngày), đúng mùa.', jlptFallback: 'N1' },
          { kanji: '匂', formula: '勹 + 匕 (mùi hương lan tỏa)', note: 'Mùi thơm, hương.', jlptFallback: 'N2' },
          { kanji: '勾', formula: 'Bao cong lại thành móc', note: 'Câu móc, dốc.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ giữ khung 勹 phía ngoài',
        items: [
          { kanji: '勿', formula: 'Cờ phất xua đi', note: 'Đừng, không nên (勿論).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở góc trên phải của nhiều chữ',
        items: [
          { kanji: '句', formula: '勹 + 口', note: 'Câu, vế câu.', usageTag: 'Bộ chính là 口', jlptFallback: 'N2' },
          { kanji: '菊', formula: '艹 + 勹 + 米', note: 'Hoa cúc.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 刀 (Đao) ở độ cong bao trùm và thiếu nét xuyên',
        items: [
          { kanji: '刀', formula: 'Lưỡi dao nghiêng gọn bên phải', note: 'Thuộc bộ 刀 (Đao) — con dao.', trueRadical: '刀', trueRadicalName: 'Đao (刀)', jlptFallback: 'N3' },
          { kanji: '力', formula: 'Nét phẩy cắt qua ngang', note: 'Thuộc bộ 力 (Lực) — sức mạnh.', trueRadical: '力', trueRadicalName: 'Lực (力)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '匕',
    theme: 'life',
    hanViet: 'CHỦY',
    coreMeaning: 'Cái thìa múc cơm, con dao nhỏ hoặc người xoay lưng',
    cognitiveTip:
      'Gặp 匕 trong 北 (hai người quay lưng), 比 (hai người so sánh), 化 (người biến đổi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Quay lưng, biến đổi và thìa múc',
        items: [
          { kanji: '北', formula: 'Hai người quay lưng tránh gió bắc', note: 'Hướng Bắc.', jlptFallback: 'N5' },
          { kanji: '化', formula: '亻 (đứng) + 匕 (ngược lại)', note: 'Biến hóa, thay đổi.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ cổ có mặt bộ Chủy',
        items: [
          { kanji: '匙', formula: '是 + 匕 (cái thìa)', note: 'Cái thìa/muỗng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nằm ở bên phải hoặc đáy nhiều chữ thông dụng',
        items: [
          { kanji: '頃', formula: '匕 + 頁', note: 'Khoảng thời gian.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N2' },
          { kanji: '花', formula: '艹 + 化 (có 匕)', note: 'Bông hoa.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 匕 với 七 (Số bảy)',
        items: [
          { kanji: '七', formula: 'Nét ngang xuyên cắt nét cong', note: 'Thuộc bộ 一 (Nhất) — số bảy.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
          { kanji: '比', formula: 'Hai cái thìa/người đứng cạnh', note: 'Thuộc bộ 比 (Tỷ) — so sánh.', trueRadical: '比', trueRadicalName: 'Tỷ (比)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '匚',
    theme: 'life',
    hanViet: 'PHƯƠNG',
    coreMeaning: 'Cái tráp, hộp chữ nhật mở bên phải',
    cognitiveTip:
      'Hình chiếc hộp nằm ngang mở sang phải (医, 匠, 匿) — đựng dụng cụ y tế, đồ nghề thợ mộc hoặc cất giấu đồ.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hộp đựng dụng cụ và nơi cất giữ',
        items: [
          { kanji: '医', formula: '匚 (hộp) + 矢 (kim/tên)', note: 'Y học, bác sĩ.', jlptFallback: 'N4' },
          { kanji: '匠', formula: '匚 (hộp đồ nghề) + 斤 (rìu)', note: 'Thợ thủ công, nghệ nhân.', jlptFallback: 'N1' },
          { kanji: '匿', formula: '匚 (hộp kín) + 若', note: 'Ẩn náu, giấu tên.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hộp đong đo và khung chứa',
        items: [
          { kanji: '匡', formula: '匚 + 王', note: 'Chỉnh đốn, giúp đỡ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khung mở phải trong 区/匹',
        items: [
          { kanji: '区', formula: 'Khung chia khu vực (gần 匚)', note: 'Khu vực, quận.', usageTag: 'Bộ chính là 匸', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 亡 (trên có chấm) và 臣 (nhiều ngăn)',
        items: [
          { kanji: '巨', formula: 'Hình thước vuông thợ mộc', note: 'Thuộc bộ 工 (Công) — khổng lồ.', trueRadical: '工', trueRadicalName: 'Công (工)', jlptFallback: 'N2' },
          { kanji: '亡', formula: 'Nét trên ngắn có chấm đỉnh', note: 'Thuộc bộ 亠 (Đầu) — mất, chết.', trueRadical: '亠', trueRadicalName: 'Đầu (亠)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '匸',
    theme: 'life',
    hanViet: 'HỆ',
    coreMeaning: 'Che giấu, cất kín một góc',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 2 chữ cốt lõi: 区 (khu vực, quận) và 匹 (con nhỏ / đôi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khoanh vùng và phân loại',
        items: [
          { kanji: '区', formula: 'Khung 匸 + dấu chia メ', note: 'Khu vực, quận.', jlptFallback: 'N3' },
          { kanji: '匹', formula: 'Khung 匸 + 儿', note: 'Đếm con thú nhỏ, ngang tài.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn dùng ít trong chữ hiện đại',
        items: [
          { kanji: '匠', formula: 'Gần dáng 匸 nhưng gốc 匚', note: 'Nghệ nhân.', usageTag: 'Bộ chính là 匚', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng làm bộ ghép trong các chữ khác',
        items: [
          { kanji: '殴', formula: '区 + 殳 (tay cầm gậy đánh)', note: 'Đánh đập.', usageTag: 'Bộ chính là 殳', jlptFallback: 'N1' },
          { kanji: '欧', formula: '区 + 欠', note: 'Châu Âu.', usageTag: 'Bộ chính là 欠', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Rất gần bộ 匚 (Phương) trong cách viết hiện đại',
        items: [
          { kanji: '医', formula: 'Khung ngang trên liền gọn', note: 'Thuộc bộ 匚 (Phương) — y học.', trueRadical: '匚', trueRadicalName: 'Phương (匚)', jlptFallback: 'N4' },
          { kanji: '臣', formula: 'Có hai vạch dọc trong', note: 'Thuộc bộ 臣 (Thần) — bề tôi.', trueRadical: '臣', trueRadicalName: 'Thần (臣)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '十',
    theme: 'other',
    hanViet: 'THẬP',
    coreMeaning: 'Số mười, tròn đầy, giao lộ bốn phương',
    cognitiveTip:
      'Một nét ngang gặp một nét sổ thẳng đứng — vừa là số 10, vừa là hình chữ thập biểu thị sự đầy đủ (協, 博, 単).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Số đếm, buổi trưa và sự phối hợp',
        items: [
          { kanji: '十', formula: 'Chữ gốc', note: 'Số mười (10).', jlptFallback: 'N5' },
          { kanji: '千', formula: '丿 + 十', note: 'Một nghìn (1.000).', jlptFallback: 'N5' },
          { kanji: '午', formula: 'Đầu chày giã / giữa trưa', note: 'Buổi trưa.', jlptFallback: 'N5' },
          { kanji: '半', formula: '丷 (chia đôi) + 十', note: 'Một nửa.', jlptFallback: 'N5' },
          { kanji: '協', formula: '十 (nhiều) + 三力 (3 sức lực)', note: 'Hợp tác, hiệp lực.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phạm vi rộng lớn, hoàn tất',
        items: [
          { kanji: '博', formula: '十 + 尃', note: 'Uyên bác, rộng lớn.', jlptFallback: 'N2' },
          { kanji: '南', formula: 'Hướng Nam ấm áp', note: 'Phương Nam.', jlptFallback: 'N5' },
          { kanji: '卒', formula: 'Áo có dấu thập ở cổ', note: 'Tốt nghiệp, binh lính.', jlptFallback: 'N3' },
          { kanji: '単', formula: 'Cây vũ khí đơn chiếc', note: 'Đơn giản, duy nhất.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng cạnh trái của nhiều chữ quen',
        items: [
          { kanji: '華', formula: '艹 + hình hoa có 十', note: 'Hoa lệ, rực rỡ.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N2' },
          { kanji: '早', formula: '日 + 十', note: 'Sớm.', usageTag: 'Bộ chính là 日', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 午 (trưa) với 牛 (con bò — có nét sổ xuyên lên trên!)',
        items: [
          { kanji: '牛', formula: 'Nét sổ đâm nhô lên đỉnh', note: 'Thuộc bộ 牛 (Ngưu) — con trâu/bò.', trueRadical: '牛', trueRadicalName: 'Ngưu (牛)', jlptFallback: 'N4' },
          { kanji: '土', formula: 'Nét ngang dưới dài hơn trên', note: 'Thuộc bộ 土 (Thổ) — đất.', trueRadical: '土', trueRadicalName: 'Thổ (土)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '卜',
    theme: 'life',
    hanViet: 'BÓI',
    coreMeaning: 'Vết nứt trên mai rùa khi bói toán, đoán trước',
    cognitiveTip:
      'Một nét sổ và một chấm lệch phải. Đứng bên cạnh 口 thành 占 (chiếm giữ / bói toán).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bói toán và hỏi điềm',
        items: [
          { kanji: '占', formula: '卜 (bói) + 口 (hỏi)', note: 'Chiếm giữ, xem bói.', jlptFallback: 'N2' },
          { kanji: '卜', formula: 'Chữ gốc', note: 'Xem bói, đoán điềm.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép mở rộng từ 占',
        items: [
          { kanji: '点', formula: '占 + 灬 (vết đen/đốt)', note: 'Điểm số, chấm.', usageTag: 'Bộ chính là 火', jlptFallback: 'N3' },
          { kanji: '店', formula: '广 + 占', note: 'Cửa hàng.', usageTag: 'Bộ chính là 广', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Phần 卜 nằm gọn ở đầu chữ 上/下/外',
        items: [
          { kanji: '外', formula: '夕 + 卜', note: 'Bên ngoài.', usageTag: 'Bộ chính là 夕', jlptFallback: 'N5' },
          { kanji: '上', formula: 'Dáng trên ngang giống 卜', note: 'Ở trên.', usageTag: 'Bộ chính là 一', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 卜 (nét phải lệch xuống) với 卩 và 厂',
        items: [
          { kanji: '下', formula: 'Có nét ngang dài che trên đỉnh', note: 'Thuộc bộ 一 (Nhất) — bên dưới.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
          { kanji: '臥', formula: '臣 + 人 (không phải 卜)', note: 'Thuộc bộ 臣 (Thần) — nằm xuống.', trueRadical: '臣', trueRadicalName: 'Thần (臣)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '卩',
    displayVariant: '㔾',
    theme: 'people',
    hanViet: 'TIẾT',
    coreMeaning: 'Đốt tre, con dấu, người quỳ gối phục tùng',
    cognitiveTip:
      'Thường đứng bên phải chữ (印, 卵, 即, 卸) hoặc bẹp lại thành 㔾 ở đáy (危, 巻).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Quỳ gối, ấn dấu và nguy hiểm',
        items: [
          { kanji: '印', formula: '爪 (tay ấn xuống) + 卩', note: 'Con dấu, in ấn.', jlptFallback: 'N3' },
          { kanji: '危', formula: 'Người cúi bên vách đá + 㔾', note: 'Nguy hiểm.', jlptFallback: 'N3' },
          { kanji: '即', formula: 'Bát cơm + 卩 (người quỳ ăn)', note: 'Ngay lập tức.', jlptFallback: 'N2' },
          { kanji: '巻', formula: 'Cuộn tròn + 㔾', note: 'Cuốn, tập sách.', jlptFallback: 'N2' },
          { kanji: '卵', formula: 'Hai quả trứng đối nhau', note: 'Quả trứng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ hành động cúi/mở hàng',
        items: [
          { kanji: '卸', formula: 'Bỏ đồ xuống + 卩', note: 'Bán sỉ, dỡ hàng.', jlptFallback: 'N1' },
          { kanji: '却', formula: '去 + 卩 (lùi lại)', note: 'Khước từ, ngược lại.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dáng 卩 dễ gặp trong 命, 服, 報',
        items: [
          { kanji: '服', formula: '月 + 卩 + 又', note: 'Quần áo, phục tùng.', usageTag: 'Bộ chính là 月', jlptFallback: 'N4' },
          { kanji: '命', formula: '亼 + 口 + 卩', note: 'Sinh mạng, mệnh lệnh.', usageTag: 'Bộ chính là 口', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 卩 (nét sổ thẳng có tai gọn) với 阝 (Ấp bên phải)',
        items: [
          { kanji: '部', formula: '阝 (Ấp) có đường cong hình số 3', note: 'Thuộc bộ 邑 (Ấp) — bộ phận.', trueRadical: '邑', trueRadicalName: 'Ấp (阝)', jlptFallback: 'N3' },
          { kanji: '都', formula: '阝 (Ấp) bên phải', note: 'Thuộc bộ 邑 (Ấp) — đô thị.', trueRadical: '邑', trueRadicalName: 'Ấp (阝)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '厂',
    theme: 'nature',
    hanViet: 'HÁN',
    coreMeaning: 'Vách đá dựng đứng, sườn núi che mưa gió',
    cognitiveTip:
      'KHÔNG có chấm trên đỉnh! Nhớ đối chiếu: 厂 là vách đá phẳng (原, 厚, 厳, 歴), còn 广 có chấm trên đỉnh là mái nhà (店, 広, 庭).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vách núi, suối nguồn và sự che chở',
        items: [
          { kanji: '原', formula: '厂 (vách đá) + 泉 (suối chảy)', note: 'Nguyên thủy, cánh đồng.', jlptFallback: 'N3' },
          { kanji: '厚', formula: '厂 (vách đá che) + 子', note: 'Dày dặn, hậu hĩnh.', jlptFallback: 'N2' },
          { kanji: '歴', formula: '厂 + 秝 + 止 (bước qua năm tháng)', note: 'Lịch sử, từng trải.', jlptFallback: 'N3' },
          { kanji: '厳', formula: 'Vách đá uy nghiêm', note: 'Nghiêm khắc.', jlptFallback: 'N2' },
          { kanji: '厄', formula: 'Người co dưới vách đá', note: 'Tai ương, vận hạn.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Còn dùng ở vài chữ cổ',
        items: [
          { kanji: '圧', formula: '厂 (vách đá đè) + 土 (đất)', note: 'Áp lực, đè nén.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
          { kanji: '灰', formula: '厂 + 火 (tro dưới bếp đá)', note: 'Tro, màu xám.', usageTag: 'Bộ chính là 火', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dáng vách núi xuất hiện trong 願, 産',
        items: [
          { kanji: '願', formula: '原 + 頁', note: 'Nguyện vọng, mong muốn.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt cực kỹ: 厂 (không chấm) vs 广 (có chấm đỉnh) vs 尸',
        items: [
          { kanji: '広', formula: 'Có chấm đỉnh (广)', note: 'Thuộc bộ 广 (Nghiễm) — rộng rãi.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
          { kanji: '店', formula: 'Có chấm đỉnh (广)', note: 'Thuộc bộ 广 (Nghiễm) — cửa hàng.', trueRadical: '广', trueRadicalName: 'Nghiễm (广)', jlptFallback: 'N4' },
          { kanji: '屋', formula: 'Có khung chữ nhật đầu (尸)', note: 'Thuộc bộ 尸 (Thi) — căn nhà.', trueRadical: '尸', trueRadicalName: 'Thi (尸)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '厶',
    theme: 'people',
    hanViet: 'TƯ',
    coreMeaning: 'Riêng tư, vòng tay vơ về mình, cái tôi',
    cognitiveTip:
      'Gặp 厶 trong 私 (cá nhân, tôi), 参 (tham gia), 去 (rời đi). Đừng nhầm với 口 (vuông).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Rời đi, tham gia và cá nhân',
        items: [
          { kanji: '去', formula: '土 + 厶 (người rời khỏi chỗ)', note: 'Rời đi, quá khứ.', jlptFallback: 'N4' },
          { kanji: '参', formula: 'Ba ngôi sao/người + 彡', note: 'Tham gia, đến.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép mở rộng có bộ Tư',
        items: [
          { kanji: '私', formula: '禾 (lúa) + 厶 (của riêng)', note: 'Tôi, riêng tư.', usageTag: 'Bộ chính là 禾', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Thành phần quen thuộc trong 台, 能, 広',
        items: [
          { kanji: '台', formula: '厶 + 口', note: 'Bệ, máy móc.', usageTag: 'Bộ chính là 口', jlptFallback: 'N4' },
          { kanji: '広', formula: '广 + 厶', note: 'Rộng rãi.', usageTag: 'Bộ chính là 广', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm hình tam giác hở 厶 với 口 (ô vuông)',
        items: [
          { kanji: '古', formula: '十 + 口 (vuông)', note: 'Thuộc bộ 口 (Khẩu) — cũ xưa.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N4' },
          { kanji: '右', formula: 'Bàn tay + 口', note: 'Thuộc bộ 口 (Khẩu) — bên phải.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '又',
    theme: 'people',
    hanViet: 'HỰU',
    coreMeaning: 'Bàn tay phải cầm nắm, hành động lặp lại (lại nữa)',
    cognitiveTip:
      'Tượng hình bàn tay phải 3 ngón — xuất hiện trong 友 (hai tay bạn bè), 取 (tay cầm tai), 反 (tay lật ngược), 双 (hai tay).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cầm nắm, hợp tác và phản lại',
        items: [
          { kanji: '又', formula: 'Chữ gốc', note: 'Lại nữa, đồng thời.', jlptFallback: 'N3' },
          { kanji: '友', formula: 'Hai bàn tay (ナ + 又) bắt nhau', note: 'Bạn bè.', jlptFallback: 'N5' },
          { kanji: '反', formula: 'Bàn tay 又 lật vách đá', note: 'Phản lại, ngược lại.', jlptFallback: 'N3' },
          { kanji: '双', formula: 'Hai bàn tay 又 song song', note: 'Đôi, cặp.', jlptFallback: 'N2' },
          { kanji: '取', formula: '耳 (tai) + 又 (tay cầm)', note: 'Lấy, nắm bắt.', jlptFallback: 'N3' },
          { kanji: '収', formula: 'Tay 又 gom thu lại', note: 'Thu hoạch, thu vào.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cơ chế bàn tay tác động vật',
        items: [
          { kanji: '受', formula: '爫 (trao) + 冖 + 又 (nhận)', note: 'Nhận, tiếp nhận.', jlptFallback: 'N3' },
          { kanji: '叔', formula: 'Thúc đẩy / nhặt đậu', note: 'Chú, bác (おじ).', jlptFallback: 'N1' },
          { kanji: '叙', formula: '余 + 又', note: 'Trần thuật, khen thưởng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở đáy/phải của nhiều chữ N5–N3',
        items: [
          { kanji: '最', formula: '日 + 取 (có 又)', note: 'Nhất, tối đa.', usageTag: 'Bộ chính là 日', jlptFallback: 'N3' },
          { kanji: '右', formula: 'Tay phải ナ + 口', note: 'Bên phải.', usageTag: 'Bộ chính là 口', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 又 (tay) với 夂/攵 (chân / tay cầm roi)',
        items: [
          { kanji: '改', formula: 'Bên phải có nét đỉnh thành 攵', note: 'Thuộc bộ 攴 (Phốc) — sửa đổi.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N2' },
          { kanji: '冬', formula: 'Phần trên là 夂 (chân đi chậm)', note: 'Thuộc bộ 冫 (Băng) — mùa đông.', trueRadical: '冫', trueRadicalName: 'Băng (冫)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '囗',
    theme: 'life',
    hanViet: 'VI',
    coreMeaning: 'Tường thành khép kín 4 phía, biên giới, vòng bao',
    cognitiveTip:
      'Khung vuông lớn bao trọn phần chữ bên trong (国, 図, 団, 困, 園) — luôn nghĩ đến không gian khép kín, biên giới hoặc xoay vòng.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lãnh thổ, bị vây khốn và vòng tròn',
        items: [
          { kanji: '四', formula: 'Bốn phía khép kín', note: 'Số bốn (4).', jlptFallback: 'N5' },
          { kanji: '回', formula: 'Vòng xoáy lồng trong nhau', note: 'Quay, vòng, lần.', jlptFallback: 'N4' },
          { kanji: '国', formula: '囗 (biên giới) + 玉 (ngọc quý)', note: 'Đất nước, quốc gia.', jlptFallback: 'N5' },
          { kanji: '因', formula: '囗 + 大 (người nằm trên chiếu)', note: 'Nguyên nhân.', jlptFallback: 'N3' },
          { kanji: '困', formula: '囗 + 木 (cây bị nhốt kín)', note: 'Khó khăn, khốn đốn.', jlptFallback: 'N3' },
          { kanji: '図', formula: 'Bản đồ khoanh trong khung', note: 'Hình vẽ, bản đồ.', jlptFallback: 'N4' },
          { kanji: '団', formula: '囗 + 寸 (gói gọn thành nhóm)', note: 'Đoàn thể, nhóm.', jlptFallback: 'N2' },
          { kanji: '園', formula: '囗 + 袁', note: 'Vườn, công viên.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vây quanh, kiên cố và phạm vi',
        items: [
          { kanji: '固', formula: '囗 + 古 (âm コ)', note: 'Cứng, kiên cố.', jlptFallback: 'N2' },
          { kanji: '囲', formula: '囗 + 井 (âm イ)', note: 'Bao vây, vây quanh.', jlptFallback: 'N2' },
          { kanji: '圏', formula: '囗 + 券 (âm ケン)', note: 'Phạm vi, vùng (首都圏).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Hình 囗 thu nhỏ thành ô vuông trong 口',
        items: [
          { kanji: '個', formula: '亻 + 固 (chứa 囗)', note: 'Cái, cá nhân.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm khung lớn 囗 (bao chữ) với 口 (cái miệng nhỏ)',
        items: [
          { kanji: '口', formula: 'Chữ đứng riêng chỉ cái miệng', note: 'Thuộc bộ 口 (Khẩu) — miệng.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N5' },
          { kanji: '日', formula: 'Có vạch ngang giữa', note: 'Thuộc bộ 日 (Nhật) — ngày.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '士',
    theme: 'people',
    hanViet: 'SĨ',
    coreMeaning: 'Kẻ sĩ, người học thức, võ sĩ, bậc tài giỏi',
    cognitiveTip:
      'SOI KỸ ĐỘ DÀI HAI NÉT NGANG: 士 (Sĩ) có nét TRÊN DÀI hơn nét dưới (như người vai rộng). Ngược với 土 (Thổ – nét dưới dài hơn).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Người tài, may mắn và thay đổi',
        items: [
          { kanji: '士', formula: 'Chữ gốc', note: 'Võ sĩ, học sĩ, chuyên gia.', jlptFallback: 'N2' },
          { kanji: '壮', formula: '爿 + 士 (người đàn ông khỏe)', note: 'Tráng kiện, hùng vĩ.', jlptFallback: 'N1' },
          { kanji: '声', formula: '士 + 殳 (rút gọn tiếng vang)', note: 'Giọng nói, âm thanh.', jlptFallback: 'N4' },
          { kanji: '売', formula: '士 + 买 rút gọn', note: 'Bán hàng.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ có phần đỉnh 士',
        items: [
          { kanji: '壱', formula: 'Chữ cổ của 一', note: 'Số một (dùng trên tiền tệ).', jlptFallback: 'N1' },
          { kanji: '寿', formula: 'Cách viết cổ chúc thọ', note: 'Trường thọ, lời chúc.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đỉnh 士 trong 吉, 喜, 志, 寺',
        items: [
          { kanji: '吉', formula: '士 + 口', note: 'Tốt lành, may mắn.', usageTag: 'Bộ chính là 口', jlptFallback: 'N1' },
          { kanji: '志', formula: '士 + 心', note: 'Chí hướng, nguyện vọng.', usageTag: 'Bộ chính là 心', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Trên dài = 士 (Sĩ). Dưới dài = 土 (Thổ)!',
        items: [
          { kanji: '土', formula: 'Nét ngang dưới dài hơn trên', note: 'Thuộc bộ 土 (Thổ) — đất đai.', trueRadical: '土', trueRadicalName: 'Thổ (土)', jlptFallback: 'N5' },
          { kanji: '去', formula: 'Đầu chữ là 土 (dưới dài)', note: 'Thuộc bộ 厶 (Tư) — rời đi.', trueRadical: '厶', trueRadicalName: 'Tư (厶)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '夂',
    theme: 'life',
    hanViet: 'TRUY',
    coreMeaning: 'Bàn chân bước chậm từ phía sau tới',
    cognitiveTip:
      'Gặp ở đỉnh chữ như 冬 (đông), 各 (mỗi), 処 (xử lý), 備. Chú ý khác nét với 攵 (Phốc) và 久.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đi tới, mỗi nơi và mùa đông',
        items: [
          { kanji: '各', formula: '夂 (đi vào) + 口 (làng/cửa)', note: 'Mỗi, từng cái.', usageTag: 'Bộ chính là 口', jlptFallback: 'N2' },
          { kanji: '条', formula: '木 + 夂 (cành vươn xuống)', note: 'Điều khoản, vệt.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Rất ít chữ dùng Truy làm bộ chính',
        items: [
          { kanji: '変', formula: '亦 + 夂 (làm thay đổi)', note: 'Thay đổi, kỳ lạ.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Phần đỉnh của 処, 冬, 終',
        items: [
          { kanji: '冬', formula: '夂 + 冫', note: 'Mùa đông.', usageTag: 'Bộ chính là 冫', jlptFallback: 'N4' },
          { kanji: '処', formula: '夂 + 几', note: 'Xử lý.', usageTag: 'Bộ chính là 几', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 攵 (đứng bên phải, tay cầm roi)',
        items: [
          { kanji: '夏', formula: 'Chân kéo lê dưới đáy (夊)', note: 'Thuộc bộ 夊 (Tuy) — mùa hạ.', trueRadical: '夊', trueRadicalName: 'Tuy (夊)', jlptFallback: 'N4' },
          { kanji: '放', formula: 'Bên phải là 攵 (tay gõ)', note: 'Thuộc bộ 攴 (Phốc) — thả ra.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '夊',
    theme: 'life',
    hanViet: 'TUY',
    coreMeaning: 'Bước chân đi chậm rãi, kéo lê bước chân',
    cognitiveTip:
      'Trong Jōyō Kanji, chỉ cần nhớ 1 chữ đại diện nổi tiếng nhất: 夏 (mùa hạ — người đội nón, kéo lê chân dưới nắng gắt).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bước chậm dưới nắng hè',
        items: [
          { kanji: '夏', formula: 'Đầu người (頁 rút gọn) + 夊', note: 'Mùa hè.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cấu phần 夊 thường ở đáy chữ',
        items: [
          { kanji: '復', formula: '彳 + 复 (chứa 夊)', note: 'Phục hồi, lặp lại.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở nửa dưới của 後, 愛',
        items: [
          { kanji: '後', formula: '彳 + 幺 + 夊', note: 'Phía sau, sau này.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N5' },
          { kanji: '愛', formula: '爪 + 冖 + 心 + 夊', note: 'Yêu thương.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Trong chữ in hiện đại 夊 và 夂 viết gần giống hệt nhau',
        items: [
          { kanji: '冬', formula: 'Phần trên giống 夊, bộ chính là 冫', note: 'Thuộc bộ 冫 (Băng) — mùa đông.', trueRadical: '冫', trueRadicalName: 'Băng (冫)', jlptFallback: 'N4' },
          { kanji: '各', formula: 'Phần trên là 夂', note: 'Thuộc bộ 口 (Khẩu) — mỗi.', trueRadical: '口', trueRadicalName: 'Khẩu (口)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '夕',
    theme: 'nature',
    hanViet: 'TỊCH',
    coreMeaning: 'Chiều tà, hoàng hôn, vầng trăng khuyết',
    cognitiveTip:
      'Chính là hình chữ 月 (trăng) bị cắt mất 1 nét ngang — cứ thấy 夕 nghĩ ngay tới buổi tối, ban đêm, nhiều (多), giấc mơ (夢).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chiều tối, gọi tên và số nhiều',
        items: [
          { kanji: '夕', formula: 'Chữ gốc', note: 'Buổi chiều tối.', jlptFallback: 'N4' },
          { kanji: '多', formula: '夕 + 夕 (hai đêm nối tiếp)', note: 'Nhiều.', jlptFallback: 'N5' },
          { kanji: '夜', formula: '亠 + 亻 + 夕', note: 'Ban đêm.', jlptFallback: 'N4' },
          { kanji: '外', formula: '夕 (tối) + 卜 (bói)', note: 'Bên ngoài.', jlptFallback: 'N5' },
          { kanji: '名', formula: '夕 (tối trời) + 口 (gọi tên)', note: 'Tên gọi.', jlptFallback: 'N5' },
          { kanji: '夢', formula: 'Mắt nhắm tối dưới 夕', note: 'Giấc mơ.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Cấu phần ghép có nghĩa tối/lệch',
        items: [
          { kanji: '汐', formula: '氵 + 夕 (âm セキ)', note: 'Thủy triều buổi tối.', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ 夕 nằm gọn trong 歳, 然, 死',
        items: [
          { kanji: '然', formula: '肉 biến dạng + 犬 + 灬', note: 'Tự nhiên, đương nhiên.', usageTag: 'Bộ chính là 火', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 夕 (Tịch – 1 gạch trong) với 歹 (Đãi – có thêm nét ngang đỉnh)',
        items: [
          { kanji: '死', formula: 'Có nét ngang trên 夕 → 歹', note: 'Thuộc bộ 歹 (Đãi) — chết.', trueRadical: '歹', trueRadicalName: 'Đãi (歹)', jlptFallback: 'N4' },
          { kanji: '月', formula: 'Có 2 gạch ngang và đứng thẳng', note: 'Thuộc bộ 月 (Nguyệt) — mặt trăng.', trueRadical: '月', trueRadicalName: 'Nguyệt (月)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '大',
    theme: 'people',
    hanViet: 'ĐẠI',
    coreMeaning: 'Người dang rộng tay chân → to lớn, rộng rãi, vĩ đại',
    cognitiveTip:
      'Dạng người dang tay. Chỉ cần thêm 1 chấm/vạch là đẻ ra cả loạt chữ: 天 (trời trên đầu), 太 (béo hơn), 夫 (người đội trâm), 犬 (chó).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'To lớn, bầu trời, người trưởng thành',
        items: [
          { kanji: '大', formula: 'Chữ gốc', note: 'To lớn.', jlptFallback: 'N5' },
          { kanji: '天', formula: '一 (trên đầu) + 大 (người)', note: 'Bầu trời, thiên đường.', jlptFallback: 'N5' },
          { kanji: '太', formula: '大 + 丶 (nở ra)', note: 'Béo, dày, to.', jlptFallback: 'N4' },
          { kanji: '夫', formula: '大 + nét trâm cài tóc', note: 'Chồng, người đàn ông.', jlptFallback: 'N3' },
          { kanji: '央', formula: 'Người đứng giữa khoảng rộng', note: 'Trung tâm, ở giữa.', jlptFallback: 'N3' },
          { kanji: '失', formula: 'Vật tuột khỏi tay 大', note: 'Mất, thất bại.', jlptFallback: 'N3' },
          { kanji: '奥', formula: 'Phần sâu nhất bên trong nhà', note: 'Bên trong sâu, vợ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mức độ cao, đặc biệt và phi thường',
        items: [
          { kanji: '奇', formula: '大 + 可 (âm キ)', note: 'Kỳ lạ, phi thường.', jlptFallback: 'N2' },
          { kanji: '奪', formula: '大 + 隹 + 寸', note: 'Cướp đoạt.', jlptFallback: 'N2' },
          { kanji: '奨', formula: '将 + 大', note: 'Khuyến khích.', jlptFallback: 'N1' },
          { kanji: '套', formula: '大 + 長 biến thể', note: 'Bao bọc, cũ rích.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở đáy hoặc đỉnh nhiều chữ (笑, 美, 実)',
        items: [
          { kanji: '美', formula: '羊 (cừu) + 大 (to béo)', note: 'Đẹp.', usageTag: 'Bộ chính là 羊', jlptFallback: 'N3' },
          { kanji: '頭', formula: '豆 + 頁', note: 'Cái đầu.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Nhớ chấm nhỏ: chấm trên vai phải là 犬 (Chó), chấm dưới háng là 太 (Thái)!',
        items: [
          { kanji: '犬', formula: 'Chấm nhỏ góc phải trên', note: 'Thuộc bộ 犬 (Khuyển) — con chó.', trueRadical: '犬', trueRadicalName: 'Khuyển (犬)', jlptFallback: 'N4' },
          { kanji: '木', formula: 'Có nét sổ thẳng xuyên tâm', note: 'Thuộc bộ 木 (Mộc) — cây gỗ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '寸',
    theme: 'life',
    hanViet: 'THỐN',
    coreMeaning: 'Đơn vị tấc (khoảng cổ tay), phép tắc, bàn tay thao tác',
    cognitiveTip:
      'Tượng hình bàn tay + chấm đánh dấu mạch đập cổ tay. Cực năng suất cho nhóm hành động chuẩn mực (寺, 対, 封, 専, 導, 守).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chuẩn mực, thời gian và nắm giữ',
        items: [
          { kanji: '寸', formula: 'Chữ gốc', note: 'Một tấc, kích thước nhỏ.', jlptFallback: 'N1' },
          { kanji: '寺', formula: '之 (đất/dấu) + 寸 (tay)', note: 'Ngôi chùa.', jlptFallback: 'N2' },
          { kanji: '対', formula: '文 + 寸 (đối diện cân xứng)', note: 'Đối diện, đối lập.', jlptFallback: 'N3' },
          { kanji: '封', formula: '土 + 寸 (đắp đất niêm phong)', note: 'Phong bì, niêm phong.', jlptFallback: 'N2' },
          { kanji: '専', formula: 'Cầm con thoi dệt chăm chú', note: 'Chuyên môn, riêng.', jlptFallback: 'N2' },
          { kanji: '導', formula: '道 (đường) + 寸 (dẫn tay)', note: 'Hướng dẫn, dẫn dắt.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ giữ 寸 làm thành phần chỉ phép tắc',
        items: [
          { kanji: '射', formula: '身 + 寸 (tay kéo cung)', note: 'Bắn tên, chiếu xạ.', jlptFallback: 'N2' },
          { kanji: '尋', formula: 'Hai tay đo bằng tấc', note: 'Hỏi thăm, tìm kiếm.', jlptFallback: 'N2' },
          { kanji: '尊', formula: '酋 + 寸 (dâng rượu kính trọng)', note: 'Tôn kính.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện nhiều ở đáy/phải chữ quen',
        items: [
          { kanji: '時', formula: '日 + 寺 (có 寸)', note: 'Thời gian.', usageTag: 'Bộ chính là 日', jlptFallback: 'N5' },
          { kanji: '守', formula: '宀 + 寸', note: 'Bảo vệ, giữ gìn.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 寸 (có chấm trong) với 才 (không chấm, sổ thẳng)',
        items: [
          { kanji: '才', formula: 'Không có chấm, nét phẩy trái', note: 'Thuộc bộ 手 (Thủ) — tài năng, tuổi.', trueRadical: '手', trueRadicalName: 'Thủ (手)', jlptFallback: 'N4' },
          { kanji: '村', formula: '木 + 寸', note: 'Thuộc bộ 木 (Mộc) — ngôi làng.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '小',
    displayVariant: '⺌',
    theme: 'other',
    hanViet: 'TIỂU',
    coreMeaning: 'Nhỏ bé, ít ỏi, tinh tế',
    cognitiveTip:
      'Ba nét mảnh tách rời — khi leo lên đỉnh chữ hay biến thành ⺌ (như 当, 光, 尚, 巣).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nhỏ, ít và kém hơn',
        items: [
          { kanji: '小', formula: 'Chữ gốc', note: 'Nhỏ bé.', jlptFallback: 'N5' },
          { kanji: '少', formula: '小 + nét phẩy (bớt đi)', note: 'Ít, trẻ tuổi.', jlptFallback: 'N5' },
          { kanji: '劣', formula: '少 (ít) + 力 (sức)', note: 'Kém cỏi, thấp kém.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ dùng đỉnh ⺌ hoặc 尚',
        items: [
          { kanji: '当', formula: '⺌ + ヨ (đối ứng)', note: 'Đúng, thích hợp, trúng.', jlptFallback: 'N3' },
          { kanji: '尚', formula: '⺌ + 向', note: 'Còn nữa, tôn trọng.', jlptFallback: 'N1' },
          { kanji: '尖', formula: '小 + 大 (đầu nhỏ thân to)', note: 'Nhọn hoắt.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 省, 県, 賞, 常',
        items: [
          { kanji: '常', formula: '尚 + 巾', note: 'Thường xuyên.', usageTag: 'Bộ chính là 巾', jlptFallback: 'N3' },
          { kanji: '光', formula: '⺌ + 一 + 儿', note: 'Ánh sáng.', usageTag: 'Bộ chính là 儿', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 小 (chấm 2 bên hướng ra) với 心 (đáy cong)',
        items: [
          { kanji: '水', formula: 'Nét móc giữa + cánh gãy hai bên', note: 'Thuộc bộ 水 (Thủy) — nước.', trueRadical: '水', trueRadicalName: 'Thủy (水)', jlptFallback: 'N5' },
          { kanji: '心', formula: 'Đáy cong nằm ngang', note: 'Thuộc bộ 心 (Tâm) — tim.', trueRadical: '心', trueRadicalName: 'Tâm (心)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '尢',
    displayVariant: '尣',
    theme: 'people',
    hanViet: 'UỐNG',
    coreMeaning: 'Người chân yếu/khập khiễng, sự lệch lạc',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 2 chữ: 就 (nhậm chức, theo) và 尤 (đặc biệt, phải lẽ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đặc biệt và gắn bó công việc',
        items: [
          { kanji: '尤', formula: 'Hình bàn tay vướng lại', note: 'Đúng lý, đặc biệt.', jlptFallback: 'N1' },
          { kanji: '就', formula: '京 (cao) + 尤', note: 'Bắt đầu làm, theo học.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Rất ít chữ dùng bộ Uống hiện nay',
        items: [
          { kanji: '就', formula: 'Âm シュウ', note: 'Từ ghép quen: 就職 (tìm việc).', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khối 尢 gần giống 九 và 尤',
        items: [
          { kanji: '抛', formula: 'Dáng gần 尤', note: 'Ném đi (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét cuối: 尤 có chấm đỉnh, 九 và 犬 khác hẳn',
        items: [
          { kanji: '犬', formula: 'Có nét phẩy trái xuống dài', note: 'Thuộc bộ 犬 (Khuyển) — chó.', trueRadical: '犬', trueRadicalName: 'Khuyển (犬)', jlptFallback: 'N4' },
          { kanji: '九', formula: 'Không có chấm đỉnh', note: 'Thuộc bộ 乙 (Ất) — số chín.', trueRadical: '乙', trueRadicalName: 'Ất (乙)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '尸',
    theme: 'people',
    hanViet: 'THI',
    coreMeaning: 'Người ngồi tĩnh lặng, thân xác, ngôi nhà nhỏ',
    cognitiveTip:
      'Bao che trên trái giống mái nhà (屋, 局, 居, 層, 届) hoặc thân thể người (尺, 尾, 尿).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nhà cửa, cơ quan và thân thể',
        items: [
          { kanji: '屋', formula: '尸 (mái nhà) + 至 (tới)', note: 'Căn nhà, cửa tiệm.', jlptFallback: 'N4' },
          { kanji: '局', formula: '尸 + khung miệng/chỗ ngồi', note: 'Cục, bưu điện, ván.', jlptFallback: 'N2' },
          { kanji: '居', formula: '尸 + 古 (ngồi lâu)', note: 'Ở, cư trú.', jlptFallback: 'N2' },
          { kanji: '尾', formula: '尸 + 毛 (lông ở cuối thân)', note: 'Cái đuôi.', jlptFallback: 'N2' },
          { kanji: '届', formula: '尸 + 由 (đưa đến tay)', note: 'Gửi tới, giao hàng.', jlptFallback: 'N3' },
          { kanji: '層', formula: '尸 + 曽 (xếp nhiều tầng)', note: 'Tầng lớp.', jlptFallback: 'N2' },
          { kanji: '尺', formula: 'Độ dài sải tay', note: 'Thước (đơn vị đo).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mở rộng về không gian và bài tiết',
        items: [
          { kanji: '展', formula: '尸 + mở rộng', note: 'Triển lãm, phát triển.', jlptFallback: 'N2' },
          { kanji: '属', formula: '尸 + 禹', note: 'Trực thuộc.', jlptFallback: 'N2' },
          { kanji: '尿', formula: '尸 + 水', note: 'Nước tiểu.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Phần mái trong 刷, 泥, 握',
        items: [
          { kanji: '握', formula: '扌 + 屋', note: 'Nắm chặt.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 尸 (Thi – kín góc trên trái) với 戸 (Hộ – có chấm/ngang đỉnh)',
        items: [
          { kanji: '戸', formula: 'Có nét ngang/chấm trên đỉnh', note: 'Thuộc bộ 戸 (Hộ) — cánh cửa.', trueRadical: '戸', trueRadicalName: 'Hộ (戸)', jlptFallback: 'N3' },
          { kanji: '房', formula: 'Đầu chữ là 戸 (cánh cửa)', note: 'Thuộc bộ 戸 (Hộ) — căn phòng.', trueRadical: '戸', trueRadicalName: 'Hộ (戸)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '屮',
    theme: 'nature',
    hanViet: 'TRIỆT',
    coreMeaning: 'Mầm cây non vừa nhú khỏi lòng đất',
    cognitiveTip:
      'Trong Jōyō hiện đại chỉ còn gặp dạng biến thể trong 屯 (đồn trú) và xuất phát từ dáng gốc của 出.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mầm non vươn lên bị chặn / đồn tụ',
        items: [
          { kanji: '屯', formula: 'Mầm cây 屮 đâm xuyên đất 一', note: 'Đồn trú, tập trung.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ cổ kết hợp hình mầm cỏ',
        items: [
          { kanji: '純', formula: '糸 + 屯 (âm ジュン)', note: 'Thuần khiết.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 鈍, 頓, 逆',
        items: [
          { kanji: '逆', formula: '辶 + mầm ngược', note: 'Ngược lại.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Gần dáng 山 (núi) nhưng chân sổ kéo xuống dưới',
        items: [
          { kanji: '山', formula: 'Đáy phẳng không có nét sổ thò xuống', note: 'Thuộc bộ 山 (Sơn) — núi.', trueRadical: '山', trueRadicalName: 'Sơn (山)', jlptFallback: 'N5' },
          { kanji: '出', formula: 'Hai tầng xếp chồng', note: 'Thuộc bộ 凵 (Khảm) — ra ngoài.', trueRadical: '凵', trueRadicalName: 'Khảm (凵)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '巛',
    displayVariant: '川',
    theme: 'nature',
    hanViet: 'XUYÊN',
    coreMeaning: 'Dòng sông uốn lượn chảy xuôi',
    cognitiveTip:
      'Ba dòng chảy song song — quen thuộc trong 川 (sông), 州 (châu/tiểu bang), 巡 (tuần tra), 順 (thuận theo dòng chảy).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sông ngòi, đi vòng và thuận chiều',
        items: [
          { kanji: '川', formula: 'Chữ gốc', note: 'Con sông.', jlptFallback: 'N5' },
          { kanji: '州', formula: 'Bãi đất nổi giữa dòng 川', note: 'Châu, tỉnh, bang.', jlptFallback: 'N2' },
          { kanji: '巡', formula: '辶 + 巛 (đi dọc dòng)', note: 'Đi vòng quanh, tuần tra.', jlptFallback: 'N1' },
          { kanji: '巣', formula: 'Tổ chim trên cây (dáng 巛)', note: 'Cái tổ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ liên quan dòng chảy thuận lợi',
        items: [
          { kanji: '順', formula: '川 (dòng) + 頁 (đầu)', note: 'Thuận theo, thứ tự.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 訓, 経',
        items: [
          { kanji: '訓', formula: '言 + 川', note: 'Huấn luyện, âm Kun.', usageTag: 'Bộ chính là 言', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 川 (3 dòng đứng) với 三 (3 nét ngang)',
        items: [
          { kanji: '三', formula: '3 nét nằm ngang', note: 'Thuộc bộ 一 (Nhất) — số ba.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
          { kanji: '州', formula: 'Có thêm 3 chấm bãi đất giữa sông', note: 'Thuộc bộ 巛 (Xuyên) — bang/châu.', trueRadical: '巛', trueRadicalName: 'Xuyên (川)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '工',
    theme: 'life',
    hanViet: 'CÔNG',
    coreMeaning: 'Cái thước thợ mộc → kỹ nghệ, xây dựng, công việc',
    cognitiveTip:
      'Gặp 工 nghĩ tới công trình, làm việc, kỹ năng (工, 左, 巧, 巨, 差, 功).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tay nghề, dụng cụ và làm việc',
        items: [
          { kanji: '工', formula: 'Chữ gốc', note: 'Công nghiệp, thợ.', jlptFallback: 'N4' },
          { kanji: '左', formula: 'ナ (bàn tay trái) + 工 (cầm thước)', note: 'Bên trái.', jlptFallback: 'N5' },
          { kanji: '巨', formula: 'Thước thợ cỡ lớn', note: 'To lớn, khổng lồ.', jlptFallback: 'N2' },
          { kanji: '差', formula: '羊 + 工 (làm lệch)', note: 'Chênh lệch, sai biệt.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ ghép khéo léo hoặc dùng âm コウ',
        items: [
          { kanji: '巧', formula: '工 + 丂 (âm コウ)', note: 'Khéo léo, tinh xảo.', jlptFallback: 'N1' },
          { kanji: '功', formula: '工 + 力 (âm コウ)', note: 'Công lao, thành công.', usageTag: 'Bộ chính là 力', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gợi âm コウ / ク trong 空, 江, 紅, 虹',
        items: [
          { kanji: '空', formula: '穴 + 工 (âm クウ)', note: 'Bầu trời, trống rỗng.', usageTag: 'Bộ chính là 穴', jlptFallback: 'N5' },
          { kanji: '紅', formula: '糸 + 工 (âm コウ)', note: 'Màu đỏ thắm.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 工 (phẳng trên) với 土/士 (sổ nhô lên trên)',
        items: [
          { kanji: '土', formula: 'Nét sổ đâm vượt ngang trên', note: 'Thuộc bộ 土 (Thổ) — đất.', trueRadical: '土', trueRadicalName: 'Thổ (土)', jlptFallback: 'N5' },
          { kanji: '王', formula: '3 nét ngang xuyên 1 sổ', note: 'Thuộc bộ 玉 (Ngọc) — vua.', trueRadical: '玉', trueRadicalName: 'Ngọc (玉)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '己',
    displayVariant: '已 / 巳',
    theme: 'people',
    hanViet: 'KỶ',
    coreMeaning: 'Bản thân mình, cuộn chỉ gọn gàng',
    cognitiveTip:
      'Mẹo nhớ kinh điển: 己 (mở hoàn toàn = mình), 已 (mở một nửa = đã rồi), 巳 (đóng kín = con rắn).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bản thân và quấn quanh',
        items: [
          { kanji: '己', formula: 'Chữ gốc (mở hẳn)', note: 'Bản thân mình (自己).', jlptFallback: 'N3' },
          { kanji: '改', formula: '己 + 攵 (tự sửa đổi)', note: 'Cải cách, sửa đổi.', usageTag: 'Bộ chính là 攴', jlptFallback: 'N2' },
          { kanji: '巻', formula: 'Hai tay cuộn + 己/㔾', note: 'Cuộn sách.', usageTag: 'Bộ chính là 卩', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm キ trong 記, 起, 紀, 配',
        items: [
          { kanji: '記', formula: '言 + 己 (âm キ)', note: 'Ghi chép.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
          { kanji: '起', formula: '走 + 己 (âm キ)', note: 'Thức dậy, xảy ra.', usageTag: 'Bộ chính là 走', jlptFallback: 'N4' },
          { kanji: '紀', formula: '糸 + 己 (âm キ)', note: 'Kỷ nguyên, thế kỷ.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện trong 包 (có 巳) và 配',
        items: [
          { kanji: '配', formula: '酉 + 己', note: 'Phân phát.', usageTag: 'Bộ chính là 酉', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Coi chừng 己 (mở) vs 巳 (đóng) vs 巴 (có nét dọc xuyên)',
        items: [
          { kanji: '色', formula: 'Phần dưới là 巴', note: 'Thuộc bộ 色 (Sắc) — màu sắc.', trueRadical: '色', trueRadicalName: 'Sắc (色)', jlptFallback: 'N4' },
          { kanji: '包', formula: 'Bên trong là 巳 (đóng kín)', note: 'Thuộc bộ 勹 (Bao) — gói lại.', trueRadical: '勹', trueRadicalName: 'Bao (勹)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '巾',
    theme: 'life',
    hanViet: 'CÂN',
    coreMeaning: 'Khăn vải dệt treo rủ xuống → vải vóc, cờ, mũ, chợ',
    cognitiveTip:
      'Gặp 巾 thường liên quan đến vải, khăn, mũ, rèm, băng cờ (布, 帆, 帽, 幕, 幅, 帯, 常).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Tấm vải, chợ búa và dây đeo',
        items: [
          { kanji: '巾', formula: 'Chữ gốc', note: 'Khăn vải.', jlptFallback: 'N1' },
          { kanji: '市', formula: '亠 + 巾 (nơi treo cờ họp chợ)', note: 'Thành phố, chợ.', jlptFallback: 'N4' },
          { kanji: '布', formula: '父/手 + 巾 (vải trải ra)', note: 'Vải vóc, phân bố.', jlptFallback: 'N2' },
          { kanji: '帯', formula: 'Thắt lưng vải có tua', note: 'Đai lưng, mang theo.', jlptFallback: 'N2' },
          { kanji: '常', formula: '尚 + 巾 (cờ luôn treo)', note: 'Thường xuyên.', jlptFallback: 'N3' },
          { kanji: '希', formula: 'Vải dệt thưa', note: 'Hi vọng, hiếm có.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mũ, rèm, buồm và bề rộng',
        items: [
          { kanji: '帽', formula: '巾 + 冒 (âm ボウ)', note: 'Cái mũ, nón.', jlptFallback: 'N2' },
          { kanji: '幅', formula: '巾 + 畐 (âm フク)', note: 'Chiều rộng, biên độ.', jlptFallback: 'N2' },
          { kanji: '幕', formula: '莫 + 巾', note: 'Tấm màn, rèm sân khấu.', jlptFallback: 'N2' },
          { kanji: '帆', formula: '巾 + 凡 (âm ハン)', note: 'Cánh buồm.', jlptFallback: 'N1' },
          { kanji: '帰', formula: 'Rút gọn từ 歸 (quét dọn đón về)', note: 'Trở về.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng cạnh trái trong 師, 席, 紙',
        items: [
          { kanji: '席', formula: '广 + 廿 + 巾 (tấm chiếu)', note: 'Chỗ ngồi.', usageTag: 'Bộ chính là 广', jlptFallback: 'N3' },
          { kanji: '師', formula: 'Gò đất + 巾 (thủ lĩnh/thầy)', note: 'Thầy giáo, sư phụ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 币/中 (nét sổ trên nhô lên đỉnh là 中)',
        items: [
          { kanji: '中', formula: 'Đóng kín đáy thành ô vuông 口', note: 'Thuộc bộ 丨 (Cổn) — bên trong.', trueRadical: '丨', trueRadicalName: 'Cổn (丨)', jlptFallback: 'N5' },
          { kanji: '糸', formula: 'Sợi tơ xoắn dưới chân', note: 'Thuộc bộ 糸 (Mịch) — sợi chỉ.', trueRadical: '糸', trueRadicalName: 'Mịch (糸)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '干',
    theme: 'other',
    hanViet: 'CAN',
    coreMeaning: 'Cái khiên che đỡ, cọc phơi → khô ráo, can thiệp, phẳng',
    cognitiveTip:
      'Gồm 2 nét ngang + 1 sổ thẳng xuyên qua: 平 (phẳng), 年 (năm), 幸 (hạnh phúc), 幹 (thân cây/cán bộ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bằng phẳng, năm tháng và hạnh phúc',
        items: [
          { kanji: '干', formula: 'Chữ gốc', note: 'Khô ráo, phơi khô.', jlptFallback: 'N2' },
          { kanji: '平', formula: 'Cái cân thăng bằng', note: 'Bằng phẳng, hòa bình.', jlptFallback: 'N3' },
          { kanji: '年', formula: 'Người mang bó lúa qua mùa', note: 'Năm.', jlptFallback: 'N5' },
          { kanji: '幸', formula: 'Còng tay thoát nạn → may mắn', note: 'Hạnh phúc.', jlptFallback: 'N3' },
          { kanji: '幹', formula: 'Thân cây cứng chống đỡ', note: 'Thân cây, cán bộ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm カン trong 刊, 汗, 肝, 岸',
        items: [
          { kanji: '刊', formula: '干 (âm カン) + 刂', note: 'Xuất bản, ấn phẩm.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N2' },
          { kanji: '汗', formula: '氵 + 干 (âm カン)', note: 'Mồ hôi.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
          { kanji: '肝', formula: '月 + 干 (âm カン)', note: 'Lá gan, cốt lõi.', usageTag: 'Bộ chính là 肉', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở góc trên 軒, 岸, 宇',
        items: [
          { kanji: '岸', formula: '山 + 厂 + 干', note: 'Bờ biển, bờ sông.', usageTag: 'Bộ chính là 山', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 千 (đỉnh phẩy nghiêng) và 于 (ngang dưới cong móc)',
        items: [
          { kanji: '千', formula: 'Nét trên cùng phẩy nghiêng', note: 'Thuộc bộ 十 (Thập) — một nghìn.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
          { kanji: '午', formula: 'Đỉnh có phẩy trái', note: 'Thuộc bộ 十 (Thập) — buổi trưa.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '幺',
    theme: 'other',
    hanViet: 'YÊU',
    coreMeaning: 'Sợi tơ nhỏ bé mới kéo → non nớt, mong manh',
    cognitiveTip:
      'Một nửa của bộ 糸! Gặp 幺 nghĩ đến thứ rất nhỏ, trẻ tuổi hoặc mơ hồ: 幼 (ấu thơ), 幻 (ảo ảnh), 幽 (u tịch), 幾 (bao nhiêu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bé nhỏ, huyền ảo và số ít',
        items: [
          { kanji: '幼', formula: '幺 (nhỏ) + 力 (sức yếu)', note: 'Trẻ nhỏ, ấu thơ.', jlptFallback: 'N2' },
          { kanji: '幻', formula: 'Sợi tơ uốn biến dạng', note: 'Ảo ảnh, huyền ảo.', jlptFallback: 'N1' },
          { kanji: '幽', formula: 'Hai sợi tơ ẩn trong núi 山', note: 'U tịch, vắng lặng.', jlptFallback: 'N1' },
          { kanji: '幾', formula: 'Hai sợi tơ 幺 + 戈 (canh gác)', note: 'Bao nhiêu, vài.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Ghép thành chuỗi âm từ 幾',
        items: [
          { kanji: '機', formula: '木 + 幾', note: 'Máy móc, cơ hội.', usageTag: 'Bộ chính là 木', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 後, 率, 糸',
        items: [
          { kanji: '後', formula: '彳 + 幺 + 夊', note: 'Phía sau.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 幺 (trên 1 đầu nhỏ) với 糸 (có thêm 小 ở đáy)',
        items: [
          { kanji: '糸', formula: 'Có phần 小 phía dưới 幺', note: 'Thuộc bộ 糸 (Mịch) — sợi tơ.', trueRadical: '糸', trueRadicalName: 'Mịch (糸)', jlptFallback: 'N2' },
          { kanji: '系', formula: 'Có thêm nét phẩy trên đỉnh', note: 'Thuộc bộ 糸 (Mịch) — hệ thống.', trueRadical: '糸', trueRadicalName: 'Mịch (糸)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '廴',
    theme: 'life',
    hanViet: 'DẪN',
    coreMeaning: 'Bước chân sải dài, dẫn dắt, kéo dài liên tục',
    cognitiveTip:
      'Chỉ có 2 nét (ít hơn 辶 1 chấm!). Bộ cực dễ thuộc vì chỉ có đúng 3 chữ thông dụng nhất: 建 (xây), 延 (kéo dài), 廷 (triều đình).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Xây dựng, kéo dài và triều đình',
        items: [
          { kanji: '建', formula: '廴 + 聿 (vạch thẳng để xây)', note: 'Xây dựng.', jlptFallback: 'N4' },
          { kanji: '延', formula: '廴 + 正 biến thể (đi dài thêm)', note: 'Kéo dài, trì hoãn.', jlptFallback: 'N2' },
          { kanji: '廷', formula: '廴 + 壬 (chốn công đường)', note: 'Triều đình.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Không có thêm chữ Hán nào khác phổ biến trong Jōyō',
        items: [
          { kanji: '誕', formula: '言 + 延', note: 'Ra đời (誕生日).', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong các chữ phái sinh từ 建/廷',
        items: [
          { kanji: '健', formula: '亻 + 建', note: 'Khỏe mạnh.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
          { kanji: '庭', formula: '广 + 廷', note: 'Sân vườn.', usageTag: 'Bộ chính là 广', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đếm chấm trên đầu: 廴 = 0 chấm (chỉ có 3 chữ!), 辶 = 1 chấm (rất nhiều chữ!)',
        items: [
          { kanji: '道', formula: 'Có nét chấm trên đầu (辶)', note: 'Thuộc bộ 辵 (Sước) — con đường.', trueRadical: '辵', trueRadicalName: 'Sước (辶)', jlptFallback: 'N5' },
          { kanji: '進', formula: 'Có nét chấm trên đầu (辶)', note: 'Thuộc bộ 辵 (Sước) — tiến lên.', trueRadical: '辵', trueRadicalName: 'Sước (辶)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '弋',
    theme: 'life',
    hanViet: 'DẶC',
    coreMeaning: 'Cái cọc cắm, mũi tên buộc dây, khuôn mẫu',
    cognitiveTip:
      'Gần giống 戈 nhưng không có nét phẩy chéo xuống trái. Đại diện số 1 là 式 (nghi thức, công thức).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khuôn mẫu và số đếm cổ',
        items: [
          { kanji: '式', formula: '弋 (cọc chuẩn) + 工 (thước đo)', note: 'Nghi thức, công thức.', jlptFallback: 'N3' },
          { kanji: '弐', formula: '弋 + 二', note: 'Số hai (chữ viết trên tiền).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép mở rộng từ 式',
        items: [
          { kanji: '試', formula: '言 + 式', note: 'Thử nghiệm, kỳ thi.', usageTag: 'Bộ chính là 言', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở chữ 代 (thay thế)',
        items: [
          { kanji: '代', formula: '亻 + 弋', note: 'Thay thế, thế hệ.', usageTag: 'Bộ chính là 人', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét chéo trái: có nét cắt là 戈 (Qua – giáo mác)',
        items: [
          { kanji: '成', formula: 'Có nét phẩy chéo cắt xuống', note: 'Thuộc bộ 戈 (Qua) — hoàn thành.', trueRadical: '戈', trueRadicalName: 'Qua (戈)', jlptFallback: 'N3' },
          { kanji: '戦', formula: 'Bên phải là 戈 (vũ khí)', note: 'Thuộc bộ 戈 (Qua) — chiến đấu.', trueRadical: '戈', trueRadicalName: 'Qua (戈)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '弓',
    theme: 'life',
    hanViet: 'CUNG',
    coreMeaning: 'Cây cung uốn cong → kéo giãn, mạnh mẽ, bắn tên',
    cognitiveTip:
      'Hình cây cung rất rõ! Cứ thấy 弓 nghĩ đến sức bật, kéo căng, mở rộng: 引 (kéo), 張 (căng), 弾 (bắn/đàn), 強 (mạnh), 弱 (yếu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Kéo cung, mạnh/yếu và thứ tự',
        items: [
          { kanji: '弓', formula: 'Chữ gốc', note: 'Cây cung.', jlptFallback: 'N2' },
          { kanji: '引', formula: '弓 + dây cung kéo ra', note: 'Kéo lại, dẫn dắt.', jlptFallback: 'N4' },
          { kanji: '弟', formula: 'Cuộn dây quấn quanh cọc', note: 'Em trai.', jlptFallback: 'N4' },
          { kanji: '弱', formula: 'Hai cây cung mềm rủ lông', note: 'Yếu ớt.', jlptFallback: 'N4' },
          { kanji: '強', formula: '弓 + 虫 (cung căng vững)', note: 'Mạnh mẽ, cưỡng ép.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dây đàn, kéo dài và bật bắn',
        items: [
          { kanji: '張', formula: '弓 + 長 (âm チョウ)', note: 'Căng ra, mở rộng.', jlptFallback: 'N3' },
          { kanji: '弾', formula: '弓 + 単 (âm ダン)', note: 'Bật, viên đạn, chơi đàn.', jlptFallback: 'N2' },
          { kanji: '弦', formula: '弓 + 玄 (âm ゲン)', note: 'Dây cung, dây đàn.', jlptFallback: 'N1' },
          { kanji: '弘', formula: '弓 + 厶', note: 'Rộng lớn.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nằm trong 費 (mượn âm từ 弗)',
        items: [
          { kanji: '沸', formula: '氵 + 弗', note: 'Sôi sục.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 马/馬 và 弟 (không phải 弓 + số 1)',
        items: [
          { kanji: '第', formula: 'Có bộ trúc 竹 trên đầu 弟', note: 'Thuộc bộ 竹 (Trúc) — thứ tự.', trueRadical: '竹', trueRadicalName: 'Trúc (竹)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '彐',
    displayVariant: '彑',
    theme: 'nature',
    hanViet: 'KỆ',
    coreMeaning: 'Đầu con nhím/lợn rừng (dáng chữ 彐 nằm ngang)',
    cognitiveTip:
      'Trong Jōyō hiện đại hay biến thành khối ba nét ngang ở giữa chữ (当, 緑, 録, 尋, 帰, 雪).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khối 彐 xuất hiện trong dáng hiện đại',
        items: [
          { kanji: '当', formula: '⺌ + 彐', note: 'Trúng, thích hợp.', usageTag: 'Bộ chính là 小', jlptFallback: 'N3' },
          { kanji: '尋', formula: 'ヨ + 工 + 口 + 寸', note: 'Hỏi thăm, tìm.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Khối 彐 làm phần gợi âm ở bên phải',
        items: [
          { kanji: '録', formula: '金 + 彐 + 水', note: 'Ghi chép.', usageTag: 'Bộ chính là 金', jlptFallback: 'N3' },
          { kanji: '緑', formula: '糸 + 彐 + 水', note: 'Màu xanh lá.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 雪 (cầm chổi quét) và 急',
        items: [
          { kanji: '雪', formula: '雨 + ヨ (tay cầm chổi quét tuyết)', note: 'Tuyết rơi.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N4' },
          { kanji: '急', formula: 'ク + ヨ + 心', note: 'Gấp gáp, vội.', usageTag: 'Bộ chính là 心', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt ヨ/彐 (hở trái) với 己/巳',
        items: [
          { kanji: '帰', formula: 'Phần phải có ヨ + 巾', note: 'Thuộc bộ 巾 (Cân) — trở về.', trueRadical: '巾', trueRadicalName: 'Cân (巾)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '彡',
    theme: 'other',
    hanViet: 'SAM',
    coreMeaning: 'Ba nét phẩy song song → lông tóc mượt, hoa văn, sắc màu, bóng',
    cognitiveTip:
      'Ba nét vuốt nghiêng đẹp mắt ở góc phải: 形 (hình dáng), 彩 (màu sắc), 彫 (chạm khắc), 影 (bóng râm), 髪 (tóc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hình dáng, màu sắc và cái bóng',
        items: [
          { kanji: '形', formula: '开 (khung) + 彡 (nét vẽ)', note: 'Hình dáng.', jlptFallback: 'N3' },
          { kanji: '彩', formula: '采 (hái/đẹp) + 彡 (vẽ màu)', note: 'Sắc màu, trang điểm.', jlptFallback: 'N1' },
          { kanji: '彫', formula: '周 + 彡 (đục khắc hoa văn)', note: 'Điêu khắc, chạm trổ.', jlptFallback: 'N1' },
          { kanji: '影', formula: '景 (cảnh nắng) + 彡 (bóng)', note: 'Cái bóng, ảnh hưởng.', jlptFallback: 'N2' },
          { kanji: '彦', formula: 'Mái đẹp + 彡', note: 'Người tài đức.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ nhấn nét đẹp / trang trí',
        items: [
          { kanji: '須', formula: '彡 (râu) + 頁 (mặt)', note: 'Phải, cần thiết.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ba nét tóc trong 髪, 参, 杉',
        items: [
          { kanji: '杉', formula: '木 + 彡', note: 'Cây tuyết tùng.', usageTag: 'Bộ chính là 木', jlptFallback: 'N1' },
          { kanji: '参', formula: 'Đầu + 大 + 彡', note: 'Tham gia.', usageTag: 'Bộ chính là 厶', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 彳 (2 phẩy + 1 sổ đứng bên TRÁI)',
        items: [
          { kanji: '行', formula: 'Bên trái là 彳 (bước đi)', note: 'Thuộc bộ 行 (Hành) — đi.', trueRadical: '行', trueRadicalName: 'Hành (行)', jlptFallback: 'N5' },
          { kanji: '待', formula: 'Bên trái là 彳 (đứng đợi)', note: 'Thuộc bộ 彳 (Xích) — chờ đợi.', trueRadical: '彳', trueRadicalName: 'Xích (彳)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '彳',
    theme: 'life',
    hanViet: 'XÍCH',
    coreMeaning: 'Bước chân trái → đi lại, con đường, chờ đợi, theo sau',
    cognitiveTip:
      'Một nửa bên trái của chữ 行 (đi)! Đứng bên trái mọi chữ liên quan tới đi lại, hành trình, công việc: 待, 往, 後, 彼, 役, 徒, 得.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bước đi, chờ đợi và phía sau',
        items: [
          { kanji: '後', formula: '彳 + 幺 + 夊 (lùi lại sau)', note: 'Phía sau, sau này.', jlptFallback: 'N5' },
          { kanji: '待', formula: '彳 (bước chậm) + 寺', note: 'Chờ đợi.', jlptFallback: 'N4' },
          { kanji: '往', formula: '彳 + 主 (đi về phía trước)', note: 'Đi, khứ hồi.', jlptFallback: 'N2' },
          { kanji: '従', formula: '彳 + bước theo sau', note: 'Tuân theo, đi cùng.', jlptFallback: 'N2' },
          { kanji: '得', formula: '彳 (đi nhặt) + 寸 (tay)', note: 'Đạt được, có lợi.', jlptFallback: 'N3' },
          { kanji: '徒', formula: '彳 (đi bộ) + 走', note: 'Đi bộ, học trò.', jlptFallback: 'N3' },
          { kanji: '復', formula: '彳 + 复 (quay lại)', note: 'Phục hồi, lặp lại.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Vai trò, đại từ và di chuyển',
        items: [
          { kanji: '役', formula: '彳 + 殳 (đi làm nhiệm vụ)', note: 'Vai trò, chức vụ.', jlptFallback: 'N3' },
          { kanji: '彼', formula: '彳 + 皮 (âm ヒ)', note: 'Anh ấy, phía kia.', jlptFallback: 'N3' },
          { kanji: '徴', formula: '彳 + 徴', note: 'Đặc trưng, thu thập.', jlptFallback: 'N2' },
          { kanji: '律', formula: '彳 + 聿 (vạch đường đúng)', note: 'Luật lệ, kỷ luật.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Bộ khung bên trái của 行, 術, 衛',
        items: [
          { kanji: '行', formula: '彳 + 亍 (ngã tư đường)', note: 'Đi, thực hiện.', usageTag: 'Bộ riêng là 行', jlptFallback: 'N5' },
          { kanji: '街', formula: '彳 + 圭 + 亍', note: 'Phố xá.', usageTag: 'Bộ chính là 行', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 彳 (2 phẩy + 1 sổ) với 亻 (chỉ 1 phẩy + 1 sổ)',
        items: [
          { kanji: '休', formula: 'Chỉ 1 nét phẩy bên trái (亻)', note: 'Thuộc bộ 人 (Nhân) — nghỉ ngơi.', trueRadical: '人', trueRadicalName: 'Nhân (亻)', jlptFallback: 'N5' },
          { kanji: '使', formula: 'Chỉ 1 nét phẩy bên trái (亻)', note: 'Thuộc bộ 人 (Nhân) — sử dụng.', trueRadical: '人', trueRadicalName: 'Nhân (亻)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '戈',
    theme: 'life',
    hanViet: 'QUA',
    coreMeaning: 'Cây giáo dài có lưỡi ngang → vũ khí, chiến tranh, thành tựu',
    cognitiveTip:
      'Nét cong chéo xuống phải kèm dấu chấm trên đỉnh. Rất năng suất: 戦 (chiến), 成 (thành), 我 (tôi), 戒 (răn đe), 戯 (đùa).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vũ khí, bảo vệ và hoàn thành',
        items: [
          { kanji: '成', formula: '戈 (rìu chiến) + 丁 (đóng lại)', note: 'Hoàn thành, trở thành.', jlptFallback: 'N3' },
          { kanji: '我', formula: 'Tay cầm vũ khí bảo vệ mình', note: 'Tôi, bản ngã.', jlptFallback: 'N2' },
          { kanji: '戒', formula: 'Hai tay cầm 戈 cảnh giác', note: 'Cảnh giác, răn dạy.', jlptFallback: 'N1' },
          { kanji: '戦', formula: '単 (vũ khí) + 戈', note: 'Chiến tranh, thi đấu.', jlptFallback: 'N3' },
          { kanji: '或', formula: '囗 + 一 + 戈 (canh gác biên giới)', note: 'Hoặc là, có lẽ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi ý chiến đấu hoặc châm biếm',
        items: [
          { kanji: '戯', formula: '虚 + 戈 (diễn trò cầm giáo)', note: 'Đùa giỡn, kịch.', jlptFallback: 'N1' },
          { kanji: '戚', formula: '上/小 + 戈', note: 'Họ hàng thân thích.', jlptFallback: 'N1' },
          { kanji: '戊', formula: 'Hình cái mác lớn', note: 'Can Mậu.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 越, 識, 城, 義',
        items: [
          { kanji: '城', formula: '土 + 成 (có 戈)', note: 'Lâu đài, thành.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
          { kanji: '歳', formula: '止 + 戈 (rìu gặt năm tháng)', note: 'Tuổi tác, năm.', usageTag: 'Bộ chính là 止', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 戈 (có nét phẩy chéo cắt) với 弋 (không có nét cắt)',
        items: [
          { kanji: '式', formula: 'Không có nét phẩy cắt chéo (弋)', note: 'Thuộc bộ 弋 (Dặc) — nghi thức.', trueRadical: '弋', trueRadicalName: 'Dặc (弋)', jlptFallback: 'N3' },
          { kanji: '代', formula: 'Không có nét phẩy cắt chéo (弋)', note: 'Thuộc bộ 人 (Nhân) — thay thế.', trueRadical: '人', trueRadicalName: 'Nhân (亻)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '戸',
    theme: 'life',
    hanViet: 'HỘ',
    coreMeaning: 'Cánh cửa một cánh, căn phòng, hộ gia đình',
    cognitiveTip:
      'Một nửa của chữ 門 (cổng 2 cánh)! Gặp 戸 nghĩ đến cửa nhà, phòng ốc hoặc quạt tay (房, 所, 扇, 戻, 扉).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cửa nhà, căn phòng và quay lại',
        items: [
          { kanji: '戸', formula: 'Chữ gốc', note: 'Cánh cửa, hộ gia đình.', jlptFallback: 'N3' },
          { kanji: '房', formula: '戸 + 方 (căn phòng bên)', note: 'Căn phòng, buồng.', jlptFallback: 'N2' },
          { kanji: '所', formula: '戸 + 斤 (tiếng đẽo gỗ ở cửa)', note: 'Nơi chốn, địa điểm.', jlptFallback: 'N4' },
          { kanji: '戻', formula: '戸 + 大 (con chó quay lại cửa)', note: 'Quay về, trả lại.', jlptFallback: 'N2' },
          { kanji: '扇', formula: '戸 + 羽 (cánh quạt giống cửa)', note: 'Cái quạt.', jlptFallback: 'N1' },
          { kanji: '扉', formula: '戸 + 非', note: 'Cánh cửa mở.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép mở rộng từ chữ 戸',
        items: [
          { kanji: '雇', formula: '戸 + 隹', note: 'Thuê mướn nhân công.', usageTag: 'Bộ chính là 隹', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 肩 (vai), 顧 (nhìn lại)',
        items: [
          { kanji: '肩', formula: '戸 + 月 (bờ vai như cánh cửa)', note: 'Bờ vai.', usageTag: 'Bộ chính là 肉', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 尸 (không có nét ngang đỉnh!)',
        items: [
          { kanji: '屋', formula: 'Đỉnh là 尸 (không có nét ngang rời)', note: 'Thuộc bộ 尸 (Thi) — căn nhà.', trueRadical: '尸', trueRadicalName: 'Thi (尸)', jlptFallback: 'N4' },
          { kanji: '居', formula: 'Đỉnh là 尸 (không có nét ngang rời)', note: 'Thuộc bộ 尸 (Thi) — cư trú.', trueRadical: '尸', trueRadicalName: 'Thi (尸)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
];
