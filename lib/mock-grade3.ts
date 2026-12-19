import type { NumericSubQuestion } from "./mock-grade2.ts";
import { normalizeNumericAnswer } from "./numeric.ts";
import { getQuestion } from "./questions.ts";
import { scoreField, scoreJournalEntry, summarizeFields, type EntryLine } from "./scoring.ts";

export const GRADE3_EXAM_TIME_SECONDS = 60 * 60;
export const GRADE3_PASSING_SCORE = 70;
export const JOURNAL_POINTS = 3;

export type Grade3ExamAnswers = {
  journals: Record<string, EntryLine[]>;
  numerics: Record<string, string>;
};

export type Grade3MockExamDefinition = {
  id: string;
  title: string;
  timeLimitSeconds: number;
  passingScore: number;
  section1JournalIds: string[];
  section2Title: string;
  section2Lead: string;
  section2Items: NumericSubQuestion[];
  section3Title: string;
  section3Lead: string;
  section3Items: NumericSubQuestion[];
};

function item(points: 4 | 5, id: string, label: string, prompt: string, expectedNumber: number, explanation: string): NumericSubQuestion {
  return { id, label, prompt, expectedNumber, explanation, unit: "円", points };
}

export const GRADE3_MOCK_EXAMS: Grade3MockExamDefinition[] = [
  {
    id: "g3-mock-01",
    title: "第1回：標準総合（補助簿・勘定記入／精算表・財務諸表）",
    timeLimitSeconds: GRADE3_EXAM_TIME_SECONDS,
    passingScore: GRADE3_PASSING_SCORE,
    section1JournalIds: ["q8", "q14", "q3", "q10", "q17", "q22", "q26", "q29", "q35", "q39", "q44", "q49", "q52", "q54", "q62"],
    section2Title: "補助簿・勘定記入",
    section2Lead: "以下の設問はそれぞれ独立している。各問に記載した取引以外はない。",
    section2Items: [
      item(4, "g3-01-s2-1", "得意先元帳", "A店の前月繰越は借方20,000円。当月の掛売上45,000円、売上返品3,000円、掛代金の回収50,000円。月末の売掛金残高はいくらか。", 12000,
        "返品と回収はともに売掛金の減少です。20,000＋45,000－3,000－50,000＝12,000円。"),
      item(4, "g3-01-s2-2", "仕入先元帳", "B店に対する月初の買掛金は64,000円。当月の仕入90,000円のうち30,000円は現金払い、残りは掛けとした。買掛金を55,000円支払った後の残高はいくらか。", 69000,
        "現金仕入を除いた60,000円を貸方に記入します。64,000＋60,000－55,000＝69,000円。"),
      item(4, "g3-01-s2-3", "小口現金出納帳", "定額資金前渡法で週初に30,000円を保有。交通費4,280円、通信費1,760円、消耗品費3,960円を支払った。週末に定額に戻すための補給額はいくらか。", 10000,
        "支出した分だけ補給します。4,280＋1,760＋3,960＝10,000円。"),
      item(4, "g3-01-s2-4", "受取手形勘定", "前月繰越は借方85,000円。当月に手形を120,000円受け取り、うち70,000円が満期に決済された。締切時に貸方へ記入する次月繰越額はいくらか。", 135000,
        "借方合計から決済額を引き、貸方の次月繰越で左右を一致させます。85,000＋120,000－70,000＝135,000円。"),
      item(4, "g3-01-s2-5", "当座預金勘定", "月初残高は借方96,000円。当月に売掛金を当座預金で回収し、小切手を振り出して買掛金72,000円を支払った。月末残高が借方159,000円なら、回収額はいくらか。", 135000,
        "月末残高に支払額を加え、月初残高を引きます。159,000＋72,000－96,000＝135,000円。"),
    ],
    section3Title: "精算表・財務諸表",
    section3Lead: `決算整理前残高試算表（単位は円）
借方　現金200,000、売掛金150,000、繰越商品80,000、備品300,000、仕入520,000、給料120,000、保険料24,000
貸方　買掛金100,000、貸倒引当金1,000、備品減価償却累計額60,000、資本金333,000、売上900,000

決算整理事項（会計期間は4月から翌3月までの1年。税金は考慮しない）
① 期末商品は100,000円。売上原価は仕入勘定で算定する。
② 売掛金の2%を貸倒引当金に設定する（差額補充法）。
③ 期首から使用中の備品は定額法、耐用年数5年、残存価額ゼロ、間接法で償却する。
④ 保険料は当期10月1日から1年分を一括払いした。`,
    section3Items: [
      item(5, "g3-01-s3-1", "精算表・仕入", "損益計算書欄の売上原価はいくらか。", 500000,
        "期首商品を加え、期末商品を除きます。80,000＋520,000－100,000＝500,000円。"),
      item(5, "g3-01-s3-2", "精算表・貸倒引当金", "修正記入欄の貸倒引当金繰入額はいくらか。", 2000,
        "必要額150,000×2%＝3,000円から設定済みの1,000円を引き、2,000円を繰り入れます。"),
      item(5, "g3-01-s3-3", "精算表・減価償却", "当期の減価償却費はいくらか。", 60000,
        "取得原価を耐用年数で割ります。300,000÷5＝60,000円。"),
      item(5, "g3-01-s3-4", "B/S・前払保険料", "翌期に繰り延べる保険料はいくらか。", 12000,
        "翌期4月から9月までの6か月分を資産に振り替えます。24,000×6÷12＝12,000円。"),
      item(5, "g3-01-s3-5", "P/L・売上総利益", "売上総利益はいくらか。", 400000,
        "売上高から売上原価を引きます。900,000－500,000＝400,000円。"),
      item(5, "g3-01-s3-6", "P/L・当期純利益", "当期純利益はいくらか。", 206000,
        "売上総利益から給料、当期の保険料、貸倒引当金繰入、減価償却費を引きます。400,000－120,000－12,000－2,000－60,000＝206,000円。"),
      item(5, "g3-01-s3-7", "B/S・資産合計", "貸倒引当金と減価償却累計額を控除した資産合計はいくらか。", 639000,
        "現金＋売掛金純額＋商品＋備品純額＋前払保険料です。200,000＋(150,000－3,000)＋100,000＋(300,000－120,000)＋12,000＝639,000円。"),
    ],
  },
  {
    id: "g3-mock-02",
    title: "第2回：決算重点（商品有高帳・伝票／決算整理後T/B・P/L・B/S）",
    timeLimitSeconds: GRADE3_EXAM_TIME_SECONDS,
    passingScore: GRADE3_PASSING_SCORE,
    section1JournalIds: ["q6", "q11", "q13", "q18", "q23", "q31", "q34", "q41", "q43", "q45", "q53", "q59", "q64", "q69", "q70"],
    section2Title: "商品有高帳・伝票",
    section2Lead: `問1から問3は同一商品の次の取引を用いる。
1日　前月繰越 40個（単価500円）
5日　仕入 60個（単価600円）
10日　売上 70個（単価900円）
20日　仕入 30個（単価640円）
問4と問5はそれぞれ独立した取引で、入金・出金・振替の3伝票制とする。`,
    section2Items: [
      item(4, "g3-02-s2-1", "先入先出法", "10日の払出金額はいくらか。", 38000,
        "古い商品から払い出すので、40×500＋30×600＝38,000円。売価は使いません。"),
      item(4, "g3-02-s2-2", "移動平均法", "10日の払出金額はいくらか。", 39200,
        "5日の平均単価は(40×500＋60×600)÷100＝560円。70×560＝39,200円を払い出します。"),
      item(4, "g3-02-s2-3", "移動平均法", "20日の仕入直後の在庫金額はいくらか。", 36000,
        "10日の残り30個に仕入分を加えます。30×560＋30×640＝36,000円。"),
      item(4, "g3-02-s2-4", "振替伝票", "商品84,000円を販売し、現金24,000円を受け取り残りは掛けとした。入金伝票の相手科目が売上のとき、振替伝票の売上額はいくらか。", 60000,
        "取引を現金売上と掛売上に分けています。振替伝票は掛売上分の84,000－24,000＝60,000円です。"),
      item(4, "g3-02-s2-5", "出金伝票", "商品96,000円を仕入れ、全額を掛仕入として振替伝票に記入した後、直ちに代金の4分の1を現金で支払った。出金伝票の金額はいくらか。", 24000,
        "出金伝票の相手科目は買掛金です。現金で支払った96,000÷4＝24,000円を記入します。"),
    ],
    section3Title: "決算整理後T/B・P/L・B/S",
    section3Lead: `決算整理前残高試算表（単位は円）
借方　普通預金340,000、売掛金200,000、繰越商品110,000、備品480,000、仕入690,000、給料180,000、支払家賃36,000
貸方　買掛金160,000、借入金300,000、貸倒引当金4,000、備品減価償却累計額72,000、資本金400,000、売上1,100,000

決算整理事項（会計期間は4月から翌3月までの1年。税金は考慮しない）
① 期末商品は90,000円。売上原価は仕入勘定で算定する。
② 売掛金の3%を貸倒引当金に設定する（差額補充法）。
③ 期首から使用中の備品は定額法、耐用年数10年、残存価額ゼロ、間接法で償却する。
④ 給料の未払額は10,000円。支払家賃のうち12,000円は翌期分である。
⑤ 借入金は当期10月1日に年利4%で借り入れた。利息は1年後に後払いとし、月割計算する。`,
    section3Items: [
      item(5, "g3-02-s3-1", "整理後T/B・仕入", "仕入勘定の借方残高はいくらか。", 710000,
        "期首商品＋当期仕入－期末商品で計算します。110,000＋690,000－90,000＝710,000円。"),
      item(5, "g3-02-s3-2", "整理後T/B・貸倒引当金", "貸倒引当金勘定の貸方残高はいくらか。", 6000,
        "必要額は200,000×3%＝6,000円。既存の4,000円に2,000円を追加します。"),
      item(5, "g3-02-s3-3", "整理後T/B・備品減価償却累計額", "備品減価償却累計額の貸方残高はいくらか。", 120000,
        "前期末までの累計額に当期償却額を加えます。72,000＋480,000÷10＝120,000円。"),
      item(5, "g3-02-s3-4", "決算整理・未払利息", "当期末の未払利息はいくらか。", 6000,
        "10月から3月までの6か月分を見越します。300,000×4%×6÷12＝6,000円。"),
      item(5, "g3-02-s3-5", "P/L・販売費及び一般管理費", "給料、支払家賃、貸倒引当金繰入、減価償却費の合計はいくらか。", 264000,
        "給料に未払分を加え、家賃から翌期分を除きます。(180,000＋10,000)＋(36,000－12,000)＋2,000＋48,000＝264,000円。"),
      item(5, "g3-02-s3-6", "P/L・当期純利益", "当期純利益はいくらか。", 120000,
        "売上高から売上原価、販売費及び一般管理費、支払利息を引きます。1,100,000－710,000－264,000－6,000＝120,000円。"),
      item(5, "g3-02-s3-7", "B/S・資産合計", "貸倒引当金と減価償却累計額を控除した資産合計はいくらか。", 996000,
        "普通預金＋売掛金純額＋商品＋備品純額＋前払家賃です。340,000＋(200,000－6,000)＋90,000＋(480,000－120,000)＋12,000＝996,000円。"),
    ],
  },
];

