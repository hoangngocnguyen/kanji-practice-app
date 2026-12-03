export interface OnsetRuleSample {
  kanji: string;
  hv: string;
  kana: string;
  romaji: string;
}

export interface OnsetRuleGroup {
  groupNumber: number;
  hvLabel: string;
  jpLabel: string;
  summary: string;
  branches?: string[];
  samples: OnsetRuleSample[];
}

export interface RhymeSubRule {
  hvRhyme: string;
  jpEnding: string;
  samples: OnsetRuleSample[];
}

export interface RhymeRuleGroup {
  groupNumber: number;
  codaTitle: string;
  jpResult: string;
  shortDesc: string;
  subRules: RhymeSubRule[];
}

export interface HomophoneCluster {
  id: string;
  kana: string;
  romaji: string;
  title: string;
  tip: string;
  items: Array<{
    kanji: string;
    hv: string;
    meaning: string;
  }>;
}

export const ONSET_RULE_GROUPS: OnsetRuleGroup[] = [
  {
    groupNumber: 1,
    hvLabel: 'L',
    jpLabel: 'R (ら, り, る, れ, ろ)',
    summary: 'Tiếng Nhật không có âm L, nên toàn bộ chữ bắt đầu bằng L đều đọc thành R.',
    samples: [
      { kanji: '理', hv: 'Lý', kana: 'り', romaji: 'ri' },
      { kanji: '力', hv: 'Lực', kana: 'りょく', romaji: 'ryoku' },
      { kanji: '連', hv: 'Liên', kana: 'れん', romaji: 'ren' },
      { kanji: '立', hv: 'Lập', kana: 'りつ', romaji: 'ritsu' },
    ],
  },
  {
    groupNumber: 2,
    hvLabel: 'Đ',
    jpLabel: 'T / D (た, だ...)',
    summary: 'Âm Đ cứng trong tiếng Việt biến đổi thẳng sang âm T hoặc D.',
    samples: [
      { kanji: '東', hv: 'Đông', kana: 'とう', romaji: 'tō' },
      { kanji: '大', hv: 'Đại', kana: 'だい', romaji: 'dai' },
      { kanji: '電', hv: 'Điện', kana: 'でん', romaji: 'den' },
      { kanji: '達', hv: 'Đạt', kana: 'たつ', romaji: 'tatsu' },
    ],
  },
  {
    groupNumber: 3,
    hvLabel: 'D / Gi / V',
    jpLabel: 'Y / Z / J / M / B',
    summary: 'Tiếng Nhật không có âm D, Gi, V nên tách thành 2 nhánh quen thuộc:',
    branches: [
      'D / Gi → Y / Z / J (riêng chữ gốc K như Gian 間 về K: かん kan)',
      'V → M / B (Vạn 万 đọc まん man hoặc ばん ban)',
    ],
    samples: [
      { kanji: '用', hv: 'Dụng', kana: 'よう', romaji: 'yō' },
      { kanji: '間', hv: 'Gian', kana: 'かん', romaji: 'kan' },
      { kanji: '万', hv: 'Vạn', kana: 'まん', romaji: 'man' },
      { kanji: '文', hv: 'Văn', kana: 'ぶん', romaji: 'bun' },
    ],
  },
  {
    groupNumber: 4,
    hvLabel: 'C / K / Q / H / Kh / Ng',
    jpLabel: 'K / G (か, が...)',
    summary: 'Các âm phát từ cuống họng trong tiếng Việt đều quy gọn về K hoặc G.',
    samples: [
      { kanji: '学', hv: 'Học', kana: 'がく', romaji: 'gaku' },
      { kanji: '国', hv: 'Quốc', kana: 'こく', romaji: 'koku' },
      { kanji: '語', hv: 'Ngữ', kana: 'ご', romaji: 'go' },
      { kanji: '客', hv: 'Khách', kana: 'きゃく', romaji: 'kyaku' },
    ],
  },
  {
    groupNumber: 5,
    hvLabel: 'T / X / S',
    jpLabel: 'S / Sh / Z / J',
    summary: 'Nhóm âm đầu lưỡi T, X, S quy đều về hàng S (sa, shi, su...) hoặc Z (za, ji...).',
    samples: [
      { kanji: '心', hv: 'Tâm', kana: 'しん', romaji: 'shin' },
      { kanji: '社', hv: 'Xã', kana: 'しゃ', romaji: 'sha' },
      { kanji: '山', hv: 'Sơn', kana: 'さん', romaji: 'san' },
      { kanji: '新', hv: 'Tân', kana: 'しん', romaji: 'shin' },
    ],
  },
  {
    groupNumber: 6,
    hvLabel: 'Ch / Tr / Th',
    jpLabel: 'Ch / Sh / T / J',
    summary: 'Nhóm âm bật hơi hoặc uốn lưỡi (Ch, Tr, Th) chuyển sang Ch, Sh hoặc T.',
    samples: [
      { kanji: '長', hv: 'Trường', kana: 'ちょう', romaji: 'chō' },
      { kanji: '中', hv: 'Trung', kana: 'ちゅう', romaji: 'chū' },
      { kanji: '天', hv: 'Thiên', kana: 'てん', romaji: 'ten' },
      { kanji: '正', hv: 'Chính', kana: 'せい', romaji: 'sei' },
    ],
  },
  {
    groupNumber: 7,
    hvLabel: 'B / Ph / M / Nh',
    jpLabel: 'H / F / B / P / M / N',
    summary: 'Nhóm âm môi và âm mũi đầu tách rõ 3 nhánh dễ nhớ:',
    branches: [
      'B / Ph → H / F / B / P (Phát 発 → はつ hatsu, Bản 本 → ほん hon)',
      'M → M / B (Minh 明 → めい mei)',
      'Nh → N / Ny / J (Nhật 日 → にち nichi, Nhân 人 → にん/じん)',
    ],
    samples: [
      { kanji: '発', hv: 'Phát', kana: 'はつ', romaji: 'hatsu' },
      { kanji: '本', hv: 'Bản', kana: 'ほん', romaji: 'hon' },
      { kanji: '明', hv: 'Minh', kana: 'めい', romaji: 'mei' },
      { kanji: '日', hv: 'Nhật', kana: 'にち', romaji: 'nichi' },
    ],
  },
];

