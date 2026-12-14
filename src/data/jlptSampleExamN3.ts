import { JLPT_LEVEL_SPECS } from './jlptExamTemplates';
import { JlptExamPackage, JlptQuestion } from '../types/jlptExam';

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Clean illustrative SVG for Listening Mondai 1 Q1 (4 labeled action scenes on a desk/office)
 */
const N3_L1_Q1_IMAGE = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
  <rect width="640" height="360" fill="#F8FAFC"/>
  <rect x="20" y="20" width="290" height="150" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="36" y="48" fill="#0F766E" font-family="sans-serif" font-size="18" font-weight="700">1</text>
  <rect x="95" y="55" width="120" height="72" rx="6" fill="#E2E8F0" stroke="#475569" stroke-width="2"/>
  <line x1="115" y1="78" x2="195" y2="78" stroke="#475569" stroke-width="2.5"/>
  <line x1="115" y1="94" x2="175" y2="94" stroke="#64748B" stroke-width="2"/>
  <path d="M188 106 L220 82 L226 89 L194 113 Z" fill="#0F766E"/>
  <text x="160" y="152" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="13" font-weight="600">資料をコピーする</text>

  <rect x="330" y="20" width="290" height="150" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="346" y="48" fill="#0F766E" font-family="sans-serif" font-size="18" font-weight="700">2</text>
  <rect x="425" y="54" width="100" height="70" rx="8" fill="#F1F5F9" stroke="#475569" stroke-width="2"/>
  <rect x="445" y="66" width="60" height="32" rx="4" fill="#CCFBF1" stroke="#0F766E" stroke-width="2"/>
  <circle cx="475" cy="112" r="5" fill="#475569"/>
  <text x="475" y="152" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="13" font-weight="600">先生にメールを送る</text>

  <rect x="20" y="190" width="290" height="150" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="36" y="218" fill="#0F766E" font-family="sans-serif" font-size="18" font-weight="700">3</text>
  <rect x="105" y="225" width="110" height="65" rx="6" fill="#FFFFFF" stroke="#475569" stroke-width="2"/>
  <rect x="105" y="225" width="110" height="20" rx="6" fill="#0F766E"/>
  <circle cx="135" cy="264" r="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
  <line x1="158" y1="264" x2="198" y2="264" stroke="#475569" stroke-width="2.5"/>
  <text x="160" y="322" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="13" font-weight="600">会議室を予約する</text>

  <rect x="330" y="190" width="290" height="150" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="346" y="218" fill="#0F766E" font-family="sans-serif" font-size="18" font-weight="700">4</text>
  <circle cx="455" cy="248" r="16" fill="#E2E8F0" stroke="#475569" stroke-width="2"/>
  <path d="M430 292 C430 272 480 272 480 292" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>
  <rect x="492" y="238" width="42" height="52" rx="4" fill="#FFFFFF" stroke="#0F766E" stroke-width="2"/>
  <line x1="500" y1="254" x2="526" y2="254" stroke="#0F766E" stroke-width="2"/>
  <line x1="500" y1="266" x2="522" y2="266" stroke="#64748B" stroke-width="2"/>
  <text x="475" y="322" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="13" font-weight="600">ホワイトボードを片付ける</text>
</svg>
`);

/**
 * Clean illustrative SVG for Listening Mondai 4 Q1 (Priority seat on train with elderly passenger)
 */
const N3_L4_Q1_IMAGE = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 340" fill="none">
  <rect width="600" height="340" fill="#F8FAFC"/>
  <rect x="24" y="24" width="552" height="292" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <!-- Train window -->
  <rect x="80" y="54" width="440" height="96" rx="10" fill="#E0F2FE" stroke="#94A3B8" stroke-width="2"/>
  <line x1="300" y1="54" x2="300" y2="150" stroke="#94A3B8" stroke-width="2"/>
  <!-- Priority sign -->
  <rect x="102" y="68" width="90" height="28" rx="6" fill="#0F766E"/>
  <text x="147" y="87" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="13" font-weight="700">優先席</text>
  <!-- Train bench -->
  <rect x="90" y="232" width="260" height="34" rx="6" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>
  <!-- Seated young person (Speaker at ~34%, ~55%) -->
  <circle cx="205" cy="176" r="22" fill="#CCFBF1" stroke="#0F766E" stroke-width="2.5"/>
  <path d="M174 232 C174 202 236 202 236 232 Z" fill="#0F766E"/>
  <text x="205" y="294" text-anchor="middle" fill="#0F766E" font-family="sans-serif" font-size="13" font-weight="700">あなた（座っている）</text>
  <!-- Standing elderly passenger with cane -->
  <circle cx="445" cy="148" r="22" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
  <path d="M416 236 C416 184 474 184 474 236 L468 272 L422 272 Z" fill="#FDE68A" stroke="#D97706" stroke-width="2"/>
  <line x1="484" y1="204" x2="484" y2="274" stroke="#78350F" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M484 204 C484 194 498 194 498 204" stroke="#78350F" stroke-width="3.5" stroke-linecap="round"/>
  <text x="448" y="294" text-anchor="middle" fill="#92400E" font-family="sans-serif" font-size="13" font-weight="700">お年寄り（立っている）</text>
</svg>
`);

