import type { EntryLine } from "./scoring.ts";
import type { Attempt } from "./progress.ts";
import type { Difficulty } from "./questions.ts";

/**
 * 日商簿記2級（商業簿記・工業簿記）の頻出論点を網羅する学習用仕訳問題バンク。
 * 問題・解説・金額はすべて独自作成の学習用であり、合格を保証するものではありません。
 *
 * すべての expected は「借方合計 = 貸方合計」で内部整合し、使用する勘定科目は
 * GRADE2_ALL_ACCOUNTS に含まれます（tests/grade2.test.ts で検証）。
 */

export type Grade2Subject = "commercial" | "industrial";

export type Grade2CategoryKey =
  | "g2-merchandise"
  | "g2-bank"
  | "g2-notes"
  | "g2-securities"
  | "g2-fixed-assets"
  | "g2-provisions"
  | "g2-foreign"
  | "g2-tax"
  | "g2-equity"
  | "g2-consolidation"
  | "g2-ind-elements"
  | "g2-ind-overhead"
  | "g2-ind-department"
  | "g2-ind-job"
  | "g2-ind-process"
  | "g2-ind-standard"
  | "g2-ind-direct";

export type Grade2Question = {
  id: string;
  grade: "2";
  subject: Grade2Subject;
  category: Grade2CategoryKey;
  difficulty: Difficulty;
  label: string;
  prompt: string;
  hint: string;
  explanation: string;
  expected: EntryLine[];
  tags?: string[];
};

export type Grade2Category = {
  key: Grade2CategoryKey;
  subject: Grade2Subject;
  label: string;
  summary: string;
};

export const GRADE2_CATEGORIES: Grade2Category[] = [
  // ── 商業簿記（10カテゴリ） ─────────────────────────────────
  {
    key: "g2-merchandise",
    subject: "commercial",
    label: "商品売買・収益認識",
    summary: "契約資産・契約負債、返金負債、棚卸減耗損・商品評価損",
  },
  {
    key: "g2-bank",
    subject: "commercial",
    label: "現金預金・銀行勘定調整表",
    summary: "未渡小切手、連絡未通知、誤記入の修正仕訳",
  },
  {
    key: "g2-notes",
    subject: "commercial",
    label: "手形・電子記録債権",
    summary: "手形の割引・裏書譲渡、電子記録債権の譲渡",
  },
  {
    key: "g2-securities",
    subject: "commercial",
    label: "有価証券",
    summary: "売買目的・満期保有（償却原価法）・子会社・その他有価証券",
  },
  {
    key: "g2-fixed-assets",
    subject: "commercial",
    label: "固定資産・圧縮記帳・リース",
    summary: "定率法・生産高比例法、圧縮記帳、ファイナンス・リース",
  },
  {
    key: "g2-provisions",
    subject: "commercial",
    label: "引当金",
    summary: "退職給付引当金・賞与引当金・修繕引当金",
  },
  {
    key: "g2-foreign",
    subject: "commercial",
    label: "外貨建取引",
    summary: "取引発生時・決済時の為替差損益、期末換算替え",
  },
  {
    key: "g2-tax",
    subject: "commercial",
    label: "税金・税効果会計",
    summary: "法人税等の中間納付・確定納付、繰延税金資産・負債",
  },
  {
    key: "g2-equity",
    subject: "commercial",
    label: "純資産・株式発行・配当",
    summary: "新株発行と資本準備金、剰余金の配当と利益準備金",
  },
  {
    key: "g2-consolidation",
    subject: "commercial",
    label: "連結会計",
    summary: "資本連結（のれん・非支配株主持分）、未実現利益の消去",
  },
  // ── 工業簿記（7カテゴリ） ──────────────────────────────────
  {
    key: "g2-ind-elements",
    subject: "industrial",
    label: "費目別計算",
    summary: "材料費・労務費・経費の購入と直接費・間接費の消費",
  },
  {
    key: "g2-ind-overhead",
    subject: "industrial",
    label: "製造間接費・予定配賦",
    summary: "製造間接費の予定配賦、実際発生額との配賦差異",
  },
  {
    key: "g2-ind-department",
    subject: "industrial",
    label: "部門別計算",
    summary: "補助部門費の配賦、製造部門費の仕掛品への振替",
  },
  {
    key: "g2-ind-job",
    subject: "industrial",
    label: "個別原価計算・仕損",
    summary: "製造指図書の完成・販売、仕損品評価額の控除",
  },
  {
    key: "g2-ind-process",
    subject: "industrial",
    label: "総合原価計算",
    summary: "完成品総合原価の振替、工程別総合原価計算",
  },
  {
    key: "g2-ind-standard",
    subject: "industrial",
    label: "標準原価計算・差異分析",
    summary: "標準原価振替、材料費差異・労務費差異の会計処理",
  },
  {
    key: "g2-ind-direct",
    subject: "industrial",
    label: "直接原価計算・本社工場会計",
    summary: "本社勘定・工場勘定を用いた工場独立会計の仕訳",
  },
];

