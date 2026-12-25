import { CuratedRadicalStudyProfile } from '../types/radicalCluster';

/**
 * Curated 4-group study profiles — Batch 4 (Remaining Kangxi radicals #64–#128).
 * 50 profiles including major productive radicals: 攴(攵), 欠, 止, 牛, 犬(犭), 玉(王), 白, 皮, 皿, 矢, 穴, 米, 网, 羊, 羽, 老, 聿.
 */
export const CURATED_RADICAL_PROFILES_BATCH_4: CuratedRadicalStudyProfile[] = [
  {
    radical: '支',
    theme: 'nature',
    hanViet: 'CHI',
    coreMeaning: 'Cành cây cầm trên tay → nâng đỡ, nhánh, chi trả',
    cognitiveTip:
      'Gồm 十 (cành lá) + 又 (bàn tay cầm). Thường gặp làm chữ gốc 支 (chi nhánh, chống đỡ) và gợi âm trong 技, 枝, 肢.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Nâng đỡ, chia nhánh',
        items: [
          { kanji: '支', formula: '十 (cành) + 又 (tay)', note: 'Ủng hộ, chi trả, nhánh.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tạo chuỗi chữ cùng âm ギ / シ',
        items: [
          { kanji: '枝', formula: '木 + 支 (âm シ)', note: 'Cành cây.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
          { kanji: '技', formula: '扌 + 支 (âm ギ)', note: 'Kỹ thuật, kỹ năng.', usageTag: 'Bộ chính là 手', jlptFallback: 'N3' },
          { kanji: '肢', formula: '月 + 支 (âm シ)', note: 'Chân tay, lựa chọn.', usageTag: 'Bộ chính là 肉', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 鼓 (cái trống)',
        items: [
          { kanji: '鼓', formula: '壴 + 支 (tay gõ trống)', note: 'Cái trống, cổ vũ.', usageTag: 'Bộ chính là 鼓', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh: 支 là 十+又, 友 là ナ+又, 攵 đứng bên phải',
        items: [
          { kanji: '友', formula: 'Nét trái cong nghiêng (ナ + 又)', note: 'Thuộc bộ 又 (Hựu) — bạn bè.', trueRadical: '又', trueRadicalName: 'Hựu (又)', jlptFallback: 'N5' },
          { kanji: '改', formula: 'Bên phải là 攵 (tay gõ)', note: 'Thuộc bộ 攴 (Phốc) — sửa đổi.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '攴',
    displayVariant: '攵',
    theme: 'life',
    hanViet: 'PHỐC',
    coreMeaning: 'Tay cầm gậy gõ nhẹ → thúc đẩy, sửa chữa, hành động, cai trị',
    cognitiveTip:
      'Siêu năng suất! Khi đứng bên phải rút gọn thành 攵 (4 nét). Gặp 攵 nghĩ đến hành động có chủ đích: 教 (dạy), 改 (sửa), 攻 (tấn công), 政 (chính trị), 放 (thả).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dạy dỗ, sửa đổi, buông thả và quản lý',
        items: [
          { kanji: '教', formula: '孝 + 攵 (tay chỉ bảo)', note: 'Dạy học.', jlptFallback: 'N4' },
          { kanji: '改', formula: '己 + 攵 (tự gõ sửa)', note: 'Sửa đổi, cải cách.', jlptFallback: 'N2' },
          { kanji: '放', formula: '方 + 攵 (thả đi)', note: 'Thả ra, phóng thích.', jlptFallback: 'N3' },
          { kanji: '政', formula: '正 + 攵 (chỉnh cho ngay)', note: 'Chính trị.', jlptFallback: 'N3' },
          { kanji: '攻', formula: '工 + 攵 (đánh mạnh)', note: 'Tấn công.', jlptFallback: 'N2' },
          { kanji: '故', formula: '古 + 攵 (chuyện đã cũ)', note: 'Lý do, quá cố, tai nạn.', jlptFallback: 'N3' },
          { kanji: '数', formula: '婁 + 攵 (đếm/gõ)', note: 'Số lượng, đếm.', jlptFallback: 'N4' },
          { kanji: '敗', formula: '貝 + 攵 (đập vỡ)', note: 'Thất bại.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Kính trọng, cứu giúp và dọn dẹp',
        items: [
          { kanji: '敬', formula: '苟 + 攵', note: 'Kính trọng.', jlptFallback: 'N2' },
          { kanji: '救', formula: '求 + 攵', note: 'Cứu giúp.', jlptFallback: 'N2' },
          { kanji: '散', formula: 'Thịt/cỏ + 攵 (đập tản ra)', note: 'Phân tán, đi dạo.', jlptFallback: 'N3' },
          { kanji: '整', formula: '束 + 攵 + 正', note: 'Chỉnh đốn, sắp xếp.', jlptFallback: 'N2' },
          { kanji: '敏', formula: '毎 + 攵', note: 'Nhanh nhạy.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở nửa phải của 激, 徴, 微',
        items: [
          { kanji: '激', formula: '氵 + 白 + 方 + 攵', note: 'Mãnh liệt, kích thích.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 攵 (4 nét bên phải) với 欠 (há miệng) và 殳 (cầm chày)',
        items: [
          { kanji: '歌', formula: 'Bên phải là 欠 (há miệng hát)', note: 'Thuộc bộ 欠 (Khiếm) — bài hát.', trueRadical: '欠', trueRadicalName: 'Khiếm (欠)', jlptFallback: 'N4' },
          { kanji: '投', formula: 'Bên phải là 殳 (tay cầm gậy)', note: 'Thuộc bộ 手 (Thủ) — ném.', trueRadical: '手', trueRadicalName: 'Thủ (扌)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '文',
    theme: 'life',
    hanViet: 'VĂN',
    coreMeaning: 'Hoa văn xăm mình → chữ viết, văn học, văn hóa',
    cognitiveTip:
      'Dễ nhớ vì dáng cân đối như người khoanh ngực vẽ hoa văn. Cứ thấy 文 là nghĩ tới văn chương, sọc vằn, học vấn.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chữ nghĩa, hoa văn và đốm màu',
        items: [
          { kanji: '文', formula: 'Chữ gốc', note: 'Câu văn, văn hóa.', jlptFallback: 'N4' },
          { kanji: '斑', formula: '王 + 文 + 王 (vằn ngọc)', note: 'Đốm, vết loang.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm モン / ブン trong 紋, 蚊',
        items: [
          { kanji: '紋', formula: '糸 + 文 (âm モン)', note: 'Hoa văn, gia huy.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
          { kanji: '蚊', formula: '虫 + 文 (âm ブン)', note: 'Con muỗi.', usageTag: 'Bộ chính là 虫', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 対, 斉, 産',
        items: [
          { kanji: '対', formula: '文 + 寸', note: 'Đối diện, đối lập.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N3' },
          { kanji: '斉', formula: 'Đầu 文 + dáng đều', note: 'Đồng đều, chỉnh tề.', usageTag: 'Bộ chính là 齊', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét dưới: 文 chéo X, 交 có thêm 八 trên',
        items: [
          { kanji: '交', formula: 'Có hai nét 八 ở giữa', note: 'Thuộc bộ 亠 (Đầu) — giao lưu.', trueRadical: '亠', trueRadicalName: 'Đầu (亠)', jlptFallback: 'N3' },
          { kanji: '父', formula: 'Không có nét ngang đầu', note: 'Thuộc bộ 父 (Phụ) — người cha.', trueRadical: '父', trueRadicalName: 'Phụ (父)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '斗',
    theme: 'life',
    hanViet: 'ĐẨU',
    coreMeaning: 'Cái gáo/đấu đong thóc gạo, chòm sao Bắc Đẩu',
    cognitiveTip:
      'Hai chấm xếp dọc bên nét ngang + sổ xuyên xuống. Đại diện quen thuộc nhất: 料 (nguyên liệu, học phí), 科 (khoa học), 斜 (nghiêng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đong đo gạo, độ nghiêng',
        items: [
          { kanji: '料', formula: '米 (gạo) + 斗 (đấu đong)', note: 'Nguyên liệu, lệ phí.', jlptFallback: 'N4' },
          { kanji: '斜', formula: '余 + 斗 (nghiêng gáo rót)', note: 'Nghiêng, chéo.', jlptFallback: 'N2' },
          { kanji: '斗', formula: 'Chữ gốc', note: 'Cái đấu đong, sao Đẩu.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Liên quan phân chia và đo đạc',
        items: [
          { kanji: '科', formula: '禾 (lúa) + 斗 (đong đếm)', note: 'Môn học, khoa học.', usageTag: 'Bộ chính là 禾', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Xuất hiện ở 斡 (xoay chuyển)',
        items: [
          { kanji: '斡', formula: '倝 + 斗', note: 'Dàn xếp, môi giới.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 斗 (có 2 chấm bên trái) với 斤 (cái rìu)',
        items: [
          { kanji: '斤', formula: 'Không có 2 chấm, nét trái phẩy cong', note: 'Thuộc bộ 斤 (Cân) — cái rìu.', trueRadical: '斤', trueRadicalName: 'Cân (斤)', jlptFallback: 'N1' },
          { kanji: '計', formula: 'Bên phải là 十 (chữ thập)', note: 'Thuộc bộ 言 (Ngôn) — đo, tính.', trueRadical: '言', trueRadicalName: 'Ngôn (言)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '斤',
    theme: 'life',
    hanViet: 'CÂN',
    coreMeaning: 'Chiếc rìu chặt gỗ → chặt đứt, sắc bén, cân lường',
    cognitiveTip:
      'Hình chiếc rìu cong! Gặp 斤 nghĩ đến chặt, cắt, mới mẻ (新 — chặt cây làm mới), hoặc đơn vị cân: 断 (cắt đứt), 折 (bẻ), 斧 (rìu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chặt đứt, gãy và làm mới',
        items: [
          { kanji: '斤', formula: 'Chữ gốc', note: 'Đơn vị cân (~600g), cái rìu.', jlptFallback: 'N1' },
          { kanji: '新', formula: '立 + 木 + 斤 (chặt cây mới)', note: 'Mới mẻ.', jlptFallback: 'N5' },
          { kanji: '断', formula: 'Sợi tơ bị 斤 chặt đứt', note: 'Cắt đứt, phán đoán.', jlptFallback: 'N3' },
          { kanji: '斥', formula: 'Lưỡi rìu đẩy lùi', note: 'Bài xích, bác bỏ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dụng cụ hoặc gần gũi',
        items: [
          { kanji: '近', formula: '辶 + 斤 (âm キン)', note: 'Gần.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N4' },
          { kanji: '祈', formula: '礻 + 斤 (âm キ)', note: 'Cầu nguyện.', usageTag: 'Bộ chính là 示', jlptFallback: 'N2' },
          { kanji: '折', formula: '扌 + 斤 (chặt bẻ)', note: 'Bẻ gãy, gấp lại.', usageTag: 'Bộ chính là 手', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 所, 聴, 質',
        items: [
          { kanji: '所', formula: '戸 + 斤', note: 'Nơi chốn.', usageTag: 'Bộ chính là 戸', jlptFallback: 'N4' },
          { kanji: '質', formula: 'Hai 斤 + 貝', note: 'Chất lượng, câu hỏi.', usageTag: 'Bộ chính là 貝', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 斤 (rìu) với 斥 (có thêm chấm) và 片 (mảnh gỗ)',
        items: [
          { kanji: '片', formula: 'Nét trái sổ thẳng xuống, góc phải vuông', note: 'Thuộc bộ 片 (Phiến) — mảnh, một bên.', trueRadical: '片', trueRadicalName: 'Phiến (片)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '方',
    theme: 'other',
    hanViet: 'PHƯƠNG',
    coreMeaning: 'Phương hướng, phương pháp, lá cờ phấp phới',
    cognitiveTip:
      'Gặp 方 nghĩ đến hướng đi, du lịch hoặc ngọn cờ tung bay: 旅 (du lịch), 族 (dân tộc/gia đình), 施 (thi hành), 旋 (xoay).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Phương hướng, hành trình và nhóm người',
        items: [
          { kanji: '方', formula: 'Chữ gốc', note: 'Phương hướng, cách thức, ngài.', jlptFallback: 'N4' },
          { kanji: '旅', formula: '方 (cờ hiệu) + nhiều người đi', note: 'Du lịch.', jlptFallback: 'N4' },
          { kanji: '族', formula: '方 (cờ) + 矢 (mũi tên)', note: 'Gia đình, dân tộc.', jlptFallback: 'N4' },
          { kanji: '旗', formula: '方 + 矢 + 其', note: 'Lá cờ.', jlptFallback: 'N2' },
          { kanji: '施', formula: '方 + 也 (kéo rộng)', note: 'Thi hành, bố thí.', jlptFallback: 'N2' },
          { kanji: '旋', formula: '方 + 疋 (xoay vòng)', note: 'Xoay tròn, giai điệu.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ホウ trong 防, 訪, 放, 芳',
        items: [
          { kanji: '防', formula: '阝 + 方 (âm ボウ)', note: 'Phòng ngừa.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N2' },
          { kanji: '訪', formula: '言 + 方 (âm ホウ)', note: 'Thăm hỏi.', usageTag: 'Bộ chính là 言', jlptFallback: 'N3' },
          { kanji: '放', formula: '方 + 攵 (âm ホウ)', note: 'Thả ra.', usageTag: 'Bộ chính là 攴', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 遊, 房, 激',
        items: [
          { kanji: '遊', formula: '辶 + 斿 (cờ hiệu + 子)', note: 'Vui chơi.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N3' },
          { kanji: '房', formula: '戸 + 方', note: 'Căn phòng.', usageTag: 'Bộ chính là 戸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 方 (có chấm trên đỉnh) với 万 (phẳng đầu)',
        items: [
          { kanji: '万', formula: 'Đỉnh phẳng, không có chấm', note: 'Thuộc bộ 一 (Nhất) — mười nghìn.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '无',
    displayVariant: '旡',
    theme: 'other',
    hanViet: 'VÔ',
    coreMeaning: 'Không có, nghẹn hơi, quay đầu đi',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ có chứa biến thể 旡: 既 (đã rồi — ăn xong quay mặt đi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ăn xong quay đi → đã hoàn tất',
        items: [
          { kanji: '既', formula: '艮 (bát cơm) + 旡 (quay đầu)', note: 'Đã rồi, sẵn có.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hầu như không phát sinh chữ mới trong Jōyō',
        items: [
          { kanji: '概', formula: '木 + 既 (âm ガイ)', note: 'Khái quát.', usageTag: 'Bộ chính là 木', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở nửa phải 慨, 厩',
        items: [
          { kanji: '慨', formula: '忄 + 既', note: 'Cảm khái, thở dài.', usageTag: 'Bộ chính là 心', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 无 (không có) với 元 (có nhị trên đầu) hay 無 (bộ 火)',
        items: [
          { kanji: '元', formula: 'Trên đỉnh là 二', note: 'Thuộc bộ 儿 (Nhi) — gốc, nguyên.', trueRadical: '儿', trueRadicalName: 'Nhi (儿)', jlptFallback: 'N4' },
          { kanji: '無', formula: 'Có 4 chấm hỏa 灬 dưới đáy', note: 'Thuộc bộ 火 (Hỏa) — không có.', trueRadical: '火', trueRadicalName: 'Hỏa (灬)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '曰',
    theme: 'life',
    hanViet: 'VIẾT',
    coreMeaning: 'Miệng nói ra (hình rộng lùn hơn 日 mặt trời)',
    cognitiveTip:
      'Mẹo kinh điển: 日 (Nhật) CAO HẸP, 曰 (Viết) RỘNG BẸT (như cái miệng nói). Nhiều chữ chứa 曰 hay được xếp chung với 日: 書, 更, 曲, 最, 替.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Ghi chép, thay đổi và uốn cong',
        items: [
          { kanji: '書', formula: '聿 (tay cầm bút) + 曰 (lời nói)', note: 'Viết, sách.', jlptFallback: 'N5' },
          { kanji: '更', formula: 'Sửa đổi lời nói/việc', note: 'Thay đổi, thêm nữa.', jlptFallback: 'N2' },
          { kanji: '曲', formula: 'Cái khay/dáng uốn cong', note: 'Bản nhạc, cong.', jlptFallback: 'N3' },
          { kanji: '最', formula: 'Đội mũ + 取 (đoạt lấy hàng đầu)', note: 'Nhất, tối đa.', jlptFallback: 'N3' },
          { kanji: '替', formula: 'Hai người + 曰 (thay thế)', note: 'Thay thế, đổi.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Nhóm chữ lịch sử còn dùng',
        items: [
          { kanji: '曹', formula: 'Hai bên + 曰 (hội họp)', note: 'Nhóm, đồng liêu.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Khung bẹt trong 会, 曽, 増',
        items: [
          { kanji: '増', formula: '土 + 曽 (chứa 曰)', note: 'Tăng thêm.', usageTag: 'Bộ chính là 土', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi dáng khung: 曰 bẹt rộng, 日 cao hẹp, 目 có 2 vạch ngang trong',
        items: [
          { kanji: '日', formula: 'Dáng chữ nhật đứng, cao', note: 'Thuộc bộ 日 (Nhật) — mặt trời, ngày.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N5' },
          { kanji: '目', formula: 'Có 2 vạch ngang bên trong', note: 'Thuộc bộ 目 (Mục) — con mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '欠',
    theme: 'people',
    hanViet: 'KHIẾM',
    coreMeaning: 'Người há miệng thở/ngáp → thiếu thốn, ca hát, thổi, ham muốn',
    cognitiveTip:
      'Đứng bên phải chữ (歌, 飲, 次, 欲, 吹, 欧, 歓). Cứ thấy 欠 nghĩ tới hơi thở, miệng mở hoặc thiếu vắng.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Thiếu hụt, ham muốn và cảm xúc',
        items: [
          { kanji: '欠', formula: 'Chữ gốc', note: 'Thiếu, ngáp, vắng mặt.', jlptFallback: 'N3' },
          { kanji: '次', formula: '冫 (hơi) + 欠 (thở ra)', note: 'Tiếp theo.', jlptFallback: 'N3' },
          { kanji: '欲', formula: '谷 + 欠 (thèm khát)', note: 'Ham muốn, khao khát.', jlptFallback: 'N2' },
          { kanji: '歓', formula: '雚 + 欠 (reo vui)', note: 'Hoan nghênh, vui mừng.', jlptFallback: 'N2' },
          { kanji: '欺', formula: '其 + 欠', note: 'Lừa dối.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Âm thanh thoát ra từ miệng',
        items: [
          { kanji: '歌', formula: '哥 + 欠 (mở miệng hát)', note: 'Bài hát, ca hát.', jlptFallback: 'N4' },
          { kanji: '欧', formula: '区 + 欠 (âm オウ)', note: 'Châu Âu.', jlptFallback: 'N2' },
          { kanji: '款', formula: '示/士 + 欠', note: 'Điều khoản, thiện ý.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng bên phải các chữ thuộc bộ khác (飲, 吹, 軟)',
        items: [
          { kanji: '飲', formula: '飠 + 欠 (há miệng uống)', note: 'Uống.', usageTag: 'Bộ chính là 食', jlptFallback: 'N5' },
          { kanji: '吹', formula: '口 + 欠 (thổi hơi)', note: 'Thổi.', usageTag: 'Bộ chính là 口', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 欠 (đứng bên phải, đầu mở) với 攵 (tay cầm gậy)',
        items: [
          { kanji: '放', formula: 'Bên phải là 攵 (có nét ngang xuyên)', note: 'Thuộc bộ 攴 (Phốc) — thả ra.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N3' },
          { kanji: '政', formula: 'Bên phải là 攵', note: 'Thuộc bộ 攴 (Phốc) — chính trị.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '止',
    theme: 'people',
    hanViet: 'CHỈ',
    coreMeaning: 'Bàn chân đứng yên → dừng lại, bước chân, ngay thẳng',
    cognitiveTip:
      'Gặp 止 nghĩ tới bàn chân hoặc dừng lại: 止 (dừng), 正 (chính xác), 歩 (bước), 武 (vũ lực), 歴 (trải qua), 歳 (tuổi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dừng lại, bước đi và chuẩn mực',
        items: [
          { kanji: '止', formula: 'Chữ gốc', note: 'Dừng lại.', jlptFallback: 'N4' },
          { kanji: '正', formula: '一 (đích) + 止 (bước thẳng tới)', note: 'Đúng, chính xác.', jlptFallback: 'N4' },
          { kanji: '歩', formula: '止 (chân trước) + 少 (chân sau)', note: 'Đi bộ.', jlptFallback: 'N4' },
          { kanji: '武', formula: '戈 (giáo) + 止 (bước tiến)', note: 'Võ thuật, quân sự.', jlptFallback: 'N2' },
          { kanji: '歯', formula: 'Miệng há + hàng răng 止', note: 'Cái răng.', usageTag: 'Bộ riêng là 歯', jlptFallback: 'N2' },
          { kanji: '歳', formula: '止 + 戈 (cắt dấu năm tháng)', note: 'Tuổi.', jlptFallback: 'N3' },
          { kanji: '此', formula: '止 + 匕', note: 'Này, đây.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Liên quan đến hướng về',
        items: [
          { kanji: '歴', formula: '厂 + 秝 + 止', note: 'Lịch sử.', jlptFallback: 'N3' },
          { kanji: '企', formula: '人 + 止 (nhón chân nhìn xa)', note: 'Lên kế hoạch, xí nghiệp.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Biến thể ở đáy chữ là/đang nghi ngờ',
        items: [
          { kanji: '肯', formula: '止 + 月 (gật đầu đồng ý)', note: 'Khẳng định.', usageTag: 'Bộ chính là 肉', jlptFallback: 'N1' },
          { kanji: '疑', formula: 'Góc phải dưới biến thể từ 止', note: 'Nghi ngờ.', usageTag: 'Bộ chính là 疋', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 止 (3 nét trên ngang dưới) với 上 (chỉ 1 nét ngang phải)',
        items: [
          { kanji: '上', formula: 'Chỉ 2 nét phía trên 一', note: 'Thuộc bộ 一 (Nhất) — phía trên.', trueRadical: '一', trueRadicalName: 'Nhất (一)', jlptFallback: 'N5' },
          { kanji: '山', formula: 'Hai cạnh ngoài khép lên thành núi', note: 'Thuộc bộ 山 (Sơn) — ngọn núi.', trueRadical: '山', trueRadicalName: 'Sơn (山)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '歹',
    displayVariant: '歺',
    theme: 'people',
    hanViet: 'ĐÃI',
    coreMeaning: 'Xương tàn mục nát → cái chết, tàn dư, tai họa',
    cognitiveTip:
      'Viết giống chữ 夕 nhưng có THÊM nét ngang trên đỉnh! Cứ thấy 歹 đứng bên trái là 95% liên quan cái chết, tàn lụi: 死, 残, 殖, 殊.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cái chết và sự tàn phai',
        items: [
          { kanji: '死', formula: '歹 (xương) + 匕 (người)', note: 'Chết.', jlptFallback: 'N4' },
          { kanji: '残', formula: '歹 + 戋 (chặt còn sót)', note: 'Còn sót lại, tàn ác.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tử nạn, sinh sôi hoặc đặc biệt',
        items: [
          { kanji: '殊', formula: '歹 + 朱', note: 'Đặc biệt, khác thường.', jlptFallback: 'N1' },
          { kanji: '殉', formula: '歹 + 旬', note: 'Tuẫn tiết, hy sinh.', jlptFallback: 'N1' },
          { kanji: '殖', formula: '歹 + 直', note: 'Sinh sôi, thực dân.', jlptFallback: 'N1' },
          { kanji: '殆', formula: '歹 + 台', note: 'Hầu như, suýt.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 列 (xếp hàng cắt ra)',
        items: [
          { kanji: '列', formula: '歹 + 刂', note: 'Hàng, dãy.', usageTag: 'Bộ chính là 刀', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh: có nét ngang trên = 歹 (Chết), không có = 夕 (Buổi chiều)!',
        items: [
          { kanji: '夕', formula: 'Không có nét ngang trên', note: 'Thuộc bộ 夕 (Tịch) — chiều tối.', trueRadical: '夕', trueRadicalName: 'Tịch (夕)', jlptFallback: 'N4' },
          { kanji: '外', formula: 'Bên trái là 夕 (không có nét ngang đỉnh)', note: 'Thuộc bộ 夕 (Tịch) — bên ngoài.', trueRadical: '夕', trueRadicalName: 'Tịch (夕)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '殳',
    theme: 'life',
    hanViet: 'THÙ',
    coreMeaning: 'Tay cầm gậy tre đập đánh, hành động dứt khoát',
    cognitiveTip:
      'Gồm 几 (đỉnh gậy) + 又 (bàn tay phải). Luôn đứng bên phải: 殺 (giết), 段 (bậc), 殿 (cung điện), 投 (ném), 設 (thiết lập).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đập đánh, chia đoạn và trừng phạt',
        items: [
          { kanji: '殺', formula: '木 + 乂 + 殳 (vung gậy chém)', note: 'Giết.', jlptFallback: 'N2' },
          { kanji: '段', formula: 'Đá/vách + 殳 (đục thành bậc)', note: 'Bậc thang, giai đoạn.', jlptFallback: 'N2' },
          { kanji: '殴', formula: '区 + 殳 (đánh)', note: 'Đánh đập.', jlptFallback: 'N1' },
          { kanji: '殻', formula: '士/几 + 殳 (gõ vỡ vỏ)', note: 'Cái vỏ.', jlptFallback: 'N1' },
          { kanji: '殿', formula: 'Mông/nhà + 殳', note: 'Cung điện, ngài.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Phục vụ, ném và lập ra',
        items: [
          { kanji: '投', formula: '扌 + 殳 (vung tay ném)', note: 'Ném, đầu tư.', usageTag: 'Bộ chính là 手', jlptFallback: 'N3' },
          { kanji: '設', formula: '言 + 殳', note: 'Thiết lập.', usageTag: 'Bộ chính là 言', jlptFallback: 'N2' },
          { kanji: '役', formula: '彳 + 殳', note: 'Vai trò.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Biến thể gọn ở 没 (chìm)',
        items: [
          { kanji: '没', formula: '氵 + 殳 (lặn mất)', note: 'Chìm, tử vong.', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm phần trên của 殳 (几) với 攵 hoặc 欠',
        items: [
          { kanji: '改', formula: 'Bên phải là 攵', note: 'Thuộc bộ 攴 (Phốc) — sửa đổi.', trueRadical: '攴', trueRadicalName: 'Phốc (攵)', jlptFallback: 'N2' },
          { kanji: '般', formula: '舟 + 殳', note: 'Thuộc bộ 舟 (Chu) — chung, vận chuyển.', trueRadical: '舟', trueRadicalName: 'Chu (舟)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '毋',
    displayVariant: '母',
    theme: 'people',
    hanViet: 'VÔ / MẪU',
    coreMeaning: 'Người mẹ cho con bú (母), hoặc cấm đoán (毋)',
    cognitiveTip:
      'Chỉ cần nhớ bộ 3 quen thuộc: 母 (mẹ), 毎 (mỗi), 毒 (độc hại).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Người mẹ, lặp lại mỗi ngày',
        items: [
          { kanji: '母', formula: '女 + 2 chấm (cho con bú)', note: 'Người mẹ.', jlptFallback: 'N5' },
          { kanji: '毎', formula: '母 (người mẹ) + tóc/khăn', note: 'Mỗi, hàng (毎日).', jlptFallback: 'N5' },
          { kanji: '毒', formula: 'Cỏ mọc tràn + 毋', note: 'Chất độc, hại.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm バイ / マイ trong 海, 梅, 敏',
        items: [
          { kanji: '海', formula: '氵 + 毎 (âm カイ)', note: 'Biển.', usageTag: 'Bộ chính là 水', jlptFallback: 'N4' },
          { kanji: '梅', formula: '木 + 毎 (âm バイ)', note: 'Hoa mơ/mận.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 敏 (nhanh nhạy), 繁 (phồn thịnh)',
        items: [
          { kanji: '繁', formula: '毎 + 攵 + 糸', note: 'Phồn thịnh, nhiều.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 母 (2 chấm trong) với 女 (phụ nữ)',
        items: [
          { kanji: '女', formula: 'Không có khung bao và 2 chấm', note: 'Thuộc bộ 女 (Nữ) — phụ nữ.', trueRadical: '女', trueRadicalName: 'Nữ (女)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '比',
    theme: 'other',
    hanViet: 'TỶ',
    coreMeaning: 'Hai người đứng cạnh nhau → so sánh, kề cận, đều đặn',
    cognitiveTip:
      'Gồm hai hình người 匕 đặt song song. Gặp 比 nghĩ ngay tới so sánh (比), toàn bộ (皆) hoặc song hành.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'So sánh và đồng đều',
        items: [
          { kanji: '比', formula: '匕 + 匕 (hai người đứng cạnh)', note: 'So sánh, tỉ lệ.', jlptFallback: 'N2' },
          { kanji: '皆', formula: '比 + 白 (mọi người đều nói)', note: 'Tất cả, mọi người.', usageTag: 'Bộ chính là 白', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ヒ trong 批, 庇, 陛',
        items: [
          { kanji: '批', formula: '扌 + 比 (âm ヒ)', note: 'Phê bình.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
          { kanji: '混', formula: '氵 + 昆 (chứa 比)', note: 'Pha trộn.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đỉnh của 昆, 頃, 階',
        items: [
          { kanji: '昆', formula: '日 + 比', note: 'Côn trùng (昆虫).', usageTag: 'Bộ chính là 日', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 比 (cùng quay phải) với 北 (quay lưng nhau!)',
        items: [
          { kanji: '北', formula: 'Hai người quay lưng vào nhau', note: 'Thuộc bộ 匕 (Chủy) — hướng Bắc.', trueRadical: '匕', trueRadicalName: 'Chủy (匕)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '毛',
    theme: 'nature',
    hanViet: 'MAO',
    coreMeaning: 'Lông thú, tóc mai, sợi mềm nhỏ',
    cognitiveTip:
      'Gặp 毛 liên tưởng tới lông vũ, len sợi hoặc nét mảnh (毛, 毫, 尾, 耗).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lông tơ, tinh vi',
        items: [
          { kanji: '毛', formula: 'Chữ gốc', note: 'Lông, tóc, len.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Từ ghép mở rộng về lông và tiêu hao',
        items: [
          { kanji: '尾', formula: '尸 + 毛 (lông cuối thân)', note: 'Cái đuôi.', usageTag: 'Bộ chính là 尸', jlptFallback: 'N2' },
          { kanji: '耗', formula: '耒 + 毛 (âm モウ/コウ)', note: 'Tiêu hao.', usageTag: 'Bộ chính là 耒', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 筆 (bút lông)',
        items: [
          { kanji: '筆', formula: '竹 + 聿 (bút lông tre)', note: 'Cây bút.', usageTag: 'Bộ chính là 竹', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 毛 (đáy cong móc phải) với 手 (đáy móc trái)',
        items: [
          { kanji: '手', formula: 'Nét móc cong quay sang TRÁI', note: 'Thuộc bộ 手 (Thủ) — bàn tay.', trueRadical: '手', trueRadicalName: 'Thủ (手)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '氏',
    theme: 'people',
    hanViet: 'THỊ',
    coreMeaning: 'Dòng họ, thị tộc, nhân dân',
    cognitiveTip:
      'Chỉ cần nhớ cặp siêu phổ biến: 氏 (họ, ông/bà) và 民 (nhân dân, công dân).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Họ tộc và người dân',
        items: [
          { kanji: '氏', formula: 'Chữ gốc', note: 'Họ, ông/bà (tên gọi lịch sự).', jlptFallback: 'N2' },
          { kanji: '民', formula: 'Dáng dân chúng gắn gốc rễ', note: 'Người dân, quốc dân.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm シ / テイ trong 紙, 抵, 低, 底',
        items: [
          { kanji: '紙', formula: '糸 + 氏 (âm シ)', note: 'Tờ giấy.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N4' },
          { kanji: '低', formula: '亻 + 氐 (âm テイ)', note: 'Thấp.', usageTag: 'Bộ chính là 人', jlptFallback: 'N4' },
          { kanji: '底', formula: '广 + 氐 (âm テイ)', note: 'Đáy.', usageTag: 'Bộ chính là 广', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 婚, 眠',
        items: [
          { kanji: '眠', formula: '目 + 民', note: 'Ngủ.', usageTag: 'Bộ chính là 目', jlptFallback: 'N3' },
          { kanji: '婚', formula: '女 + 昏 (có 氏)', note: 'Kết hôn.', usageTag: 'Bộ chính là 女', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 民 ở nét trên cùng kín hộp hay mở',
        items: [
          { kanji: '邸', formula: '氐 + 阝 (có chấm dưới 氏)', note: 'Thuộc bộ 邑 (Ấp) — dinh thự.', trueRadical: '邑', trueRadicalName: 'Ấp (阝)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '气',
    theme: 'nature',
    hanViet: 'KHÍ',
    coreMeaning: 'Hơi nước bốc lên, không khí, tinh thần, năng lượng',
    cognitiveTip:
      'Ba tầng nét bay lên như hơi mây! Quá nổi tiếng qua chữ 気 (khí, tinh thần, thời tiết) và 汽 (hơi nước).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Hơi nước, khí quyển và tinh thần',
        items: [
          { kanji: '気', formula: '气 (hơi) + 〆/米 (năng lượng)', note: 'Không khí, tâm trạng.', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mở rộng về hơi nước',
        items: [
          { kanji: '汽', formula: '氵 + 气 (âm キ)', note: 'Hơi nước (汽車).', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 乞 (cầu xin — dáng rút gọn)',
        items: [
          { kanji: '乞', formula: 'Dáng gần 气', note: 'Cầu xin.', usageTag: 'Bộ chính là 乙', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 气 (3 nét trên + móc cong phải) với 乞',
        items: [
          { kanji: '風', formula: 'Bao khung 几 + 虫', note: 'Thuộc bộ 風 (Phong) — gió.', trueRadical: '風', trueRadicalName: 'Phong (風)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '爪',
    displayVariant: '爫',
    theme: 'people',
    hanViet: 'TRẢO',
    coreMeaning: 'Móng vuốt / bàn tay chụp từ trên xuống',
    cognitiveTip:
      'Khi leo lên đỉnh chữ biến thành 爫 (như 受, 愛, 争, 採, 為) — hình bàn tay đang đưa xuống cầm nắm, trao hoặc che chở!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Bàn tay chụp, trao nhận và tranh giành',
        items: [
          { kanji: '爪', formula: 'Chữ gốc', note: 'Móng tay, móng vuốt.', jlptFallback: 'N1' },
          { kanji: '争', formula: '爫 (tay trên) + tay dưới giành đồ', note: 'Tranh giành, chiến tranh.', jlptFallback: 'N3' },
          { kanji: '為', formula: 'Tay dắt voi làm việc', note: 'Làm, vì.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Trao tay, hái lượm và yêu thương',
        items: [
          { kanji: '受', formula: '爫 + 冖 + 又 (trao và nhận)', note: 'Nhận được.', usageTag: 'Bộ chính là 又', jlptFallback: 'N3' },
          { kanji: '愛', formula: '爫 + 冖 + 心 + 夊', note: 'Yêu thương.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
          { kanji: '採', formula: '扌 + 采 (tay hái trái)', note: 'Hái, tuyển chọn.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 爵, 渓, 穏',
        items: [
          { kanji: '妥', formula: '爫 + 女 (đặt tay êm xuống)', note: 'Thỏa đáng.', usageTag: 'Bộ chính là 女', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 爪 (tay cào) với 瓜 (quả dưa có chấm ở giữa)',
        items: [
          { kanji: '瓜', formula: 'Ở giữa có 厶/丶 quả dưa', note: 'Thuộc bộ 瓜 (Qua) — quả dưa.', trueRadical: '瓜', trueRadicalName: 'Qua (瓜)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '父',
    theme: 'people',
    hanViet: 'PHỤ',
    coreMeaning: 'Người cha, bàn tay cầm roi/đuốc dạy bảo',
    cognitiveTip:
      'Chỉ có hai chữ cốt lõi rất dễ nhớ: 父 (bố, cha) và 釜 (cái nồi — cổ dùng 父 gợi âm フ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Người cha và gia đình',
        items: [
          { kanji: '父', formula: 'Chữ gốc', note: 'Cha, bố.', jlptFallback: 'N5' },
          { kanji: '交', formula: 'Khác nguồn gốc (đầu người bắt chéo)', note: 'Giao lưu.', usageTag: 'Bộ chính là 亠', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dùng 父 gợi âm フ',
        items: [
          { kanji: '釜', formula: '父 (âm フ) + 金 (nồi sắt)', note: 'Cái nồi gang.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở nửa trên 爺 (ông)',
        items: [
          { kanji: '較', formula: '車 + 交 (không chứa 父)', note: 'So sánh.', usageTag: 'Bộ chính là 車', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh: 父 mở ra trên đỉnh, 文 có chấm + nét ngang!',
        items: [
          { kanji: '文', formula: 'Có nét chấm và ngang trên đỉnh', note: 'Thuộc bộ 文 (Văn) — văn chương.', trueRadical: '文', trueRadicalName: 'Văn (文)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '爻',
    theme: 'other',
    hanViet: 'HÀO',
    coreMeaning: 'Hai dấu X chồng lên nhau — vạch quẻ đan xen, sáng rõ',
    cognitiveTip:
      'Trong Jōyō hiện đại chỉ xuất hiện làm cấu phần gợi sự đan xen trong 爽 (sảng khoái) và 駁/学 (bản cổ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đan xen thông thoáng',
        items: [
          { kanji: '爽', formula: '大 + hai 爻 (lưới mắt thoáng)', note: 'Sảng khoái, mát lành.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gần như không phát sinh chữ thông dụng mới',
        items: [
          { kanji: '駁', formula: '馬 + 爻', note: 'Bác bỏ (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Là bản gốc của phần trên 学/覚/教',
        items: [
          { kanji: '学', formula: 'Phần trên rút gọn từ 爻 + tay', note: 'Học tập.', usageTag: 'Bộ chính là 子', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 父 (chỉ 1 cặp chéo)',
        items: [
          { kanji: '父', formula: 'Chỉ 1 cặp nét chéo bên dưới', note: 'Thuộc bộ 父 (Phụ) — người cha.', trueRadical: '父', trueRadicalName: 'Phụ (父)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '爿',
    displayVariant: '丬',
    theme: 'life',
    hanViet: 'TƯỜNG',
    coreMeaning: 'Tấm ván xẻ đôi bên trái → cái giường, mạnh mẽ',
    cognitiveTip:
      'Trong Jōyō Nhật rút gọn thành 丬 (3 nét bên trái) trong: 壮 (tráng kiện), 状 (tình trạng), 将 (tướng quân/sắp), 装 (trang phục).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khung ván, sự vững vàng',
        items: [
          { kanji: '壮', formula: '丬 + 士 (đàn ông khỏe mạnh)', note: 'Tráng kiện, hùng vĩ.', usageTag: 'Bộ chính là 士', jlptFallback: 'N1' },
          { kanji: '将', formula: '丬 + 寸 + 肉 biến thể', note: 'Tướng lĩnh, tương lai.', usageTag: 'Bộ chính là 寸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tình trạng, bức thư và trang phục',
        items: [
          { kanji: '状', formula: '丬 + 犬 (hình dáng/bức thư)', note: 'Tình trạng, thư.', usageTag: 'Bộ chính là 犬', jlptFallback: 'N2' },
          { kanji: '装', formula: '壮 + 衣', note: 'Trang phục, lắp đặt.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 奨, 寝 (biến thể)',
        items: [
          { kanji: '寝', formula: '宀 + 丬 (giường) + 帚', note: 'Ngủ, nằm.', usageTag: 'Bộ chính là 宀', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 丬 (bên trái = 3 nét) với 氵 (3 chấm thủy)',
        items: [
          { kanji: '泳', formula: '3 chấm rời cong (氵)', note: 'Thuộc bộ 水 (Thủy) — bơi.', trueRadical: '水', trueRadicalName: 'Thủy (氵)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '片',
    theme: 'nature',
    hanViet: 'PHIẾN',
    coreMeaning: 'Mảnh ván gỗ xẻ bên phải → phiến, tấm, một phía',
    cognitiveTip:
      'Một nửa của chữ 木 (cây gỗ)! Thấy 片 nghĩ ngay tới tấm mỏng, bảng hiệu hoặc một phía: 片 (một bên), 版 (bản in), 牌 (tấm bài).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Mảnh gỗ, tấm thẻ và một phía',
        items: [
          { kanji: '片', formula: 'Nửa phải của 木', note: 'Một phía, mảnh.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'In ấn, biển hiệu và bảng',
        items: [
          { kanji: '版', formula: '片 + 反 (âm ハン)', note: 'Phiên bản, bản in.', jlptFallback: 'N2' },
          { kanji: '牌', formula: '片 + 卑 (âm ハイ)', note: 'Tấm biển, quân bài.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ đơn gặp trong 片仮名 (Katakana)',
        items: [
          { kanji: '板', formula: '木 + 反 (tấm ván gỗ)', note: 'Tấm bảng, ván.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 片 (góc phải thẳng vuông) với 斤 (rìu)',
        items: [
          { kanji: '斤', formula: 'Đỉnh có nét phẩy ngang chéo', note: 'Thuộc bộ 斤 (Cân) — cái rìu.', trueRadical: '斤', trueRadicalName: 'Cân (斤)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '牙',
    theme: 'nature',
    hanViet: 'NHA',
    coreMeaning: 'Răng nanh nhọn của thú → nanh vuốt, tinh tế',
    cognitiveTip:
      'Trong Jōyō Kanji hiện đại hầu như chỉ gặp làm cấu phần gợi âm ガ / ゲ trong 芽 (mầm), 雅 (nhã nhặn), 邪 (tà ác).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Răng nanh, chồi non nhọn',
        items: [
          { kanji: '牙', formula: 'Chữ gốc', note: 'Răng nanh.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Tạo âm ガ trong 芽, 雅, 邪',
        items: [
          { kanji: '芽', formula: '艹 + 牙 (âm ガ)', note: 'Chồi non, mầm cây.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N2' },
          { kanji: '邪', formula: '牙 + 阝 (âm ジャ)', note: 'Tà ác, cản trở.', usageTag: 'Bộ chính là 邑', jlptFallback: 'N2' },
          { kanji: '雅', formula: '牙 + 隹 (âm ガ)', note: 'Thanh nhã, tinh tế.', usageTag: 'Bộ chính là 隹', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong chữ ghép cổ',
        items: [
          { kanji: '穿', formula: '穴 + 牙 (khoan bằng răng nanh)', note: 'Đào, xỏ (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 牙 (có nét phẩy cong) với 互 (hai móc vuông)',
        items: [
          { kanji: '互', formula: 'Cân đối hai vạch ngang kẹp giữa', note: 'Thuộc bộ 二 (Nhị) — lẫn nhau.', trueRadical: '二', trueRadicalName: 'Nhị (二)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '牛',
    displayVariant: '牜',
    theme: 'nature',
    hanViet: 'NGƯU',
    coreMeaning: 'Con trâu, con bò → vật nuôi, nông nghiệp, sự đặc biệt',
    cognitiveTip:
      'Đứng bên trái hơi nghiêng lên thành 牜. Cực dễ đoán: 物 (vật — xưa là con bò dùng tế), 特 (đặc biệt), 牧 (chăn nuôi), 犠 (hy sinh).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Gia súc, chăn nuôi và tế lễ',
        items: [
          { kanji: '牛', formula: 'Chữ gốc', note: 'Con bò, trâu.', jlptFallback: 'N4' },
          { kanji: '牧', formula: '牜 + 攵 (chăn dắt bò)', note: 'Chăn nuôi, đồng cỏ.', jlptFallback: 'N2' },
          { kanji: '物', formula: '牜 + 勿 (vạn vật xưa là gia súc)', note: 'Đồ vật, sự vật.', jlptFallback: 'N4' },
          { kanji: '犠', formula: '牜 + 義 (bò dâng tế)', note: 'Hy sinh.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Nét đặc sắc, sinh sản và con bê',
        items: [
          { kanji: '特', formula: '牜 + 寺 (âm トク)', note: 'Đặc biệt.', jlptFallback: 'N4' },
          { kanji: '牲', formula: '牜 + 生 (âm セイ)', note: 'Vật hiến tế.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 解 (mổ bò lấy sừng) và 件',
        items: [
          { kanji: '件', formula: '亻 + 牛', note: 'Sự việc, vụ việc.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
          { kanji: '解', formula: '角 + 刀 + 牛', note: 'Giải thích, tháo gỡ.', usageTag: 'Bộ chính là 角', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Nét sổ nhô LÊN ĐỈNH là 牛 (con bò); cụt ngang đỉnh là 午 (buổi trưa)!',
        items: [
          { kanji: '午', formula: 'Nét sổ KHÔNG xuyên lên trên đỉnh', note: 'Thuộc bộ 十 (Thập) — buổi trưa.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
          { kanji: '半', formula: 'Có 2 chấm đỉnh 丷', note: 'Thuộc bộ 十 (Thập) — một nửa.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '犬',
    displayVariant: '犭',
    theme: 'nature',
    hanViet: 'KHUYỂN',
    coreMeaning: 'Con chó, thú bốn chân → dã thú, săn bắn, tính cách mạnh',
    cognitiveTip:
      'Đứng bên trái biến thành 犭 (khuyển phản) — gom toàn bộ thú nuôi và dã thú: 猫 (mèo), 猿 (khỉ), 狼 (sói), 狩 (săn bắn), 犯 (phạm tội), 独 (độc lập).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chó săn, cô độc và dã tính',
        items: [
          { kanji: '犬', formula: '大 + chấm tai/đuôi', note: 'Con chó.', jlptFallback: 'N4' },
          { kanji: '犯', formula: '犭 + 㔾 (lấn tới)', note: 'Phạm tội.', jlptFallback: 'N3' },
          { kanji: '狂', formula: '犭 + 王 (nổi điên)', note: 'Điên cuồng.', jlptFallback: 'N1' },
          { kanji: '状', formula: '丬 + 犬', note: 'Tình trạng, bức thư.', jlptFallback: 'N2' },
          { kanji: '献', formula: '南 + 犬 (dâng lễ)', note: 'Hiến dâng.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Động vật có vú và săn bắt',
        items: [
          { kanji: '猫', formula: '犭 + 苗 (âm ビョウ)', note: 'Con mèo.', jlptFallback: 'N3' },
          { kanji: '狩', formula: '犭 + 守 (âm シュ)', note: 'Săn bắn.', jlptFallback: 'N1' },
          { kanji: '独', formula: '犭 + 蜀 (âm ドク)', note: 'Độc lập, một mình.', jlptFallback: 'N2' },
          { kanji: '狭', formula: '犭 + 夾 (âm キョウ)', note: 'Chật hẹp.', jlptFallback: 'N2' },
          { kanji: '猛', formula: '犭 + 孟 (âm モウ)', note: 'Hung dữ, mãnh liệt.', jlptFallback: 'N1' },
          { kanji: '獲', formula: '犭 + 蒦 (âm カク)', note: 'Bắt giữ, đạt được.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 然 (đốt thịt chó cổ), 黙 (chó im lặng)',
        items: [
          { kanji: '黙', formula: '黒 + 犬', note: 'Im lặng.', usageTag: 'Bộ chính là 黒', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Chấm trên vai phải = 犬 (Chó); chấm dưới chân = 太 (Béo)!',
        items: [
          { kanji: '太', formula: 'Chấm nằm ở phía dưới', note: 'Thuộc bộ 大 (Đại) — béo, dày.', trueRadical: '大', trueRadicalName: 'Đại (大)', jlptFallback: 'N4' },
          { kanji: '大', formula: 'Không có nét chấm nào', note: 'Thuộc bộ 大 (Đại) — to lớn.', trueRadical: '大', trueRadicalName: 'Đại (大)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '玄',
    theme: 'other',
    hanViet: 'HUYỀN',
    coreMeaning: 'Màu đen sâu thẳm, huyền bí, tơ đen',
    cognitiveTip:
      'Gặp 玄 trong 玄関 (lối vào nhà Nhật — genkan), 弦 (dây đàn), 率 (tỷ lệ/dẫn đầu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sâu xa, dẫn đầu và tỷ lệ',
        items: [
          { kanji: '玄', formula: 'Chữ gốc', note: 'Sâu thẳm, huyền bí (玄関).', jlptFallback: 'N2' },
          { kanji: '率', formula: 'Dây tơ kéo lưới', note: 'Tỷ lệ, dẫn đầu.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ゲン trong 弦, 舷',
        items: [
          { kanji: '弦', formula: '弓 + 玄 (âm ゲン)', note: 'Dây cung, dây đàn.', usageTag: 'Bộ chính là 弓', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 畜 (chăn nuôi)',
        items: [
          { kanji: '畜', formula: '玄 + 田', note: 'Gia súc, chăn nuôi.', usageTag: 'Bộ chính là 田', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi đỉnh: 玄 có nắp 亠 ở trên 幺',
        items: [
          { kanji: '系', formula: 'Nét đỉnh là phẩy nghiêng (丿)', note: 'Thuộc bộ 糸 (Mịch) — hệ thống.', trueRadical: '糸', trueRadicalName: 'Mịch (糸)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '玉',
    displayVariant: '王',
    theme: 'nature',
    hanViet: 'NGỌC',
    coreMeaning: 'Đá quý, châu ngọc, bậc vua chúa tôn quý',
    cognitiveTip:
      'Đứng độc lập có chấm là 玉 (ngọc); đứng bên trái làm bộ thủ BỎ chấm thành 王 (vương)! Quen thuộc: 王, 玉, 宝, 珠, 現, 理, 環, 球.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vua chúa, báu vật và sự toàn vẹn',
        items: [
          { kanji: '王', formula: '3 tầng trời-người-đất', note: 'Nhà vua.', jlptFallback: 'N3' },
          { kanji: '玉', formula: '王 + chấm (viên ngọc)', note: 'Viên ngọc, quả bóng.', jlptFallback: 'N3' },
          { kanji: '宝', formula: '宀 (nhà) + 玉 (ngọc)', note: 'Kho báu.', jlptFallback: 'N2' },
          { kanji: '全', formula: '入 + 王 (ngọc nguyên vẹn)', note: 'Toàn bộ.', usageTag: 'Bộ chính là 入', jlptFallback: 'N3' },
          { kanji: '国', formula: '囗 + 玉 (ngọc trong biên giới)', note: 'Đất nước.', usageTag: 'Bộ chính là 囗', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Quý giá, trơn bóng, hiện ra và vòng tròn',
        items: [
          { kanji: '球', formula: '王 + 求 (âm キュウ)', note: 'Quả cầu, bóng.', jlptFallback: 'N2' },
          { kanji: '理', formula: '王 + 里 (vân ngọc → quy luật)', note: 'Lý do, lý thuyết.', jlptFallback: 'N4' },
          { kanji: '現', formula: '王 + 見 (âm ゲン)', note: 'Hiện tại, xuất hiện.', jlptFallback: 'N3' },
          { kanji: '環', formula: '王 + 睘 (âm カン)', note: 'Vòng tròn, môi trường.', jlptFallback: 'N2' },
          { kanji: '珠', formula: '王 + 朱 (âm シュ)', note: 'Hạt ngọc trai.', jlptFallback: 'N1' },
          { kanji: '珍', formula: '王 + 㐱 (âm チン)', note: 'Quý hiếm, lạ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 班 (chia nhóm), 玩 (đồ chơi)',
        items: [
          { kanji: '班', formula: '王 + 刂 + 王 (chia ngọc)', note: 'Tổ, đội, lớp.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 王 (ngang đáy kín) với 主 (có chấm trên đỉnh!) hay 玉 (chấm bên phải)',
        items: [
          { kanji: '主', formula: 'Chấm nhỏ nằm trên ĐỈNH', note: 'Thuộc bộ 丶 (Chủ) — chủ nhân.', trueRadical: '丶', trueRadicalName: 'Chủ (丶)', jlptFallback: 'N4' },
          { kanji: '土', formula: 'Chỉ có 2 nét ngang', note: 'Thuộc bộ 土 (Thổ) — đất.', trueRadical: '土', trueRadicalName: 'Thổ (土)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '瓜',
    theme: 'nature',
    hanViet: 'QUA',
    coreMeaning: 'Quả dưa, bầu bí leo giàn',
    cognitiveTip:
      'Chữ đơn 瓜 (dưa) và rất quen trong chữ 孤 (cô độc — đứa trẻ lẻ loi như quả dưa cô đơn).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Quả dưa leo giàn',
        items: [
          { kanji: '瓜', formula: 'Chữ gốc', note: 'Quả dưa.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm コ trong 孤, 弧',
        items: [
          { kanji: '孤', formula: '子 + 瓜 (âm コ)', note: 'Cô độc, mồ côi.', usageTag: 'Bộ chính là 子', jlptFallback: 'N1' },
          { kanji: '弧', formula: '弓 + 瓜 (âm コ)', note: 'Hình cung, vòng cung.', usageTag: 'Bộ chính là 弓', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Ít gặp ngoài cụm âm 瓜',
        items: [
          { kanji: '狐', formula: '犭 + 瓜', note: 'Con cáo (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 瓜 (có chấm giữa) với 爪 (móng vuốt)',
        items: [
          { kanji: '爪', formula: 'Nét giữa thẳng, không có móc 厶', note: 'Thuộc bộ 爪 (Trảo) — móng tay.', trueRadical: '爪', trueRadicalName: 'Trảo (爪)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '瓦',
    theme: 'life',
    hanViet: 'NGÕA',
    coreMeaning: 'Viên ngói nung đất sét, gốm sứ',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 2 chữ: 瓦 (ngói lợp nhà) và 瓶 (cái bình/chai).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đồ gốm, ngói và chai lọ',
        items: [
          { kanji: '瓦', formula: 'Chữ gốc', note: 'Ngói, gốm.', jlptFallback: 'N1' },
          { kanji: '瓶', formula: '并 + 瓦 (đồ gốm/thủy tinh)', note: 'Chai, lọ, bình.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ cổ về đồ gốm sứ',
        items: [
          { kanji: '瓷', formula: '次 + 瓦', note: 'Đồ sứ (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Hiếm khi đóng vai trò cấu phần phụ',
        items: [
          { kanji: '甁', formula: 'Dạng cổ của 瓶', note: 'Chai lọ (dạng cũ).', usageTag: 'Biến thể', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 瓦 (có chấm giữa và móc phải) với 互',
        items: [
          { kanji: '互', formula: 'Khung đối xứng, không có chấm rời', note: 'Thuộc bộ 二 (Nhị) — lẫn nhau.', trueRadical: '二', trueRadicalName: 'Nhị (二)', jlptFallback: 'N2' },
        ],
      },
    ],
  },
  {
    radical: '甘',
    theme: 'life',
    hanViet: 'CAM',
    coreMeaning: 'Ngậm thứ ngọt trong miệng → vị ngọt, êm dịu, chiều chuộng',
    cognitiveTip:
      'Chỉ cần nhớ bộ ba: 甘 (ngọt), 甚 (lắm, cực kỳ) và 紺 (màu xanh chàm đậm — mượn âm).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vị ngọt và mức độ sâu',
        items: [
          { kanji: '甘', formula: '口 + vạch ngọt bên trong', note: 'Ngọt, ngây thơ.', jlptFallback: 'N2' },
          { kanji: '甚', formula: '甘 + 匹 (ngọt đến cực độ)', note: 'Rất, cực kỳ.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm コン / カン trong 紺, 柑',
        items: [
          { kanji: '紺', formula: '糸 + 甘 (âm コン)', note: 'Màu xanh đậm (chàm).', usageTag: 'Bộ chính là 糸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở nửa trên 某 (một người nào đó)',
        items: [
          { kanji: '某', formula: '甘 + 木', note: 'Nào đó, ông X.', usageTag: 'Bộ chính là 木', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 甘 (đóng kín đáy) với 其 (có 2 chân 八 dưới)',
        items: [
          { kanji: '期', formula: 'Bên trái là 其 (không phải 甘)', note: 'Thuộc bộ 月 (Nguyệt) — thời kỳ.', trueRadical: '月', trueRadicalName: 'Nguyệt (月)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '生',
    theme: 'nature',
    hanViet: 'SINH',
    coreMeaning: 'Mầm non vươn khỏi mặt đất → sống, sinh đẻ, tươi sống, học sinh',
    cognitiveTip:
      'Một trong những chữ N5 năng suất nhất! Dùng để tạo 生 (sống), 産 (sinh sản), 姓 (họ), 性 (tính cách), 星 (ngôi sao).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sự sống và sản sinh',
        items: [
          { kanji: '生', formula: 'Chữ gốc', note: 'Sống, sinh ra, tươi sống.', jlptFallback: 'N5' },
          { kanji: '産', formula: 'Mái/nguồn + 生 (sinh đẻ)', note: 'Sản xuất, sinh con.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm セイ / ショウ siêu năng suất!',
        items: [
          { kanji: '性', formula: '忄 + 生 (âm セイ)', note: 'Tính cách, giới tính.', usageTag: 'Bộ chính là 心', jlptFallback: 'N3' },
          { kanji: '姓', formula: '女 + 生 (âm セイ)', note: 'Họ (dòng họ).', usageTag: 'Bộ chính là 女', jlptFallback: 'N2' },
          { kanji: '星', formula: '日 + 生 (âm セイ)', note: 'Ngôi sao.', usageTag: 'Bộ chính là 日', jlptFallback: 'N2' },
          { kanji: '牲', formula: '牜 + 生 (âm セイ)', note: 'Vật tế lễ.', usageTag: 'Bộ chính là 牛', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp trong 勝 (thắng), 隆 (thịnh vượng)',
        items: [
          { kanji: '勝', formula: '月 + vùng + 力', note: 'Chiến thắng.', usageTag: 'Bộ chính là 力', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 生 (3 ngang + 1 phẩy) với 牛 (2 ngang)',
        items: [
          { kanji: '牛', formula: 'Chỉ 2 nét ngang', note: 'Thuộc bộ 牛 (Ngưu) — con bò.', trueRadical: '牛', trueRadicalName: 'Ngưu (牛)', jlptFallback: 'N4' },
          { kanji: '主', formula: 'Không có nét phẩy góc trái trên', note: 'Thuộc bộ 丶 (Chủ) — chủ nhân.', trueRadical: '丶', trueRadicalName: 'Chủ (丶)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '用',
    theme: 'life',
    hanViet: 'DỤNG',
    coreMeaning: 'Cái xô gỗ dùng được → sử dụng, công dụng, hiệu quả',
    cognitiveTip:
      'Gặp 用 nghĩ ngay tới sử dụng hoặc làm âm phù trong 踊 (nhảy), 勇 (dũng cảm), 通 (thông qua), 痛 (đau).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Sử dụng thực tế',
        items: [
          { kanji: '用', formula: 'Chữ gốc', note: 'Sử dụng, việc bận.', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Dáng 甬 (mượn âm ヨウ/ツウ) xuất hiện dày đặc',
        items: [
          { kanji: '通', formula: '辶 + 甬 (âm ツウ)', note: 'Đi qua, thông suốt.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N4' },
          { kanji: '痛', formula: '疒 + 甬 (âm ツウ)', note: 'Đau đớn.', usageTag: 'Bộ chính là 疒', jlptFallback: 'N3' },
          { kanji: '勇', formula: '甬 + 力 (âm ユウ)', note: 'Dũng cảm.', usageTag: 'Bộ chính là 力', jlptFallback: 'N2' },
          { kanji: '踊', formula: '足 + 甬 (âm ヨウ)', note: 'Nhảy múa.', usageTag: 'Bộ chính là 足', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 備 (chuẩn bị) và 擁',
        items: [
          { kanji: '備', formula: '亻 + 艹 + 厂 + 用', note: 'Chuẩn bị.', usageTag: 'Bộ chính là 人', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 用 (mở đáy, có sổ xuyên giữa) với 月 (2 ngang) hay 角 (sừng)',
        items: [
          { kanji: '月', formula: 'Không có nét sổ dọc giữa', note: 'Thuộc bộ 月 (Nguyệt) — mặt trăng.', trueRadical: '月', trueRadicalName: 'Nguyệt (月)', jlptFallback: 'N5' },
          { kanji: '角', formula: 'Có đầu nhọn ク trên đỉnh', note: 'Thuộc bộ 角 (Giác) — cái sừng, góc.', trueRadical: '角', trueRadicalName: 'Giác (角)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '疋',
    theme: 'people',
    hanViet: 'SƠ / THẤT',
    coreMeaning: 'Bắp chân và bàn chân người, đơn vị cuộn vải',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 2 chữ: 疑 (nghi ngờ — góc phải dưới chính là biến thể của 疋!) và 疎 (thưa thớt).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chân bước ngập ngừng → nghi ngờ, thưa thớt',
        items: [
          { kanji: '疑', formula: '匕 + 矢 + 疋 (bước chần chừ)', note: 'Nghi ngờ.', jlptFallback: 'N3' },
          { kanji: '疎', formula: '疋 + 束 (tách rời ra)', note: 'Thưa thớt, xa cách.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ cổ dùng 疋',
        items: [
          { kanji: '楚', formula: '林 + 疋 (đau/rõ)', note: 'Rõ ràng (ngoài Jōyō).', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đáy 疋 trong 足, 旋, 蛋',
        items: [
          { kanji: '旋', formula: '方 + 𠂉 + 疋', note: 'Xoay vòng.', usageTag: 'Bộ chính là 方', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Góc phải dưới của 疑 rất hay bị nhìn nhầm thành 子!',
        items: [
          { kanji: '子', formula: 'Có nét ngang cắt giữa tay', note: 'Thuộc bộ 子 (Tử) — đứa trẻ.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '癶',
    theme: 'people',
    hanViet: 'BÁT',
    coreMeaning: 'Hai bàn chân mở ngược nhau → bước lên, khởi phát',
    cognitiveTip:
      'Gần như chỉ gặp ở ĐỈNH của đúng 2 chữ siêu phổ biến: 発 (phát ra, khởi hành) và 登 (leo lên)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khởi hành và trèo cao',
        items: [
          { kanji: '発', formula: '癶 (chân bước) + phát bắn', note: 'Phát ra, xuất phát.', jlptFallback: 'N4' },
          { kanji: '登', formula: '癶 (hai chân) + 豆 (bậc lễ)', note: 'Leo núi, đăng ký.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mở rộng trực tiếp từ 発 và 登',
        items: [
          { kanji: '廃', formula: '广 + 発', note: 'Bãi bỏ, hoang phế.', usageTag: 'Bộ chính là 广', jlptFallback: 'N1' },
          { kanji: '澄', formula: '氵 + 登', note: 'Trong vắt.', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 燈 (đèn cổ)',
        items: [
          { kanji: '灯', formula: 'Bản gọn của 燈 (火 + 登)', note: 'Ngọn đèn.', usageTag: 'Bộ chính là 火', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm đỉnh 癶 với 穴 (hốc) hay 八',
        items: [
          { kanji: '空', formula: 'Đỉnh là 穴 (mái có chấm)', note: 'Thuộc bộ 穴 (Huyệt) — bầu trời.', trueRadical: '穴', trueRadicalName: 'Huyệt (穴)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '白',
    theme: 'nature',
    hanViet: 'BẠCH',
    coreMeaning: 'Màu trắng, ánh sáng rõ, hạt gạo trắng',
    cognitiveTip:
      'Dễ nhớ nhờ màu sắc và sự sáng rõ: 白 (trắng), 百 (trăm), 的 (mục tiêu), 皆 (mọi người), 皇 (hoàng đế).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Trắng sáng, rõ ràng và tối cao',
        items: [
          { kanji: '白', formula: 'Chữ gốc', note: 'Màu trắng, sáng rõ.', jlptFallback: 'N5' },
          { kanji: '百', formula: '一 + 白', note: 'Một trăm (100).', jlptFallback: 'N5' },
          { kanji: '皆', formula: '比 + 白 (mọi người cùng sáng rõ)', note: 'Mọi người, tất cả.', jlptFallback: 'N2' },
          { kanji: '皇', formula: '白 (hào quang) + 王 (vua)', note: 'Hoàng đế.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ハク / テキ',
        items: [
          { kanji: '的', formula: '白 + 勺 (âm テキ)', note: 'Mục tiêu, tính chất.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 拍, 泊, 迫, 泉',
        items: [
          { kanji: '泊', formula: '氵 + 白 (âm ハク)', note: 'Trọ lại qua đêm.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
          { kanji: '拍', formula: '扌 + 白 (âm ハク)', note: 'Vỗ tay, nhịp.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
          { kanji: '泉', formula: '白 (nước trong) + 水', note: 'Suối nước.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Phân biệt 白 (1 vạch giữa) với 自 (2 vạch giữa = mũi/tự mình)',
        items: [
          { kanji: '自', formula: 'Có 2 nét ngang bên trong', note: 'Thuộc bộ 自 (Tự) — bản thân.', trueRadical: '自', trueRadicalName: 'Tự (自)', jlptFallback: 'N4' },
          { kanji: '日', formula: 'Không có nét phẩy nhỏ trên đỉnh', note: 'Thuộc bộ 日 (Nhật) — mặt trời.', trueRadical: '日', trueRadicalName: 'Nhật (日)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '皮',
    theme: 'nature',
    hanViet: 'BÌ',
    coreMeaning: 'Lớp da thú lột ra → da, vỏ ngoài, bề mặt',
    cognitiveTip:
      'Vừa mang nghĩa lớp da/vỏ, vừa là âm phù cực khỏe (âm ヒ / ハ) cho 波 (sóng), 破 (vỡ), 被 (bị/che), 彼 (anh ấy), 疲 (mệt)!',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lớp da, vỏ bọc',
        items: [
          { kanji: '皮', formula: 'Chữ gốc', note: 'Da, vỏ cây/trái.', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuỗi chữ âm ハ / ヒ siêu phổ biến',
        items: [
          { kanji: '波', formula: '氵 + 皮 (âm ハ)', note: 'Con sóng.', usageTag: 'Bộ chính là 水', jlptFallback: 'N3' },
          { kanji: '破', formula: '石 + 皮 (âm ハ)', note: 'Phá vỡ, rách.', usageTag: 'Bộ chính là 石', jlptFallback: 'N2' },
          { kanji: '被', formula: '衤 + 皮 (âm ヒ)', note: 'Bị, che phủ.', usageTag: 'Bộ chính là 衣', jlptFallback: 'N3' },
          { kanji: '疲', formula: '疒 + 皮 (âm ヒ)', note: 'Mệt mỏi.', usageTag: 'Bộ chính là 疒', jlptFallback: 'N3' },
          { kanji: '彼', formula: '彳 + 皮 (âm ヒ)', note: 'Anh ấy.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 坡 (dốc, ít dùng)',
        items: [
          { kanji: '披', formula: '扌 + 皮', note: 'Mở ra, tiết lộ.', usageTag: 'Bộ chính là 手', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 反 (ngang phẳng trên đỉnh, không có sổ xuyên giữa)',
        items: [
          { kanji: '反', formula: 'Không có nét sổ dọc giữa', note: 'Thuộc bộ 又 (Hựu) — phản lại.', trueRadical: '又', trueRadicalName: 'Hựu (又)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '皿',
    theme: 'life',
    hanViet: 'MÃNH',
    coreMeaning: 'Cái đĩa nông, chén bát, vật đựng đồ ăn',
    cognitiveTip:
      'Luôn nằm bẹp dưới ĐÁY chữ như cái đĩa kê! Gom hàng loạt chữ N3–N1 hay gặp: 皿 (đĩa), 血 (máu — khác 1 chấm!), 益 (lợi ích), 盛 (thịnh vượng), 盗 (trộm), 盟 (liên minh), 盤 (khay/đĩa).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Đựng đồ ăn, tràn đầy và cướp lấy',
        items: [
          { kanji: '皿', formula: 'Chữ gốc', note: 'Cái đĩa.', jlptFallback: 'N3' },
          { kanji: '益', formula: 'Nước tràn đầy 皿', note: 'Lợi ích, có ích.', jlptFallback: 'N2' },
          { kanji: '盛', formula: '成 + 皿 (đầy ú ụ)', note: 'Thịnh vượng, đông đúc.', jlptFallback: 'N2' },
          { kanji: '盗', formula: '次 (nhỏ dãi) + 皿 (đĩa)', note: 'Trộm cắp.', jlptFallback: 'N2' },
          { kanji: '盆', formula: '分 + 皿', note: 'Cái khay, lễ Obon.', jlptFallback: 'N1' },
          { kanji: '盟', formula: '明 + 皿 (thề bên chén máu)', note: 'Đồng minh.', jlptFallback: 'N1' },
          { kanji: '監', formula: 'Cúi soi gương nước 皿', note: 'Giám sát.', jlptFallback: 'N1' },
          { kanji: '盤', formula: '般 + 皿', note: 'Cái đĩa, bàn cờ.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Hộp chứa, muối và thịnh vượng',
        items: [
          { kanji: '塩', formula: '土 + 監 rút gọn + 皿', note: 'Muối.', usageTag: 'Bộ chính là 土', jlptFallback: 'N2' },
          { kanji: '温', formula: '氵 + 囚/日 + 皿', note: 'Ấm áp.', usageTag: 'Bộ chính là 水', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Nằm dưới đáy 蓋 (cái nắp), 猛',
        items: [
          { kanji: '猛', formula: '犭 + 孟 (chứa 皿)', note: 'Mãnh liệt.', usageTag: 'Bộ chính là 犬', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Thêm 1 chấm nhỏ trên đỉnh = 血 (máu — giọt máu nhỏ vào đĩa tế)!',
        items: [
          { kanji: '血', formula: 'Có thêm nét phẩy/chấm trên đỉnh', note: 'Thuộc bộ 血 (Huyết) — máu.', trueRadical: '血', trueRadicalName: 'Huyết (血)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '矛',
    theme: 'life',
    hanViet: 'MÂU',
    coreMeaning: 'Cây giáo dài đâm xuyên (dùng trong "mâu thuẫn")',
    cognitiveTip:
      'Chỉ cần nhớ bộ ba: 矛 (cây giáo), 柔 (mềm dẻo), 務 (nhiệm vụ).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cây giáo và sức mạnh',
        items: [
          { kanji: '矛', formula: 'Chữ gốc', note: 'Cây giáo/mâu (矛盾).', jlptFallback: 'N1' },
          { kanji: '柔', formula: '矛 + 木 (cán gỗ dẻo)', note: 'Mềm mại, dẻo dai.', usageTag: 'Bộ chính là 木', jlptFallback: 'N2' },
          { kanji: '務', formula: '矛 + 攵 + 力', note: 'Nhiệm vụ, công việc.', usageTag: 'Bộ chính là 力', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ム trong 霧 (sương mù)',
        items: [
          { kanji: '霧', formula: '雨 + 務 (âm ム)', note: 'Sương mù.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 予 (gần dáng)',
        items: [
          { kanji: '予', formula: 'Không có nét phẩy chéo thân', note: 'Dự tính.', usageTag: 'Bộ chính là 亅', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét chéo giữa thân: có nét phẩy dài là 矛 (Giáo), không có là 予!',
        items: [
          { kanji: '予', formula: 'Thiếu nét phẩy nghiêng cắt thân', note: 'Thuộc bộ 亅 (Quyết) — dự trước.', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '矢',
    theme: 'life',
    hanViet: 'THỈ',
    coreMeaning: 'Mũi tên bay thẳng → nhanh, chuẩn xác, đo đạc, ngắn',
    cognitiveTip:
      'Gặp 矢 nghĩ tới mũi tên bay vút đi thẳng tắp: 知 (biết — nói nhanh như tên), 短 (ngắn), 医 (kim châm), 族 (dân tộc).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chuẩn xác, ngắn và hiểu biết',
        items: [
          { kanji: '矢', formula: 'Chữ gốc', note: 'Mũi tên.', jlptFallback: 'N2' },
          { kanji: '知', formula: '矢 (nhanh) + 口 (lời nói)', note: 'Biết, hiểu.', jlptFallback: 'N4' },
          { kanji: '短', formula: '矢 (mũi tên) + 豆 (đồ đo)', note: 'Ngắn ngủi.', jlptFallback: 'N4' },
          { kanji: '矯', formula: '矢 + 喬 (uốn thẳng tên)', note: 'Chỉnh sửa.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Mũi tên ghép trong 医, 族, 疑',
        items: [
          { kanji: '医', formula: '匚 (hộp) + 矢 (kim/tên)', note: 'Y học, bác sĩ.', usageTag: 'Bộ chính là 匚', jlptFallback: 'N4' },
          { kanji: '族', formula: '方 + 矢 (đội quân mũi tên)', note: 'Gia đình, dân tộc.', usageTag: 'Bộ chính là 方', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 失 (bỏ lỡ — khác 矢 ở đỉnh!)',
        items: [
          { kanji: '候', formula: '亻 + 丨 + 矢 (ngắm bia bắn)', note: 'Khí hậu, ứng viên.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 矢 (đỉnh bằng) với 失 (sổ nhô lên đỉnh)!',
        items: [
          { kanji: '失', formula: 'Nét sổ ở giữa đâm vượt lên đỉnh', note: 'Thuộc bộ 大 (Đại) — mất, thất bại.', trueRadical: '大', trueRadicalName: 'Đại (大)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '禸',
    theme: 'nature',
    hanViet: 'NHỰU',
    coreMeaning: 'Dấu chân con thú dẫm xuống đất',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhận diện góc phải dưới của chữ 離 (rời xa) và 偶/愚/隅.',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Dấu vết động vật',
        items: [
          { kanji: '離', formula: '离 (gồm 禸) + 隹 (chim bay đi)', note: 'Rời xa, tách biệt.', usageTag: 'Bộ chính là 隹', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Xuất hiện trong cụm 禺',
        items: [
          { kanji: '偶', formula: '亻 + 禺', note: 'Tình cờ, số chẵn.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
          { kanji: '遇', formula: '辶 + 禺', note: 'Gặp gỡ, đối đãi.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N2' },
          { kanji: '隅', formula: '阝 + 禺', note: 'Góc phòng.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 愚 (ngu ngốc)',
        items: [
          { kanji: '愚', formula: '禺 + 心', note: 'Ngu ngốc.', usageTag: 'Bộ chính là 心', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Bên trong 禸 có 厶 (móc tam giác)',
        items: [
          { kanji: '内', formula: 'Bên trong là 人 (nhập/nhân)', note: 'Thuộc bộ 入 (Nhập) — bên trong.', trueRadical: '入', trueRadicalName: 'Nhập (入)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '穴',
    theme: 'nature',
    hanViet: 'HUYỆT',
    coreMeaning: 'Hang hốc khoét sâu → lỗ trống, bầu trời, cửa sổ, nghiên cứu sâu',
    cognitiveTip:
      'Gồm 宀 (mái) + 八 (khoét mở ra). Gặp 穴 trên đỉnh luôn nghĩ tới khoảng trống hoặc đi sâu vào bên trong: 空 (trời/rỗng), 窓 (cửa sổ), 究 (nghiên cứu), 突 (đột ngột).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Khoảng trống, cửa sổ và tìm hiểu sâu',
        items: [
          { kanji: '穴', formula: '宀 + 八', note: 'Cái lỗ, hang động.', jlptFallback: 'N2' },
          { kanji: '空', formula: '穴 + 工', note: 'Bầu trời, trống rỗng.', jlptFallback: 'N5' },
          { kanji: '究', formula: '穴 + 九 (đào sâu tìm tòi)', note: 'Nghiên cứu.', jlptFallback: 'N4' },
          { kanji: '突', formula: '穴 + 犬 (chó lao ra khỏi hang)', note: 'Đột ngột, đâm vào.', jlptFallback: 'N2' },
          { kanji: '窓', formula: '穴 + ム + 心 (ô cửa sổ)', note: 'Cửa sổ.', jlptFallback: 'N3' },
          { kanji: '窮', formula: '穴 + 身 + 弓 (bị dồn vào hang)', note: 'Cực khốn, cùng đường.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Trống vắng, hầm mỏ và chật hẹp',
        items: [
          { kanji: '窒', formula: '穴 + 至', note: 'Ngạt thở.', jlptFallback: 'N1' },
          { kanji: '窃', formula: '穴 + 切', note: 'Ăn trộm lén.', jlptFallback: 'N1' },
          { kanji: '窪', formula: '穴 + 洼', note: 'Hố trũng (ít dùng).', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Đứng đỉnh chữ chỉ vị trí sâu',
        items: [
          { kanji: '控', formula: '扌 + 空', note: 'Kiềm chế, chờ.', usageTag: 'Bộ chính là 手', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 穴 (mái nhà + 八) với 宀 (mái nhà trơn)!',
        items: [
          { kanji: '室', formula: 'Không có nét 八 dưới mái', note: 'Thuộc bộ 宀 (Miên) — căn phòng.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N4' },
          { kanji: '安', formula: 'Không có nét 八 dưới mái', note: 'Thuộc bộ 宀 (Miên) — yên ổn.', trueRadical: '宀', trueRadicalName: 'Miên (宀)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '米',
    theme: 'nature',
    hanViet: 'MỄ',
    coreMeaning: 'Hạt gạo, lương thực → hạt nhỏ, bột, tinh túy, năng lượng',
    cognitiveTip:
      'Dễ nhớ vô đối: bốn chấm quanh dấu thập = hạt gạo! Gặp 米 nghĩ tới lương thực, hạt nhỏ hoặc tinh hoa: 粉 (bột), 粒 (hạt), 精 (tinh túy), 糖 (đường), 料 (nguyên liệu).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lương thực, đong đo và chất lượng gạo',
        items: [
          { kanji: '米', formula: 'Chữ gốc', note: 'Gạo, nước Mỹ.', jlptFallback: 'N4' },
          { kanji: '料', formula: '米 + 斗 (đong gạo)', note: 'Nguyên liệu, phí.', usageTag: 'Bộ chính là 斗', jlptFallback: 'N4' },
          { kanji: '粋', formula: '米 + 卒 (chọn gạo tinh)', note: 'Tinh túy, sành điệu.', jlptFallback: 'N1' },
          { kanji: '迷', formula: '辶 + 米 (hạt rơi vãi)', note: 'Lạc đường, phân vân.', usageTag: 'Bộ chính là 辶', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Bột, hạt, đường và độ mịn',
        items: [
          { kanji: '粉', formula: '米 + 分 (âm フン)', note: 'Bột mịn.', jlptFallback: 'N2' },
          { kanji: '粒', formula: '米 + 立 (âm リュウ)', note: 'Hạt nhỏ.', jlptFallback: 'N2' },
          { kanji: '精', formula: '米 + 青 (âm セイ)', note: 'Tinh thần, tinh xảo.', jlptFallback: 'N2' },
          { kanji: '糖', formula: '米 + 唐 (âm トウ)', note: 'Đường (vị ngọt).', jlptFallback: 'N2' },
          { kanji: '粗', formula: '米 + 且 (âm ソ)', note: 'Thô ráp.', jlptFallback: 'N1' },
          { kanji: '糧', formula: '米 + 量 (âm リョウ)', note: 'Lương thực.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 類 (chủng loại), 奥 (bên trong), 菊',
        items: [
          { kanji: '類', formula: '米 + 大 + 頁', note: 'Chủng loại.', usageTag: 'Bộ chính là 頁', jlptFallback: 'N3' },
          { kanji: '数', formula: '米 + 女 + 攵', note: 'Số lượng, đếm.', usageTag: 'Bộ chính là 攴', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 木 (không có 2 chấm phía trên) và 来 (có thêm ngang đỉnh)',
        items: [
          { kanji: '来', formula: 'Có nét ngang trên đầu 米', note: 'Thuộc bộ 木 (Mộc) — đến.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
          { kanji: '木', formula: 'Không có hai chấm trên', note: 'Thuộc bộ 木 (Mộc) — cây gỗ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '缶',
    theme: 'life',
    hanViet: 'PHẪU',
    coreMeaning: 'Bình đất nung có nắp → đồ hộp, cái lọ, bình',
    cognitiveTip:
      'Trong Jōyō Kanji nhớ ngay 2 chữ: 缶 (cái lon, đồ hộp — 缶コーヒー) và 陶 (đồ gốm, ngoài bộ này dùng 阝).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lon hộp kim loại, hũ gốm',
        items: [
          { kanji: '缶', formula: 'Chữ gốc', note: 'Lon, hộp thiếc.', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Các chữ ghép ít gặp trong Jōyō',
        items: [
          { kanji: '窯', formula: '穴 + 羔 + 缶', note: 'Lò nung gốm.', usageTag: 'Bộ chính là 穴', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Phần gợi âm ở 陶 (đồ gốm)',
        items: [
          { kanji: '陶', formula: '阝 + 勹 + 缶', note: 'Gốm sứ.', usageTag: 'Bộ chính là 阜', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 缶 (ngang + 山 đáy) với 午 hay 牛',
        items: [
          { kanji: '牛', formula: 'Không có khay 山 ôm ở đáy', note: 'Thuộc bộ 牛 (Ngưu) — con bò.', trueRadical: '牛', trueRadicalName: 'Ngưu (牛)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '网',
    displayVariant: '罒',
    theme: 'life',
    hanViet: 'VÕNG',
    coreMeaning: 'Tấm lưới giăng bắt → giam giữ, tội lỗi, phạt, đặt để',
    cognitiveTip:
      'Đứng trên đỉnh chữ bẹp thành 罒 (hình chữ 目 nằm ngang!). Cứ thấy 罒 nghĩ ngay tới luật pháp, lưới bắt, tội phạt: 罪 (tội), 罰 (phạt), 置 (đặt), 署 (sở/đồn), 買 (mua).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Lưới pháp luật, trừng phạt và sắp đặt',
        items: [
          { kanji: '罪', formula: '罒 (lưới luật) + 非 (sai trái)', note: 'Tội lỗi.', jlptFallback: 'N3' },
          { kanji: '罰', formula: '罒 + 言 + 刂', note: 'Hình phạt.', jlptFallback: 'N2' },
          { kanji: '置', formula: '罒 + 直 (đặt ngay ngắn)', note: 'Đặt, để.', jlptFallback: 'N3' },
          { kanji: '署', formula: '罒 + 者 (cơ quan)', note: 'Sở cảnh sát, chữ ký.', jlptFallback: 'N2' },
          { kanji: '網', formula: '糸 + 罔 (tấm lưới)', note: 'Cái lưới, mạng lưới.', usageTag: 'Bộ chính là 糸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong 罷, 羅',
        items: [
          { kanji: '羅', formula: '罒 + 糸 + 隹', note: 'Lưới tơ, la bàn.', jlptFallback: 'N1' },
          { kanji: '罷', formula: '罒 + 能', note: 'Bãi miễn, ngừng.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Chữ 買 (mua) có lưới 罒 trên đầu 貝',
        items: [
          { kanji: '買', formula: '罒 + 貝 (giăng lưới đổi vỏ sò)', note: 'Mua.', usageTag: 'Bộ chính là 貝', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm lưới nằm ngang 罒 với số 四 (bốn) hay 目 (mắt đứng)',
        items: [
          { kanji: '四', formula: 'Hai nét cong bên trong', note: 'Thuộc bộ 囗 (Vi) — số bốn.', trueRadical: '囗', trueRadicalName: 'Vi (囗)', jlptFallback: 'N5' },
          { kanji: '目', formula: 'Hình chữ nhật đứng thẳng', note: 'Thuộc bộ 目 (Mục) — con mắt.', trueRadical: '目', trueRadicalName: 'Mục (目)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '羊',
    displayVariant: '⺷',
    theme: 'nature',
    hanViet: 'DƯƠNG',
    coreMeaning: 'Con cừu có hai sừng cong → tốt đẹp, hiền lành, bầy đàn',
    cognitiveTip:
      'Xưa cừu là tài sản quý và lễ vật tốt lành → sinh ra toàn chữ đẹp: 美 (đẹp = cừu lớn), 義 (chính nghĩa), 善 (thiện), 群 (bầy đàn), 鮮 (tươi).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Vẻ đẹp, điều thiện và bầy đàn',
        items: [
          { kanji: '羊', formula: 'Chữ gốc', note: 'Con cừu.', jlptFallback: 'N2' },
          { kanji: '美', formula: '羊 (cừu) + 大 (to béo)', note: 'Đẹp đẽ.', jlptFallback: 'N3' },
          { kanji: '義', formula: '羊 (tốt lành) + 我 (bản thân)', note: 'Chính nghĩa, ý nghĩa.', jlptFallback: 'N2' },
          { kanji: '群', formula: '君 + 羊 (đàn cừu)', note: 'Bầy, nhóm.', jlptFallback: 'N2' },
          { kanji: '善', formula: '羊 + lời tốt', note: 'Lương thiện, tốt.', usageTag: 'Bộ chính là 口', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gợi âm ヨウ trong 様, 洋, 養, 鮮',
        items: [
          { kanji: '洋', formula: '氵 + 羊 (âm ヨウ)', note: 'Đại dương, phương Tây.', usageTag: 'Bộ chính là 水', jlptFallback: 'N4' },
          { kanji: '様', formula: '木 + 羊 + 永 (âm ヨウ)', note: 'Dáng vẻ, ngài.', usageTag: 'Bộ chính là 木', jlptFallback: 'N4' },
          { kanji: '養', formula: '羊 + 食', note: 'Nuôi dưỡng.', usageTag: 'Bộ chính là 食', jlptFallback: 'N2' },
          { kanji: '鮮', formula: '魚 + 羊 (tươi ngon)', note: 'Tươi mới.', usageTag: 'Bộ chính là 魚', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Dáng cụt chân ⺷ trong 着, 差, 達',
        items: [
          { kanji: '着', formula: '⺷ + 目', note: 'Mặc, đến nơi.', usageTag: 'Bộ chính là 目', jlptFallback: 'N4' },
          { kanji: '差', formula: '⺷ + 工', note: 'Chênh lệch.', usageTag: 'Bộ chính là 工', jlptFallback: 'N3' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Khác 半 (chỉ 2 ngang) và 手',
        items: [
          { kanji: '半', formula: 'Chỉ 2 nét ngang, không có tầng 3', note: 'Thuộc bộ 十 (Thập) — một nửa.', trueRadical: '十', trueRadicalName: 'Thập (十)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '羽',
    theme: 'nature',
    hanViet: 'VŨ',
    coreMeaning: 'Đôi cánh chim xòe ra → bay lượn, lông cánh, lặp lại (học tập)',
    cognitiveTip:
      'Quá hay ở chữ 習 (học tập — chim non vỗ cánh nhiều lần trên bầu trời 白)! Cũng gặp ở 翼 (cánh), 翌 (ngày hôm sau), 翻 (lật).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cánh chim, luyện tập và bay nhảy',
        items: [
          { kanji: '羽', formula: 'Chữ gốc', note: 'Lông chim, cánh.', jlptFallback: 'N2' },
          { kanji: '習', formula: '羽 (vỗ cánh) + 白 (tập nhiều lần)', note: 'Học tập, luyện tập.', jlptFallback: 'N4' },
          { kanji: '翌', formula: '羽 + 立 (chim bay sang ngày mới)', note: 'Ngày hôm sau.', jlptFallback: 'N2' },
          { kanji: '翼', formula: '羽 + 異', note: 'Đôi cánh.', jlptFallback: 'N1' },
          { kanji: '翁', formula: '公 + 羽 (lông mày bạc)', note: 'Cụ ông.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chuyển động bay/lật',
        items: [
          { kanji: '翻', formula: '番 + 羽 (chim lật cánh)', note: 'Lật ngược, phiên dịch.', jlptFallback: 'N1' },
          { kanji: '曜', formula: '日 + 羽 + 隹 (ánh sáng lấp lánh)', note: 'Thứ trong tuần.', usageTag: 'Bộ chính là 日', jlptFallback: 'N5' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 扇 (cái quạt lông)',
        items: [
          { kanji: '扇', formula: '戸 + 羽', note: 'Cái quạt.', usageTag: 'Bộ chính là 戸', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 羽 (2 cánh đứng cạnh) với 弱 (2 cung có chấm)',
        items: [
          { kanji: '弱', formula: 'Hai khung cung 弓 mở trái', note: 'Thuộc bộ 弓 (Cung) — yếu ớt.', trueRadical: '弓', trueRadicalName: 'Cung (弓)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
  {
    radical: '老',
    displayVariant: '耂',
    theme: 'people',
    hanViet: 'LÃO',
    coreMeaning: 'Cụ già tóc dài chống gậy → tuổi già, từng trải, suy xét',
    cognitiveTip:
      'Phần trên rút gọn thành 耂 xuất hiện trong hàng loạt chữ siêu quen: 老 (già), 考 (suy nghĩ), 者 (người), 孝 (hiếu thảo).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Người lớn tuổi, suy ngẫm và người làm nghề',
        items: [
          { kanji: '老', formula: 'Chữ gốc', note: 'Già, cao tuổi.', jlptFallback: 'N3' },
          { kanji: '考', formula: '耂 + 丂 (cụ già suy ngẫm)', note: 'Suy nghĩ.', jlptFallback: 'N4' },
          { kanji: '者', formula: '耂 + 日/口', note: 'Người (nghề nghiệp, vai trò).', jlptFallback: 'N4' },
          { kanji: '孝', formula: '耂 + 子 (con đỡ cha già)', note: 'Hiếu thảo.', usageTag: 'Bộ chính là 子', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Họ chữ phát triển từ 者',
        items: [
          { kanji: '都', formula: '者 + 阝', note: 'Đô thị, thủ đô.', usageTag: 'Bộ chính là 邑', jlptFallback: 'N4' },
          { kanji: '暑', formula: '日 + 者', note: 'Nóng nực.', usageTag: 'Bộ chính là 日', jlptFallback: 'N3' },
          { kanji: '煮', formula: '者 + 灬', note: 'Nấu, ninh.', usageTag: 'Bộ chính là 火', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 著 (tác phẩm), 緒',
        items: [
          { kanji: '著', formula: '艹 + 者', note: 'Trước tác, nổi bật.', usageTag: 'Bộ chính là 艸', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Soi nét dưới 耂: 老 có 匕, 考 có nét cong chữ 丂',
        items: [
          { kanji: '孝', formula: 'Bên dưới là 子 (đứa trẻ)', note: 'Thuộc bộ 子 (Tử) — hiếu thảo.', trueRadical: '子', trueRadicalName: 'Tử (子)', jlptFallback: 'N1' },
        ],
      },
    ],
  },
  {
    radical: '而',
    theme: 'other',
    hanViet: 'NHI',
    coreMeaning: 'Chùm râu cằm → nối tiếp ("mà, lại"), kiên nhẫn chịu đựng',
    cognitiveTip:
      'Trong Jōyō Kanji chỉ cần nhớ 1 chữ đại diện cực quan trọng: 耐 (chịu đựng, bền bỉ — chịu cạo râu không đau).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Chịu đựng và bền vững',
        items: [
          { kanji: '耐', formula: '而 + 寸 (nhẫn nại chịu)', note: 'Chịu đựng, bền.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Xuất hiện ở 端 (đầu mối — dáng gần)',
        items: [
          { kanji: '端', formula: '立 + 山 + 而', note: 'Đầu mút, rìa.', usageTag: 'Bộ chính là 立', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 需 (nhu cầu — dưới mưa có râu chờ)',
        items: [
          { kanji: '需', formula: '雨 + 而', note: 'Nhu cầu, cần thiết.', usageTag: 'Bộ chính là 雨', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đừng nhầm 而 (2 nét sổ trong) với 面 (khuôn mặt) hay 西',
        items: [
          { kanji: '面', formula: 'Bên trong có ô lưới nhiều gạch', note: 'Thuộc bộ 面 (Diện) — mặt.', trueRadical: '面', trueRadicalName: 'Diện (面)', jlptFallback: 'N4' },
          { kanji: '西', formula: 'Phía trên là 2 chân cong bên trong', note: 'Thuộc bộ 襾 (Á) — hướng Tây.', trueRadical: '襾', trueRadicalName: 'Á (西)', jlptFallback: 'N5' },
        ],
      },
    ],
  },
  {
    radical: '耒',
    theme: 'nature',
    hanViet: 'LỖI',
    coreMeaning: 'Cái cày gỗ → làm nông, cày xới, tiêu hao',
    cognitiveTip:
      'Gần giống 木 nhưng có thêm 1 vạch ngang nữa ở trên! Đại diện số 1: 耕 (cày ruộng), 耗 (tiêu hao), 籍 (sổ sách).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Cày cấy và lao động đồng áng',
        items: [
          { kanji: '耕', formula: '耒 (cày) + 井 (ruộng)', note: 'Cày ruộng.', jlptFallback: 'N2' },
          { kanji: '耗', formula: '耒 + 毛', note: 'Tiêu hao, hao mòn.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Gặp trong 籍 (quốc tịch/sổ sách)',
        items: [
          { kanji: '籍', formula: '竹 + 耒 + 昔', note: 'Sổ sách, quốc tịch.', usageTag: 'Bộ chính là 竹', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Không phổ biến trong chữ N5–N3',
        items: [
          { kanji: '耦', formula: 'Cày đôi (ngoài Jōyō)', note: 'Tham khảo cổ.', usageTag: 'Tham khảo', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Đếm nét ngang: 耒 = 3 ngang (cái cày), 木 = 1 ngang, 禾 = phẩy + 1 ngang!',
        items: [
          { kanji: '木', formula: 'Chỉ 1 nét ngang duy nhất', note: 'Thuộc bộ 木 (Mộc) — cây gỗ.', trueRadical: '木', trueRadicalName: 'Mộc (木)', jlptFallback: 'N5' },
          { kanji: '禾', formula: 'Trên cùng là phẩy nghiêng trái', note: 'Thuộc bộ 禾 (Hòa) — cây lúa.', trueRadical: '禾', trueRadicalName: 'Hòa (禾)', jlptFallback: 'N3' },
        ],
      },
    ],
  },
  {
    radical: '聿',
    displayVariant: '⺻',
    theme: 'life',
    hanViet: 'DUẬT',
    coreMeaning: 'Bàn tay cầm bút lông đứng thẳng → viết, luật lệ, ghi chép',
    cognitiveTip:
      'Quá hay khi nhận ra: tay cầm bút vẽ nên phép tắc → 書 (viết sách), 律 (luật lệ), 筆 (cây bút), 建 (vạch xây dựng), 津 (bến cảng).',
    groups: [
      {
        kind: 'hoi_y',
        title: 'Nhóm ghép nghĩa (Hội ý)',
        subtitle: 'Viết lách, pháp luật và xây dựng',
        items: [
          { kanji: '書', formula: '聿 + 曰 (tay cầm bút ghi lời)', note: 'Viết, sách.', usageTag: 'Bộ chính là 曰', jlptFallback: 'N5' },
          { kanji: '筆', formula: '竹 (cán tre) + 聿 (bút)', note: 'Bút viết.', usageTag: 'Bộ chính là 竹', jlptFallback: 'N3' },
          { kanji: '律', formula: '彳 + 聿 (vạch chuẩn mực)', note: 'Luật lệ.', usageTag: 'Bộ chính là 彳', jlptFallback: 'N2' },
          { kanji: '建', formula: '廴 + 聿 (đặt thước xây)', note: 'Xây dựng.', usageTag: 'Bộ chính là 廴', jlptFallback: 'N4' },
        ],
      },
      {
        kind: 'hinh_thanh',
        title: 'Nhóm gợi trường nghĩa (Hình thanh – Ý phù)',
        subtitle: 'Chữ giữ khối 聿 làm âm/dáng',
        items: [
          { kanji: '津', formula: '氵 + 聿 (âm シン)', note: 'Bến cảng (津波).', usageTag: 'Bộ chính là 水', jlptFallback: 'N1' },
          { kanji: '粛', formula: 'Bàn tay cầm bút trang nghiêm', note: 'Nghiêm túc.', jlptFallback: 'N1' },
        ],
      },
      {
        kind: 'other_role',
        title: 'Nhóm mượn hình / gợi âm hoặc chứa ở cấu phần khác',
        subtitle: 'Gặp ở 尽 (tận lực — rút gọn), 画 (vạch vẽ)',
        items: [
          { kanji: '健', formula: '亻 + 建 (có 聿)', note: 'Khỏe mạnh.', usageTag: 'Bộ chính là 人', jlptFallback: 'N2' },
        ],
      },
      {
        kind: 'confusable',
        title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
        subtitle: 'Không nhầm 聿 (có 3 nét ngang + sổ xuyên) với 事',
        items: [
          { kanji: '事', formula: 'Ở giữa có 口 và nét móc cuối 亅', note: 'Thuộc bộ 亅 (Quyết) — sự việc.', trueRadical: '亅', trueRadicalName: 'Quyết (亅)', jlptFallback: 'N4' },
        ],
      },
    ],
  },
];