/**
 * Clean illustrative SVG for Listening Mondai 4 Q2 (Wrong seat on airplane/shinkansen)
 */
const N3_L4_Q2_IMAGE = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 340" fill="none">
  <rect width="600" height="340" fill="#F8FAFC"/>
  <rect x="24" y="24" width="552" height="292" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <!-- Airplane cabin overhead -->
  <rect x="70" y="52" width="460" height="36" rx="8" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2"/>
  <text x="300" y="75" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="14" font-weight="700">座席番号：12A（窓側）</text>
  <!-- Seated stranger in 12A -->
  <rect x="130" y="182" width="90" height="84" rx="10" fill="#E2E8F0" stroke="#475569" stroke-width="2"/>
  <circle cx="175" cy="148" r="22" fill="#E2E8F0" stroke="#475569" stroke-width="2"/>
  <text x="175" y="290" text-anchor="middle" fill="#475569" font-family="sans-serif" font-size="13" font-weight="600">他の乗客</text>
  <!-- Standing passenger holding ticket 12A (Speaker at ~70%, ~45%) -->
  <circle cx="420" cy="144" r="22" fill="#CCFBF1" stroke="#0F766E" stroke-width="2.5"/>
  <path d="M390 250 C390 182 450 182 450 250 Z" fill="#0F766E"/>
  <rect x="348" y="182" width="46" height="28" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
  <text x="371" y="200" text-anchor="middle" fill="#92400E" font-family="sans-serif" font-size="11" font-weight="700">12A</text>
  <text x="420" y="290" text-anchor="middle" fill="#0F766E" font-family="sans-serif" font-size="13" font-weight="700">あなた（チケットを持っている）</text>