export const GRADE2_ACCOUNT_GROUPS: { label: string; accounts: string[] }[] = [
  {
    label: "資産（商業）",
    accounts: [
      "現金",
      "当座預金",
      "普通預金",
      "売掛金",
      "受取手形",
      "電子記録債権",
      "契約資産",
      "繰越商品",
      "売買目的有価証券",
      "満期保有目的債券",
      "子会社株式",
      "その他有価証券",
      "建物",
      "備品",
      "機械装置",
      "リース資産",
      "のれん",
      "仮払法人税等",
      "繰延税金資産",
      "未収入金",
    ],
  },
  {
    label: "負債（商業）",
    accounts: [
      "買掛金",
      "支払手形",
      "電子記録債務",
      "契約負債",
      "返金負債",
      "未払金",
      "未払配当金",
      "未払法人税等",
      "リース債務",
      "退職給付引当金",
      "修繕引当金",
      "賞与引当金",
      "繰延税金負債",
    ],
  },
  {
    label: "純資産（商業）",
    accounts: [
      "資本金",
      "資本準備金",
      "利益準備金",
      "繰越利益剰余金",
      "その他有価証券評価差額金",
      "非支配株主持分",
    ],
  },
  {
    label: "収益（商業）",
    accounts: [
      "売上",
      "受取利息",
      "有価証券利息",
      "有価証券評価益",
      "有価証券売却益",
      "国庫補助金受贈益",
      "為替差益",
    ],
  },
  {
    label: "費用・評価（商業）",
    accounts: [
      "仕入",
      "売上原価",
      "棚卸減耗損",
      "商品評価損",
      "手形売却損",
      "電子記録債権売却損",
      "有価証券評価損",
      "有価証券売却損",
      "減価償却費",
      "備品減価償却累計額",
      "機械装置減価償却累計額",
      "固定資産圧縮損",
      "退職給付費用",
      "修繕引当金繰入",
      "修繕費",
      "為替差損",
      "法人税、住民税及び事業税",
      "法人税等調整額",
      "支払利息",
    ],
  },
  {
    label: "工業簿記（製造・原価・本社工場）",
    accounts: [
      "材料",
      "賃金・給料",
      "製造間接費",
      "仕掛品",
      "第1工程仕掛品",
      "第2工程仕掛品",
      "製品",
      "仕損品",
      "切削部門費",
      "組立部門費",
      "動力部門費",
      "修繕部門費",
      "製造間接費配賦差異",
      "材料価格差異",
      "材料数量差異",
      "賃率差異",
      "作業時間差異",
      "原価差異",
      "本社",
      "工場",
    ],
  },
];

export const GRADE2_ALL_ACCOUNTS: string[] = GRADE2_ACCOUNT_GROUPS.flatMap(
  (group) => group.accounts,
);

const debit = (account: string, amount: string): EntryLine => ({
  side: "debit",
  account,
  amount,
});
const credit = (account: string, amount: string): EntryLine => ({
  side: "credit",
  account,
  amount,
});