export function scoreGrade3MockExam(exam: Grade3MockExamDefinition, answers: Grade3ExamAnswers) {
  const journals = exam.section1JournalIds.map(id => {
    const question = getQuestion(id)!;
    const { reason } = scoreJournalEntry(answers.journals[id] ?? [], question.expected);
    return { ...scoreField(id, JOURNAL_POINTS, reason), explanation: question.explanation };
  });
  function numeric({ id, points, expectedNumber, explanation }: NumericSubQuestion) {
    const value = normalizeNumericAnswer(String(answers.numerics[id] ?? ""));
    const reason = value === null ? "invalid-number" : value === expectedNumber ? "correct" : "amount";
    return { ...scoreField(id, points, reason), explanation };
  }
  function section(id: string, label: string, fields: typeof journals) {
    const { earned, max } = summarizeFields(fields);
    return { id, label, earned, max, fields };
  }
  const sections = [
    section("sec1", "第1問", journals),
    section("sec2", "第2問", exam.section2Items.map(numeric)),
    section("sec3", "第3問", exam.section3Items.map(numeric)),
  ];
  const totalScore = sections.reduce((sum, section) => sum + section.earned, 0);
  const totalMax = sections.reduce((sum, section) => sum + section.max, 0);
  return { sections, totalScore, totalMax, passed: totalScore >= exam.passingScore };
}