</svg>
`);

const N3_SPEC = JLPT_LEVEL_SPECS.N3;

const SAMPLE_QUESTIONS: JlptQuestion[] = [
  // ===================== CA 1: CHỮ – TỪ VỰNG (Session 1) =====================
  {
    id: 'n3-s1-v1-1',
    sessionIndex: 1,
    mondaiId: 'n3_v1',
    mondaiCode: '問題1',
    orderInExam: 1,
    scoringCategory: 'vocab',
    prompt: 'この {地域|ちいき}の [[特徴]] について {調|しら}べています。',
    promptSub: 'Chọn cách đọc đúng của từ được gạch chân.',
    options: ['とくちょう', 'とっきょう', 'どくちょう', 'とくしょう'],
    correctIndex: 0,
    weight: 1,
    trapNote: 'Bẫy âm đục (どく) và trường âm / âm bật hơi (ちょう vs しょう).',
    explanation: '特徴 (ĐẶC TRƯNG) đọc là とくちょう (tokuchō), mang nghĩa "đặc điểm nổi bật".',
  },
  {
    id: 'n3-s1-v1-2',
    sessionIndex: 1,
    mondaiId: 'n3_v1',
    mondaiCode: '問題1',
    orderInExam: 2,
    scoringCategory: 'vocab',
    prompt: '{駅|えき}の {前|まえ}に {新|あたら}しい {病院|びょういん}が [[建ちました]]。',
    promptSub: 'Chọn cách đọc đúng của từ được gạch chân.',
    options: ['たちました', 'てちました', 'おちました', 'もちました'],
    correctIndex: 0,
    weight: 1,
    trapNote: 'Phân biệt 建つ (たちます: được xây dựng) với 落ちる (おちます) và 持つ (もちます).',
    explanation: '建つ (KIẾN) đọc là たつ (trong câu là たちました), nghĩa là "được xây dựng nên".',
  },
  {
    id: 'n3-s1-v2-1',
    sessionIndex: 1,
    mondaiId: 'n3_v2',
    mondaiCode: '問題2',
    orderInExam: 3,
    scoringCategory: 'vocab',
    prompt: '{明日|あした}の {会議|かいぎ}の {準備|じゅんび}は もう [[かんりょう]] しましたか。',
    promptSub: 'Chọn chữ Kanji đúng với từ được gạch chân.',
    options: ['完了', '完料', '官僚', '観料'],
    correctIndex: 0,
    weight: 1,
    trapNote: 'Cả 完了 (hoàn tất) và 官僚 (quan liêu) đều đọc là かんりょう!',
    explanation: '完了 (HOÀN LIỄU) mang nghĩa "hoàn thành, hoàn tất". 官僚 là "quan chức/quan liêu".',
  },
  {
    id: 'n3-s1-v3-1',
    sessionIndex: 1,
    mondaiId: 'n3_v3',
    mondaiCode: '問題3',
    orderInExam: 4,
    scoringCategory: 'vocab',
    prompt: '{弟|おとうと}は {大学|だいがく}に {合格|ごうかく}して、とても （　　） そうだ。',
    promptSub: 'Chọn từ thích hợp nhất điền vào chỗ trống ( ).',
    options: ['うれし', 'かなし', 'きびし', 'めずらし'],
    correctIndex: 0,
    weight: 1.2,
    explanation: 'Đỗ đại học nên trông rất vui → うれしい bỏ い thành うれしそうだ.',
  },
  {
    id: 'n3-s1-v4-1',
    sessionIndex: 1,
    mondaiId: 'n3_v4',
    mondaiCode: '問題4',
    orderInExam: 5,
    scoringCategory: 'vocab',
    prompt: 'この パソコンは [[{操作|そうさ}]] が かんたんです。',
    promptSub: 'Chọn từ gần nghĩa nhất với từ được gạch chân.',
    options: ['つかいかた', 'なおしかた', 'つくりかた', 'えらびかた'],
    correctIndex: 0,
    weight: 1.2,
    explanation: '操作 (thao tác, vận hành) gần nghĩa nhất với つかいかた (cách sử dụng).',
  },
  {
    id: 'n3-s1-v5-1',
    sessionIndex: 1,
    mondaiId: 'n3_v5',
    mondaiCode: '問題5',
    orderInExam: 6,
    scoringCategory: 'vocab',
    prompt: 'Từ mục tiêu: [[{油断|ゆだん}]] — Chọn câu sử dụng đúng nghĩa và tự nhiên nhất.',
    options: [
      'かんたんな {問題|もんだい}だと {思|おも}って {油断|ゆだん}したら、まちがえて しまった。',
      'この {車|くるま}は {油断|ゆだん}が {切|き}れたので、ガソリンを {入|い}れましょう。',
      '{時間|じかん}が ないので、{油断|ゆだん}を {急|いそ}いで {終|お}わらせました。',
      'あしたの {天気|てんき}は {油断|ゆだん}に なりそうです。',
    ],
    correctIndex: 0,
    weight: 1.4,
    trapNote: '油断 (ゆだん: lơ là, chủ quan) dễ nhầm với từ có chữ 油 (dầu/xăng).',
    explanation: 'Câu 1 đúng chuẩn collocation 「油断する」 (chủ quan, mất cảnh giác nên làm sai).',
  },

  // ===================== CA 2: NGỮ PHÁP – ĐỌC HIỂU (Session 2) =====================
  {
    id: 'n3-s2-g1-1',
    sessionIndex: 2,
    mondaiId: 'n3_g1',
    mondaiCode: '問題1',
    orderInExam: 7,
    scoringCategory: 'grammar',
    prompt: '{部長|ぶちょう}は まだ {会議中|かいぎちゅう}（　　）、もうすぐ {終|お}わると {思|おも}います。',
    promptSub: 'Chọn ngữ pháp đúng điền vào chỗ trống ( ).',
    options: ['ですが', 'のに', 'ので', 'ながら'],
    correctIndex: 0,
    weight: 1.1,
    explanation: 'Trưởng phòng vẫn đang họp, nhưng tôi nghĩ sắp xong rồi → Dùng liên từ nối nhẹ nhàng ですが.',
  },
  {
    id: 'n3-s2-g1-2',
    sessionIndex: 2,
    mondaiId: 'n3_g1',
    mondaiCode: '問題1',
    orderInExam: 8,
    scoringCategory: 'grammar',
    prompt: '{日本|にほん}に {来|き}た（　　）の ころは、{日本語|にほんご}が ぜんぜん わかりませんでした。',
    promptSub: 'Chọn đáp án đúng nhất điền vào chỗ trống ( ).',
    options: ['ばかり', 'ところ', 'まま', 'うちに'],
    correctIndex: 0,
    weight: 1.1,
    trapNote: '〜たばかり có thể bổ nghĩa danh từ qua の (来たばかりのころ: hồi mới đến).',
    explanation: '「た + ばかりのころ」 diễn tả khoảng thời gian ngay sau khi vừa thực hiện hành động (hồi mới sang Nhật).',
  },
  {
    id: 'n3-s2-g2-1',
    sessionIndex: 2,
    mondaiId: 'n3_g2',
    mondaiCode: '問題2',
    orderInExam: 9,
    scoringCategory: 'grammar',
    prompt: 'この {町|まち}は、＿＿　＿＿　★　＿＿ すばらしい ところだ。',
    promptSub: 'Sắp xếp 4 mảnh ghép vào chỗ trống và chọn mảnh ở vị trí dấu sao ★.',
    options: ['もちろん', 'きれいだし、', '{交通|こうつう}も べんりで', '{景色|けしき}が'],
    correctIndex: 0,
    weight: 1.3,
    explanation: 'Trật tự hoàn chỉnh: 景色が (4) → きれいだし、(2) → もちろん (1 ★) → 交通も べんりで (3). Cụm 「Aし、もちろんB」 (Cảnh đẹp, và dĩ nhiên giao thông cũng tiện).',
  },
  {
    id: 'n3-s2-r4-1',
    sessionIndex: 2,
    mondaiId: 'n3_r4',
    mondaiCode: '問題4',
    orderInExam: 10,
    scoringCategory: 'reading',
    passageGroupId: 'n3-reading-short-email',
    passageTitle: 'メール：{社内図書館|しゃないとしょかん}の{返却|へんきゃく}について',
    passageText: `{社員|しゃいん}のみなさんへ