export const grade2Questions: Grade2Question[] = [
  // ── 1. 商品売買・収益認識 ──────────────────────────────────
  {
    id: "g2-q01",
    grade: "2",
    subject: "commercial",
    category: "g2-merchandise",
    difficulty: "standard",
    label: "収益認識：契約負債の計上と売上振替",
    prompt:
      "顧客から手付金として受け取っていた契約負債 120,000円を含む商品 400,000円を引き渡し、残額は掛けとした。",
    hint: "商品の引き渡しにより履行義務を充足したため、契約負債を取り崩して総額を売上計上します。",
    explanation:
      "契約負債（負債）の減少を借方に、残額 280,000円を売掛金（資産）として借方に記帳し、貸方に売上 400,000円を計上します。",
    expected: [
      debit("契約負債", "120000"),
      debit("売掛金", "280000"),
      credit("売上", "400000"),
    ],
    tags: ["収益認識", "契約負債"],
  },
  {
    id: "g2-q02",
    grade: "2",
    subject: "commercial",
    category: "g2-merchandise",
    difficulty: "advanced",
    label: "決算整理：棚卸減耗損と商品評価損",
    prompt:
      "決算において、帳簿棚卸数量100個（原価@1,000円）、実地棚卸数量95個、正味売却価額@920円であった。棚卸減耗損と商品評価損を計上する（繰越商品から直接控除）。",
    hint: "棚卸減耗損＝(100−95)×1,000円。商品評価損＝(1,000−920)×実地95個で計算します。",
    explanation:
      "棚卸減耗損は5個×1,000円＝5,000円、商品評価損は@80円×実地95個＝7,600円となり、合計12,600円を繰越商品から減額します。",
    expected: [
      debit("棚卸減耗損", "5000"),
      debit("商品評価損", "7600"),
      credit("繰越商品", "12600"),
    ],
    tags: ["棚卸減耗損", "商品評価損", "決算整理"],
  },
  {
    id: "g2-q03",
    grade: "2",
    subject: "commercial",
    category: "g2-merchandise",
    difficulty: "advanced",
    label: "収益認識：割戻見込額（返金負債）",
    prompt:
      "商品 500,000円を掛けで販売した。なお、取引条件に基づき、当販売額の4%（20,000円）を後日割戻し（返金）する見込みである。",
    hint: "返金が見込まれる対価は売上とせず、返金負債として処理します。",
    explanation:
      "売掛金は請求額の500,000円を計上し、売上は返金見込額を控除した480,000円、割戻見込額20,000円は返金負債（負債）とします。",
    expected: [
      debit("売掛金", "500000"),
      credit("売上", "480000"),
      credit("返金負債", "20000"),
    ],
    tags: ["収益認識", "返金負債", "割戻"],
  },

  // ── 2. 現金預金・銀行勘定調整表 ────────────────────────────
  {
    id: "g2-q04",
    grade: "2",
    subject: "commercial",
    category: "g2-bank",
    difficulty: "standard",
    label: "銀行勘定調整表：未渡小切手の修正",
    prompt:
      "決算にあたり銀行勘定調整表を作成したところ、買掛金の支払いのため振り出した小切手 45,000円が仕入先に未渡しであることが判明した。",
    hint: "未渡小切手は企業側の修正仕訳が必要です。振り出し時の逆仕訳で当座預金と買掛金を戻します。",
    explanation:
      "小切手が未渡しのため支払いは完了していません。借方「当座預金」45,000円、貸方「買掛金」45,000円で修正します。",
    expected: [debit("当座預金", "45000"), credit("買掛金", "45000")],
    tags: ["銀行勘定調整表", "未渡小切手"],
  },
  {
    id: "g2-q05",
    grade: "2",
    subject: "commercial",
    category: "g2-bank",
    difficulty: "basic",
    label: "銀行勘定調整表：連絡未通知の振込",
    prompt:
      "銀行残高証明書を取り寄せたところ、得意先からの売掛金回収額 88,000円が当座預金口座に振り込まれていたが、当社に連絡未通知であった。",
    hint: "企業側の記帳漏れ（連絡未通知）なので、当座預金の増加と売掛金の減少を計上します。",
    explanation:
      "連絡未通知の入金は企業側で修正仕訳を行います。借方「当座預金」88,000円、貸方「売掛金」88,000円。",
    expected: [debit("当座預金", "88000"), credit("売掛金", "88000")],
    tags: ["銀行勘定調整表", "連絡未通知"],
  },

  // ── 3. 手形・電子記録債権 ──────────────────────────────────
  {
    id: "g2-q06",
    grade: "2",
    subject: "commercial",
    category: "g2-notes",
    difficulty: "standard",
    label: "受取手形の割引",
    prompt:
      "所有する約束手形 300,000円を取引銀行で割り引き、割引料 4,500円を差し引かれた手取額が当座預金口座に入金された。",
    hint: "割引料は「手形売却損」（費用）で処理します。",
    explanation:
      "受取手形 300,000円が減少し、手取額 295,500円が当座預金へ、割引料 4,500円を手形売却損として借方に計上します。",
    expected: [
      debit("当座預金", "295500"),
      debit("手形売却損", "4500"),
      credit("受取手形", "300000"),
    ],
    tags: ["手形割引", "手形売却損"],
  },
  {
    id: "g2-q07",
    grade: "2",
    subject: "commercial",
    category: "g2-notes",
    difficulty: "basic",
    label: "受取手形の裏書譲渡",
    prompt:
      "買掛金 180,000円の支払いのため、かねて得意先から受け取っていた約束手形 180,000円を裏書譲渡した。",
    hint: "買掛金（負債）が減少し、受取手形（資産）が減少します。",
    explanation:
      "他社振出の約束手形を裏書譲渡した場合、受取手形を貸方で減少させます。借方「買掛金」180,000円、貸方「受取手形」180,000円。",
    expected: [debit("買掛金", "180000"), credit("受取手形", "180000")],
    tags: ["裏書譲渡", "受取手形"],
  },
  {
    id: "g2-q08",
    grade: "2",
    subject: "commercial",
    category: "g2-notes",
    difficulty: "standard",
    label: "電子記録債権の譲渡（割引）",
    prompt:
      "保有する電子記録債権 250,000円を取引銀行へ譲渡し、譲渡手数料（割引料）3,000円を差し引かれた残額が当座預金に入金された。",
    hint: "電子記録債権の割引時の差額は「電子記録債権売却損」を使用します。",
    explanation:
      "借方「当座預金」247,000円・「電子記録債権売却損」3,000円、貸方「電子記録債権」250,000円となります。",
    expected: [
      debit("当座預金", "247000"),
      debit("電子記録債権売却損", "3000"),
      credit("電子記録債権", "250000"),
    ],
    tags: ["電子記録債権", "電子記録債権売却損"],
  },

  // ── 4. 有価証券 ────────────────────────────────────────────
  {
    id: "g2-q09",
    grade: "2",
    subject: "commercial",
    category: "g2-securities",
    difficulty: "basic",
    label: "売買目的有価証券の取得",
    prompt:
      "短期的な売買差益を得る目的でA社株式100株を1株 1,200円で購入し、購入手数料 2,000円とともに当座預金から支払った。",
    hint: "購入手数料などの付随費用は、有価証券の取得原価に含めます。",
    explanation:
      "株式代価 120,000円＋購入手数料 2,000円＝122,000円を売買目的有価証券の取得原価とします。",
    expected: [
      debit("売買目的有価証券", "122000"),
      credit("当座預金", "122000"),
    ],
    tags: ["売買目的有価証券", "付随費用"],
  },
  {
    id: "g2-q10",
    grade: "2",
    subject: "commercial",
    category: "g2-securities",
    difficulty: "standard",
    label: "売買目的有価証券の期末評価",
    prompt:
      "決算において、帳簿価額 122,000円の売買目的有価証券の時価が 135,000円であった。期末評価の仕訳を行う。",
    hint: "売買目的有価証券は時価評価し、評価差額は当期の損益（有価証券評価益／損）にします。",
    explanation:
      "時価 135,000円 − 帳簿価額 122,000円 ＝ 13,000円の評価益を計上します。借方「売買目的有価証券」13,000円、貸方「有価証券評価益」13,000円。",
    expected: [
      debit("売買目的有価証券", "13000"),
      credit("有価証券評価益", "13000"),
    ],
    tags: ["売買目的有価証券", "時価評価"],
  },
  {
    id: "g2-q11",
    grade: "2",
    subject: "commercial",
    category: "g2-securities",
    difficulty: "standard",
    label: "満期保有目的債券：償却原価法（定額法）",
    prompt:
      "期首に額面 1,000,000円、償還期間5年の社債を 970,000円で満期保有目的で取得した。第1期末の償却原価法（定額法）による仕訳を行う。",
    hint: "金利調整差額（1,000,000−970,000＝30,000円）を5年で均等配分し、有価証券利息に計上します。",
    explanation:
      "1年あたりの償却額は 30,000円 ÷ 5年 ＝ 6,000円。借方「満期保有目的債券」6,000円、貸方「有価証券利息」6,000円。",
    expected: [
      debit("満期保有目的債券", "6000"),
      credit("有価証券利息", "6000"),
    ],
    tags: ["満期保有目的債券", "償却原価法"],
  },
  {
    id: "g2-q12",
    grade: "2",
    subject: "commercial",
    category: "g2-securities",
    difficulty: "advanced",
    label: "その他有価証券の期末評価（全部純資産直入法）",
    prompt:
      "決算において、取得原価 200,000円のその他有価証券の時価が 225,000円であった。全部純資産直入法（税効果は考慮しない）で評価替えを行う。",
    hint: "その他有価証券の評価差額は損益にせず、純資産の「その他有価証券評価差額金」で処理します。",
    explanation:
      "差額 25,000円を純資産の部に直接計上します。借方「その他有価証券」25,000円、貸方「その他有価証券評価差額金」25,000円。",
    expected: [
      debit("その他有価証券", "25000"),
      credit("その他有価証券評価差額金", "25000"),
    ],
    tags: ["その他有価証券", "全部純資産直入法"],
  },

  // ── 5. 固定資産・圧縮記帳・リース ──────────────────────────
  {
    id: "g2-q13",
    grade: "2",
    subject: "commercial",
    category: "g2-fixed-assets",
    difficulty: "standard",
    label: "定率法による減価償却（間接法）",
    prompt:
      "取得原価 500,000円、前期末減価償却累計額 100,000円の機械装置について、定率法（償却率20%）により当期分の減価償却を間接法で行う。",
    hint: "定率法は「未償却残高（取得原価 − 減価償却累計額）× 償却率」で計算します。",
    explanation:
      "未償却残高は 500,000 − 100,000 ＝ 400,000円。これに償却率20%を掛けた 80,000円が減価償却費となります。",
    expected: [
      debit("減価償却費", "80000"),
      credit("機械装置減価償却累計額", "80000"),
    ],
    tags: ["定率法", "減価償却"],
  },
  {
    id: "g2-q14",
    grade: "2",
    subject: "commercial",
    category: "g2-fixed-assets",
    difficulty: "standard",
    label: "国庫補助金による圧縮記帳（直接減額方式）",
    prompt:
      "国庫補助金 400,000円と自己資金 600,000円で購入した機械装置 1,000,000円について、直接減額方式により国庫補助金相当額の圧縮記帳を行う。",
    hint: "借方に「固定資産圧縮損」、貸方に該当固定資産を直接減額します。",
    explanation:
      "国庫補助金受贈益と同額の固定資産圧縮損 400,000円を計上し、機械装置の帳簿価額を直接 400,000円減額します。",
    expected: [
      debit("固定資産圧縮損", "400000"),
      credit("機械装置", "400000"),
    ],
    tags: ["圧縮記帳", "国庫補助金"],
  },
  {
    id: "g2-q15",
    grade: "2",
    subject: "commercial",
    category: "g2-fixed-assets",
    difficulty: "advanced",
    label: "ファイナンス・リース取引（開始時・利子抜き法）",
    prompt:
      "所有権移転外ファイナンス・リース契約を締結した。リース料総額は 550,000円（5年）、見積現金購入価額は 500,000円である。利子抜き法で契約時の仕訳を行う。",
    hint: "利子抜き法では見積現金購入価額（元本部分）でリース資産・リース債務を計上します。",
    explanation:
      "元本相当額 500,000円でリース資産とリース債務を両建て計上します。借方「リース資産」500,000円、貸方「リース債務」500,000円。",
    expected: [debit("リース資産", "500000"), credit("リース債務", "500000")],
    tags: ["リース取引", "利子抜き法"],
  },

  // ── 6. 引当金 ──────────────────────────────────────────────
  {
    id: "g2-q16",
    grade: "2",
    subject: "commercial",
    category: "g2-provisions",
    difficulty: "basic",
    label: "退職給付引当金の繰入",
    prompt:
      "決算において、当期負担分の退職給付費用 150,000円を退職給付引当金として計上する。",
    hint: "借方は「退職給付費用」（費用）、貸方は「退職給付引当金」（負債）です。",
    explanation:
      "将来の退職金支払いに備え、当期発生分を費用計上します。借方「退職給付費用」150,000円、貸方「退職給付引当金」150,000円。",
    expected: [
      debit("退職給付費用", "150000"),
      credit("退職給付引当金", "150000"),
    ],
    tags: ["退職給付引当金", "決算整理"],
  },
  {
    id: "g2-q17",
    grade: "2",
    subject: "commercial",
    category: "g2-provisions",
    difficulty: "standard",
    label: "修繕引当金の取り崩し（超過額あり）",
    prompt:
      "建物の定期修繕を行い、代金 320,000円を当座預金から支払った。なお、修繕引当金の残高は 250,000円である。",
    hint: "修繕引当金残高 250,000円を優先的に取り崩し、不足額を修繕費（費用）にします。",
    explanation:
      "修繕引当金 250,000円を取り崩し、超過額 70,000円を当期の修繕費として計上します。",
    expected: [
      debit("修繕引当金", "250000"),
      debit("修繕費", "70000"),
      credit("当座預金", "320000"),
    ],
    tags: ["修繕引当金", "修繕費"],
  },

  // ── 7. 外貨建取引 ──────────────────────────────────────────
  {
    id: "g2-q18",
    grade: "2",
    subject: "commercial",
    category: "g2-foreign",
    difficulty: "standard",
    label: "外貨建売掛金の回収と為替差益",
    prompt:
      "米国の得意先に対する売掛金 1,000ドル（取引発生時レート 1ドル＝145円）が当座預金口座に入金された。入金時のレートは 1ドル＝150円であった。",
    hint: "入金額 150,000円と売掛金帳簿価額 145,000円の差額は「為替差益」です。",
    explanation:
      "当座預金は 1,000ドル×150円＝150,000円増加、売掛金は 145,000円減少し、差額 5,000円を為替差益とします。",
    expected: [
      debit("当座預金", "150000"),
      credit("売掛金", "145000"),
      credit("為替差益", "5000"),
    ],
    tags: ["外貨建取引", "為替差益"],
  },
  {
    id: "g2-q19",
    grade: "2",
    subject: "commercial",
    category: "g2-foreign",
    difficulty: "standard",
    label: "外貨建買掛金の期末換算替え",
    prompt:
      "決算日現在、外貨建買掛金 2,000ドル（取引時レート 1ドル＝148円）が残っている。決算日レートは 1ドル＝152円であった。",
    hint: "買掛金（負債）が決算日レートで増加するため、為替差損が発生します。",
    explanation:
      "2,000ドル × (152円 − 148円) ＝ 8,000円の負債増加となり、借方「為替差損」8,000円、貸方「買掛金」8,000円となります。",
    expected: [debit("為替差損", "8000"), credit("買掛金", "8000")],
    tags: ["外貨建取引", "決算日レート", "為替差損"],
  },

  // ── 8. 税金・税効果会計 ────────────────────────────────────
  {
    id: "g2-q20",
    grade: "2",
    subject: "commercial",
    category: "g2-tax",
    difficulty: "standard",
    label: "法人税等の決算整理（中間納付控除）",
    prompt:
      "決算において、当期の法人税・住民税および事業税の確定額が 420,000円と算定された。なお、中間納付額（仮払法人税等）が 180,000円ある。",
    hint: "確定額を費用計上し、仮払法人税等を相殺した残額を未払法人税等とします。",
    explanation:
      "借方「法人税、住民税及び事業税」420,000円、貸方「仮払法人税等」180,000円・「未払法人税等」240,000円。",
    expected: [
      debit("法人税、住民税及び事業税", "420000"),
      credit("仮払法人税等", "180000"),
      credit("未払法人税等", "240000"),
    ],
    tags: ["法人税等", "中間納付"],
  },
  {
    id: "g2-q21",
    grade: "2",
    subject: "commercial",
    category: "g2-tax",
    difficulty: "advanced",
    label: "税効果会計：繰延税金資産の計上",
    prompt:
      "決算において、将来減算一時差異（貸倒引当金繰入限度超過額）100,000円に対して税効果会計を適用する。法定実効税率は30%である。",
    hint: "将来減算一時差異 × 実効税率 ＝ 繰延税金資産（借方）、相手科目は「法人税等調整額」（貸方）です。",
    explanation:
      "100,000円 × 30% ＝ 30,000円。借方「繰延税金資産」30,000円、貸方「法人税等調整額」30,000円。",
    expected: [
      debit("繰延税金資産", "30000"),
      credit("法人税等調整額", "30000"),
    ],
    tags: ["税効果会計", "繰延税金資産", "法人税等調整額"],
  },

  // ── 9. 純資産・株式発行・配当 ──────────────────────────────
  {
    id: "g2-q22",
    grade: "2",
    subject: "commercial",
    category: "g2-equity",
    difficulty: "standard",
    label: "増資：新株発行と資本準備金（最低限度額）",
    prompt:
      "新株 100株を1株 10,000円で発行し、全額の払込みを受けて当座預金に預け入れた。会社法規定の最低限度額を資本金とし、残額を資本準備金とする。",
    hint: "会社法では払込金額の2分の1以上を資本金とします（最低限度額＝50%）。",
    explanation:
      "払込総額 1,000,000円のうち半額の 500,000円を資本金、残額 500,000円を資本準備金とします。",
    expected: [
      debit("当座預金", "1000000"),
      credit("資本金", "500000"),
      credit("資本準備金", "500000"),
    ],
    tags: ["新株発行", "資本準備金"],
  },
  {
    id: "g2-q23",
    grade: "2",
    subject: "commercial",
    category: "g2-equity",
    difficulty: "standard",
    label: "剰余金の配当と利益準備金の積立",
    prompt:
      "株主総会で、繰越利益剰余金から配当金 300,000円を支払うこと、および会社法規定の利益準備金（配当金の1/10）を積み立てることが決議された（資本金の1/4上限には達していない）。",
    hint: "配当金の1/10（30,000円）を利益準備金に積み立て、合計 330,000円を繰越利益剰余金から減額します。",
    explanation:
      "借方「繰越利益剰余金」330,000円、貸方「未払配当金」300,000円・「利益準備金」30,000円。",
    expected: [
      debit("繰越利益剰余金", "330000"),
      credit("未払配当金", "300000"),
      credit("利益準備金", "30000"),
    ],
    tags: ["剰余金の配当", "利益準備金"],
  },

  // ── 10. 連結会計 ───────────────────────────────────────────
  {
    id: "g2-q24",
    grade: "2",
    subject: "commercial",
    category: "g2-consolidation",
    difficulty: "advanced",
    label: "連結修正仕訳：支配獲得日の資本連結",
    prompt:
      "P社はS社（資本金 500,000円、繰越利益剰余金 100,000円）の発行済株式の80%を 520,000円で取得し支配を獲得した。支配獲得日の連結修正仕訳を行う。",
    hint: "S社純資産600,000円のうち20%が非支配株主持分（120,000円）。取得原価520,000円と親会社持分480,000円の差額が「のれん」です。",
    explanation:
      "借方「資本金」500,000円・「繰越利益剰余金」100,000円・「のれん」40,000円、貸方「子会社株式」520,000円・「非支配株主持分」120,000円。",
    expected: [
      debit("資本金", "500000"),
      debit("繰越利益剰余金", "100000"),
      debit("のれん", "40000"),
      credit("子会社株式", "520000"),
      credit("非支配株主持分", "120000"),
    ],
    tags: ["連結会計", "資本連結", "のれん", "非支配株主持分"],
  },
  {
    id: "g2-q25",
    grade: "2",
    subject: "commercial",
    category: "g2-consolidation",
    difficulty: "advanced",
    label: "連結修正仕訳：期末商品の未実現利益消去",
    prompt:
      "P社がS社に販売した商品のうち、期末時点でS社に 100,000円分が売れ残っている。P社の売上総利益率は20%である。ダウンストリームの未実現利益消去の連結修正仕訳を行う（繰越商品を使用）。",
    hint: "未実現利益＝100,000円×20%＝20,000円。売上原価を増やし、期末商品（繰越商品）を減らします。",
    explanation:
      "借方「売上原価」20,000円、貸方「繰越商品」20,000円により、連結グループ内の未実現利益を消去します。",
    expected: [debit("売上原価", "20000"), credit("繰越商品", "20000")],
    tags: ["連結会計", "未実現利益"],
  },

  // ── 11. 工業簿記：費目別計算 ───────────────────────────────
  {
    id: "g2-q26",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-elements",
    difficulty: "basic",
    label: "材料の購入（引取運賃込み）",
    prompt:
      "素材 200,000円を掛けで購入し、引取運賃 12,000円は現金で支払った。",
    hint: "引取運賃などの外部材料副費は材料の取得原価に含めます。",
    explanation:
      "材料は購入代価 200,000円＋引取運賃 12,000円＝212,000円。借方「材料」212,000円、貸方「買掛金」200,000円・「現金」12,000円。",
    expected: [
      debit("材料", "212000"),
      credit("買掛金", "200000"),
      credit("現金", "12000"),
    ],
    tags: ["費目別計算", "材料費"],
  },
  {
    id: "g2-q27",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-elements",
    difficulty: "basic",
    label: "材料の消費（直接材料費と間接材料費）",
    prompt:
      "当月の材料消費高は、直接材料費 160,000円、間接材料費 35,000円であった。",
    hint: "直接費は「仕掛品」へ、間接費は「製造間接費」へ振り替えます。",
    explanation:
      "借方「仕掛品」160,000円・「製造間接費」35,000円、貸方「材料」195,000円。",
    expected: [
      debit("仕掛品", "160000"),
      debit("製造間接費", "35000"),
      credit("材料", "195000"),
    ],
    tags: ["費目別計算", "仕掛品", "製造間接費"],
  },
  {
    id: "g2-q28",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-elements",
    difficulty: "basic",
    label: "労務費の消費（直接労務費と間接労務費）",
    prompt:
      "当月の賃金消費高は、直接工の直接作業分 240,000円、直接工の間接作業および間接工賃金 90,000円であった。",
    hint: "直接労務費は「仕掛品」、間接労務費は「製造間接費」に振り替え、貸方は「賃金・給料」とします。",
    explanation:
      "借方「仕掛品」240,000円・「製造間接費」90,000円、貸方「賃金・給料」330,000円。",
    expected: [
      debit("仕掛品", "240000"),
      debit("製造間接費", "90000"),
      credit("賃金・給料", "330000"),
    ],
    tags: ["費目別計算", "労務費"],
  },

  // ── 12. 工業簿記：製造間接費・予定配賦 ─────────────────────
  {
    id: "g2-q29",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-overhead",
    difficulty: "basic",
    label: "製造間接費の予定配賦",
    prompt:
      "当月の直接作業時間は 400時間であった。予定配賦率 @600円/時間 を用いて、製造間接費を仕掛品へ予定配賦する。",
    hint: "予定配賦額＝予定配賦率 × 実際直接作業時間。製造間接費から仕掛品へ振り替えます。",
    explanation:
      "600円 × 400時間 ＝ 240,000円。借方「仕掛品」240,000円、貸方「製造間接費」240,000円。",
    expected: [debit("仕掛品", "240000"), credit("製造間接費", "240000")],
    tags: ["製造間接費", "予定配賦"],
  },
  {
    id: "g2-q30",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-overhead",
    difficulty: "standard",
    label: "製造間接費配賦差異の計上（不利差異）",
    prompt:
      "月末において、製造間接費の実際発生額は 255,000円、予定配賦額は 240,000円であった。配賦差異を把握する仕訳を行う。",
    hint: "実際発生額＞予定配賦額なので配賦不足（借方差異＝不利差異）です。",
    explanation:
      "製造間接費勘定の借方残高 15,000円を配賦差異へ振り替えます。借方「製造間接費配賦差異」15,000円、貸方「製造間接費」15,000円。",
    expected: [
      debit("製造間接費配賦差異", "15000"),
      credit("製造間接費", "15000"),
    ],
    tags: ["製造間接費配賦差異", "不利差異"],
  },
  {
    id: "g2-q31",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-overhead",
    difficulty: "standard",
    label: "年度末の配賦差異の売上原価への賦課",
    prompt:
      "決算において、製造間接費配賦差異勘定の借方残高 15,000円を売上原価に賦課する。",
    hint: "借方差異（不利差異）は売上原価を増やす方向に振り替えます。",
    explanation:
      "借方「売上原価」15,000円、貸方「製造間接費配賦差異」15,000円。",
    expected: [
      debit("売上原価", "15000"),
      credit("製造間接費配賦差異", "15000"),
    ],
    tags: ["原価差異", "売上原価"],
  },

  // ── 13. 工業簿記：部門別計算 ───────────────────────────────
  {
    id: "g2-q32",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-department",
    difficulty: "standard",
    label: "補助部門費の配賦（直接配賦法）",
    prompt:
      "動力部門費 100,000円を、直接配賦法により切削部門へ 60,000円、組立部門へ 40,000円配賦する。",
    hint: "動力部門費（貸方）を減らし、切削部門費・組立部門費（借方）へ振り替えます。",
    explanation:
      "借方「切削部門費」60,000円・「組立部門費」40,000円、貸方「動力部門費」100,000円。",
    expected: [
      debit("切削部門費", "60000"),
      debit("組立部門費", "40000"),
      credit("動力部門費", "100000"),
    ],
    tags: ["部門別計算", "直接配賦法"],
  },
  {
    id: "g2-q33",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-department",
    difficulty: "standard",
    label: "製造部門費の仕掛品への予定配賦",
    prompt:
      "当月の切削部門費 180,000円および組立部門費 120,000円を仕掛品勘定へ予定配賦した。",
    hint: "各製造部門費を貸方で減らし、合計額を借方「仕掛品」へ集約します。",
    explanation:
      "借方「仕掛品」300,000円、貸方「切削部門費」180,000円・「組立部門費」120,000円。",
    expected: [
      debit("仕掛品", "300000"),
      credit("切削部門費", "180000"),
      credit("組立部門費", "120000"),
    ],
    tags: ["部門別計算", "予定配賦"],
  },

  // ── 14. 工業簿記：個別原価計算・仕損 ───────────────────────
  {
    id: "g2-q34",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-job",
    difficulty: "basic",
    label: "製造指図書の完成（仕掛品→製品）",
    prompt:
      "製造指図書#101（直接材料費 120,000円、直接労務費 80,000円、製造間接費 60,000円）が完成し、製品倉庫へ納入された。",
    hint: "完成品原価の合計額を仕掛品から製品へ振り替えます。",
    explanation:
      "完成品原価合計 260,000円。借方「製品」260,000円、貸方「仕掛品」260,000円。",
    expected: [debit("製品", "260000"), credit("仕掛品", "260000")],
    tags: ["個別原価計算", "完成品振替"],
  },
  {
    id: "g2-q35",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-job",
    difficulty: "standard",
    label: "仕損品の評価額の計上",
    prompt:
      "製造指図書#102の加工中に仕損品が発生した。この仕損品の売却可能評価額は 8,000円と見積もられた。",
    hint: "仕損品に評価額がある場合、仕掛品勘定から仕損品勘定へ振り替えて控除します。",
    explanation:
      "借方「仕損品」8,000円、貸方「仕掛品」8,000円として仕掛品原価から評価額を控除します。",
    expected: [debit("仕損品", "8000"), credit("仕掛品", "8000")],
    tags: ["個別原価計算", "仕損品"],
  },
  {
    id: "g2-q36",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-job",
    difficulty: "basic",
    label: "製品の販売（売上と売上原価）",
    prompt:
      "製品（原価 260,000円）を 380,000円で掛け販売した。売上と売上原価の計上を同時に行う。",
    hint: "工業簿記では製品販売時に売上原価への振替仕訳もあわせて行います。",
    explanation:
      "売上計上（売掛金／売上 380,000円）と原価振替（売上原価／製品 260,000円）を記帳します。",
    expected: [
      debit("売掛金", "380000"),
      credit("売上", "380000"),
      debit("売上原価", "260000"),
      credit("製品", "260000"),
    ],
    tags: ["製品販売", "売上原価"],
  },

  // ── 15. 工業簿記：総合原価計算 ─────────────────────────────
  {
    id: "g2-q37",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-process",
    difficulty: "standard",
    label: "工程別総合原価計算（第1工程→第2工程振替）",
    prompt:
      "工程別総合原価計算において、第1工程の当月完成品総合原価 420,000円を第2工程へ振り替えた。",
    hint: "第1工程仕掛品から第2工程仕掛品へ前工程費として振り替えます。",
    explanation:
      "借方「第2工程仕掛品」420,000円、貸方「第1工程仕掛品」420,000円。",
    expected: [
      debit("第2工程仕掛品", "420000"),
      credit("第1工程仕掛品", "420000"),
    ],
    tags: ["総合原価計算", "工程別"],
  },
  {
    id: "g2-q38",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-process",
    difficulty: "basic",
    label: "第2工程からの製品完成振替",
    prompt:
      "第2工程において当月完成品総合原価 650,000円が確定したため、製品勘定へ振り替えた。",
    hint: "最終工程の完成品は製品勘定へ振り替えます。",
    explanation:
      "借方「製品」650,000円、貸方「第2工程仕掛品」650,000円。",
    expected: [debit("製品", "650000"), credit("第2工程仕掛品", "650000")],
    tags: ["総合原価計算", "完成品振替"],
  },

  // ── 16. 工業簿記：標準原価計算・差異分析 ───────────────────
  {
    id: "g2-q39",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-standard",
    difficulty: "standard",
    label: "標準原価による完成品振替",
    prompt:
      "標準原価計算を採用している。製品1個あたりの標準原価は 2,500円であり、当月完成品数量は 200個であった。完成品の振替仕訳を行う。",
    hint: "標準原価 2,500円 × 200個 ＝ 500,000円を仕掛品から製品へ振り替えます。",
    explanation:
      "借方「製品」500,000円、貸方「仕掛品」500,000円。",
    expected: [debit("製品", "500000"), credit("仕掛品", "500000")],
    tags: ["標準原価計算", "完成品振替"],
  },
  {
    id: "g2-q40",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-standard",
    difficulty: "advanced",
    label: "直接材料費差異の計上（価格差異・数量差異）",
    prompt:
      "パーシャル・プランのもと、当月の直接材料費について、材料価格差異 12,000円（不利差異）、材料数量差異 5,000円（有利差異）が判明した。差異の振替仕訳を行う。",
    hint: "不利差異（借方差異）は借方に、有利差異（貸方差異）は貸方に計上し、純額を仕掛品で調整します。",
    explanation:
      "借方「材料価格差異」12,000円、貸方「材料数量差異」5,000円・「仕掛品」7,000円。",
    expected: [
      debit("材料価格差異", "12000"),
      credit("材料数量差異", "5000"),
      credit("仕掛品", "7000"),
    ],
    tags: ["標準原価計算", "材料価格差異", "材料数量差異"],
  },
  {
    id: "g2-q41",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-standard",
    difficulty: "advanced",
    label: "直接労務費差異の計上（賃率差異・時間差異）",
    prompt:
      "パーシャル・プランのもと、当月の直接労務費について、賃率差異 8,000円（有利差異）、作業時間差異 14,000円（不利差異）が判明した。差異の振替仕訳を行う。",
    hint: "作業時間差異（不利＝借方）14,000円、賃率差異（有利＝貸方）8,000円、差額 6,000円を仕掛品（貸方）にします。",
    explanation:
      "借方「作業時間差異」14,000円、貸方「賃率差異」8,000円・「仕掛品」6,000円。",
    expected: [
      debit("作業時間差異", "14000"),
      credit("賃率差異", "8000"),
      credit("仕掛品", "6000"),
    ],
    tags: ["標準原価計算", "賃率差異", "作業時間差異"],
  },

  // ── 17. 工業簿記：直接原価計算・本社工場会計 ───────────────
  {
    id: "g2-q42",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-direct",
    difficulty: "standard",
    label: "本社工場会計：材料購入（工場側の仕訳）",
    prompt:
      "本社工場会計を採用している。本社が材料 150,000円を掛けで購入し、工場へ直接納入した。工場側の仕訳を行う（買掛金は本社で管理）。",
    hint: "工場では材料が増えますが、買掛金勘定は本社にあるため相手科目は「本社」を使用します。",
    explanation:
      "工場側の仕訳は、借方「材料」150,000円、貸方「本社」150,000円となります。",
    expected: [debit("材料", "150000"), credit("本社", "150000")],
    tags: ["本社工場会計", "工場側仕訳"],
  },
  {
    id: "g2-q43",
    grade: "2",
    subject: "industrial",
    category: "g2-ind-direct",
    difficulty: "standard",
    label: "本社工場会計：製品の発送（本社側の仕訳）",
    prompt:
      "工場で完成した製品（原価 310,000円）が本社倉庫へ発送され到着した。本社側の仕訳を行う。",
    hint: "本社側では製品（資産）が増え、相手科目は「工場」になります。",
    explanation:
      "本社側の仕訳は、借方「製品」310,000円、貸方「工場」310,000円となります。",
    expected: [debit("製品", "310000"), credit("工場", "310000")],
    tags: ["本社工場会計", "本社側仕訳"],
  },
];

