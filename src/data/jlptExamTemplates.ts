import {
  JlptExamPackage,
  JlptLevel,
  JlptLevelSpec,
  JlptMondaiDef,
  JlptQuestion,
  JlptScoringCategory,
} from '../types/jlptExam';

/**
 * Official JLPT Structure & Scoring Regulations (post-December 2020 format, jlpt.jp):
 * - N5, N4, N3 have 3 physical test sessions; N2, N1 have 2 physical test sessions.
 * - N5, N4 have 4 Listening Mondai (no Summary Mondai 概要理解) and 2 scoring sections (120 + 60).
 * - N3, N2, N1 have 5 Listening Mondai and 3 scoring sections (60 + 60 + 60).
 * - Crucially for N3: Grammar sits in Session 2 (with Reading), yet counts toward Language Knowledge (60đ) alongside Session 1 Vocab!
 * - For Listening: N5–N3 Mondai "発話表現" (picture + arrow) & "即時応答" (Quick Response) have 3 choices; N2–N1 Mondai 4 (即時応答) has 3 choices and Mondai 5 is "統合理解" (4 choices).
 */
export const JLPT_LEVEL_SPECS: Record<JlptLevel, JlptLevelSpec> = {
  N5: {
    level: 'N5',
    totalMinutes: 90,
    totalMaxScore: 180,
    totalPassScore: 80,
    listeningMondaiCount: 4,
    sessions: [
      {
        index: 1,
        code: 'vocab',
        titleVi: 'Ca 1: Chữ – Từ vựng',
        titleJa: '言語知識（文字・語彙）',
        durationMinutes: 20,
        description: 'Đọc Kanji, viết Kana/Kanji, ngữ nghĩa từ vựng và cách dùng từ cơ bản.',
      },
      {
        index: 2,
        code: 'grammar_reading',
        titleVi: 'Ca 2: Ngữ pháp – Đọc hiểu',
        titleJa: '言語知識（文法）・読解',
        durationMinutes: 40,
        description: 'Ngữ pháp câu, sắp xếp dấu sao ★, đoạn văn ngắn/trung và tìm thông tin.',
      },
      {
        index: 3,
        code: 'listening',
        titleVi: 'Ca 3: Nghe hiểu (4 Mondai)',
        titleJa: '聴解',
        durationMinutes: 30,
        description: '4 Mondai chuẩn N5: Hiểu nhiệm vụ, Hiểu điểm chính, Phản xạ tranh (3 chọn), Ứng đáp nhanh (3 chọn).',
      },
    ],
    scoringSections: [
      {
        id: 'combined_knowledge_reading',
        titleVi: 'Kiến thức ngôn ngữ & Đọc hiểu',
        titleJa: '言語知識（文字・語彙・文法）・読解',
        categories: ['vocab', 'grammar', 'reading'],
        maxScore: 120,
        cutoffScore: 38,
      },
      {
        id: 'listening',
        titleVi: 'Nghe hiểu',
        titleJa: '聴解',
        categories: ['listening'],
        maxScore: 60,
        cutoffScore: 19,
      },
    ],
    mondaiTemplates: [
      {
        id: 'n5_v1',
        code: '問題1',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách đọc Kanji',
        titleJa: '漢字読み',
        defaultQuestionCount: 7,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Chọn Hiragana đúng cho từ Kanji gạch chân.',
      },
      {
        id: 'n5_v2',
        code: '問題2',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách viết Kanji / Katakana',
        titleJa: '表記',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Chọn chữ Kanji/Katakana đúng với từ gạch chân.',
      },
      {
        id: 'n5_v3',
        code: '問題3',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Điền từ theo ngữ cảnh',
        titleJa: '文脈規定',
        defaultQuestionCount: 6,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Chọn từ vựng phù hợp nhất vào chỗ trống ( ).',
      },
      {
        id: 'n5_v4',
        code: '問題4',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Câu đồng nghĩa',
        titleJa: '言い換え類義',
        defaultQuestionCount: 3,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Chọn câu diễn đạt gần nghĩa nhất với câu gốc.',
      },
      {
        id: 'n5_g1',
        code: '問題1',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp theo câu',
        titleJa: '文の文法1',
        defaultQuestionCount: 9,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Trợ từ, chia thể động từ/tính từ cơ bản.',
      },
      {
        id: 'n5_g2',
        code: '問題2',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Sắp xếp câu ★',
        titleJa: '文の文法2（文の組み立て）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Sắp xếp 4 mảnh ghép thành câu hoàn chỉnh và chọn mảnh ở vị trí ★.',
      },
      {
        id: 'n5_g3',
        code: '問題3',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp trong đoạn văn',
        titleJa: '文章の文法',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 1.2,
        characteristicNote: 'Điền ngữ pháp và liên từ phù hợp mạch văn.',
      },
      {
        id: 'n5_r4',
        code: '問題4',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn ngắn',
        titleJa: '内容理解（短文）',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2,
        characteristicNote: 'Đoạn thông báo/email ngắn khoảng 80–120 chữ.',
      },
      {
        id: 'n5_r5',
        code: '問題5',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn trung',
        titleJa: '内容理解（中文）',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Đoạn văn ngắn vừa (250 chữ) kèm câu hỏi ý chính.',
      },
      {
        id: 'n5_r6',
        code: '問題6',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Tìm kiếm thông tin',
        titleJa: '情報検索',
        defaultQuestionCount: 1,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Đọc lịch trình, bảng giá, tờ rơi và lọc điều kiện.',
      },
      {
        id: 'n5_l1',
        code: '問題1',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu nhiệm vụ (Có tranh/chữ)',
        titleJa: '課題理解',
        defaultQuestionCount: 7,
        choiceCount: 4,
        hasImage: true,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Nghe xem nhân vật sẽ làm gì trước tiên. Có thể kèm tranh minh họa.',
      },
      {
        id: 'n5_l2',
        code: '問題2',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu điểm chính',
        titleJa: 'ポイント理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        preReadSeconds: 12,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Có thời gian đọc trước 4 đáp án ngắn. Nghe rõ lý do hoặc thời gian/số lượng chốt cuối.',
      },
      {
        id: 'n5_l3',
        code: '問題3',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Phản xạ giao tiếp (Có tranh · 3 chọn)',
        titleJa: '発話表現',
        defaultQuestionCount: 5,
        choiceCount: 3,
        hasImage: true,
        hasSpeakerArrow: true,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Nhìn tranh có mũi tên chỉ người nói và chọn 1 trong 3 câu mở lời phù hợp.',
      },
      {
        id: 'n5_l4',
        code: '問題4',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Ứng đáp nhanh (Không in chữ · 3 chọn)',
        titleJa: '即時応答',
        defaultQuestionCount: 6,
        choiceCount: 3,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 1.2,
        characteristicNote: 'Không in đề trên giấy. Nghe 1 câu ngắn và chọn 1 trong 3 câu đáp lại tự nhiên.',
      },
    ],
  },

  N4: {
    level: 'N4',
    totalMinutes: 115,
    totalMaxScore: 180,
    totalPassScore: 90,
    listeningMondaiCount: 4,
    sessions: [
      {
        index: 1,
        code: 'vocab',
        titleVi: 'Ca 1: Chữ – Từ vựng',
        titleJa: '言語知識（文字・語彙）',
        durationMinutes: 25,
        description: 'Cách đọc/viết Kanji, nghĩa từ theo ngữ cảnh, từ đồng nghĩa và cách dùng từ.',
      },
      {
        index: 2,
        code: 'grammar_reading',
        titleVi: 'Ca 2: Ngữ pháp – Đọc hiểu',
        titleJa: '言語知識（文法）・読解',
        durationMinutes: 55,
        description: 'Ngữ pháp sơ-trung cấp (bị động, sai khiến, kính ngữ cơ bản) và đọc hiểu đoạn ngắn/trung.',
      },
      {
        index: 3,
        code: 'listening',
        titleVi: 'Ca 3: Nghe hiểu (4 Mondai)',
        titleJa: '聴解',
        durationMinutes: 35,
        description: '4 Mondai chuẩn N4: Hiểu nhiệm vụ, Hiểu điểm chính, Phản xạ giao tiếp (3 chọn), Ứng đáp nhanh (3 chọn).',
      },
    ],
    scoringSections: [
      {
        id: 'combined_knowledge_reading',
        titleVi: 'Kiến thức ngôn ngữ & Đọc hiểu',
        titleJa: '言語知識（文字・語彙・文法）・読解',
        categories: ['vocab', 'grammar', 'reading'],
        maxScore: 120,
        cutoffScore: 38,
      },
      {
        id: 'listening',
        titleVi: 'Nghe hiểu',
        titleJa: '聴解',
        categories: ['listening'],
        maxScore: 60,
        cutoffScore: 19,
      },
    ],
    mondaiTemplates: [
      {
        id: 'n4_v1',
        code: '問題1',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách đọc Kanji',
        titleJa: '漢字読み',
        defaultQuestionCount: 7,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Âm đọc On/Kun và biến âm Kanji N4.',
      },
      {
        id: 'n4_v2',
        code: '問題2',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách viết Kanji',
        titleJa: '表記',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Phân biệt các chữ Kanji đồng âm.',
      },
      {
        id: 'n4_v3',
        code: '問題3',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Điền từ theo ngữ cảnh',
        titleJa: '文脈規定',
        defaultQuestionCount: 8,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Từ loại danh từ, động từ tự-tha, phó từ.',
      },
      {
        id: 'n4_v4',
        code: '問題4',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Từ đồng nghĩa',
        titleJa: '言い換え類義',
        defaultQuestionCount: 4,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Chọn từ/cụm gần nghĩa với từ gạch chân.',
      },
      {
        id: 'n4_v5',
        code: '問題5',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách dùng từ đúng',
        titleJa: '用法',
        defaultQuestionCount: 4,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Chọn câu dùng từ khóa đúng ngữ cảnh nhất.',
      },
      {
        id: 'n4_g1',
        code: '問題1',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp theo câu',
        titleJa: '文の文法1',
        defaultQuestionCount: 13,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Thể khả năng, cho nhận, bị động, sai khiến, kính/khiêm nhường ngữ.',
      },
      {
        id: 'n4_g2',
        code: '問題2',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Sắp xếp câu ★',
        titleJa: '文の文法2（文の組み立て）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Ghép 4 đoạn vào câu và chọn vị trí dấu sao ★.',
      },
      {
        id: 'n4_g3',
        code: '問題3',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp trong đoạn văn',
        titleJa: '文章の文法',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 1.2,
        characteristicNote: 'Hoàn thành đoạn thư/bài viết ngắn.',
      },
      {
        id: 'n4_r4',
        code: '問題4',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn ngắn',
        titleJa: '内容理解（短文）',
        defaultQuestionCount: 3,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2,
        characteristicNote: '4 đoạn ngắn đời sống/công sở.',
      },
      {
        id: 'n4_r5',
        code: '問題5',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn trung',
        titleJa: '内容理解（中文）',
        defaultQuestionCount: 3,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Đoạn văn ~400 chữ hỏi nguyên nhân, cảm nghĩ tác giả.',
      },
      {
        id: 'n4_r6',
        code: '問題6',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Tìm kiếm thông tin',
        titleJa: '情報検索',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Tra thông báo/lịch sự kiện/hướng dẫn.',
      },
      {
        id: 'n4_l1',
        code: '問題1',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu nhiệm vụ (Có tranh/chữ)',
        titleJa: '課題理解',
        defaultQuestionCount: 8,
        choiceCount: 4,
        hasImage: true,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Nghe hội thoại và xác định hành động đầu tiên cần làm.',
      },
      {
        id: 'n4_l2',
        code: '問題2',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu điểm chính',
        titleJa: 'ポイント理解',
        defaultQuestionCount: 7,
        choiceCount: 4,
        preReadSeconds: 15,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Đọc trước 4 đáp án ngắn, nghe lý do hoặc điểm thay đổi.',
      },
      {
        id: 'n4_l3',
        code: '問題3',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Phản xạ giao tiếp (Có tranh · 3 chọn)',
        titleJa: '発話表現',
        defaultQuestionCount: 5,
        choiceCount: 3,
        hasImage: true,
        hasSpeakerArrow: true,
        audioMode: 'per_question',
        defaultWeight: 1.5,
        characteristicNote: 'Tranh tình huống + mũi tên chỉ người nói, chọn 1 trong 3 lời thoại.',
      },
      {
        id: 'n4_l4',
        code: '問題4',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Ứng đáp nhanh (Không in chữ · 3 chọn)',
        titleJa: '即時応答',
        defaultQuestionCount: 8,
        choiceCount: 3,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 1.2,
        characteristicNote: 'Nghe câu nói ngắn và chọn câu đối đáp tự nhiên (3 lựa chọn).',
      },
    ],
  },

  N3: {
    level: 'N3',
    totalMinutes: 140,
    totalMaxScore: 180,
    totalPassScore: 95,
    listeningMondaiCount: 5,
    sessions: [
      {
        index: 1,
        code: 'vocab',
        titleVi: 'Ca 1: Chữ – Từ vựng',
        titleJa: '言語知識（文字・語彙）',
        durationMinutes: 30,
        description: '5 Mondai từ vựng N3: Đọc Kanji, viết Kanji, ngữ cảnh, đồng nghĩa, cách dùng từ.',
      },
      {
        index: 2,
        code: 'grammar_reading',
        titleVi: 'Ca 2: Ngữ pháp – Đọc hiểu',
        titleJa: '言語知識（文法）・読解',
        durationMinutes: 70,
        description: 'Thi gộp Ngữ pháp (M1–M3) và Đọc hiểu (M4–M7). Khi chấm điểm, Ngữ pháp cộng với Ca 1 thành đầu điểm Kiến thức ngôn ngữ (60đ).',
      },
      {
        index: 3,
        code: 'listening',
        titleVi: 'Ca 3: Nghe hiểu (5 Mondai)',
        titleJa: '聴解',
        durationMinutes: 40,
        description: 'Đầy đủ 5 Mondai N3: M1 Hiểu nhiệm vụ, M2 Điểm chính, M3 Khái quát (ẩn chữ), M4 Phản xạ tranh mũi tên (3 chọn), M5 Ứng đáp nhanh (3 chọn).',
      },
    ],
    scoringSections: [
      {
        id: 'language_knowledge',
        titleVi: 'Kiến thức ngôn ngữ (Từ vựng + Ngữ pháp)',
        titleJa: '言語知識（文字・語彙・文法）',
        categories: ['vocab', 'grammar'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'reading',
        titleVi: 'Đọc hiểu',
        titleJa: '読解',
        categories: ['reading'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'listening',
        titleVi: 'Nghe hiểu',
        titleJa: '聴解',
        categories: ['listening'],
        maxScore: 60,
        cutoffScore: 19,
      },
    ],
    mondaiTemplates: [
      {
        id: 'n3_v1',
        code: '問題1',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách đọc Kanji',
        titleJa: '漢字読み',
        defaultQuestionCount: 8,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Chọn Hiragana đúng cho từ Kanji N3 (bẫy âm đục, trường âm, âm ngắt).',
      },
      {
        id: 'n3_v2',
        code: '問題2',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách viết Kanji',
        titleJa: '表記',
        defaultQuestionCount: 6,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Chọn đúng mặt chữ Kanji cho từ Hiragana gạch chân.',
      },
      {
        id: 'n3_v3',
        code: '問題3',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Điền từ theo ngữ cảnh',
        titleJa: '文脈規定',
        defaultQuestionCount: 11,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Từ vựng trung cấp, phó từ mô phỏng, danh từ ghép.',
      },
      {
        id: 'n3_v4',
        code: '問題4',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Từ đồng nghĩa',
        titleJa: '言い換え類義',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Tìm cách diễn đạt thay thế đồng nghĩa.',
      },
      {
        id: 'n3_v5',
        code: '問題5',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách dùng từ đúng',
        titleJa: '用法',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.4,
        characteristicNote: 'Chọn câu dùng từ mục tiêu tự nhiên, đúng collocation nhất.',
      },
      {
        id: 'n3_g1',
        code: '問題1',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp theo câu',
        titleJa: '文の文法1',
        defaultQuestionCount: 13,
        choiceCount: 4,
        defaultWeight: 1.1,
        characteristicNote: 'Mẫu ngữ pháp N3, kính ngữ, bị động sai khiến, phỏng đoán.',
      },
      {
        id: 'n3_g2',
        code: '問題2',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Sắp xếp câu ★',
        titleJa: '文の文法2（文の組み立て）',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.3,
        characteristicNote: 'Xếp 4 thành phần thành câu đúng ngữ pháp và chọn vị trí ★.',
      },
      {
        id: 'n3_g3',
        code: '問題3',
        sessionIndex: 2,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp trong đoạn văn',
        titleJa: '文章の文法',
        defaultQuestionCount: 5,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 1.3,
        characteristicNote: 'Đọc bài ngắn điền liên từ, trợ từ, mẫu câu nối ý.',
      },
      {
        id: 'n3_r4',
        code: '問題4',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn ngắn',
        titleJa: '内容理解（短文）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2,
        characteristicNote: 'Email công việc, thông báo, ghi chú ngắn (~180–250 chữ).',
      },
      {
        id: 'n3_r5',
        code: '問題5',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn trung',
        titleJa: '内容理解（中文）',
        defaultQuestionCount: 6,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: '2 bài văn trung bình (~350 chữ/bài), mỗi bài 3 câu hỏi chi tiết.',
      },
      {
        id: 'n3_r6',
        code: '問題6',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn dài',
        titleJa: '内容理解（長文）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'Bài luận ~550 chữ hỏi luận điểm, ẩn dụ và kết luận.',
      },
      {
        id: 'n3_r7',
        code: '問題7',
        sessionIndex: 2,
        scoringCategory: 'reading',
        titleVi: 'Tìm kiếm thông tin',
        titleJa: '情報検索',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Đọc tờ rơi, bảng biểu, đối chiếu điều kiện loại trừ.',
      },
      {
        id: 'n3_l1',
        code: '問題1',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu nhiệm vụ (6 câu · Có tranh/chữ)',
        titleJa: '課題理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        hasImage: true,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Hỏi tiếp theo/trước tiên làm gì (これからまず何をしますか). Bẫy: việc đã làm xong, việc người khác làm hộ, hoặc việc để sau mới làm (戻ってから…, その前に…). Câu 1 thường có tranh.',
      },
      {
        id: 'n3_l2',
        code: '問題2',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu điểm chính (6 câu · 4 chọn ngắn)',
        titleJa: 'ポイント理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        preReadSeconds: 15,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Có thời gian đọc trước 4 đáp án. Hỏi lý do, điểm thay đổi hoặc ý kiến riêng của nam/nữ (nghe kỹ câu chốt cuối xem hỏi ai).',
      },
      {
        id: 'n3_l3',
        code: '問題3',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Hiểu khái quát (3 câu · Ẩn đề · Nháp)',
        titleJa: '概要理解',
        defaultQuestionCount: 3,
        choiceCount: 4,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 2.2,
        characteristicNote: 'Không in đề, chỉ có giấy nháp. Nghe đoạn 40–50 giây rồi mới nghe câu hỏi và 4 lựa chọn (chủ đề 何について話していますか / cảm nhận chung).',
      },
      {
        id: 'n3_l4',
        code: '問題4',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Phản xạ giao tiếp (4 câu · Tranh mũi tên · 3 chọn)',
        titleJa: '発話表現',
        defaultQuestionCount: 4,
        choiceCount: 3,
        hasImage: true,
        hasSpeakerArrow: true,
        audioMode: 'per_question',
        defaultWeight: 1.8,
        characteristicNote: 'Nhìn tranh có mũi tên chỉ vào người nói và chọn câu nói tự nhiên, đúng vai vế kính ngữ trong 3 lựa chọn (nhờ nhường chỗ, nhắc nhầm ghế, hỏi xin catalogue...).',
      },
      {
        id: 'n3_l5',
        code: '問題5',
        sessionIndex: 3,
        scoringCategory: 'listening',
        titleVi: 'Ứng đáp nhanh (9 câu · Ẩn đề · 3 chọn)',
        titleJa: '即時応答',
        defaultQuestionCount: 9,
        choiceCount: 3,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 1.3,
        characteristicNote: 'Không in đề. 1 câu thoại ngắn + 3 câu đáp lại nhanh (15–20 giây/câu). Bẫy bị động sai khiến (手伝わされたよ), phỏng đoán, rủ rê, từ chối khéo.',
      },
    ],
  },

  N2: {
    level: 'N2',
    totalMinutes: 155,
    totalMaxScore: 180,
    totalPassScore: 90,
    listeningMondaiCount: 5,
    sessions: [
      {
        index: 1,
        code: 'vocab_grammar_reading',
        titleVi: 'Ca 1: Từ vựng – Ngữ pháp – Đọc hiểu',
        titleJa: '言語知識（文字・語彙・文法）・読解',
        durationMinutes: 105,
        description: 'N2 gộp chung 1 ca thi 105 phút cho cả Từ vựng, Ngữ pháp và Đọc hiểu; khi chấm điểm tách riêng Kiến thức ngôn ngữ (60đ) và Đọc hiểu (60đ).',
      },
      {
        index: 2,
        code: 'listening',
        titleVi: 'Ca 2: Nghe hiểu (5 Mondai)',
        titleJa: '聴解',
        durationMinutes: 50,
        description: '5 Mondai chuẩn N2: M1 Nhiệm vụ, M2 Điểm chính, M3 Khái quát, M4 Ứng đáp nhanh (3 chọn), M5 Nghe tổng hợp (統合理解).',
      },
    ],
    scoringSections: [
      {
        id: 'language_knowledge',
        titleVi: 'Kiến thức ngôn ngữ (Từ vựng + Ngữ pháp)',
        titleJa: '言語知識（文字・語彙・文法）',
        categories: ['vocab', 'grammar'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'reading',
        titleVi: 'Đọc hiểu',
        titleJa: '読解',
        categories: ['reading'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'listening',
        titleVi: 'Nghe hiểu',
        titleJa: '聴解',
        categories: ['listening'],
        maxScore: 60,
        cutoffScore: 19,
      },
    ],
    mondaiTemplates: [
      {
        id: 'n2_v1',
        code: '問題1',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách đọc Kanji',
        titleJa: '漢字読み',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Đọc Kanji trung-cao cấp N2.',
      },
      {
        id: 'n2_v2',
        code: '問題2',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách viết Kanji',
        titleJa: '表記',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Viết Kanji đồng âm hoặc dễ nhầm nét.',
      },
      {
        id: 'n2_v3',
        code: '問題3',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cấu tạo từ ghép',
        titleJa: '語形成',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Tiền tố/hậu tố ghép tạo từ mới (đặc trưng N2/N1).',
      },
      {
        id: 'n2_v4',
        code: '問題4',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Điền từ theo ngữ cảnh',
        titleJa: '文脈規定',
        defaultQuestionCount: 7,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Từ láy, từ Hán ghép, động từ ghép N2.',
      },
      {
        id: 'n2_v5',
        code: '問題5',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Từ đồng nghĩa',
        titleJa: '言い換え類義',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Chọn từ gần nghĩa chuẩn xác theo ngữ khí.',
      },
      {
        id: 'n2_v6',
        code: '問題6',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách dùng từ đúng',
        titleJa: '用法',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.4,
        characteristicNote: 'Chọn câu dùng từ khóa chính xác.',
      },
      {
        id: 'n2_g7',
        code: '問題7',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp theo câu',
        titleJa: '文の文法1',
        defaultQuestionCount: 12,
        choiceCount: 4,
        defaultWeight: 1.1,
        characteristicNote: 'Cấu trúc N2, văn phong báo chí/công sở.',
      },
      {
        id: 'n2_g8',
        code: '問題8',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Sắp xếp câu ★',
        titleJa: '文の文法2（文の組み立て）',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.3,
        characteristicNote: 'Sắp xếp cụm từ phức hợp đặt vào dấu ★.',
      },
      {
        id: 'n2_g9',
        code: '問題9',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp trong đoạn văn',
        titleJa: '文章の文法',
        defaultQuestionCount: 5,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 1.3,
        characteristicNote: 'Hoàn thành văn bản luận hoặc thư trang trọng.',
      },
      {
        id: 'n2_r10',
        code: '問題10',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn ngắn',
        titleJa: '内容理解（短文）',
        defaultQuestionCount: 5,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2,
        characteristicNote: '5 bài ngắn (200 chữ) kiểm tra nắm nhanh ý chính.',
      },
      {
        id: 'n2_r11',
        code: '問題11',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn trung',
        titleJa: '内容理解（中文）',
        defaultQuestionCount: 9,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: '3 bài trung bình (500 chữ) với 3 câu mỗi bài.',
      },
      {
        id: 'n2_r12',
        code: '問題12',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu tổng hợp (A/B)',
        titleJa: '統合理解',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'So sánh quan điểm 2 văn bản A và B cùng chủ đề.',
      },
      {
        id: 'n2_r13',
        code: '問題13',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn dài',
        titleJa: '主張理解（長文）',
        defaultQuestionCount: 3,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'Bài luận dài ~900 chữ hỏi chủ trương tác giả.',
      },
      {
        id: 'n2_r14',
        code: '問題14',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Tìm kiếm thông tin',
        titleJa: '情報検索',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Phân tích bảng điều kiện/hướng dẫn dày đặc thông tin.',
      },
      {
        id: 'n2_l1',
        code: '問題1',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu nhiệm vụ (5 câu)',
        titleJa: '課題理解',
        defaultQuestionCount: 5,
        choiceCount: 4,
        hasImage: true,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Xác định bước hành động tiếp theo trong bối cảnh công sở/đời sống.',
      },
      {
        id: 'n2_l2',
        code: '問題2',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu điểm chính (6 câu)',
        titleJa: 'ポイント理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        preReadSeconds: 18,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Đọc trước 4 đáp án ngắn, nghe lý do hoặc yếu tố quyết định.',
      },
      {
        id: 'n2_l3',
        code: '問題3',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu khái quát (5 câu · Ẩn đề)',
        titleJa: '概要理解',
        defaultQuestionCount: 5,
        choiceCount: 4,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 2.2,
        characteristicNote: 'Không in đề. Nghe diễn giả trình bày/hội thoại dài và nắm chủ đề/chủ trương chính.',
      },
      {
        id: 'n2_l4',
        code: '問題4',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Ứng đáp nhanh (11 câu · Ẩn đề · 3 chọn)',
        titleJa: '即時応答',
        defaultQuestionCount: 11,
        choiceCount: 3,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 1.3,
        characteristicNote: 'Lưu ý: Ở N2–N1 không có tranh Mondai 発話表現; Mondai 4 là Ứng đáp nhanh (3 chọn, ẩn chữ).',
      },
      {
        id: 'n2_l5',
        code: '問題5',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Nghe tổng hợp (4 câu · 統合理解)',
        titleJa: '統合理解',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        audioMode: 'per_question',
        defaultWeight: 2.5,
        characteristicNote: 'Đoạn nghe dài nhiều phương án/nhân vật, so sánh điều kiện; thường có cụm 2 câu hỏi gắn 1 băng nghe.',
      },
    ],
  },

  N1: {
    level: 'N1',
    totalMinutes: 165,
    totalMaxScore: 180,
    totalPassScore: 100,
    listeningMondaiCount: 5,
    sessions: [
      {
        index: 1,
        code: 'vocab_grammar_reading',
        titleVi: 'Ca 1: Từ vựng – Ngữ pháp – Đọc hiểu',
        titleJa: '言語知識（文字・語彙・文法）・読解',
        durationMinutes: 110,
        description: 'N1 gộp 1 ca thi 110 phút (chú ý N1 không có phần thi riêng Cách viết Kanji như N5–N2). Khi chấm điểm tách riêng Kiến thức ngôn ngữ (60đ) và Đọc hiểu (60đ).',
      },
      {
        index: 2,
        code: 'listening',
        titleVi: 'Ca 2: Nghe hiểu (5 Mondai)',
        titleJa: '聴解',
        durationMinutes: 55,
        description: '5 Mondai chuẩn N1: M1 Nhiệm vụ, M2 Điểm chính, M3 Khái quát, M4 Ứng đáp nhanh (3 chọn), M5 Nghe tổng hợp (統合理解).',
      },
    ],
    scoringSections: [
      {
        id: 'language_knowledge',
        titleVi: 'Kiến thức ngôn ngữ (Từ vựng + Ngữ pháp)',
        titleJa: '言語知識（文字・語彙・文法）',
        categories: ['vocab', 'grammar'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'reading',
        titleVi: 'Đọc hiểu',
        titleJa: '読解',
        categories: ['reading'],
        maxScore: 60,
        cutoffScore: 19,
      },
      {
        id: 'listening',
        titleVi: 'Nghe hiểu',
        titleJa: '聴解',
        categories: ['listening'],
        maxScore: 60,
        cutoffScore: 19,
      },
    ],
    mondaiTemplates: [
      {
        id: 'n1_v1',
        code: '問題1',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách đọc Kanji',
        titleJa: '漢字読み',
        defaultQuestionCount: 6,
        choiceCount: 4,
        defaultWeight: 1,
        characteristicNote: 'Đọc Kanji nâng cao N1 (âm đọc ngoại lệ, Hán tự hiếm).',
      },
      {
        id: 'n1_v2',
        code: '問題2',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Điền từ theo ngữ cảnh',
        titleJa: '文脈規定',
        defaultQuestionCount: 7,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Từ Hán tự cao cấp, phó từ văn viết, quán dụng ngữ.',
      },
      {
        id: 'n1_v3',
        code: '問題3',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Từ đồng nghĩa',
        titleJa: '言い換え類義',
        defaultQuestionCount: 6,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Độ phân biệt sắc thái từ vựng rất cao.',
      },
      {
        id: 'n1_v4',
        code: '問題4',
        sessionIndex: 1,
        scoringCategory: 'vocab',
        titleVi: 'Cách dùng từ đúng',
        titleJa: '用法',
        defaultQuestionCount: 6,
        choiceCount: 4,
        defaultWeight: 1.4,
        characteristicNote: 'Đánh giá đúng hoàn cảnh sử dụng từ học thuật/báo chí.',
      },
      {
        id: 'n1_g5',
        code: '問題5',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp theo câu',
        titleJa: '文の文法1',
        defaultQuestionCount: 10,
        choiceCount: 4,
        defaultWeight: 1.2,
        characteristicNote: 'Mẫu câu trang trọng, văn viết cổ điển hiện đại hóa.',
      },
      {
        id: 'n1_g6',
        code: '問題6',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Sắp xếp câu ★',
        titleJa: '文の文法2（文の組み立て）',
        defaultQuestionCount: 5,
        choiceCount: 4,
        defaultWeight: 1.4,
        characteristicNote: 'Xếp câu đa tầng với nhiều mệnh đề định ngữ.',
      },
      {
        id: 'n1_g7',
        code: '問題7',
        sessionIndex: 1,
        scoringCategory: 'grammar',
        titleVi: 'Ngữ pháp trong đoạn văn',
        titleJa: '文章の文法',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 1.4,
        characteristicNote: 'Điền mẫu ngữ pháp mạch lập luận cao cấp.',
      },
      {
        id: 'n1_r8',
        code: '問題8',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn ngắn',
        titleJa: '内容理解（短文）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2,
        characteristicNote: 'Trích đoạn xã luận/triết học ngắn.',
      },
      {
        id: 'n1_r9',
        code: '問題9',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn trung',
        titleJa: '内容理解（中文）',
        defaultQuestionCount: 9,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: '3 bài phân tích sâu, câu hỏi suy luận gián tiếp.',
      },
      {
        id: 'n1_r10',
        code: '問題10',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu đoạn dài',
        titleJa: '内容理解（長文）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'Văn bản học thuật ~1000 chữ.',
      },
      {
        id: 'n1_r11',
        code: '問題11',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Đọc hiểu tổng hợp (A/B)',
        titleJa: '統合理解',
        defaultQuestionCount: 3,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'Đối chiếu lập trường 2 tác giả A & B.',
      },
      {
        id: 'n1_r12',
        code: '問題12',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Chủ trương tác giả (Trường văn)',
        titleJa: '主張理解（長文）',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 3,
        characteristicNote: 'Xác định luận điểm cốt lõi toàn bài.',
      },
      {
        id: 'n1_r13',
        code: '問題13',
        sessionIndex: 1,
        scoringCategory: 'reading',
        titleVi: 'Tìm kiếm thông tin',
        titleJa: '情報検索',
        defaultQuestionCount: 2,
        choiceCount: 4,
        hasSharedPassage: true,
        defaultWeight: 2.5,
        characteristicNote: 'Tra cứu bảng quy định/hồ sơ phức tạp.',
      },
      {
        id: 'n1_l1',
        code: '問題1',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu nhiệm vụ (6 câu)',
        titleJa: '課題理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        hasImage: true,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Tình huống thảo luận chuyên sâu, đổi kế hoạch phút chót.',
      },
      {
        id: 'n1_l2',
        code: '問題2',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu điểm chính (6 câu)',
        titleJa: 'ポイント理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        preReadSeconds: 20,
        audioMode: 'per_question',
        defaultWeight: 2,
        characteristicNote: 'Đọc trước 4 đáp án dài hơn, tập trung phân tích nguyên nhân/ý đồ.',
      },
      {
        id: 'n1_l3',
        code: '問題3',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Hiểu khái quát (6 câu · Ẩn đề)',
        titleJa: '概要理解',
        defaultQuestionCount: 6,
        choiceCount: 4,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 2.2,
        characteristicNote: 'Đoạn phát biểu/phỏng vấn học thuật tốc độ tự nhiên, ẩn toàn bộ văn bản khi thi.',
      },
      {
        id: 'n1_l4',
        code: '問題4',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Ứng đáp nhanh (13 câu · Ẩn đề · 3 chọn)',
        titleJa: '即時応答',
        defaultQuestionCount: 13,
        choiceCount: 3,
        hideStemDuringAudio: true,
        audioMode: 'per_question',
        defaultWeight: 1.3,
        characteristicNote: 'Câu thoại tốc độ cao với thành ngữ, kính ngữ, hàm ý từ chối khéo; chỉ có 3 đáp án.',
      },
      {
        id: 'n1_l5',
        code: '問題5',
        sessionIndex: 2,
        scoringCategory: 'listening',
        titleVi: 'Nghe tổng hợp (4 câu · 統合理解)',
        titleJa: '統合理解',
        defaultQuestionCount: 4,
        choiceCount: 4,
        hasSharedPassage: true,
        audioMode: 'per_question',
        defaultWeight: 2.5,
        characteristicNote: 'Thông tin đa chiều (4 lựa chọn sản phẩm/chính sách) kèm cụm câu hỏi liên hoàn.',
      },
    ],
  },
};

export function createExamScaffoldFromLevel(
  level: JlptLevel,
  title?: string
): JlptExamPackage {
  const spec = JLPT_LEVEL_SPECS[level];
  const nowIso = new Date().toISOString();
  const examId = `jlpt-${level.toLowerCase()}-${Date.now()}`;

  return {
    id: examId,
    title: title?.trim() || `Đề thi thử JLPT ${level}`,
    subtitle: '',
    level,
    kind: 'full_mock',
    status: 'draft',
    version: 1,
    sessions: spec.sessions.map((s) => ({ ...s })),
    mondaiList: spec.mondaiTemplates.map((m) => ({ ...m })),
    questions: [],
    passScore: spec.totalPassScore,
    totalMinutes: spec.totalMinutes,
    authorName: 'Ban Quản Trị',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function getScoringCategoryLabelVi(category: JlptScoringCategory): string {
  switch (category) {
    case 'vocab':
      return 'Từ vựng';
    case 'grammar':
      return 'Ngữ pháp';
    case 'reading':
      return 'Đọc hiểu';
    case 'listening':
      return 'Nghe hiểu';
  }
}

export type JlptImportScope = 'mondai' | 'session' | 'exam';
export type JlptPromptMode = 'extract' | 'generate';

export function getJlptPromptTemplate(
  level: JlptLevel,
  mondai: JlptMondaiDef,
  count = 5
): string {
  return getJlptScopedPromptTemplate({
    level,
    scope: 'mondai',
    mode: 'generate',
    mondai,
    count,
  });
}

export function getJlptScopedPromptTemplate(options: {
  level: JlptLevel;
  scope: JlptImportScope;
  mode: JlptPromptMode;
  mondai?: JlptMondaiDef | null;
  sessionIndex?: number;
  count?: number;
}): string {
  const { level, scope, mode, mondai, sessionIndex = 1, count = 10 } = options;
  const spec = JLPT_LEVEL_SPECS[level];
  const sessionInfo = spec.sessions.find((s) => s.index === sessionIndex);
  const sessionMondais = spec.mondaiTemplates.filter((m) => m.sessionIndex === sessionIndex);

  const markupRules = `QUY ƯỚC ĐỊNH DẠNG NGẮN GỌN (KHÔNG DÙNG THẺ HTML <ruby>/<u>):
- Furigana viết dạng: {漢字|ふりがな} (ví dụ: {特徴|とくちょう}, {建ち|たち}ました).
- Phần gạch chân viết dạng: [[từ gạch chân]] (có thể lồng ruby bên trong: [[{特徴|とくちょう}]]).`;

  const scopeHeader =
    scope === 'mondai' && mondai
      ? `Mục tiêu: Ca ${mondai.sessionIndex} · ${mondai.code} (${mondai.titleJa} — ${mondai.titleVi}). Số lựa chọn mỗi câu BẮT BUỘC: ${mondai.choiceCount} đáp án ("correctIndex" 0..${mondai.choiceCount - 1}).`
      : scope === 'session'
      ? `Mục tiêu: Toàn bộ Ca ${sessionIndex} (${sessionInfo?.titleVi || ''}) gồm các Mondai:
${sessionMondais.map((m) => `  - "${m.code}" (${m.titleVi}, ${m.choiceCount} lựa chọn, scoringCategory: "${m.scoringCategory}")`).join('\n')}`
      : `Mục tiêu: Toàn bộ đề thi JLPT ${level} gồm ${spec.sessions.length} ca thi:
${spec.mondaiTemplates.map((m) => `  - Ca ${m.sessionIndex} · "${m.code}" (${m.titleVi}, ${m.choiceCount} lựa chọn, scoringCategory: "${m.scoringCategory}")`).join('\n')}`;

  const taskInstruction =
    mode === 'extract'
      ? `Bạn là trợ lý bóc tách đề thi JLPT ${level} từ ảnh / PDF đề gốc. Hãy đọc kỹ từng câu hỏi trong tài liệu đính kèm, giữ nguyên văn tiếng Nhật, chuyển furigana sang {漢字|ふりがな} và phần gạch chân sang [[...]], điền đáp án đúng và giải thích ngắn gọn bằng tiếng Việt.`
      : `Bạn là chuyên gia ra đề thi JLPT ${level}. Hãy tạo ${scope === 'mondai' ? `${count} câu hỏi` : 'đầy đủ danh sách câu hỏi'} chuẩn kỳ thi thực tế cho phạm vi dưới đây.`;

  return `${taskInstruction}

${scopeHeader}

${markupRules}

Trả về DUY NHẤT một mảng JSON hợp lệ (không thêm chữ thừa ngoài JSON) theo cấu trúc:
[
  {
    "sessionIndex": ${mondai?.sessionIndex ?? sessionIndex},
    "mondaiCode": "${mondai?.code || sessionMondais[0]?.code || '問題1'}",
    "prompt": "Câu hỏi tiếng Nhật dùng [[gạch chân]] và {Kanji|kana}",
    "passageGroupId": "Mã nhóm nếu nhiều câu dùng chung 1 đoạn đọc hiểu (tùy chọn)",
    "passageTitle": "Tiêu đề đoạn văn (nếu có)",
    "passageText": "Nội dung bài đọc (nếu có)",
    "options": [${mondai?.choiceCount === 3 ? '"Đáp án 1", "Đáp án 2", "Đáp án 3"' : '"Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"'}],
    "correctIndex": 0,
    "script": "Lời thoại nghe hiểu nếu có (男：...\\n女：...)",
    "trapNote": "Bẫy đặc trưng cần tránh (tiếng Việt)",
    "explanation": "Giải thích chi tiết ngắn gọn bằng tiếng Việt"
  }
]`;
}

export interface BulkImportParseResult {
  questions: JlptQuestion[];
  warnings: string[];
  summaryByMondai?: Array<{ mondaiCode: string; titleVi: string; count: number }>;
  error?: string;
}

function matchTargetMondai(
  item: any,
  exam: JlptExamPackage,
  scope: JlptImportScope,
  defaultMondai?: JlptMondaiDef | null,
  defaultSessionIndex = 1
): JlptMondaiDef | null {
  if (scope === 'mondai' && defaultMondai) {
    return defaultMondai;
  }

  const candidateSession = Number(item?.sessionIndex || 0);
  const rawMondaiId = String(item?.mondaiId || '').trim();
  const rawMondaiCode = String(item?.mondaiCode || item?.mondai || '').trim();
  const rawCat = String(item?.scoringCategory || '').trim();

  const pool =
    scope === 'session'
      ? exam.mondaiList.filter((m) => m.sessionIndex === defaultSessionIndex)
      : exam.mondaiList;

  if (rawMondaiId) {
    const byId = pool.find((m) => m.id === rawMondaiId);
    if (byId) return byId;
  }

  if (rawMondaiCode) {
    const normCode = rawMondaiCode.replace(/\s+/g, '').toLowerCase();
    const bySessionAndCode = pool.find(
      (m) =>
        (!candidateSession || m.sessionIndex === candidateSession) &&
        m.code.replace(/\s+/g, '').toLowerCase() === normCode
    );
    if (bySessionAndCode) return bySessionAndCode;

    // Also match numeric "1" -> "問題1"
    const numOnly = normCode.replace(/[^\d]/g, '');
    if (numOnly) {
      const byNum = pool.find(
        (m) =>
          (!candidateSession || m.sessionIndex === candidateSession) &&
          (!rawCat || m.scoringCategory === rawCat) &&
          m.code.replace(/[^\d]/g, '') === numOnly
      );
      if (byNum) return byNum;
    }
  }

  if (rawCat) {
    const byCat = pool.find(
      (m) =>
        m.scoringCategory === rawCat &&
        (!candidateSession || m.sessionIndex === candidateSession)
    );
    if (byCat) return byCat;
  }

  return defaultMondai || pool[0] || exam.mondaiList[0] || null;
}

/**
 * Scoped Bulk Importer supporting:
 * - Single Mondai array/markdown
 * - Full Session JSON (auto-routes each item to the matching Mondai in that session)
 * - Full Exam JSON (auto-routes across all sessions & Mondais)
 */
export function parseJlptScopedBulkImport(
  rawInput: string,
  exam: JlptExamPackage,
  scope: JlptImportScope,
  targetMondai?: JlptMondaiDef | null,
  targetSessionIndex = 1,
  startOrderIndex = 1
): BulkImportParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      questions: [],
      warnings: [],
      error: 'Dán nội dung JSON hoặc Markdown để kiểm tra và nhập.',
    };
  }

  const warnings: string[] = [];
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (unfenced.startsWith('[') || unfenced.startsWith('{')) {
    try {
      const parsed = JSON.parse(unfenced);
      let rawList: any[] = [];

      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (Array.isArray(parsed?.questions)) {
        rawList = parsed.questions;
      } else if (parsed && typeof parsed === 'object') {
        // Support map object { "問題1": [...], "問題2": [...] }
        for (const [key, val] of Object.entries(parsed)) {
          if (Array.isArray(val)) {
            for (const sub of val) {
              if (sub && typeof sub === 'object') {
                rawList.push({ mondaiCode: key, ...sub });
              }
            }
          }
        }
      }

      if (rawList.length === 0) {
        return {
          questions: [],
          warnings: [],
          error: 'Không tìm thấy danh sách câu hỏi nào trong JSON.',
        };
      }

      const validQuestions: JlptQuestion[] = [];
      const countMap = new Map<string, { mondaiCode: string; titleVi: string; count: number }>();

      rawList.forEach((item, idx) => {
        const matchedMondai = matchTargetMondai(
          item,
          exam,
          scope,
          targetMondai,
          targetSessionIndex
        );
        if (!matchedMondai) {
          warnings.push(`Mục #${idx + 1} không xác định được Mondai đích.`);
          return;
        }

        const expectedChoices = matchedMondai.choiceCount;
        const prompt = String(item?.prompt || item?.question || '').trim();
        const rawOptions = Array.isArray(item?.options)
          ? item.options.map((o: any) => String(o ?? '').trim()).filter(Boolean)
          : [];

        if (!prompt && !matchedMondai.hideStemDuringAudio && !item?.script) {
          warnings.push(`Mục #${idx + 1} thiếu câu hỏi (prompt), đã bỏ qua.`);
          return;
        }
        if (rawOptions.length !== expectedChoices) {
          warnings.push(
            `Mục #${idx + 1} (${matchedMondai.code}) có ${rawOptions.length} lựa chọn (chuẩn là ${expectedChoices}).`
          );
          if (rawOptions.length < 2) return;
        }

        const normalizedOptions =
          rawOptions.length >= expectedChoices
            ? rawOptions.slice(0, expectedChoices)
            : [
                ...rawOptions,
                ...Array.from(
                  { length: expectedChoices - rawOptions.length },
                  (_, k) => `Lựa chọn ${rawOptions.length + k + 1}`
                ),
              ];

        const rawCorrect = Number(item?.correctIndex ?? item?.answerIndex ?? 0);
        const correctIndex =
          Number.isInteger(rawCorrect) &&
          rawCorrect >= 0 &&
          rawCorrect < normalizedOptions.length
            ? rawCorrect
            : 0;

        validQuestions.push({
          id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          sessionIndex: matchedMondai.sessionIndex,
          mondaiId: matchedMondai.id,
          mondaiCode: matchedMondai.code,
          orderInExam: startOrderIndex + validQuestions.length,
          scoringCategory: matchedMondai.scoringCategory,
          prompt: prompt || `(Câu nghe ${matchedMondai.code} #${idx + 1})`,
          promptSub: item?.promptSub ? String(item.promptSub).trim() : undefined,
          passageGroupId: item?.passageGroupId ? String(item.passageGroupId).trim() : undefined,
          passageTitle: item?.passageTitle ? String(item.passageTitle).trim() : undefined,
          passageText: item?.passageText ? String(item.passageText).trim() : undefined,
          imageUrl: item?.imageUrl ? String(item.imageUrl).trim() : undefined,
          audioUrl: item?.audioUrl ? String(item.audioUrl).trim() : undefined,
          preReadSeconds:
            typeof item?.preReadSeconds === 'number'
              ? item.preReadSeconds
              : matchedMondai.preReadSeconds,
          options: normalizedOptions,
          correctIndex,
          weight:
            Number(item?.weight) > 0
              ? Number(item.weight)
              : matchedMondai.defaultWeight || 1,
          script: item?.script ? String(item.script).trim() : undefined,
          trapNote: item?.trapNote ? String(item.trapNote).trim() : undefined,
          explanation: item?.explanation ? String(item.explanation).trim() : undefined,
        });

        const prev = countMap.get(matchedMondai.id) || {
          mondaiCode: `Ca ${matchedMondai.sessionIndex} · ${matchedMondai.code}`,
          titleVi: matchedMondai.titleVi,
          count: 0,
        };
        prev.count += 1;
        countMap.set(matchedMondai.id, prev);
      });

      if (validQuestions.length === 0) {
        return {
          questions: [],
          warnings,
          error: 'Không có câu hỏi hợp lệ nào sau khi kiểm tra.',
        };
      }

      return {
        questions: validQuestions,
        warnings,
        summaryByMondai: Array.from(countMap.values()),
      };
    } catch (err: any) {
      return {
        questions: [],
        warnings: [],
        error: `Lỗi cú pháp JSON: ${err?.message || 'Không thể phân tích JSON.'}`,
      };
    }
  }

  // Fallback Markdown block parser for active Mondai
  if (!targetMondai) {
    return {
      questions: [],
      warnings: [],
      error: 'Import nhiều Ca thi yêu cầu định dạng JSON.',
    };
  }
  return parseJlptBulkImport(rawInput, targetMondai, startOrderIndex);
}

/**
 * Single-Mondai convenience wrapper (keeps backward compatibility)
 */
export function parseJlptBulkImport(
  rawInput: string,
  mondai: JlptMondaiDef,
  startOrderIndex = 1
): BulkImportParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { questions: [], warnings: [], error: 'Vui lòng dán nội dung JSON hoặc Markdown trước khi kiểm tra.' };
  }

  const warnings: string[] = [];
  const expectedChoices = mondai.choiceCount;

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (unfenced.startsWith('[') || unfenced.startsWith('{')) {
    try {
      const parsed = JSON.parse(unfenced);
      const rawList: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.questions)
        ? parsed.questions
        : [];

      if (rawList.length === 0) {
        return {
          questions: [],
          warnings: [],
          error: 'Không tìm thấy mảng câu hỏi nào trong JSON.',
        };
      }

      const validQuestions: JlptQuestion[] = [];
      rawList.forEach((item, idx) => {
        const prompt = String(item?.prompt || item?.question || '').trim();
        const rawOptions = Array.isArray(item?.options)
          ? item.options.map((o: any) => String(o ?? '').trim()).filter(Boolean)
          : [];

        if (!prompt && !mondai.hideStemDuringAudio && !item?.script) {
          warnings.push(`Mục #${idx + 1} thiếu nội dung câu hỏi (prompt), đã bỏ qua.`);
          return;
        }
        if (rawOptions.length !== expectedChoices) {
          warnings.push(
            `Mục #${idx + 1} có ${rawOptions.length} lựa chọn (Mondai ${mondai.code} yêu cầu đúng ${expectedChoices} lựa chọn).`
          );
          if (rawOptions.length < 2) return;
        }

        const normalizedOptions =
          rawOptions.length >= expectedChoices
            ? rawOptions.slice(0, expectedChoices)
            : [
                ...rawOptions,
                ...Array.from(
                  { length: expectedChoices - rawOptions.length },
                  (_, k) => `Lựa chọn ${rawOptions.length + k + 1}`
                ),
              ];

        const rawCorrect = Number(item?.correctIndex ?? item?.answerIndex ?? 0);
        const correctIndex =
          Number.isInteger(rawCorrect) &&
          rawCorrect >= 0 &&
          rawCorrect < normalizedOptions.length
            ? rawCorrect
            : 0;

        validQuestions.push({
          id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          sessionIndex: mondai.sessionIndex,
          mondaiId: mondai.id,
          mondaiCode: mondai.code,
          orderInExam: startOrderIndex + validQuestions.length,
          scoringCategory: mondai.scoringCategory,
          prompt: prompt || `(Câu nghe ${mondai.code} #${idx + 1})`,
          promptSub: item?.promptSub ? String(item.promptSub).trim() : undefined,
          passageGroupId: item?.passageGroupId ? String(item.passageGroupId).trim() : undefined,
          passageTitle: item?.passageTitle ? String(item.passageTitle).trim() : undefined,
          passageText: item?.passageText ? String(item.passageText).trim() : undefined,
          imageUrl: item?.imageUrl ? String(item.imageUrl).trim() : undefined,
          audioUrl: item?.audioUrl ? String(item.audioUrl).trim() : undefined,
          preReadSeconds:
            typeof item?.preReadSeconds === 'number'
              ? item.preReadSeconds
              : mondai.preReadSeconds,
          options: normalizedOptions,
          correctIndex,
          weight: Number(item?.weight) > 0 ? Number(item.weight) : mondai.defaultWeight || 1,
          script: item?.script ? String(item.script).trim() : undefined,
          trapNote: item?.trapNote ? String(item.trapNote).trim() : undefined,
          explanation: item?.explanation ? String(item.explanation).trim() : undefined,
        });
      });

      if (validQuestions.length === 0) {
        return {
          questions: [],
          warnings,
          error: 'Không có câu hỏi hợp lệ nào sau khi kiểm tra định dạng.',
        };
      }

      return { questions: validQuestions, warnings };
    } catch (err: any) {
      return {
        questions: [],
        warnings: [],
        error: `Lỗi cú pháp JSON: ${err?.message || 'Không thể phân tích JSON.'}`,
      };
    }
  }

  const blocks = unfenced
    .split(/\n-{3,}\n|\n(?=(?:Q\d*|Câu\s*\d+)\s*[:.])/i)
    .map((b) => b.trim())
    .filter(Boolean);

  const parsedMdQuestions: JlptQuestion[] = [];
  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 3) return;

    const promptLines: string[] = [];
    const options: string[] = [];
    let correctIndex = 0;
    let explanation = '';
    let script = '';
    let trapNote = '';

    for (const line of lines) {
      const optMatch = /^(?:([A-D])|([1-4]))[.)\s]+(.+)$/i.exec(line);
      if (optMatch) {
        options.push(optMatch[3].trim());
        continue;
      }
      const ansMatch = /^(?:Đáp án|Answer|Correct)\s*[:：]\s*([A-D1-4])/i.exec(line);
      if (ansMatch) {
        const token = ansMatch[1].toUpperCase();
        const map: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
        correctIndex = map[token] ?? 0;
        continue;
      }
      const expMatch = /^(?:Giải thích|Explanation)\s*[:：]\s*(.+)$/i.exec(line);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }
      const trapMatch = /^(?:Bẫy|Trap)\s*[:：]\s*(.+)$/i.exec(line);
      if (trapMatch) {
        trapNote = trapMatch[1].trim();
        continue;
      }
      const scriptMatch = /^(?:Script|Lời thoại)\s*[:：]\s*(.+)$/i.exec(line);
      if (scriptMatch) {
        script = scriptMatch[1].trim();
        continue;
      }
      if (options.length === 0) {
        promptLines.push(line.replace(/^(?:Q\d*|Câu\s*\d+)\s*[:.]\s*/i, ''));
      }
    }

    if (options.length >= 2) {
      const sliced = options.slice(0, expectedChoices);
      if (sliced.length !== expectedChoices) {
        warnings.push(`Khối #${idx + 1} có ${sliced.length}/${expectedChoices} lựa chọn.`);
      }
      parsedMdQuestions.push({
        id: `q-md-${Date.now()}-${idx}`,
        sessionIndex: mondai.sessionIndex,
        mondaiId: mondai.id,
        mondaiCode: mondai.code,
        orderInExam: startOrderIndex + parsedMdQuestions.length,
        scoringCategory: mondai.scoringCategory,
        prompt: promptLines.join('\n') || `(Câu ${mondai.code} #${idx + 1})`,
        options: sliced,
        correctIndex: Math.min(correctIndex, sliced.length - 1),
        weight: mondai.defaultWeight || 1,
        explanation: explanation || undefined,
        trapNote: trapNote || undefined,
        script: script || undefined,
      });
    }
  });

  if (parsedMdQuestions.length === 0) {
    return {
      questions: [],
      warnings,
      error: 'Không nhận diện được cấu trúc câu hỏi JSON hoặc Markdown.',
    };
  }

  return { questions: parsedMdQuestions, warnings };
}