{来週|らいしゅう}の{月曜日|げつようび}から{水曜日|すいようび}まで、{社内図書館|しゃないとしょかん}のシステムを{入|い}れかえるため、{本|ほん}を{借|か}りることができません。
{現在|げんざい}{借|か}りている{本|ほん}がある{人|ひと}は、{今週|こんしゅう}の{金曜日|きんようび}までに{必|かなら}ず{返|かえ}してください。
なお、{返却|へんきゃく}ポストは 24{時間|じかん} {利用|りよう}できます。

{総務部|そうむぶ}　{田中|たなか}`,
    prompt: 'この メールで {田中|たなか}さんが いちばん {伝|つた}えたい ことは {何|なん}ですか。',
    options: [
      '{今|いま} {本|ほん}を {借|か}りている {人|ひと}は、{今週|こんしゅう}の {金曜日|きんようび}までに {本|ほん}を {返|かえ}してほしい。',
      '{来週|らいしゅう}の {月曜日|げつようび}から {水曜日|すいようび}まで、{返却|へんきゃく}ポストも {使|つか}えなくなる。',
      'システムを{入|い}れかえた あとは、24{時間|じかん} {本|ほん}を {借|か}りられるようになる。',
      '{今週|こんしゅう}の {金曜日|きんようび}までに {図書館|としょかん}へ {行|い}って、{新|あたら}しい {本|ほん}を {借|か}りてほしい。',
    ],
    correctIndex: 0,
    weight: 2,
    trapNote: 'Bẫy đọc lướt: 返却ポスト vẫn dùng được 24h, không phải bị khóa.',
    explanation: 'Đoạn email nhấn mạnh người đang mượn sách phải trả trước thứ Sáu tuần này (今週の金曜日までに必ず返してください).',
  },
  {
    id: 'n3-s2-r5-1',
    sessionIndex: 2,
    mondaiId: 'n3_r5',
    mondaiCode: '問題5',
    orderInExam: 11,
    scoringCategory: 'reading',
    passageGroupId: 'n3-reading-mid-essay',
    passageTitle: '{文章|ぶんしょう}：{朝|あさ}の10{分|ぷん}と{集中力|しゅうちゅうりょく}',
    passageText: `{最近|さいきん}、「{朝|あさ}、{会社|かいしゃ}に{着|つ}いてすぐメールをすべてチェックするのはよくない」という{意見|いけん}を よく {聞|き}く。
{朝一番|あさいちばん}は {頭|あたま}が いちばん すっきりしていて、{大切|たいせつ}な {仕事|しごと}を {考|かんが}えるのに {向|む}いている {時間|じかん}だからだ。
もし {朝|あさ}から たくさんの メールに {返事|へんじ}を {書|か}き{始|はじ}めると、それだけで {午前中|ごぜんちゅう}の {時間|じかん}が なくなってしまい、{本当|ほんとう}に {大事|だいじ}な {仕事|しごと}が {後回|あとまわ}しに なってしまう。
そこで {私|わたし}は、{出社後|しゅっしゃご}の {最初|さいしょ}の 30{分|ぷん}は メールを {見|み}ないで、その{日|ひ} {一番|いちばん} {大切|たいせつ}な {仕事|しごと}だけに {集中|しゅうちゅう}する ことにしている。`,
    prompt: '{筆者|ひっしゃ}は なぜ {出社|しゅっしゃ}してすぐ メールを {見|み}ないのですか。',
    options: [
      '{頭|あたま}が はっきりしている {朝|あさ}の{時間|じかん}を{使|つか}って、{大切|たいせつ}な {仕事|しごと}に {集中|しゅうちゅう}したいから。',
      '{午前中|ごぜんちゅう}は {会社|かいしゃ}の パソコンで メールを {送|おく}ることが できないから。',
      'メールの {数|かず}が {少|すく}なすぎて、{午後|ごご}から {返事|へんじ}を {書|か}けば {十分|じゅうぶん}だから。',
      '{他|ほか}の {社員|しゃいん}と {朝|あさ}の 30{分間|ぷんかん} {会議|かいぎ}を しなければ ならないから。',
    ],
    correctIndex: 0,
    weight: 2.5,
    explanation: 'Tác giả nói buổi sáng đầu óc tỉnh táo nhất, nên dành 30 phút đầu tập trung vào việc quan trọng thay vì sa đà trả lời email.',
  },
  {
    id: 'n3-s2-r5-2',
    sessionIndex: 2,
    mondaiId: 'n3_r5',
    mondaiCode: '問題5',
    orderInExam: 12,
    scoringCategory: 'reading',
    passageGroupId: 'n3-reading-mid-essay',
    passageTitle: '{文章|ぶんしょう}：{朝|あさ}の10{分|ぷん}と{集中力|しゅうちゅうりょく}',
    passageText: `{最近|さいきん}、「{朝|あさ}、{会社|かいしゃ}に{着|つ}いてすぐメールをすべてチェックするのはよくない」という{意見|いけん}を よく {聞|き}く。
{朝一番|あさいちばん}は {頭|あたま}が いちばん すっきりしていて、{大切|たいせつ}な {仕事|しごと}を {考|かんが}えるのに {向|む}いている {時間|じかん}だからだ。
もし {朝|あさ}から たくさんの メールに {返事|へんじ}を {書|か}き{始|はじ}めると、それだけで {午前中|ごぜんちゅう}の {時間|じかん}が なくなってしまい、{本当|ほんとう}に {大事|だいじ}な {仕事|しごと}が {後回|あとまわ}しに なってしまう。
そこで {私|わたし}は、{出社後|しゅっしゃご}の {最初|さいしょ}の 30{分|ぷん}は メールを {見|み}ないで、その{日|ひ} {一番|いちばん} {大切|たいせつ}な {仕事|しごと}だけに {集中|しゅうちゅう}する ことにしている。`,
    prompt: 'この {文章|ぶんしょう}の {内容|ないよう}と {合|あ}っている ものは どれですか。',
    options: [
      '{筆者|ひっしゃ}は、{朝|あさ} {会社|かいしゃ}に {着|つ}いて 30{分|ぷん}たってから メールを {確認|かくにん}している。',
      '{筆者|ひっしゃ}は、メールを {全|まった}く {書|か}かない ほうが よいと {考|かんが}えている。',
      '{筆者|ひっしゃ}は、{午後|ごご}の ほうが {朝|あさ}より {大切|たいせつ}な {仕事|しごと}を {考|かんが}えやすいと {思|おも}っている。',
      '{筆者|ひっしゃ}は、{出社前|しゅっしゃまえ}に {家|いえ}で メールを すべて チェックしている。',
    ],
    correctIndex: 0,
    weight: 2.5,
    explanation: '「最初の30分はメールを見ないで」 nghĩa là 30 phút đầu không xem email, sau đó mới kiểm tra.',
  },

  // ===================== CA 3: NGHE HIỂU 5 MONDAI CHUẨN N3 (Session 3) =====================
  // MONDAI 1 (Hiểu nhiệm vụ - Câu 1 có tranh minh họa)
  {
    id: 'n3-s3-l1-1',
    sessionIndex: 3,
    mondaiId: 'n3_l1',
    mondaiCode: '問題1',
    orderInExam: 13,
    scoringCategory: 'listening',
    prompt: '{女|おんな}の{学生|がくせい}と {男|おとこ}の{学生|がくせい}が {話|はな}しています。{男|おとこ}の{学生|がくせい}は [[これから まず]] {何|なに}を しますか。',
    promptSub: 'Nghe hội thoại và quan sát tranh 4 phương án hành động.',
    imageUrl: N3_L1_Q1_IMAGE,
    options: [
      '1. {資料|しりょう}を コピーする',
      '2. {先生|せんせい}に メールを {送|おく}る',
      '3. {会議室|かいぎしつ}を {予約|よやく}する',
      '4. ホワイトボードを {片付|かたづ}ける',
    ],
    correctIndex: 2,
    weight: 2,
    script: `女：先輩、明日の 発表会の 準備、どこまで 終わりましたか。
