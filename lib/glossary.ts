/**
 * 日商簿記3級・2級（商業簿記・工業簿記）の重要用語・勘定科目辞典と横断検索エンジン。
 */

export type GlossaryGrade = "3" | "2";
export type GlossarySubject = "commercial" | "industrial" | "common";
export type GlossaryElement =
  | "asset"
  | "liability"
  | "equity"
  | "revenue"
  | "expense"
  | "manufacturing"
  | "concept";

export type GlossaryEntry = {
  id: string;
  term: string;
  reading: string;
  grade: GlossaryGrade;
  subject: GlossarySubject;
  element: GlossaryElement;
  normalSide: "debit" | "credit" | "none";
  shortDesc: string;
  detail: string;
  example: string;
  relatedTerms: string[];
  tags: string[];
};

export const ELEMENT_LABELS: Record<GlossaryElement, string> = {
  asset: "資産",
  liability: "負債",
  equity: "純資産",
  revenue: "収益",
  expense: "費用",
  manufacturing: "製造・原価",
  concept: "重要概念・計算",
};

export const SUBJECT_LABELS: Record<GlossarySubject, string> = {
  commercial: "商業簿記",
  industrial: "工業簿記",
  common: "共通基礎",
};

export const KANA_ROWS: { key: string; label: string; pattern: RegExp }[] = [
  { key: "a", label: "あ", pattern: /^[あ-おぁ-ぉ]/ },
  { key: "ka", label: "か", pattern: /^[か-ご]/ },
  { key: "sa", label: "さ", pattern: /^[さ-ぞ]/ },
  { key: "ta", label: "た", pattern: /^[た-ど]/ },
  { key: "na", label: "な", pattern: /^[な-の]/ },
  { key: "ha", label: "は", pattern: /^[は-ぽ]/ },
  { key: "ma", label: "ま", pattern: /^[ま-も]/ },
  { key: "ya", label: "や", pattern: /^[や-よゃ-ょ]/ },
  { key: "ra", label: "ら", pattern: /^[ら-ろ]/ },
  { key: "wa", label: "わ", pattern: /^[わ-ん]/ },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // ── 共通・3級基礎 ──────────────────────────────────────────
  {
    id: "debit-credit",
    term: "借方・貸方",
    reading: "かりかた・かしかた",
    grade: "3",
    subject: "common",
    element: "concept",
    normalSide: "none",
    shortDesc: "仕訳やT勘定の左側（借方）と右側（貸方）。すべての取引は借方合計＝貸方合計で記録する。",
    detail:
      "資産と費用の増加は「借方（左）」、負債・純資産・収益の増加は「貸方（右）」に記入します。減少はその反対側です。",
    example: "現金 10,000 ／ 売上 10,000（資産増＝借方、収益増＝貸方）",
    relatedTerms: ["bs", "pl", "t-account"],
    tags: ["仕訳", "ホームポジション", "貸借平均の原理"],
  },
  {
    id: "bs",
    term: "貸借対照表（B/S）",
    reading: "たいしゃくたいしょうひょう",
    grade: "3",
    subject: "common",
    element: "concept",
    normalSide: "none",
    shortDesc: "決算日など一定時点の財政状態（資産・負債・純資産）を表す財務諸表。",
    detail:
      "左側に資産、右側に負債と純資産を記載し、必ず「資産＝負債＋純資産」で一致します。2級第3問の頻出作成対象です。",
    example: "資産 1,000万円 ＝ 負債 400万円 ＋ 純資産 600万円",
    relatedTerms: ["pl", "debit-credit", "deferred-tax-asset"],
    tags: ["BS", "B/S", "バランスシート", "財務諸表"],
  },
  {
    id: "pl",
    term: "損益計算書（P/L）",
    reading: "そんえきけいさんしょ",
    grade: "3",
    subject: "common",
    element: "concept",
    normalSide: "none",
    shortDesc: "1会計期間の経営成績（収益・費用・利益）を表す財務諸表。",
    detail:
      "売上総利益→営業利益→経常利益→税引前当期純利益→当期純利益の5段階の利益区分を押さえることが2級第3問攻略の鍵です。",
    example: "売上高 − 売上原価 ＝ 売上総利益 ／ 売上総利益 − 販管費 ＝ 営業利益",
    relatedTerms: ["bs", "cost-of-sales", "cvp"],
    tags: ["PL", "P/L", "財務諸表", "営業利益", "経常利益"],
  },
  {
    id: "t-account",
    term: "T勘定（勘定口座）",
    reading: "てぃーかんじょう",
    grade: "3",
    subject: "common",
    element: "concept",
    normalSide: "none",
    shortDesc: "総勘定元帳の簡易表記。T字の左に借方、右に貸方を記入して残高を視覚化する。",
    detail:
      "2級では固定資産・有価証券・仕掛品・製造間接費などの計算問題を解く際、下書きとしてT勘定を描くことでミスを激減できます。",
    example: "仕掛品T勘定：借方（月初＋当月投入）＝ 貸方（完成品＋月末）",
    relatedTerms: ["debit-credit", "wip", "factory-overhead"],
    tags: ["下書き", "元帳", "転記"],
  },
  {
    id: "cost-of-sales",
    term: "売上原価",
    reading: "うりあげげんか",
    grade: "3",
    subject: "common",
    element: "expense",
    normalSide: "debit",
    shortDesc: "当期に販売した商品・製品の仕入原価または製造原価。",
    detail:
      "商業簿記では「期首商品＋当期仕入−期末商品（しーくりくりしー）」、工業簿記では「期首製品＋当期製品製造原価−期末製品」で算定します。",
    example: "仕入(売上原価) ／ 繰越商品、繰越商品 ／ 仕入",
    relatedTerms: ["inventory-shrinkage", "inventory-valuation-loss", "finished-goods"],
    tags: ["しーくりくりしー", "三分法", "PL"],
  },
  {
    id: "allowance-doubtful",
    term: "貸倒引当金",
    reading: "かしだおれひきあてきん",
    grade: "3",
    subject: "commercial",
    element: "asset",
    normalSide: "credit",
    shortDesc: "売掛金や受取手形などの回収不能見込額に備える評価勘定（資産のマイナス）。",
    detail:
      "貸方残高を持つ資産の控除項目です。決算では期末債権残高×貸倒実績率から整理前残高を差し引く「差額補充法」で繰り入れます。",
    example: "貸倒引当金繰入 7,000 ／ 貸倒引当金 7,000",
    relatedTerms: ["deferred-tax-asset", "provision-bonus"],
    tags: ["差額補充法", "評価勘定", "決算整理"],
  },
  {
    id: "depreciation",
    term: "減価償却費・減価償却累計額",
    reading: "げんかしょうきゃくひ",
    grade: "3",
    subject: "commercial",
    element: "expense",
    normalSide: "debit",
    shortDesc: "建物・備品・機械などの取得原価を耐用年数にわたって費用配分する手続き。",
    detail:
      "2級では定額法に加え、未償却残高に償却率を掛ける「定率法」と、利用量に応じた「生産高比例法」が出題されます。",
    example: "定率法：(取得原価 − 減価償却累計額) × 償却率",
    relatedTerms: ["declining-balance", "units-of-production", "advanced-depreciation"],
    tags: ["定額法", "定率法", "生産高比例法", "間接法"],
  },
  {
    id: "electronic-receivable",
    term: "電子記録債権・電子記録債務",
    reading: "でんしきろくさいけん",
    grade: "3",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "手形に代わる電子的な金銭債権・債務（でんさい）。",
    detail:
      "2級では銀行への割引（譲渡）が出題され、割引料は手形売却損ではなく「電子記録債権売却損」を用います。",
    example: "当座預金 247,000・電子記録債権売却損 3,000 ／ 電子記録債権 250,000",
    relatedTerms: ["note-discounting", "dishonored-note"],
    tags: ["でんさい", "電債", "電子記録債権売却損"],
  },

  // ── 2級 商業簿記 ───────────────────────────────────────────
  {
    id: "contract-asset-liability",
    term: "契約資産・契約負債",
    reading: "けいやくしさん・けいやくふさい",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "収益認識会計基準における債権（条件付き請求権）と前受対価（履行義務）。",
    detail:
      "「契約資産」は履行義務を充足したが他の履行義務の完了まで請求できない権利。「契約負債」は商品引渡前に受け取った手付金など（負債・貸方増）。",
    example: "契約負債 120,000・売掛金 280,000 ／ 売上 400,000",
    relatedTerms: ["refund-liability", "pl"],
    tags: ["収益認識", "履行義務", "前受金"],
  },
  {
    id: "refund-liability",
    term: "返金負債",
    reading: "へんきんふさい",
    grade: "2",
    subject: "commercial",
    element: "liability",
    normalSide: "credit",
    shortDesc: "売上割戻や返品など、顧客に返金すると見込まれる金額を計上する負債勘定。",
    detail:
      "収益認識基準では、販売時点で返金が見込まれる割戻相当額を売上から除き、「返金負債」として負債計上します。",
    example: "売掛金 500,000 ／ 売上 480,000・返金負債 20,000",
    relatedTerms: ["contract-asset-liability"],
    tags: ["収益認識", "割戻", "リベート"],
  },
  {
    id: "inventory-shrinkage",
    term: "棚卸減耗損",
    reading: "たなおろしげんもうそん",
    grade: "2",
    subject: "commercial",
    element: "expense",
    normalSide: "debit",
    shortDesc: "帳簿棚卸数量と実地棚卸数量の差（紛失・蒸発など）による原価損失。",
    detail:
      "計算式は「(帳簿数量 − 実地数量) × 取得原価」。原価性がある場合はP/Lの売上原価（または販管費）に算入します。",
    example: "棚卸減耗損 5,000 ／ 繰越商品 5,000",
    relatedTerms: ["inventory-valuation-loss", "cost-of-sales"],
    tags: ["決算整理", "ボックス図", "実地棚卸"],
  },
  {
    id: "inventory-valuation-loss",
    term: "商品評価損",
    reading: "しょうひんひょうかそん",
    grade: "2",
    subject: "commercial",
    element: "expense",
    normalSide: "debit",
    shortDesc: "期末商品の正味売却価額（時価）が取得原価を下回った際の切下げ損失。",
    detail:
      "計算式は「(取得原価 − 正味売却価額) × 実地棚卸数量」。必ず『実地数量』を掛ける点が最頻出のひっかけポイントです。",
    example: "商品評価損 7,600 ／ 繰越商品 7,600",
    relatedTerms: ["inventory-shrinkage", "cost-of-sales"],
    tags: ["低価法", "正味売却価額", "決算整理"],
  },
  {
    id: "bank-reconciliation",
    term: "銀行勘定調整表",
    reading: "ぎんこうかんじょうちょうせいひょう",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "企業の当座預金帳簿残高と銀行残高証明書の不一致原因を整理する表。",
    detail:
      "企業側修正（要仕訳）：未渡小切手・連絡未通知・誤記入。銀行側調整（仕訳不要）：時間外預入・未取付小切手。この2分類が合否を分けます。",
    example: "未渡小切手の修正：当座預金 45,000 ／ 買掛金 45,000",
    relatedTerms: ["debit-credit"],
    tags: ["未渡小切手", "未取付小切手", "連絡未通知", "時間外預入"],
  },
  {
    id: "note-discounting",
    term: "手形の割引（手形売却損）",
    reading: "てがたのわりびき",
    grade: "2",
    subject: "commercial",
    element: "expense",
    normalSide: "debit",
    shortDesc: "満期日前の受取手形を銀行に買い取ってもらい現金化する取引。",
    detail:
      "手形金額から差し引かれる割引料（利息相当額）は、支払利息ではなく「手形売却損」（営業外費用）で処理します。",
    example: "当座預金 295,500・手形売却損 4,500 ／ 受取手形 300,000",
    relatedTerms: ["electronic-receivable", "dishonored-note"],
    tags: ["手形売却損", "割引料", "裏書譲渡"],
  },
  {
    id: "dishonored-note",
    term: "不渡手形",
    reading: "ふわたりてがた",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "満期日に支払われなかった手形債権を区分管理する資産勘定。",
    detail:
      "手形金額に支払拒絶証書作成費用などの償還請求諸費用を加えた合計額を「不渡手形」に振り替えます。",
    example: "不渡手形 205,000 ／ 受取手形 200,000・現金 5,000",
    relatedTerms: ["note-discounting", "electronic-receivable"],
    tags: ["償還請求", "支払拒絶証書"],
  },
  {
    id: "trading-securities",
    term: "売買目的有価証券",
    reading: "ばいばいもくてきゆうかしょうけん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "時価の変動により短期的な利益を得る目的で保有する株式・債券。",
    detail:
      "購入手数料は取得原価に含めます。決算時は時価評価し、評価差額はP/Lの「有価証券評価益／損」とします。",
    example: "売買目的有価証券 13,000 ／ 有価証券評価益 13,000",
    relatedTerms: ["held-to-maturity", "available-for-sale", "subsidiary-stock"],
    tags: ["有価証券", "時価評価", "有価証券評価益"],
  },
  {
    id: "held-to-maturity",
    term: "満期保有目的債券（償却原価法）",
    reading: "まんきほゆうもくてきさいけん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "満期まで所有する意図を持つ国債・社債。期末は時価評価せず償却原価法を適用。",
    detail:
      "取得価額と額面金額の差額が金利調整と認められる場合、満期までの期間で均等配分（定額法）して「有価証券利息」に計上します。",
    example: "満期保有目的債券 6,000 ／ 有価証券利息 6,000",
    relatedTerms: ["trading-securities", "available-for-sale"],
    tags: ["償却原価法", "定額法", "有価証券利息", "社債"],
  },
  {
    id: "available-for-sale",
    term: "その他有価証券（全部純資産直入法）",
    reading: "そのたゆうかしょうけん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "売買目的・満期保有・子会社/関連会社株式のいずれにも該当しない有価証券。",
    detail:
      "期末は時価評価しますが、評価差額はP/Lに入れず、純資産の「その他有価証券評価差額金」に直入し、翌期首に再振替仕訳を行います。",
    example: "その他有価証券 25,000 ／ その他有価証券評価差額金 25,000",
    relatedTerms: ["trading-securities", "held-to-maturity", "deferred-tax-asset"],
    tags: ["その他有価証券評価差額金", "全部純資産直入法", "純資産"],
  },
  {
    id: "subsidiary-stock",
    term: "子会社株式",
    reading: "こがいしゃかぶしき",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "議決権の過半数（50%超）を所有して支配する会社の株式。",
    detail:
      "個別財務諸表では取得原価で評価します。連結財務諸表の作成時には、子会社の純資産と相殺消去（資本連結）を行います。",
    example: "連結修正：資本金・利益剰余金・のれん ／ 子会社株式・非支配株主持分",
    relatedTerms: ["goodwill", "non-controlling-interest", "consolidation"],
    tags: ["連結会計", "支配獲得日", "親会社"],
  },
  {
    id: "declining-balance",
    term: "定率法",
    reading: "ていりつほう",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "期首の未償却残高（取得原価−減価償却累計額）に一定の償却率を掛ける減価償却法。",
    detail:
      "取得初期に多く償却し、年々償却費が逓減します。取得原価そのままではなく『累計額を引いた残高』に掛けるのが鉄則です。",
    example: "(取得原価 500,000 − 累計額 100,000) × 20% ＝ 80,000円",
    relatedTerms: ["depreciation", "units-of-production"],
    tags: ["減価償却", "未償却残高", "200%定率法"],
  },
  {
    id: "units-of-production",
    term: "生産高比例法",
    reading: "せいさんだかひれいほう",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "走行距離や稼働時間など、当期の実際利用量の割合に応じて減価償却費を計算する方法。",
    detail:
      "車両運搬具や航空機、鉱業用設備などに適用されます。公式は「(取得原価−残存価額)×当期利用量÷総見積利用量」です。",
    example: "(1,000,000 − 100,000) × 15,000km ÷ 100,000km ＝ 135,000円",
    relatedTerms: ["depreciation", "declining-balance"],
    tags: ["減価償却", "車両運搬具", "走行距離"],
  },
  {
    id: "advanced-depreciation",
    term: "圧縮記帳（固定資産圧縮損）",
    reading: "あっしゅくきちょう",
    grade: "2",
    subject: "commercial",
    element: "expense",
    normalSide: "debit",
    shortDesc: "国庫補助金などで固定資産を取得した際、受贈益と同額の圧縮損を計上して課税を繰り延べる処理。",
    detail:
      "直接減額方式では「固定資産圧縮損／機械装置」と仕訳し、翌期以降の減価償却は圧縮後の帳簿価額を基礎に行います。",
    example: "固定資産圧縮損 400,000 ／ 機械装置 400,000",
    relatedTerms: ["depreciation"],
    tags: ["国庫補助金受贈益", "直接減額方式", "固定資産"],
  },
  {
    id: "finance-lease",
    term: "ファイナンス・リース（リース資産・債務）",
    reading: "ふぁいなんすりーす",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "中途解約不能かつフルペイアウトのリース取引。売買取引に準じて資産・負債計上する。",
    detail:
      "利子抜き法では見積現金購入価額（元本）でリース資産・リース債務を計上し、支払時に元本返済と支払利息に分離します。",
    example: "リース資産 500,000 ／ リース債務 500,000",
    relatedTerms: ["depreciation"],
    tags: ["利子抜き法", "利子込み法", "所有権移転外"],
  },
  {
    id: "fire-suspense",
    term: "火災未決算・保険差益",
    reading: "かさいみけっさん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "保険契約のある固定資産が火災で焼失した際、保険金額が確定するまで用いる一時勘定。",
    detail:
      "焼失時に帳簿価額を「火災未決算」へ振り替え、保険金確定時に差額を「保険差益」（特別利益）または「火災損失」（特別損失）とします。",
    example: "当座預金 750,000 ／ 火災未決算 600,000・保険差益 150,000",
    relatedTerms: ["depreciation"],
    tags: ["保険金", "火災損失", "固定資産"],
  },
  {
    id: "retirement-benefit",
    term: "退職給付引当金・退職給付費用",
    reading: "たいしょくきゅうふひきあてきん",
    grade: "2",
    subject: "commercial",
    element: "liability",
    normalSide: "credit",
    shortDesc: "従業員の将来の退職金支払いに備えて毎期積み立てる固定負債。",
    detail:
      "繰入時の借方科目は「退職給付引当金繰入」ではなく『退職給付費用』を使う点が定番の注意点です。",
    example: "退職給付費用 150,000 ／ 退職給付引当金 150,000",
    relatedTerms: ["provision-bonus", "allowance-doubtful"],
    tags: ["引当金", "固定負債", "決算整理"],
  },
  {
    id: "provision-bonus",
    term: "賞与引当金・修繕引当金",
    reading: "しょうよひきあてきん",
    grade: "2",
    subject: "commercial",
    element: "liability",
    normalSide: "credit",
    shortDesc: "翌期支給の賞与や将来の大規模修繕のうち当期負担分を見積計上する負債性引当金。",
    detail:
      "実際に支払ったときはまず引当金残高を取り崩し、引当金を超える不足額だけを当期の費用（賞与・修繕費）にします。",
    example: "修繕引当金 250,000・修繕費 70,000 ／ 当座預金 320,000",
    relatedTerms: ["retirement-benefit", "allowance-doubtful"],
    tags: ["製品保証引当金", "流動負債", "取り崩し"],
  },
  {
    id: "foreign-currency",
    term: "外貨建取引・為替差損益",
    reading: "がいかだてとりひき",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "ドルなどの外貨建てで行われる売買・債権債務の円換算とレート変動差額の処理。",
    detail:
      "発生時は取引日レート（HR）、決済時・決算日の金銭債権債務は決算日レート（CR）で換算し、差額を「為替差益／為替差損」とします。取引同時予約の振当処理では予約レートを直接使います。",
    example: "当座預金 150,000 ／ 売掛金 145,000・為替差益 5,000",
    relatedTerms: ["pl"],
    tags: ["HR", "CR", "為替予約", "振当処理", "為替差益", "為替差損"],
  },
  {
    id: "deferred-tax-asset",
    term: "繰延税金資産・法人税等調整額",
    reading: "くりのべぜいきんしさん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "税効果会計により、将来減算一時差異×実効税率で計上する資産と法人税等の調整科目。",
    detail:
      "貸倒引当金繰入超過額など、会計上は費用だが税務上は将来の損金になる差異に対して「繰延税金資産／法人税等調整額」を計上し、当期の税負担を適正化します。",
    example: "繰延税金資産 30,000 ／ 法人税等調整額 30,000",
    relatedTerms: ["bs", "pl", "allowance-doubtful"],
    tags: ["税効果会計", "一時差異", "実効税率", "将来減算一時差異"],
  },
  {
    id: "capital-legal-reserve",
    term: "資本準備金・利益準備金",
    reading: "しほんじゅんびきん・りえきじゅんびきん",
    grade: "2",
    subject: "commercial",
    element: "equity",
    normalSide: "credit",
    shortDesc: "会社法により積立が定められた法定準備金（純資産の部）。",
    detail:
      "増資時は払込額の1/2までを資本準備金にできます。剰余金配当時は「min(配当×1/10, 資本金×1/4 − 既存準備金合計)」を利益準備金に積み立てます。",
    example: "繰越利益剰余金 330,000 ／ 未払配当金 300,000・利益準備金 30,000",
    relatedTerms: ["bs", "consolidation"],
    tags: ["株主資本等変動計算書", "増資", "剰余金の配当", "1/4上限"],
  },
  {
    id: "consolidation",
    term: "連結会計（資本連結・成果連結）",
    reading: "れんけつかいけい",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "親会社と子会社を1つの企業集団とみなして連結財務諸表を作成する会計手続き。",
    detail:
      "資本連結（親の投資と子の資本の相殺消去）と成果連結（内部取引・債権債務・未実現利益の消去）の2本柱で構成されます。",
    example: "内部売上消去：売上 400,000 ／ 売上原価 400,000",
    relatedTerms: ["goodwill", "non-controlling-interest", "unrealized-profit", "subsidiary-stock"],
    tags: ["支配獲得日", "開始仕訳", "P社", "S社"],
  },
  {
    id: "goodwill",
    term: "のれん・のれん償却",
    reading: "のれん",
    grade: "2",
    subject: "commercial",
    element: "asset",
    normalSide: "debit",
    shortDesc: "子会社株式の取得原価が子会社純資産の親会社持分を上回る差額（無形固定資産）。",
    detail:
      "ブランド力や超過収益力を表します。日本の会計基準では20年以内の定額法で毎期償却し、「のれん償却」（販管費）を計上します。",
    example: "のれん償却 10,000 ／ のれん 10,000",
    relatedTerms: ["consolidation", "non-controlling-interest", "subsidiary-stock"],
    tags: ["連結会計", "資本連結", "無形固定資産"],
  },
  {
    id: "non-controlling-interest",
    term: "非支配株主持分",
    reading: "ひしはいかぶぬしもちぶん",
    grade: "2",
    subject: "commercial",
    element: "equity",
    normalSide: "credit",
    shortDesc: "子会社の純資産のうち、親会社以外の株主（非支配株主）に帰属する部分。",
    detail:
      "連結B/Sの純資産の部に表示します。子会社の当期純利益のうち非支配株主の割合分は「非支配株主に帰属する当期純利益」として振り替えます。",
    example: "S社純資産 1,000,000 × 非支配比率 20% ＝ 200,000円",
    relatedTerms: ["consolidation", "goodwill", "subsidiary-stock"],
    tags: ["連結会計", "純資産", "少数株主"],
  },
  {
    id: "unrealized-profit",
    term: "未実現利益の消去",
    reading: "みじつげんりえきのしょうきょ",
    grade: "2",
    subject: "commercial",
    element: "concept",
    normalSide: "none",
    shortDesc: "連結グループ内部で売買され、期末にグループ内に売れ残っている商品等に含まれる内部利益を取り消す処理。",
    detail:
      "外部に販売されるまで利益は実現していないとみなします。ダウンストリーム（親→子）では「売上原価／繰越商品」で消去します。",
    example: "売上原価 20,000 ／ 繰越商品 20,000（期末内部在庫×利益率）",
    relatedTerms: ["consolidation", "cost-of-sales"],
    tags: ["成果連結", "ダウンストリーム", "アップストリーム"],
  },

  // ── 2級 工業簿記 ───────────────────────────────────────────
  {
    id: "cost-flow",
    term: "勘定連絡図（製造原価の流れ）",
    reading: "かんじょうれんらくず",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "材料・賃金・経費から仕掛品・製造間接費を経て製品・売上原価へ至る工業簿記の全体地図。",
    detail:
      "直接費は仕掛品へ直行し、間接費は一度「製造間接費」に集めてから仕掛品へ配賦されます。この流れを押さえるだけで工業簿記の仕訳が劇的に理解できます。",
    example: "材料・賃金・経費 →（直接費／製造間接費）→ 仕掛品 → 製品 → 売上原価",
    relatedTerms: ["wip", "factory-overhead", "finished-goods"],
    tags: ["工業簿記", "直接費", "間接費"],
  },
  {
    id: "direct-indirect-cost",
    term: "直接費・間接費（費目別計算）",
    reading: "ちょくせつひ・かんせつひ",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "debit",
    shortDesc: "特定製品との消費関係が明確な原価（直接費）と、複数製品に共通発生する原価（間接費）。",
    detail:
      "直接材料費・直接労務費・直接経費（外注加工賃など）は「仕掛品」へ、間接材料費・間接労務費・間接経費は「製造間接費」へ振り替えます。",
    example: "仕掛品 160,000・製造間接費 35,000 ／ 材料 195,000",
    relatedTerms: ["cost-flow", "wip", "factory-overhead"],
    tags: ["材料費", "労務費", "経費", "外注加工賃"],
  },
  {
    id: "wip",
    term: "仕掛品",
    reading: "しかかりひん",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "debit",
    shortDesc: "製造途中の未完成品に投入された原価を集計する資産（製造）勘定。",
    detail:
      "借方に月初仕掛品と当月製造費用（直接費＋製造間接費配賦額）を集め、完成した分を貸方から「製品」勘定へ振り替えます。",
    example: "製品 260,000 ／ 仕掛品 260,000（完成品振替）",
    relatedTerms: ["cost-flow", "finished-goods", "equivalent-units"],
    tags: ["棚卸資産", "製造原価", "第1工程仕掛品"],
  },
  {
    id: "finished-goods",
    term: "製品",
    reading: "せいひん",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "debit",
    shortDesc: "工場で完成し、販売可能な状態にある完成品を表す資産勘定。",
    detail:
      "販売（引渡し）が行われたタイミングで、製品勘定の貸方から「売上原価」勘定の借方へ振り替えます。",
    example: "売上原価 260,000 ／ 製品 260,000",
    relatedTerms: ["wip", "cost-of-sales", "cost-flow"],
    tags: ["完成品", "棚卸資産", "売上原価"],
  },
  {
    id: "factory-overhead",
    term: "製造間接費・予定配賦",
    reading: "せいぞうかんせつひ",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "debit",
    shortDesc: "間接材料費・間接労務費・間接経費を集計し、予定配賦率で仕掛品へ配賦する勘定。",
    detail:
      "「予定配賦額 ＝ 予定配賦率 × 実際操業度」。月末に借方（実際発生額）と貸方（予定配賦額）の差額を「製造間接費配賦差異」として把握します。",
    example: "仕掛品 240,000 ／ 製造間接費 240,000",
    relatedTerms: ["overhead-variance", "schlatter", "t-account"],
    tags: ["予定配賦率", "基準操業度", "直接作業時間"],
  },
  {
    id: "overhead-variance",
    term: "製造間接費配賦差異（有利差異・不利差異）",
    reading: "せいぞうかんせつひはいふさい",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "debit",
    shortDesc: "製造間接費の予定配賦額と実際発生額の差額。予定−実際が負なら不利（借方）差異。",
    detail:
      "実際発生額が予定より多ければコスト超過＝不利差異（借方差異）、少なければコスト節約＝有利差異（貸方差異）。年度末は原則として売上原価に賦課します。",
    example: "不利差異：製造間接費配賦差異 15,000 ／ 製造間接費 15,000",
    relatedTerms: ["factory-overhead", "schlatter", "standard-costing"],
    tags: ["借方差異", "貸方差異", "配賦不足", "配賦超過", "原価差異"],
  },
  {
    id: "departmental-costing",
    term: "部門別計算（直接配賦法）",
    reading: "ぶもんべつけいさん",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "製造間接費を製造部門と補助部門に集計し、補助部門費を製造部門へ配賦して製品原価精度を高める手法。",
    detail:
      "直接配賦法は補助部門同士の用役授受を無視し、製造部門（切削・組立など）の利用割合だけを分母にして配賦します。",
    example: "切削部門費 60,000・組立部門費 40,000 ／ 動力部門費 100,000",
    relatedTerms: ["factory-overhead", "job-order-costing"],
    tags: ["補助部門", "製造部門", "相互配賦法", "第1次集計", "第2次集計"],
  },
  {
    id: "job-order-costing",
    term: "個別原価計算・仕損品",
    reading: "こべつげんかけいさん",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "顧客の注文ごとに製造指図書を発行し、指図書別に原価を集計する受注生産型の原価計算。",
    detail:
      "完成・引渡済＝売上原価、完成・未引渡＝月末製品、未完成＝月末仕掛品。仕損品に売却評価額がある場合は「仕損品／仕掛品」で控除します。",
    example: "仕損品 8,000 ／ 仕掛品 8,000",
    relatedTerms: ["wip", "departmental-costing", "process-costing"],
    tags: ["製造指図書", "原価計算表", "仕損"],
  },
  {
    id: "process-costing",
    term: "総合原価計算（平均法・先入先出法）",
    reading: "そうごうげんかけいさん",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "規格品を大量生産する工場で、1ヶ月分の原価を完成品と月末仕掛品に按分する原価計算。",
    detail:
      "平均法は月初＋当月投入を平均化し、先入先出法（FIFO）は月末仕掛品がすべて当月投入分から成るとみなして月末原価を計算します。",
    example: "先入先出法 月末原価 ＝ 当月投入原価 × (月末換算量 ÷ 当月投入換算量)",
    relatedTerms: ["equivalent-units", "wip", "job-order-costing"],
    tags: ["FIFO", "ボックス図", "工程別", "組別", "等級別"],
  },
  {
    id: "equivalent-units",
    term: "完成品換算量",
    reading: "かんせいひんかんさんりょう",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "仕掛品の数量に加工進捗度を掛け、完成品何個分の作業に相当するかを表した数値。",
    detail:
      "加工費は工程の進行に応じて発生するため、必ず換算量でボックス図を描きます。先入先出法の当月投入換算量＝完成＋月末換算量−月初換算量。",
    example: "月末仕掛品 200個（進捗度40%）→ 完成品換算量 80個",
    relatedTerms: ["process-costing", "wip"],
    tags: ["加工費", "進捗度", "始点投入", "ボックス図"],
  },
  {
    id: "standard-costing",
    term: "標準原価計算（パーシャル・プラン）",
    reading: "ひょうじゅんげんかけいさん",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "科学的・統計的に設定した「標準原価」を用いて原価管理と差異分析を行う手法。",
    detail:
      "パーシャル・プランでは仕掛品の借方に実際原価、貸方に標準原価を記入し、差額を材料費差異・労務費差異・製造間接費差異へ分解します。",
    example: "材料価格差異＝(標準単価−実際単価)×実際消費量",
    relatedTerms: ["schlatter", "overhead-variance"],
    tags: ["標準原価カード", "材料価格差異", "材料数量差異", "賃率差異", "作業時間差異"],
  },
  {
    id: "schlatter",
    term: "シュラッター図",
    reading: "しゅらったーず",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "製造間接費の差異を予算差異・能率差異・操業度差異へ視覚的に分解するための図解。",
    detail:
      "公式法変動予算線（固定費予算＋変動費率×操業度）と標準配賦線を描き、実際操業度・標準操業度・基準操業度の3点から各差異を読み取ります。",
    example: "操業度差異 ＝ 固定費率 × (実際操業度 − 基準操業度)",
    relatedTerms: ["standard-costing", "overhead-variance", "factory-overhead"],
    tags: ["予算差異", "能率差異", "操業度差異", "公式法変動予算", "3分法"],
  },
  {
    id: "direct-costing",
    term: "直接原価計算・貢献利益",
    reading: "ちょくせつげんかけいさん",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "原価を変動費と固定費に分け、「売上高−変動費＝貢献利益」で利益管理を行う手法。",
    detail:
      "固定製造原価を期間原価として全額当期費用にする点が全部原価計算との違いです。外部報告用への「固定費調整」も頻出です。",
    example: "売上高 − 変動費 ＝ 貢献利益 ／ 貢献利益 − 固定費 ＝ 営業利益",
    relatedTerms: ["cvp", "pl"],
    tags: ["変動費", "固定費", "限界利益", "固定費調整", "全部原価計算"],
  },
  {
    id: "cvp",
    term: "CVP分析（損益分岐点・安全余裕率）",
    reading: "しーぶいぴーぶんせき",
    grade: "2",
    subject: "industrial",
    element: "concept",
    normalSide: "none",
    shortDesc: "原価（Cost）・営業量（Volume）・利益（Profit）の関係から損益分岐点や目標利益を分析する手法。",
    detail:
      "損益分岐点売上高＝固定費÷貢献利益率。安全余裕率＝(実際売上高−損益分岐点売上高)÷実際売上高。第5問の最重要得点源です。",
    example: "固定費 800,000円 ÷ 貢献利益率 0.4 ＝ 損益分岐点売上高 2,000,000円",
    relatedTerms: ["direct-costing", "pl"],
    tags: ["BEP", "損益分岐点", "安全余裕率", "目標営業利益", "貢献利益率"],
  },
  {
    id: "head-office-factory",
    term: "本社工場会計（本社勘定・工場勘定）",
    reading: "ほんしゃこうじょうかいけい",
    grade: "2",
    subject: "industrial",
    element: "manufacturing",
    normalSide: "none",
    shortDesc: "本社と工場で帳簿を独立管理し、相互の取引を「工場」「本社」という照合勘定で記帳する仕組み。",
    detail:
      "工場側には現金・買掛金・売掛金などの勘定がないため、本社が代理で支払った材料費や賃金の相手科目は「本社」を用います。",
    example: "工場側：材料 150,000 ／ 本社 150,000",
    relatedTerms: ["cost-flow", "finished-goods"],
    tags: ["工場独立会計", "照合勘定", "本社", "工場"],
  },
];