export const RHYME_RULE_GROUPS: RhymeRuleGroup[] = [
  {
    groupNumber: 1,
    codaTitle: 'Vần đuôi -n hoặc -m',
    jpResult: '→ luôn kết thúc bằng ん (n)',
    shortDesc: 'Nhìn thấy cuối chữ Hán-Việt là -n hay -m thì âm Nhật chắc chắn chốt bằng chữ ん (n).',
    subRules: [
      {
        hvRhyme: '-an, -am',
        jpEnding: 'あん (an)',
        samples: [
          { kanji: '安', hv: 'An', kana: 'あん', romaji: 'an' },
          { kanji: '南', hv: 'Nam', kana: 'なん', romaji: 'nan' },
          { kanji: '三', hv: 'Tam', kana: 'さん', romaji: 'san' },
        ],
      },
      {
        hvRhyme: '-ân, -âm',
        jpEnding: 'いん (in) hoặc しん (shin)',
        samples: [
          { kanji: '心', hv: 'Tâm', kana: 'しん', romaji: 'shin' },
          { kanji: '新', hv: 'Tân', kana: 'しん', romaji: 'shin' },
          { kanji: '人', hv: 'Nhân', kana: 'にん', romaji: 'nin' },
          { kanji: '林', hv: 'Lâm', kana: 'りん', romaji: 'rin' },
        ],
      },
      {
        hvRhyme: '-iên, -uyên, -iêm',
        jpEnding: 'えん (en) hoặc いん (in)',
        samples: [
          { kanji: '天', hv: 'Thiên', kana: 'てん', romaji: 'ten' },
          { kanji: '電', hv: 'Điện', kana: 'でん', romaji: 'den' },
          { kanji: '連', hv: 'Liên', kana: 'れん', romaji: 'ren' },
          { kanji: '員', hv: 'Viên', kana: 'いん', romaji: 'in' },
        ],
      },
      {
        hvRhyme: '-ôn, -uôn, -ơn',
        jpEnding: 'おん (on) hoặc あん (an)',
        samples: [
          { kanji: '本', hv: 'Bản/Bổn', kana: 'ほん', romaji: 'hon' },
          { kanji: '門', hv: 'Môn', kana: 'もん', romaji: 'mon' },
          { kanji: '山', hv: 'Sơn', kana: 'さん', romaji: 'san' },
        ],
      },
      {
        hvRhyme: '-ăn, -uân, -ân',
        jpEnding: 'うん (un) hoặc ぶん (bun)',
        samples: [
          { kanji: '文', hv: 'Văn', kana: 'ぶん', romaji: 'bun' },
          { kanji: '分', hv: 'Phân', kana: 'ふん', romaji: 'fun' },
          { kanji: '軍', hv: 'Quân', kana: 'ぐん', romaji: 'gun' },
        ],
      },
    ],
  },
  {
    groupNumber: 2,
    codaTitle: 'Vần đuôi -ng hoặc -nh',
    jpResult: '→ kéo dài thành う (u) hoặc い (i)',
    shortDesc: 'Đuôi -ng hoặc -nh không kết bằng ん mà kéo ngân dài bằng う (tạo ō, ū) hoặc い (tạo ei).',
    subRules: [
      {
        hvRhyme: '-ông, -ung',
        jpEnding: 'おう (ō) hoặc うう (ū)',
        samples: [
          { kanji: '東', hv: 'Đông', kana: 'とう', romaji: 'tō' },
          { kanji: '工', hv: 'Công', kana: 'こう', romaji: 'kō' },
          { kanji: '中', hv: 'Trung', kana: 'ちゅう', romaji: 'chū' },
          { kanji: '風', hv: 'Phong', kana: 'ふう', romaji: 'fū' },
        ],
      },
      {
        hvRhyme: '-ang, -ương',
        jpEnding: 'おう (ō) hoặc よう (yō)',
        samples: [
          { kanji: '長', hv: 'Trường', kana: 'ちょう', romaji: 'chō' },
          { kanji: '陽', hv: 'Dương', kana: 'よう', romaji: 'yō' },
          { kanji: '方', hv: 'Phương', kana: 'ほう', romaji: 'hō' },
          { kanji: '行', hv: 'Hàng', kana: 'こう', romaji: 'kō' },
        ],
      },
      {
        hvRhyme: '-inh, -anh',
        jpEnding: 'えい (ei) hoặc よう (yō)',
        samples: [
          { kanji: '明', hv: 'Minh', kana: 'めい', romaji: 'mei' },
          { kanji: '正', hv: 'Chính', kana: 'せい', romaji: 'sei' },
          { kanji: '成', hv: 'Thành', kana: 'せい', romaji: 'sei' },
          { kanji: '京', hv: 'Kinh', kana: 'きょう', romaji: 'kyō' },
        ],
      },
    ],
  },
  {
    groupNumber: 3,
    codaTitle: 'Vần đuôi -t',
    jpResult: '→ thêm つ (tsu) hoặc ち (chi)',
    shortDesc: 'Chữ Hán-Việt kết thúc bằng chữ -t thì âm Nhật luôn bật thêm つ (tsu) hoặc ち (chi) ở cuối.',
    subRules: [
      {
        hvRhyme: '-ât, -ất',
        jpEnding: 'いつ (itsu) hoặc いち (ichi)',
        samples: [
          { kanji: '日', hv: 'Nhật', kana: 'にち', romaji: 'nichi' },
          { kanji: '一', hv: 'Nhất', kana: 'いち', romaji: 'ichi' },
          { kanji: '室', hv: 'Thất', kana: 'しつ', romaji: 'shitsu' },
        ],
      },
      {
        hvRhyme: '-át, -ạt',
        jpEnding: 'あつ (atsu) hoặc あち (achi)',
        samples: [
          { kanji: '発', hv: 'Phát', kana: 'はつ', romaji: 'hatsu' },
          { kanji: '八', hv: 'Bát', kana: 'はち', romaji: 'hachi' },
          { kanji: '達', hv: 'Đạt', kana: 'たつ', romaji: 'tatsu' },
        ],
      },
      {
        hvRhyme: '-iệt, -uyết, -uất',
        jpEnding: 'えつ (etsu) hoặc ゅつ (yutsu)',
        samples: [
          { kanji: '月', hv: 'Nguyệt', kana: 'げつ', romaji: 'getsu' },
          { kanji: '熱', hv: 'Nhiệt', kana: 'ねつ', romaji: 'netsu' },
          { kanji: '出', hv: 'Xuất', kana: 'しゅつ', romaji: 'shutsu' },
        ],
      },
    ],
  },
  {
    groupNumber: 4,
    codaTitle: 'Vần đuôi -c hoặc -ch',
    jpResult: '→ thêm く (ku) hoặc き (ki)',
    shortDesc: 'Đuôi -c hoặc -ch (đọc dứt âm trong tiếng Việt) sẽ đổi thành đuôi く (ku) hoặc き (ki).',
    subRules: [
      {
        hvRhyme: '-ọc, -ác, -ốc, -úc',
        jpEnding: 'あく (aku), おく (oku) hoặc ゅく (yuku)',
        samples: [
          { kanji: '学', hv: 'Học', kana: 'がく', romaji: 'gaku' },
          { kanji: '国', hv: 'Quốc', kana: 'こく', romaji: 'koku' },
          { kanji: '足', hv: 'Túc', kana: 'そく', romaji: 'soku' },
          { kanji: '竹', hv: 'Trúc', kana: 'ちく', romaji: 'chiku' },
        ],
      },
      {
        hvRhyme: '-ích, -ách, -ịch',
        jpEnding: 'えき (eki) hoặc ゃく (yaku)',
        samples: [
          { kanji: '適', hv: 'Thích', kana: 'てき', romaji: 'teki' },
          { kanji: '歴', hv: 'Lịch', kana: 'れき', romaji: 'reki' },
          { kanji: '客', hv: 'Khách', kana: 'きゃく', romaji: 'kyaku' },
          { kanji: '白', hv: 'Bạch', kana: 'はく', romaji: 'haku' },
        ],
      },
    ],
  },
  {
    groupNumber: 5,
    codaTitle: 'Vần đuôi -p',
    jpResult: '→ biến thành う (u) hoặc つ (tsu)',
    shortDesc: 'Âm mím môi -p khi sang tiếng Nhật sẽ rụng chữ p, kéo dài thành う (u) hoặc chuyển sang つ (tsu).',
    subRules: [
      {
        hvRhyme: '-ập, -ợp, -áp, -iệp',
        jpEnding: 'ゅう (yū), おう (ō), ょう (yō) hoặc いつ (itsu)',
        samples: [
          { kanji: '入', hv: 'Nhập', kana: 'にゅう', romaji: 'nyū' },
          { kanji: '合', hv: 'Hợp', kana: 'ごう', romaji: 'gō' },
          { kanji: '法', hv: 'Pháp', kana: 'ほう', romaji: 'hō' },
          { kanji: '業', hv: 'Nghiệp', kana: 'ぎょう', romaji: 'gyō' },
          { kanji: '立', hv: 'Lập', kana: 'りつ', romaji: 'ritsu' },
        ],
      },
    ],
  },
];