男：資料の コピーは さっき 全部 すませたよ。あとは 先生に 確認の メールを 送らないとね。
女：あ、先生への メールなら、私が もう 送っておきました。
男：えっ、ありがとう！じゃあ、次に 必要なのは……明日 使う 部屋かな。
女：そうですね。まだ 予約していないですよね。あと、ホワイトボードを 片付けるのも 必要ですね。
男：ホワイトボードは 部屋に 戻ってから 一緒に やろう。先に 事務室へ 行って 部屋の 予約を してくるよ。
質問：男の学生は これから まず 何を しますか。`,
    trapNote: 'Đủ cả 3 bẫy kinh điển N3 Mondai 1: ① Đã làm xong (コピーはすませた); ② Người khác làm hộ (メールは私が送っておきました); ③ Để sau làm cùng (戻ってから一緒にやろう).',
    explanation: 'Đáp án đúng là 3 (会議室を予約する). Nam nói "先に事務室へ行って部屋の予約をしてくるよ" (Đi đặt phòng trước tiên).',
  },
  {
    id: 'n3-s3-l1-2',
    sessionIndex: 3,
    mondaiId: 'n3_l1',
    mondaiCode: '問題1',
    orderInExam: 14,
    scoringCategory: 'listening',
    prompt: '{会社|かいしゃ}で {女|おんな}の{人|ひと}と {男|おとこ}の{人|ひと}が {話|はな}しています。{女|おんな}の{人|ひと}は [[この あと まず]] どこへ {行|い}きますか。',
    options: [
      '{駅前|えきまえ}の {郵便局|ゆうびんきょく}',
      '2{階|かい}の {会議室|かいぎしつ}',
      '{近|ちか}くの スーパー',
      '1{階|かい}の {受付|うけつけ}',
    ],
    correctIndex: 0,
    weight: 2,
    script: `女：課長、さきほど 頼まれた 資料を 1階の 受付に 置いてきました。