const grade2QuestionById = new Map(
  grade2Questions.map((question) => [question.id, question]),
);

export function getGrade2Question(id: string): Grade2Question | undefined {
  return grade2QuestionById.get(id);
}

export function grade2QuestionsByCategory(
  category: Grade2CategoryKey,
): Grade2Question[] {
  return grade2Questions.filter((question) => question.category === category);
}

export function grade2CategoryLabel(category: Grade2CategoryKey): string {
  return (
    GRADE2_CATEGORIES.find((entry) => entry.key === category)?.label ?? category
  );
}

export type Grade2CategoryAccuracyRow = {
  category: Grade2CategoryKey;
  subject: Grade2Subject;
  correct: number;
  total: number;
  accuracy: number | null;
};

export function grade2CategoryAccuracy(
  attempts: readonly Attempt[],
): Grade2CategoryAccuracyRow[] {
  const scores = new Map<Grade2CategoryKey, { correct: number; total: number }>(
    GRADE2_CATEGORIES.map(({ key }) => [key, { correct: 0, total: 0 }]),
  );

  for (const attempt of attempts) {
    const question = grade2QuestionById.get(attempt.questionId);
    if (!question) continue;
    const score = scores.get(question.category);
    if (!score) continue;
    score.total += 1;
    if (attempt.correct) score.correct += 1;
  }

  return GRADE2_CATEGORIES.map(({ key, subject }) => {
    const score = scores.get(key)!;
    return {
      category: key,
      subject,
      correct: score.correct,
      total: score.total,
      accuracy: score.total === 0 ? null : score.correct / score.total,
    };
  });
}
