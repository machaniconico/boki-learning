import type { Grade2CategoryKey, Grade2Subject } from "./questions-grade2.ts";

export type DiagramType =
  | "cost-flow"
  | "t-account"
  | "process-box"
  | "schlatter"
  | "cvp-chart";

export type LessonMiniQuiz = {
  question: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
};

export type Grade2Lesson = {
  id: string;
  subject: Grade2Subject;
  category: Grade2CategoryKey;
  order: number;
  title: string;
  frequency: "A" | "B" | "C";
  estimatedMinutes: number;
  summary: string;
  keyPoints: string[];
  formulas: { label: string; expression: string }[];
  exampleEntry: {
    caption: string;
    debit: { account: string; amount: string }[];
    credit: { account: string; amount: string }[];
  };
  pitfall: string;
  diagram?: DiagramType;
  miniQuiz: LessonMiniQuiz;
};

export const GRADE2_LESSONS: Grade2Lesson[] = [
  // ── 商業簿記（10単元） ─────────────────────────────────────
  {
    id: "l-com-01",
    subject: "commercial",
    category: "g2-merchandise",
    order: 1,
    title: "商品売買・収益認識基準・期末商品評価",
    frequency: "A",
    estimatedMinutes: 8,
    summary:
      "収益認識会計基準（契約資産・契約負債・返金負債）と、決算整理で毎年のように出題される棚卸減耗損・商品評価損のボックス計算を押さえます。",
    keyPoints: [
      "顧客への引き渡し（履行義務の充足）時点で売上を認識する。事前の前受は「契約負債」、返金見込額は「返金負債」とする。",
      "棚卸減耗損＝（帳簿数量 − 実地数量）× 取得原価。数量の減少分を原価で評価する。",
      "商品評価損＝（取得原価 − 正味売却価額）× 実地数量。実在する商品だけに掛ける点が最重要。",
    ],
    formulas: [
      { label: "棚卸減耗損", expression: "(帳簿棚卸数量 − 実地棚卸数量) × 取得原価" },
      { label: "商品評価損", expression: "(取得原価 − 正味売却価額) × 実地棚卸数量" },
    ],
    exampleEntry: {
      caption: "帳簿100個・実地95個・原価@1,000円・時価@920円の決算整理",
      debit: [
        { account: "棚卸減耗損", amount: "5,000" },
        { account: "商品評価損", amount: "7,600" },
      ],
      credit: [{ account: "繰越商品", amount: "12,600" }],
    },
    pitfall:
      "商品評価損に帳簿数量を掛けてしまうミスが非常に多いです。必ず「実地数量」を掛けてください。",
    miniQuiz: {
      question: "帳簿数量200個、実地数量190個、原価@500円、正味売却価額@460円のとき、商品評価損はいくら？",
      choices: ["7,600円", "8,000円", "5,000円"],
      answerIndex: 0,
      explanation: "(500 − 460) × 実地190個 ＝ 7,600円です（棚卸減耗損は10個×500円＝5,000円）。",
    },
  },
  {
    id: "l-com-02",
    subject: "commercial",
    category: "g2-bank",
    order: 2,
    title: "現金預金・銀行勘定調整表",
    frequency: "B",
    estimatedMinutes: 6,
    summary:
      "企業の当座預金帳簿残高と銀行残高証明書の不一致原因を「企業側修正（要仕訳）」と「銀行側調整（仕訳不要）」に分類します。",
    keyPoints: [
      "企業側修正（要仕訳）：未渡小切手、連絡未通知、誤記入。",
      "銀行側調整（仕訳不要）：時間外預入、未取付小切手（相手がまだ銀行へ持ち込んでいない小切手）。",
      "未渡小切手は「当座預金／買掛金」、未取付小切手は企業側では仕訳不要と明確に区別する。",
    ],
    formulas: [
      { label: "企業残高基準", expression: "帳簿残高 ± 企業側修正 ＝ 真の当座預金残高" },
      { label: "銀行残高基準", expression: "銀行残高 ＋ 時間外預入 − 未取付小切手 ＝ 真の残高" },
    ],
    exampleEntry: {
      caption: "買掛金支払いのための未渡小切手 45,000円の修正",
      debit: [{ account: "当座預金", amount: "45,000" }],
      credit: [{ account: "買掛金", amount: "45,000" }],
    },
    pitfall:
      "「未渡小切手（要仕訳）」と「未取付小切手（仕訳不要）」の混同が定番のひっかけです。",
    miniQuiz: {
      question: "次のうち、企業側で修正仕訳が「不要」なものはどれか？",
      choices: ["未渡小切手", "未取付小切手", "連絡未通知の振込"],
      answerIndex: 1,
      explanation: "未取付小切手は仕入先がまだ銀行で換金していないだけなので、銀行側の調整項目（仕訳不要）です。",
    },
  },
  {
    id: "l-com-03",
    subject: "commercial",
    category: "g2-notes",
    order: 3,
    title: "手形・電子記録債権（割引・裏書譲渡）",
    frequency: "B",
    estimatedMinutes: 6,
    summary:
      "受取手形の裏書譲渡・銀行割引（手形売却損）および電子記録債権の譲渡（電子記録債権売却損）を整理します。",
    keyPoints: [
      "手形を満期前に現金化（割引）する際の割引料は「手形売却損」（営業外費用）で処理する。",
      "電子記録債権の割引時の手数料相当額は「電子記録債権売却損」を用いる。",
      "不渡手形が発生した際は、手形金額に支払拒絶証書作成費用等を加えて「不渡手形」へ振り替える。",
    ],
    formulas: [
      { label: "割引料（日割計算）", expression: "手形金額 × 年利率 × 割引日数 ÷ 365日" },
    ],
    exampleEntry: {
      caption: "受取手形 300,000円を割り引き、割引料 4,500円を差し引かれ入金",
      debit: [
        { account: "当座預金", amount: "295,500" },
        { account: "手形売却損", amount: "4,500" },
      ],
      credit: [{ account: "受取手形", amount: "300,000" }],
    },
    pitfall:
      "割引料を「支払利息」や「支払手数料」にしないこと。手形なら「手形売却損」、電債なら「電子記録債権売却損」です。",
    miniQuiz: {
      question: "受取手形を銀行で割り引いた際、差し引かれる割引料の勘定科目は？",
      choices: ["支払手数料", "支払利息", "手形売却損"],
      answerIndex: 2,
      explanation: "手形の割引は債権の売却とみなされるため、「手形売却損」で処理します。",
    },
  },
  {
    id: "l-com-04",
    subject: "commercial",
    category: "g2-securities",
    order: 4,
    title: "有価証券の4区分と期末評価",
    frequency: "A",
    estimatedMinutes: 10,
    summary:
      "保有目的による4区分（売買目的・満期保有・子会社/関連会社・その他）ごとの取得原価・期末評価・評価差額の処理を体系的に理解します。",
    keyPoints: [
      "購入手数料はすべての区分で取得原価に含める。",
      "売買目的有価証券：期末は時価評価し、評価差額は当期損益（有価証券評価益／損）。",
      "満期保有目的債券：取得価額と額面の差額が金利調整と認められるときは「償却原価法（定額法）」で毎期加減し「有価証券利息」とする。",
      "その他有価証券：期末は時価評価し、評価差額は純資産の「その他有価証券評価差額金」に計上（全部純資産直入法）、翌期首に再振替仕訳を行う。",
    ],
    formulas: [
      { label: "償却原価法（定額法・1年分）", expression: "(額面金額 − 取得価額) ÷ 取得から満期までの年数" },
    ],
    exampleEntry: {
      caption: "その他有価証券（取得200,000円・時価225,000円）の期末評価",
      debit: [{ account: "その他有価証券", amount: "25,000" }],
      credit: [{ account: "その他有価証券評価差額金", amount: "25,000" }],
    },
    pitfall:
      "満期保有目的債券は「時価評価しない」こと、その他有価証券の評価差額は「損益計算書(P/L)ではなく貸借対照表(B/S)の純資産」に入る点が頻出です。",
    miniQuiz: {
      question: "全部純資産直入法における「その他有価証券評価差額金」は財務諸表のどこに表示される？",
      choices: ["損益計算書（営業外収益）", "貸借対照表（純資産の部）", "貸借対照表（流動資産）"],
      answerIndex: 1,
      explanation: "その他有価証券評価差額金は純資産の部（評価・換算差額等）に表示されます。",
    },
  },
  {
    id: "l-com-05",
    subject: "commercial",
    category: "g2-fixed-assets",
    order: 5,
    title: "固定資産（定率法・圧縮記帳・リース取引）",
    frequency: "A",
    estimatedMinutes: 10,
    summary:
      "2級で新たに加わる定率法・生産高比例法、国庫補助金による圧縮記帳、ファイナンス・リース取引（利子抜き法・利子込み法）を押さえます。",
    keyPoints: [
      "定率法は「未償却残高（取得原価 − 期首減価償却累計額）× 償却率」で計算する。",
      "圧縮記帳（直接減額方式）：受贈益と同額を「固定資産圧縮損」として費用計上し、固定資産を直接減額することで課税を繰り延べる。",
      "ファイナンス・リース（利子抜き法）：見積現金購入価額（元本）でリース資産・リース債務を計上し、毎期支払時に利息部分を「支払利息」として分離する。",
    ],
    formulas: [
      { label: "定率法（1年分）", expression: "(取得原価 − 減価償却累計額) × 償却率" },
      { label: "生産高比例法", expression: "(取得原価 − 残存価額) × 当期実際利用量 ÷ 総見積利用量" },
    ],
    exampleEntry: {
      caption: "国庫補助金 400,000円による機械装置の圧縮記帳",
      debit: [{ account: "固定資産圧縮損", amount: "400,000" }],
      credit: [{ account: "機械装置", amount: "400,000" }],
    },
    pitfall:
      "定率法で期中取得した場合は月割計算が必要です。また圧縮記帳後の減価償却は「圧縮後の帳簿価額」を基礎にします。",
    miniQuiz: {
      question: "取得原価 1,000,000円、期首減価償却累計額 200,000円、償却率25%の定率法における当期減価償却費は？",
      choices: ["250,000円", "200,000円", "150,000円"],
      answerIndex: 1,
      explanation: "未償却残高 (1,000,000 − 200,000) ＝ 800,000円 × 25% ＝ 200,000円です。",
    },
  },
  {
    id: "l-com-06",
    subject: "commercial",
    category: "g2-provisions",
    order: 6,
    title: "各種引当金（退職給付・賞与・修繕）",
    frequency: "B",
    estimatedMinutes: 6,
    summary:
      "将来の特定費用や損失に備える負債性引当金の設定（繰入）と、実際に支出が生じた際の取り崩し処理を学びます。",
    keyPoints: [
      "退職給付引当金：当期発生額を「退職給付費用／退職給付引当金」として計上する。",
      "修繕引当金・賞与引当金：実際の支出時はまず引当金残高を取り崩し、不足額のみ当期の費用（修繕費・賞与）とする。",
      "貸借対照表では、賞与引当金は流動負債、退職給付引当金は固定負債に区分される。",
    ],
    formulas: [
      { label: "引当金不足時の費用", expression: "実際支払額 − 引当金残高 ＝ 当期費用計上額" },
    ],
    exampleEntry: {
      caption: "修繕費 320,000円を支払（修繕引当金残高 250,000円）",
      debit: [
        { account: "修繕引当金", amount: "250,000" },
        { account: "修繕費", amount: "70,000" },
      ],
      credit: [{ account: "当座預金", amount: "320,000" }],
    },
    pitfall:
      "退職給付引当金の繰入時の借方科目は「退職給付引当金繰入」ではなく「退職給付費用」です。",
    miniQuiz: {
      question: "退職給付引当金を繰り入れる際の借方勘定科目として正しいのは？",
      choices: ["退職給付費用", "退職金繰入", "法定福利費"],
      answerIndex: 0,
      explanation: "退職給付引当金の計上時は「退職給付費用」（借方）／「退職給付引当金」（貸方）を用います。",
    },
  },
  {
    id: "l-com-07",
    subject: "commercial",
    category: "g2-foreign",
    order: 7,
    title: "外貨建取引・為替換算・為替予約",
    frequency: "B",
    estimatedMinutes: 7,
    summary:
      "外貨建債権債務の取引発生時・決済時・決算日における円換算と、為替差損益の計上ルールを整理します。",
    keyPoints: [
      "取引発生時は「取引発生時の直物為替相場（HR）」で円換算する。",
      "決済時の入出金額と帳簿価額の差額は「為替差益」または「為替差損」とする。",
      "決算日現在残っている外貨建金銭債権債務（売掛金・買掛金・貸付金・借入金）は「決算日レート（CR）」で換算替えする。",
      "前払金・前受金は金銭債権債務ではないため、決算日の換算替えは行わない。",
    ],
    formulas: [
      { label: "期末換算差額", expression: "外貨額 × (決算日レート CR − 帳簿レート HR)" },
    ],
    exampleEntry: {
      caption: "売掛金1,000ドル（@145円）を @150円で当座預金回収",
      debit: [{ account: "当座預金", amount: "150,000" }],
      credit: [
        { account: "売掛金", amount: "145,000" },
        { account: "為替差益", amount: "5,000" },
      ],
    },
    pitfall:
      "負債（買掛金）で円安（レート上昇）になると支払う円が増えるため「為替差損」になります。資産か負債かを常に確認しましょう。",
    miniQuiz: {
      question: "外貨建買掛金 1,000ドル（発生時@140円）の決算日レートが @150円になった。発生する損益は？",
      choices: ["為替差益 10,000円", "為替差損 10,000円", "換算替えしない"],
      answerIndex: 1,
      explanation: "買掛金（負債）が140,000円から150,000円へ増加するため、為替差損 10,000円を計上します。",
    },
  },
  {
    id: "l-com-08",
    subject: "commercial",
    category: "g2-tax",
    order: 8,
    title: "法人税等と税効果会計",
    frequency: "A",
    estimatedMinutes: 8,
    summary:
      "会計上の利益と税務上の所得のズレ（一時差異）を期間配分する税効果会計（繰延税金資産・法人税等調整額）をマスターします。",
    keyPoints: [
      "法人税等の確定時は「法人税、住民税及び事業税」を借方に計上し、仮払法人税等を控除した残額を「未払法人税等」とする。",
      "将来減算一時差異（貸倒引当金繰入超過額・減価償却超過額など）× 実効税率 ＝ 繰延税金資産。",
      "繰延税金資産を計上すると、相手科目として貸方に「法人税等調整額」が立ち、当期の税負担が減る（P/L上はマイナス表示）。",
    ],
    formulas: [
      { label: "繰延税金資産", expression: "将来減算一時差異 × 法定実効税率" },
    ],
    exampleEntry: {
      caption: "将来減算一時差異 100,000円・実効税率30%の税効果適用",
      debit: [{ account: "繰延税金資産", amount: "30,000" }],
      credit: [{ account: "法人税等調整額", amount: "30,000" }],
    },
    pitfall:
      "その他有価証券評価差額金に対する税効果は、相手科目が「法人税等調整額」ではなく「その他有価証券評価差額金」になる点に注意。",
    miniQuiz: {
      question: "将来減算一時差異 200,000円、実効税率30%のとき計上される繰延税金資産は？",
      choices: ["60,000円", "140,000円", "200,000円"],
      answerIndex: 0,
      explanation: "200,000円 × 30% ＝ 60,000円を繰延税金資産（借方）／法人税等調整額（貸方）として計上します。",
    },
  },
  {
    id: "l-com-09",
    subject: "commercial",
    category: "g2-equity",
    order: 9,
    title: "純資産（株式発行・剰余金の配当・準備金積立）",
    frequency: "A",
    estimatedMinutes: 7,
    summary:
      "株主資本等変動計算書（第2問頻出）の土台となる、増資時の資本準備金計上と配当時の利益準備金積立ルール（会社法規定）を学びます。",
    keyPoints: [
      "新株発行時は払込金額の2分の1以上を資本金とし、残額を「資本準備金」とすることができる。",
      "剰余金の配当時は、配当額の10分の1を準備金として積み立てる。ただし「資本準備金＋利益準備金＝資本金の4分の1」が上限。",
      "上限チェック：min(配当額 × 1/10, 資本金 × 1/4 − 既存の資本準備金 − 既存の利益準備金)。",
    ],
    formulas: [
      { label: "準備金積立要額", expression: "min(配当金 × 1/10, 資本金 × 1/4 − 準備金合計)" },
    ],
    exampleEntry: {
      caption: "配当金 300,000円・利益準備金 30,000円の決議",
      debit: [{ account: "繰越利益剰余金", amount: "330,000" }],
      credit: [
        { account: "未払配当金", amount: "300,000" },
        { account: "利益準備金", amount: "30,000" },
      ],
    },
    pitfall:
      "資本金の1/4の上限に達している場合、1/10満額ではなく「上限までの差額」しか積み立てません。",
    miniQuiz: {
      question: "資本金 1,000,000円、資本準備金 150,000円、利益準備金 80,000円の会社が、繰越利益剰余金から 300,000円を配当するとき、積み立てる利益準備金は？",
      choices: ["30,000円", "20,000円", "0円"],
      answerIndex: 1,
      explanation: "資本金の1/4は250,000円、現在の準備金合計は230,000円なので上限まで残り20,000円。min(30,000, 20,000)＝20,000円です。",
    },
  },
  {
    id: "l-com-10",
    subject: "commercial",
    category: "g2-consolidation",
    order: 10,
    title: "連結会計（資本連結・のれん・成果連結）",
    frequency: "A",
    estimatedMinutes: 12,
    summary:
      "第2問・第3問の最重要テーマ。親会社(P社)と子会社(S社)の合算から、資本連結（投資と資本の相殺消去）と成果連結（内部取引・未実現利益消去）を行います。",
    keyPoints: [
      "支配獲得日の資本連結：S社純資産の全額を消去し、P社保有の「子会社株式」と非支配株主の持分を貸方に計上。差額が「のれん」。",
      "のれんは毎期定額法（最長20年）で償却する（のれん償却／のれん）。",
      "成果連結：親子の内部売上・内部仕入を相殺し、期末にグループ内に残る棚卸資産に含まれる「未実現利益」を消去する（売上原価／繰越商品）。",
    ],
    formulas: [
      { label: "のれん", expression: "子会社株式取得原価 − (S社支配獲得日純資産 × 親会社持分比率)" },
      { label: "未実現利益（ダウンストリーム）", expression: "期末内部在庫 × 親会社の売上総利益率" },
    ],
    exampleEntry: {
      caption: "P社がS社（純資産600,000円）の80%を520,000円で取得",
      debit: [
        { account: "資本金", amount: "500,000" },
        { account: "繰越利益剰余金", amount: "100,000" },
        { account: "のれん", amount: "40,000" },
      ],
      credit: [
        { account: "子会社株式", amount: "520,000" },
        { account: "非支配株主持分", amount: "120,000" },
      ],
    },
    pitfall:
      "翌年度以降の連結では「開始仕訳（過年度の連結修正の引き継ぎ）」を忘れないことが満点の鍵です。",
    miniQuiz: {
      question: "P社がS社（純資産1,000,000円）の70%株式を 750,000円で取得した。計上される「のれん」は？",
      choices: ["50,000円", "250,000円", "300,000円"],
      answerIndex: 0,
      explanation: "親会社持分は 1,000,000 × 70% ＝ 700,000円。取得原価 750,000円との差額 50,000円がのれんです。",
    },
  },

  // ── 工業簿記（7単元） ──────────────────────────────────────
  {
    id: "l-ind-01",
    subject: "industrial",
    category: "g2-ind-elements",
    order: 11,
    title: "工業簿記の基礎・勘定連絡図・費目別計算",
    frequency: "A",
    estimatedMinutes: 9,
    summary:
      "工業簿記40点を安定して稼ぐための土台。材料・労務・経費が「仕掛品」と「製造間接費」を経て「製品」「売上原価」へ流れる勘定連絡図を頭に焼き付けます。",
    keyPoints: [
      "製造原価の3要素は「材料費・労務費・経費」。さらに製品との関連で「直接費（→仕掛品）」と「間接費（→製造間接費）」に分ける。",
      "直接材料費・直接労務費・直接経費はすべて「仕掛品」勘定の借方へ直行する。",
      "間接材料費・間接労務費・間接経費は一度「製造間接費」に集め、配賦基準で「仕掛品」へ配賦する。",
    ],
    formulas: [
      { label: "製造原価の全体流れ", expression: "材料・賃金・経費 → 仕掛品 → 製品 → 売上原価" },
    ],
    exampleEntry: {
      caption: "直接材料費 160,000円・間接材料費 35,000円の消費",
      debit: [
        { account: "仕掛品", amount: "160,000" },
        { account: "製造間接費", amount: "35,000" },
      ],
      credit: [{ account: "材料", amount: "195,000" }],
    },
    pitfall:
      "直接工の賃金でも「間接作業時間・手待時間」の分は「間接労務費（→製造間接費）」になる点に注意しましょう。",
    diagram: "cost-flow",
    miniQuiz: {
      question: "直接工の間接作業時間に対応する賃金は、どの勘定の借方に振り替えるか？",
      choices: ["仕掛品", "製造間接費", "製品"],
      answerIndex: 1,
      explanation: "直接工であっても間接作業分は「間接労務費」となり、製造間接費勘定へ振り替えます。",
    },
  },
  {
    id: "l-ind-02",
    subject: "industrial",
    category: "g2-ind-overhead",
    order: 12,
    title: "製造間接費の予定配賦と配賦差異",
    frequency: "A",
    estimatedMinutes: 8,
    summary:
      "計算の迅速化と原価管理のために行う製造間接費の予定配賦と、実際発生額との差額（配賦差異）の把握・処理を学びます。",
    keyPoints: [
      "予定配賦率 ＝ 年間製造間接費予算 ÷ 年間基準操業度。",
      "予定配賦額 ＝ 予定配賦率 × 実際操業度（直接作業時間など）。",
      "配賦差異 ＝ 予定配賦額 − 実際発生額。マイナスなら「借方差異（不利差異＝配賦不足）」、プラスなら「貸方差異（有利差異＝配賦超過）」。",
    ],
    formulas: [
      { label: "予定配賦額", expression: "予定配賦率 × 実際操業度" },
      { label: "配賦差異", expression: "予定配賦額 − 実際発生額（負＝不利／正＝有利）" },
    ],
    exampleEntry: {
      caption: "実際発生額 255,000円・予定配賦額 240,000円の差異把握",
      debit: [{ account: "製造間接費配賦差異", amount: "15,000" }],
      credit: [{ account: "製造間接費", amount: "15,000" }],
    },
    pitfall:
      "「予定 − 実際」の順番を徹底してください。予定より実際が高ければ会社にとって損＝不利差異（借方差異）です。",
    diagram: "t-account",
    miniQuiz: {
      question: "予定配賦額 300,000円、実際発生額 285,000円のとき、製造間接費配賦差異は？",
      choices: ["有利差異（貸方差異）15,000円", "不利差異（借方差異）15,000円", "差異なし"],
      answerIndex: 0,
      explanation: "予定 300,000 − 実際 285,000 ＝ ＋15,000円（予定より安く済んだため有利差異＝貸方差異）です。",
    },
  },
  {
    id: "l-ind-03",
    subject: "industrial",
    category: "g2-ind-department",
    order: 13,
    title: "部門別個別原価計算（直接配賦法・相互配賦法）",
    frequency: "B",
    estimatedMinutes: 8,
    summary:
      "製造間接費を製造部門と補助部門に集計し、補助部門費を製造部門へ配賦してから各製品（仕掛品）へ配賦する2段階の手順を学びます。",
    keyPoints: [
      "第1次集計：部門個別費は各部門へ賦課、部門共通費は適切な基準で各部門へ配賦。",
      "第2次集計：補助部門（動力・修繕など）の費用を製造部門（切削・組立など）へ配賦する。",
      "直接配賦法は補助部門間の用役授受を完全に無視し、製造部門の割合だけで按分する。",
    ],
    formulas: [
      { label: "直接配賦法", expression: "補助部門費 × (各製造部門の利用量 ÷ 製造部門合計利用量)" },
    ],
    exampleEntry: {
      caption: "動力部門費 100,000円を切削60%・組立40%で直接配賦",
      debit: [
        { account: "切削部門費", amount: "60,000" },
        { account: "組立部門費", amount: "40,000" },
      ],
      credit: [{ account: "動力部門費", amount: "100,000" }],
    },
    pitfall:
      "直接配賦法で分母に「補助部門自身の利用量」を含めないように注意！製造部門だけの合計を分母にします。",
    miniQuiz: {
      question: "直接配賦法で、動力部門（費用100,000円）の供給先が切削60kWh・組立40kWh・修繕20kWhのとき、切削部門への配賦額は？",
      choices: ["50,000円", "60,000円", "66,667円"],
      answerIndex: 1,
      explanation: "直接配賦法では補助部門（修繕20kWh）を無視し、100,000 × 60 / (60+40) ＝ 60,000円となります。",
    },
  },
  {
    id: "l-ind-04",
    subject: "industrial",
    category: "g2-ind-job",
    order: 14,
    title: "個別原価計算と仕損の処理",
    frequency: "A",
    estimatedMinutes: 7,
    summary:
      "受注生産型の製造業で使う個別原価計算（原価計算表の作成）と、完成・未完成・引渡しの判定、仕損品評価額の控除を整理します。",
    keyPoints: [
      "各製造指図書ごとに直接材料費・直接労務費・製造間接費を集計する。",
      "当月完成した指図書の合計 → 製品勘定へ振替。未完成の指図書合計 → 月末仕掛品残高。",
      "仕損品に売却価値（評価額）がある場合は「仕損品／仕掛品」として原価から控除する。",
    ],
    formulas: [
      { label: "月末仕掛品", expression: "月末時点で未完成の製造指図書の原価合計" },
    ],
    exampleEntry: {
      caption: "指図書#101（原価260,000円）が完成し製品倉庫へ",
      debit: [{ account: "製品", amount: "260,000" }],
      credit: [{ account: "仕掛品", amount: "260,000" }],
    },
    pitfall:
      "「完成・引渡済」は売上原価、「完成・未引渡」は月末製品、「未完成」は月末仕掛品と3区分を正確に読み取りましょう。",
    miniQuiz: {
      question: "個別原価計算において、当月完成したがまだ顧客へ引き渡していない製造指図書の原価は月末に何勘定に残るか？",
      choices: ["仕掛品", "製品", "売上原価"],
      answerIndex: 1,
      explanation: "完成済み・未販売（未引渡）の製品は「製品」勘定の月末残高となります。",
    },
  },
  {
    id: "l-ind-05",
    subject: "industrial",
    category: "g2-ind-process",
    order: 15,
    title: "総合原価計算（平均法・先入先出法・ボックス図）",
    frequency: "A",
    estimatedMinutes: 10,
    summary:
      "第5問の超頻出論点。大量生産型の原価計算を「直接材料費ボックス」と「加工費ボックス（換算量）」の2つのボックス図で確実に解く方法を学びます。",
    keyPoints: [
      "直接材料費は始点投入なら進捗度を掛けず数量そのまま、加工費は必ず「数量 × 進捗度」の完成品換算量で計算する。",
      "平均法：(月初原価＋当月投入原価) ÷ (完成数量＋月末数量) で平均単価を求め、月末仕掛品原価を算出。",
      "先入先出法：月末仕掛品はすべて「当月投入分」から成るとみなし、当月投入原価 ÷ 当月投入量 × 月末数量で算出。",
    ],
    formulas: [
      { label: "先入先出法（月末原価）", expression: "当月投入原価 × (月末換算量 ÷ 当月投入換算量)" },
      { label: "完成品総合原価", expression: "月初仕掛品原価 ＋ 当月製造費用 − 月末仕掛品原価" },
    ],
    exampleEntry: {
      caption: "第1工程の完成品総合原価 420,000円を第2工程へ振替",
      debit: [{ account: "第2工程仕掛品", amount: "420,000" }],
      credit: [{ account: "第1工程仕掛品", amount: "420,000" }],
    },
    pitfall:
      "先入先出法の「当月投入換算量」は「完成＋月末−月初」で求めます。月初の換算量を引くのを忘れないこと！",
    diagram: "process-box",
    miniQuiz: {
      question: "加工費の進捗度について、月初仕掛品100個(進捗50%)、当月完成500個、月末仕掛品200個(進捗40%)のとき、加工費の当月投入換算量は？",
      choices: ["530個", "600個", "580個"],
      answerIndex: 0,
      explanation: "完成500 ＋ 月末(200×0.4＝80) − 月初(100×0.5＝50) ＝ 530個です。",
    },
  },
  {
    id: "l-ind-06",
    subject: "industrial",
    category: "g2-ind-standard",
    order: 16,
    title: "標準原価計算と原価差異分析（シュラッター図）",
    frequency: "A",
    estimatedMinutes: 10,
    summary:
      "標準原価と実際原価の差を、材料費（価格・数量）・労務費（賃率・時間）・製造間接費（予算・能率・操業度）へ分解する分析手法を習得します。",
    keyPoints: [
      "すべての差異は「標準（予定）− 実際」で計算。プラスなら有利差異、マイナスなら不利差異。",
      "直接材料費：価格差異＝(標準単価−実際単価)×実際消費量、数量差異＝標準単価×(標準消費量−実際消費量)。",
      "製造間接費のシュラッター図：固定費予算と変動費率の直線を描き、予算差異・変動費能率差異・固定費能率差異・操業度差異を視覚的に読み取る。",
    ],
    formulas: [
      { label: "材料価格差異", expression: "(標準単価 − 実際単価) × 実際消費量" },
      { label: "材料数量差異", expression: "標準単価 × (標準消費量 − 実際消費量)" },
      { label: "操業度差異", expression: "固定費率 × (実際操業度 − 基準操業度)" },
    ],
    exampleEntry: {
      caption: "材料価格差異 12,000円（不利）・材料数量差異 5,000円（有利）の計上",
      debit: [{ account: "材料価格差異", amount: "12,000" }],
      credit: [
        { account: "材料数量差異", amount: "5,000" },
        { account: "仕掛品", amount: "7,000" },
      ],
    },
    pitfall:
      "価格差異（賃率差異）は「実際消費量（実際時間）」を掛け、数量差異（時間差異）は「標準単価（標準賃率）」を掛けます（内側・外側のボックス図で確認）。",
    diagram: "schlatter",
    miniQuiz: {
      question: "標準単価@100円、実際単価@105円、標準消費量500kg、実際消費量480kgのとき、材料数量差異は？",
      choices: ["有利差異 2,000円", "不利差異 2,000円", "有利差異 2,100円"],
      answerIndex: 0,
      explanation: "標準単価100円 × (標準500kg − 実際480kg) ＝ ＋2,000円（有利差異）です。",
    },
  },
  {
    id: "l-ind-07",
    subject: "industrial",
    category: "g2-ind-direct",
    order: 17,
    title: "直接原価計算・CVP分析・本社工場会計",
    frequency: "A",
    estimatedMinutes: 9,
    summary:
      "第5問の定番であるCVP分析（損益分岐点売上高・目標営業利益達成売上高・安全余裕率）と、固定費調整・本社工場会計をまとめます。",
    keyPoints: [
      "直接原価計算では変動費と固定費に分け、「売上高 − 変動費 ＝ 貢献利益」「貢献利益 − 固定費 ＝ 営業利益」と計算する。",
      "損益分岐点売上高 ＝ 固定費 ÷ 貢献利益率（貢献利益率 ＝ 1 − 変動費率）。",
      "安全余裕率 ＝ (実際売上高 − 損益分岐点売上高) ÷ 実際売上高。高いほど不況に強い。",
      "本社工場会計：工場側には買掛金・売掛金などの勘定がなく、本社とのやり取りは「本社」勘定で処理する。",
    ],
    formulas: [
      { label: "損益分岐点売上高", expression: "固定費 ÷ 貢献利益率" },
      { label: "目標利益達成売上高", expression: "(固定費 ＋ 目標営業利益) ÷ 貢献利益率" },
      { label: "安全余裕率", expression: "(実際売上高 − 損益分岐点売上高) ÷ 実際売上高" },
    ],
    exampleEntry: {
      caption: "本社が掛け購入した材料 150,000円を工場へ納入（工場側仕訳）",
      debit: [{ account: "材料", amount: "150,000" }],
      credit: [{ account: "本社", amount: "150,000" }],
    },
    pitfall:
      "全部原価計算と直接原価計算の営業利益の差は「期末仕掛品・製品に含まれる固定製造原価 − 期首仕掛品・製品に含まれる固定製造原価」で一発検算できます。",
    diagram: "cvp-chart",
    miniQuiz: {
      question: "単価1,000円、変動費@600円、固定費 400,000円のとき、損益分岐点販売数量は何個？",
      choices: ["400個", "1,000個", "667個"],
      answerIndex: 1,
      explanation: "1個あたり貢献利益は 1,000 − 600 ＝ 400円。固定費 400,000円 ÷ 400円 ＝ 1,000個です。",
    },
  },
];

export function getGrade2Lesson(id: string): Grade2Lesson | undefined {
  return GRADE2_LESSONS.find((lesson) => lesson.id === id);
}