export const HOMOPHONE_CLUSTERS: HomophoneCluster[] = [
  {
    id: 'shin',
    kana: 'しん',
    romaji: 'shin',
    title: 'Chùm しん (shin)',
    tip: 'Thường ứng với các chữ Hán-Việt đọc Tâm, Tân, Thân, Thâm, Chân, Tín, Thần.',
    items: [
      { kanji: '心', hv: 'Tâm', meaning: 'Trái tim, tấm lòng' },
      { kanji: '新', hv: 'Tân', meaning: 'Mới mẻ' },
      { kanji: '親', hv: 'Thân', meaning: 'Cha mẹ, thân thiết' },
      { kanji: '深', hv: 'Thâm', meaning: 'Sâu sắc' },
      { kanji: '真', hv: 'Chân', meaning: 'Chân thật' },
      { kanji: '信', hv: 'Tín', meaning: 'Tin tưởng' },
      { kanji: '神', hv: 'Thần', meaning: 'Thần linh, tinh thần' },
      { kanji: '身', hv: 'Thân', meaning: 'Thân thể' },
    ],
  },
  {
    id: 'kou',
    kana: 'こう',
    romaji: 'kō',
    title: 'Chùm こう (kō)',
    tip: 'Chùm rất gặp nhiều: đầu C/K/H/Kh/G kết hợp vần -ông, -ao, -ang, -ậu đều quy về こう.',
    items: [
      { kanji: '工', hv: 'Công', meaning: 'Công việc, kỹ thuật' },
      { kanji: '高', hv: 'Cao', meaning: 'Cao, đắt' },
      { kanji: '交', hv: 'Giao', meaning: 'Giao nhau, giao lưu' },
      { kanji: '校', hv: 'Hiệu', meaning: 'Trường học' },
      { kanji: '行', hv: 'Hành', meaning: 'Đi, thực hành' },
      { kanji: '幸', hv: 'Hạnh', meaning: 'Hạnh phúc' },
      { kanji: '口', hv: 'Khẩu', meaning: 'Cái miệng, lối vào' },
      { kanji: '光', hv: 'Quang', meaning: 'Ánh sáng' },
      { kanji: '後', hv: 'Hậu', meaning: 'Phía sau, sau này' },
    ],
  },
  {
    id: 'sei',
    kana: 'せい',
    romaji: 'sei',
    title: 'Chùm せい (sei)',
    tip: 'Các chữ mang vần -inh / -anh đi với đầu Ch, Th, T, S rất hay đọc là せい.',
    items: [
      { kanji: '正', hv: 'Chính', meaning: 'Đúng đắn' },
      { kanji: '成', hv: 'Thành', meaning: 'Thành công, trở thành' },
      { kanji: '青', hv: 'Thanh', meaning: 'Màu xanh' },
      { kanji: '声', hv: 'Thanh', meaning: 'Âm thanh, giọng nói' },
      { kanji: '生', hv: 'Sinh', meaning: 'Sinh sống, nảy sinh' },
      { kanji: '性', hv: 'Tính', meaning: 'Tính cách, giới tính' },
      { kanji: '星', hv: 'Tinh', meaning: 'Ngôi sao' },
      { kanji: '静', hv: 'Tĩnh', meaning: 'Yên tĩnh' },
    ],
  },
  {
    id: 'shou',
    kana: 'しょう',
    romaji: 'shō',
    title: 'Chùm しょう (shō)',
    tip: 'Chữ mang âm T, Th, Ch cộng vần -iêu, -ương, -ắng thường gom chung về しょう.',
    items: [
      { kanji: '小', hv: 'Tiểu', meaning: 'Nhỏ bé' },
      { kanji: '少', hv: 'Thiếu', meaning: 'Ít ỏi, thiếu niên' },
      { kanji: '招', hv: 'Chiêu', meaning: 'Mời gọi' },
      { kanji: '照', hv: 'Chiếu', meaning: 'Chiếu sáng, đối chiếu' },
      { kanji: '消', hv: 'Tiêu', meaning: 'Tắt, tiêu biến' },
      { kanji: '商', hv: 'Thương', meaning: 'Buôn bán, thương mại' },
      { kanji: '賞', hv: 'Thưởng', meaning: 'Giải thưởng' },
      { kanji: '勝', hv: 'Thắng', meaning: 'Chiến thắng' },
    ],
  },
  {
    id: 'chou',
    kana: 'ちょう',
    romaji: 'chō',
    title: 'Chùm ちょう (chō)',
    tip: 'Đầu Tr, Đ, T cộng vần -ương, -iều, -ỉnh, -iệu thường đọc chung là ちょう.',
    items: [
      { kanji: '長', hv: 'Trường', meaning: 'Dài, đứng đầu' },
      { kanji: '朝', hv: 'Triều', meaning: 'Buổi sáng, triều đại' },
      { kanji: '調', hv: 'Điều', meaning: 'Điều tra, điều chỉnh' },
      { kanji: '頂', hv: 'Đỉnh', meaning: 'Đỉnh cao' },
      { kanji: '帳', hv: 'Trướng', meaning: 'Sổ sách' },
      { kanji: '兆', hv: 'Triệu', meaning: 'Điềm báo, nghìn tỷ' },
    ],
  },
  {
    id: 'ken',
    kana: 'けん',
    romaji: 'ken',
    title: 'Chùm けん (ken)',
    tip: 'Đầu K, Ng, Q, H kết hợp vần -iên, -uyên, -iểm đọc là けん.',
    items: [
      { kanji: '見', hv: 'Kiến', meaning: 'Nhìn thấy, quan điểm' },
      { kanji: '研', hv: 'Nghiên', meaning: 'Nghiên cứu, mài giũa' },
      { kanji: '権', hv: 'Quyền', meaning: 'Quyền lực, quyền lợi' },
      { kanji: '件', hv: 'Kiện', meaning: 'Sự việc, vụ việc' },
      { kanji: '検', hv: 'Kiểm', meaning: 'Kiểm tra' },
      { kanji: '険', hv: 'Hiểm', meaning: 'Nguy hiểm' },
      { kanji: '憲', hv: 'Hiến', meaning: 'Hiến pháp' },
    ],
  },
  {
    id: 'kan',
    kana: 'かん',
    romaji: 'kan',
    title: 'Chùm かん (kan)',
    tip: 'Đầu G, Q, C, H kết hợp vần -an, -am, -oan kết thúc bằng ん tạo thành かん.',
    items: [
      { kanji: '間', hv: 'Gian', meaning: 'Khoảng giữa, thời gian' },
      { kanji: '関', hv: 'Quan', meaning: 'Liên quan, cửa ải' },
      { kanji: '館', hv: 'Quán', meaning: 'Tòa nhà, hội quán' },
      { kanji: '感', hv: 'Cảm', meaning: 'Cảm giác, cảm xúc' },
      { kanji: '完', hv: 'Hoàn', meaning: 'Hoàn thành' },
      { kanji: '換', hv: 'Hoán', meaning: 'Trao đổi, thay thế' },
      { kanji: '寒', hv: 'Hàn', meaning: 'Lạnh lẽo' },
      { kanji: '漢', hv: 'Hán', meaning: 'Chữ Hán, Hán tự' },
    ],
  },
];