男：ありがとう。それと、お客様に 送る 荷物なんだけど、駅前の 郵便局から 送ってもらえる？
女：はい、わかりました。あ、でも 2階の 会議室で お茶の 準備も ありますよね。
男：お茶は 3時からだから まだ 大丈夫。郵便局は すぐ 行かないと 今日の 便に 間に合わないよ。その あとで スーパーで コーヒーを 買ってきて。
女：わかりました。すぐ 行ってきます。
質問：女の人は この あと まず どこへ 行きますか。`,
    trapNote: 'Bẫy thứ tự thời gian: 1階の受付 là đã đặt xong; 2階 và スーパー là việc để sau.',
    explanation: 'Đáp án đúng là 1 (駅前の郵便局) vì sếp giục gửi bưu phẩm trước cho kịp chuyến hôm nay.',
  },

  // MONDAI 2 (Hiểu điểm chính - Có thời gian đọc trước 4 đáp án ngắn)
  {
    id: 'n3-s3-l2-1',
    sessionIndex: 3,
    mondaiId: 'n3_l2',
    mondaiCode: '問題2',
    orderInExam: 15,
    scoringCategory: 'listening',
    preReadSeconds: 15,
    prompt: '{男|おとこ}の{人|ひと}は [[どうして]] {引|ひ}っ{越|こ}しを することに しましたか。',
    promptSub: 'Đọc trước 4 đáp án ngắn trước khi nghe câu chốt lý do.',
    options: [
      '{会社|かいしゃ}の {近|ちか}くに {住|す}みたいから',
      '{部屋|へや}の {家賃|やちん}が {高|たか}くなったから',
      '{駅|えき}の {近|ちか}くで {買|か}い{物|もの}に {便利|べんり}だから',
      '{部屋|へや}が せまくて {日当|ひあ}たりが {悪|わる}いから',
    ],
    correctIndex: 0,
    weight: 2,
    script: `女：鈴木さん、来月 引っ越すんですって？今の 部屋、駅の そばで すごく 便利じゃないですか。