export function normalizeSearchText(value: string): string {
  // カタカナをひらがなへ統一し、全角英数・スペースを正規化
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60),
    )
    .replace(/[\s　・／/()（）]/g, "");
}

export type GlossaryFilterOptions = {
  query?: string;
  grade?: "all" | GlossaryGrade;
  subject?: "all" | GlossarySubject;
  element?: "all" | GlossaryElement;
  kanaRow?: string | null;
};

export function searchGlossary(
  entries: readonly GlossaryEntry[],
  options: GlossaryFilterOptions,
): GlossaryEntry[] {
  const q = normalizeSearchText(options.query ?? "");
  const rowMatcher = options.kanaRow
    ? KANA_ROWS.find((r) => r.key === options.kanaRow)?.pattern
    : undefined;

  return entries.filter((entry) => {
    if (options.grade && options.grade !== "all" && entry.grade !== options.grade) {
      return false;
    }
    if (options.subject && options.subject !== "all" && entry.subject !== options.subject) {
      return false;
    }
    if (options.element && options.element !== "all" && entry.element !== options.element) {
      return false;
    }
    if (rowMatcher && !rowMatcher.test(entry.reading)) {
      return false;
    }
    if (!q) return true;

    const haystack = normalizeSearchText(
      [
        entry.term,
        entry.reading,
        entry.shortDesc,
        entry.detail,
        entry.example,
        ...entry.tags,
      ].join(" "),
    );
    return haystack.includes(q);
  });
}