男：ええ、買い物には 困らないし、家賃も 変わっていないんですけどね。
女：じゃあ、日当たりが よくないとか、せまいとか？
男：うーん、部屋自体は 広いほうなんですが、先月から 本社に 異動に なって、通勤に 1時間半も かかるようになったんです。毎日 満員電車は つらくて。
女：ああ、それで 職場の そばを 探したんですね。
質問：男の人は どうして 引っ越しを することに しましたか。`,
    trapNote: 'Bẫy liệt kê điều kiện giả: 女 đoán là nhà chật/tiền nhà tăng/gần ga tiện mua sắm nhưng đều bị bác bỏ.',
    explanation: 'Nam chuyển về trụ sở chính nên đi làm mất 1 tiếng rưỡi quá mệt → Muốn chuyển đến gần công ty (会社の近くに).',
  },

  // MONDAI 3 (Hiểu khái quát - Ẩn chữ hoàn toàn lúc nghe + Giấy nháp)
  {
    id: 'n3-s3-l3-1',
    sessionIndex: 3,
    mondaiId: 'n3_l3',
    mondaiCode: '問題3',
    orderInExam: 16,
    scoringCategory: 'listening',
    prompt: '{女|おんな}の{人|ひと}は [[{何|なに}について]] {話|はな}していますか。',
    promptSub: 'Mondai 3 ẩn chữ khi thi thật. Dùng Giấy nháp ghi ý chính đoạn hội thoại ~45 giây.',
    options: [
      'プラスチックごみを {減|へ}らす {工夫|くふう}',
      '{新|あたら}しい スーパーの {開店|かいてん} {予定|よてい}',
      'エコバッグの きれいな {洗|あら}い{方|かた}',
      '{料理|りょうり}の {材料|ざいりょう}を {安|やす}く {買|か}う {方法|ほうほう}',
    ],
    correctIndex: 0,
    weight: 2.2,
    script: `ラジオで 女の人が 話しています。
女：最近、スーパーで レジ袋が 有料に なってから、マイバッグを 持ち歩く 人が 増えましたね。でも、家の中を 見ると、野菜の 袋や お菓子の 包装など、プラスチックごみは まだまだ たくさん あります。そこで 私は 最近、量り売りの 店を 利用したり、マイボトルを 持って 出かけたり するように しています。小さな ことですが、一週間の ごみの 量が 半分に なりました。皆さんも できる ことから 始めてみませんか。
質問：女の人は 何について 話していますか。`,
    trapNote: 'Bẫy chi tiết cục bộ: có nhắc tới スーパー và マイバッグ nhưng đó chỉ là ví dụ mở đầu; chủ đề xuyên suốt là プラスチックごみを減らす工夫.',
    explanation: 'Đoạn độc thoại nói về các mẹo nhỏ hằng ngày để giảm rác thải nhựa (プラスチックごみを減らす工夫).',
  },

  // MONDAI 4 (Phản xạ giao tiếp - Tranh mũi tên chỉ người nói + 3 lựa chọn)
  {
    id: 'n3-s3-l4-1',
    sessionIndex: 3,
    mondaiId: 'n3_l4',
    mondaiCode: '問題4',
    orderInExam: 17,
    scoringCategory: 'listening',
    prompt: '{電車|でんしゃ}の{中|なか}で {席|せき}を ゆずりたいです。{何|なん}と{言|い}いますか。',
    promptSub: 'Quan sát tranh & mũi tên chỉ người nói. Chọn 1 trong 3 câu nói tự nhiên, đúng vai vế kính ngữ.',
    imageUrl: N3_L4_Q1_IMAGE,
    speakerArrow: {
      x: 34,
      y: 44,
      direction: 'down',
      label: 'Người nói',
    },
    options: [
      '1. よろしければ、こちらに どうぞ。',
      '2. ここに {座|すわ}って あげますよ。',
      '3. {私|わたし}は もう {降|お}りなければ いけません。',
    ],
    correctIndex: 0,
    weight: 1.8,
    script: `状況：電車で 優先席に 座っています。前に お年寄りが 立っています。席を ゆずるとき、何と言いますか。
1. よろしければ、こちらに どうぞ。
2. ここに 座って あげますよ。
3. 私は もう 降りなければ いけません。`,
    trapNote: 'Bẫy kính ngữ/sắc thái: 「〜てあげる」 nói với người lớn tuổi là thất lễ, bề trên.',
    explanation: 'Câu tự nhiên và lịch sự nhất khi nhường ghế cho người lớn tuổi là 「よろしければ、こちらにどうぞ」.',
  },
  {
    id: 'n3-s3-l4-2',
    sessionIndex: 3,
    mondaiId: 'n3_l4',
    mondaiCode: '問題4',
    orderInExam: 18,
    scoringCategory: 'listening',
    prompt: '{自分|じぶん}の {席|せき}に ほかの {人|ひと}が {座|すわ}っています。{何|なん}と{言|い}いますか。',
    promptSub: 'Quan sát tranh & mũi tên chỉ người nói. Chọn 1 trong 3 câu nói đúng phép lịch sự.',
    imageUrl: N3_L4_Q2_IMAGE,
    speakerArrow: {
      x: 70,
      y: 35,
      direction: 'down',
      label: 'Người nói',
    },
    options: [
      '1. すみません、そこは {私|わたし}の {席|せき}だと {思|おも}うんですが。',
      '2. {早|はや}く そこを どいて ください。',
      '3. どうして {私|わたし}の {席|せき}に {座|すわ}ったんですか。',
    ],
    correctIndex: 0,
    weight: 1.8,
    trapNote: 'Người Nhật luôn dùng câu rào đón mềm mỏng 「〜と思うんですが」 để tránh đối đầu trực tiếp khi nhắc nhầm ghế.',
    explanation: 'Lựa chọn 1 vừa rõ ràng vừa lịch sự nhẹ nhàng; lựa chọn 2 và 3 mang giọng ra lệnh hoặc trách móc.',
  },

  // MONDAI 5 (Ứng đáp nhanh - Không in đề + 3 lựa chọn)
  {
    id: 'n3-s3-l5-1',
    sessionIndex: 3,
    mondaiId: 'n3_l5',
    mondaiCode: '問題5',
    orderInExam: 19,
    scoringCategory: 'listening',
    prompt: '{女|おんな}：ねえ、{田中|たなか}さん、さっき {部長|ぶちょう}に {資料作|しりょうづく}りを {手伝わ|てつだわ}されたよ。',
    promptSub: 'Mondai 5 ẩn chữ hoàn toàn khi thi thật. Chọn câu đáp lại tự nhiên trong 3 phương án.',
    options: [
      '1. えっ、また？ たいへんだったね。',
      '2. {部長|ぶちょう}が {手伝|てつだ}ってくれて よかったね。',
      '3. じゃあ、{私|わたし}も {部長|ぶちょう}を {手伝わ|てつだわ}せよう。',
    ],
    correctIndex: 0,
    weight: 1.3,
    script: `女：ねえ、田中さん、さっき 部長に 資料作りを 手伝わされたよ。
1. えっ、また？ たいへんだったね。
2. 部長が 手伝ってくれて よかったね。
3. じゃあ、私も 部長を 手伝わせよう。`,
    trapNote: 'Bẫy ngữ pháp bị động sai khiến N3 「手伝わされた」 (bị bắt phải làm giúp chứ KHÔNG phải được trưởng phòng giúp đỡ!).',
    explanation: '手伝わされた = bị trưởng phòng bắt làm giúp tài liệu → Câu đáp cảm thông tự nhiên nhất là 1 (Ôi lại nữa à? Vất vả cho bạn rồi).',
  },
  {
    id: 'n3-s3-l5-2',
    sessionIndex: 3,
    mondaiId: 'n3_l5',
    mondaiCode: '問題5',
    orderInExam: 20,
    scoringCategory: 'listening',
    prompt: '{男|おとこ}：{今晩|こんばん}、みんなで {飲|の}みに{行|い}くんだけど、{一緒|いっしょ}に どう？',
    promptSub: 'Mondai 5 ẩn chữ hoàn toàn khi thi thật. Chọn cách từ chối khéo / đáp lại tự nhiên (3 chọn).',
    options: [
      '1. せっかくだけど、{今日|きょう}は ちょっと {用事|ようじ}が あって……。',
      '2. はい、お{誘|さそ}い いただき たいへんです。',
      '3. {飲|の}みに{行|い}く ことが できませんでした。',
    ],
    correctIndex: 0,
    weight: 1.3,
    script: `男：今晩、みんなで 飲みに行くんだけど、一緒に どう？
1. せっかくだけど、今日は ちょっと 用事が あって……。
2. はい、お誘い いただき たいへんです。
3. 飲みに行く ことが できませんでした。`,
    trapNote: 'Cách từ chối khéo chuẩn giao tiếp Nhật: 「せっかくだけど、〜ちょっと用事があって…」 (Cảm ơn đã rủ nhưng hôm nay mình có chút việc bận...).',
    explanation: 'Đáp án 1 là mẫu câu từ chối lịch sự tự nhiên nhất ở N3; đáp án 2 sai ngữ nghĩa, đáp án 3 sai thì quá khứ.',
  },
];

export const BUILTIN_SAMPLE_N3_EXAM: JlptExamPackage = {
  id: 'jlpt-n3-sample-official-01',
  title: 'Đề thi thử JLPT N3 — Đề mẫu 01',
  subtitle: '',
  level: 'N3',
  kind: 'full_mock',
  status: 'published',
  version: 1,
  sessions: N3_SPEC.sessions.map((s) => ({ ...s })),
  mondaiList: N3_SPEC.mondaiTemplates.map((m) => ({ ...m })),
  questions: SAMPLE_QUESTIONS,
  passScore: N3_SPEC.totalPassScore,
  totalMinutes: N3_SPEC.totalMinutes,
  authorName: 'Ban Quản Trị',
  createdAt: '2026-01-15T00:00:00.000Z',
  updatedAt: '2026-01-15T00:00:00.000Z',
  isBuiltinSample: true,
};
