import { scoreJournalEntry, type EntryLine } from "./scoring.ts";
import { getGrade2Question, type Grade2Question } from "./questions-grade2.ts";

/**
 * 日商簿記2級 本試験形式模擬試験（90分・100点満点・70点合格）のデータと採点エンジン。
 *
 * 配点構成（本試験準拠）：
 * - 第1問：商業簿記 仕訳問題（5問 × 4点 ＝ 20点）
 * - 第2問：商業簿記 個別論点（有価証券・連結会計の数値穴埋め：5問 × 4点 ＝ 20点）
 * - 第3問：商業簿記 財務諸表（P/L・B/Sの主要金額穴埋め：5問 × 4点 ＝ 20点）
 * - 第4問：工業簿記 仕訳（3問 × 4点 ＝ 12点）＋ 個別原価計算・勘定記入（4問 × 4点 ＝ 16点）＝ 28点
 * - 第5問：工業簿記 総合原価計算・標準原価差異・CVP分析（3問 × 4点 ＝ 12点）
 * 合計：100点（合格基準：70点以上）
 */

export const GRADE2_EXAM_TIME_SECONDS = 90 * 60;
export const GRADE2_PASSING_SCORE = 70;

export type NumericSubQuestion = {
  id: string;
  label: string;
  prompt: string;
  unit: string;
  expectedNumber: number;
  points: number;
  explanation: string;
};

export type Grade2ExamSectionId = "sec1" | "sec2" | "sec3" | "sec4" | "sec5";

export type Grade2MockExamDefinition = {
  id: string;
  title: string;
  subtitle: string;
  timeLimitSeconds: number;
  passingScore: number;
  section1JournalIds: string[]; // 5問 × 4点 = 20点
  section2Title: string;
  section2Lead: string;
  section2Items: NumericSubQuestion[]; // 20点
  section3Title: string;
  section3Lead: string;
  section3Items: NumericSubQuestion[]; // 20点
  section4JournalIds: string[]; // 3問 × 4点 = 12点
  section4CalcTitle: string;
  section4CalcLead: string;
  section4CalcItems: NumericSubQuestion[]; // 16点
  section5Title: string;
  section5Lead: string;
  section5Items: NumericSubQuestion[]; // 12点
};

export const GRADE2_MOCK_EXAM: Grade2MockExamDefinition = {
  id: "g2-mock-01",
  title: "日商簿記2級 本試験形式 模擬試験（第1回）",
  subtitle: "商業簿記60点・工業簿記40点／制限時間90分／70点以上で合格",
  timeLimitSeconds: GRADE2_EXAM_TIME_SECONDS,
  passingScore: GRADE2_PASSING_SCORE,

  // 第1問：商業簿記 仕訳5問（各4点＝20点）
  section1JournalIds: ["g2-q02", "g2-q06", "g2-q11", "g2-q18", "g2-q21"],

  // 第2問：商業簿記 個別論点（有価証券・連結会計：5問×4点＝20点）
  section2Title: "第2問：有価証券・連結会計の個別計算（20点）",
  section2Lead:
    "次の各資料に基づき、決算日（×2年3月31日）または支配獲得日における各金額を計算しなさい（単位：円、半角数字で入力）。",
  section2Items: [
    {
      id: "s2-1",
      label: "1. 売買目的有価証券の評価損益",
      prompt:
        "A社株式（売買目的）を200株 @1,500円（手数料合計 6,000円）で取得した。期末時価が @1,620円であった場合、計上される有価証券評価益はいくらか。",
      unit: "円",
      expectedNumber: 18000,
      points: 4,
      explanation:
        "取得原価＝200×1,500＋6,000＝306,000円。期末時価＝200×1,620＝324,000円。差額 18,000円が有価証券評価益です。",
    },
    {
      id: "s2-2",
      label: "2. 満期保有目的債券の期末帳簿価額",
      prompt:
        "期首に額面 1,000,000円、償還期間4年の社債を 960,000円で取得した（満期保有目的）。定額法による償却原価法を適用した場合、第1期末の満期保有目的債券の帳簿価額はいくらか。",
      unit: "円",
      expectedNumber: 970000,
      points: 4,
      explanation:
        "1年あたりの償却額＝(1,000,000−960,000)÷4年＝10,000円。期末帳簿価額＝960,000＋10,000＝970,000円です。",
    },
    {
      id: "s2-3",
      label: "3. 連結会計：のれんの計上額",
      prompt:
        "P社はS社（資本金 800,000円、利益剰余金 200,000円）の株式の75%を 830,000円で取得して支配を獲得した。支配獲得日に計上される「のれん」はいくらか。",
      unit: "円",
      expectedNumber: 80000,
      points: 4,
      explanation:
        "S社純資産 1,000,000円 × 75% ＝ 750,000円。取得原価 830,000円 − 750,000円 ＝ 80,000円がのれんです。",
    },
    {
      id: "s2-4",
      label: "4. 連結会計：非支配株主持分",
      prompt:
        "上記3の取引において、支配獲得日に計上される「非支配株主持分」はいくらか。",
      unit: "円",
      expectedNumber: 250000,
      points: 4,
      explanation:
        "S社純資産 1,000,000円 × 非支配株主持分比率25% ＝ 250,000円です。",
    },
    {
      id: "s2-5",
      label: "5. 連結会計：期末商品の未実現利益",
      prompt:
        "P社がS社に販売した商品のうち、期末にS社に 150,000円分が売れ残っている。P社の売上総利益率が20%のとき、消去すべき未実現利益はいくらか。",
      unit: "円",
      expectedNumber: 30000,
      points: 4,
      explanation: "150,000円 × 20% ＝ 30,000円が未実現利益です。",
    },
  ],

  // 第3問：商業簿記 財務諸表作成（P/L・B/S穴埋め：5問×4点＝20点）
  section3Title: "第3問：財務諸表（損益計算書・貸借対照表）の作成（20点）",
  section3Lead:
    "決算整理前残高試算表および決算整理事項に基づき、損益計算書（P/L）・貸借対照表（B/S）の記載金額を求めなさい。\n【資料】売上高 4,800,000円、期首商品 320,000円、当期商品仕入高 2,900,000円、期末帳簿商品 400,000円（実地棚卸高 385,000円・時価 385,000円、減耗損は売上原価に算入）、売掛金期末残高 600,000円（貸倒引当金2%設定・整理前残高 5,000円）、備品（取得原価 1,200,000円・期首累計額 300,000円・定率法20%）、税引前当期純利益 900,000円（法人税等 270,000円・繰延税金資産計上額 30,000円）。",
  section3Items: [
    {
      id: "s3-1",
      label: "1. P/L：売上原価（棚卸減耗損算入後）",
      prompt: "損益計算書に記載する「売上原価」はいくらか。",
      unit: "円",
      expectedNumber: 2835000,
      points: 4,
      explanation:
        "期首320,000＋仕入2,900,000−帳簿期末400,000＝2,820,000円。さらに棚卸減耗損(400,000−385,000＝15,000円)を算入し 2,835,000円となります。",
    },
    {
      id: "s3-2",
      label: "2. P/L：貸倒引当金繰入",
      prompt: "差額補充法により計上する「貸倒引当金繰入」はいくらか。",
      unit: "円",
      expectedNumber: 7000,
      points: 4,
      explanation:
        "期末設定額＝600,000×2%＝12,000円。整理前残高 5,000円との差額 7,000円を繰り入れます。",
    },
    {
      id: "s3-3",
      label: "3. B/S：備品の貸借対照表価額（純額）",
      prompt: "当期の減価償却（定率法20%）を行った後の「備品」の純額（取得原価−期末累計額）はいくらか。",
      unit: "円",
      expectedNumber: 720000,
      points: 4,
      explanation:
        "期首未償却残高＝1,200,000−300,000＝900,000円。当期償却費＝900,000×20%＝180,000円。期末純額＝900,000−180,000＝720,000円です。",
    },
    {
      id: "s3-4",
      label: "4. B/S：商品の貸借対照表価額",
      prompt: "貸借対照表の流動資産に記載する「商品」の金額はいくらか。",
      unit: "円",
      expectedNumber: 385000,
      points: 4,
      explanation: "実地棚卸高（かつ正味売却価額）である 385,000円がB/S計上額となります。",
    },
    {
      id: "s3-5",
      label: "5. P/L：当期純利益",
      prompt: "税効果会計（繰延税金資産 30,000円計上）適用後の「当期純利益」はいくらか。",
      unit: "円",
      expectedNumber: 660000,
      points: 4,
      explanation:
        "税引前当期純利益 900,000 − 法人税等 270,000 ＋ 法人税等調整額（貸方）30,000 ＝ 660,000円です。",
    },
  ],

  // 第4問：工業簿記 仕訳3問（各4点＝12点）＋ 個別原価計算4問（各4点＝16点）＝28点
  section4JournalIds: ["g2-q27", "g2-q29", "g2-q34"],
  section4CalcTitle: "第4問(2)：個別原価計算と製造間接費差異（16点）",
  section4CalcLead:
    "【資料】当月の製造指図書は#201（月初仕掛品 80,000円・当月直接材料費 120,000円・当月直接労務費 100,000円・直接作業時間 100時間：当月完成・引渡済）および#202（当月着手・直接材料費 90,000円・直接労務費 60,000円・直接作業時間 50時間：月末未完成）。製造間接費は直接作業時間を基準に @800円/時間で予定配賦している。当月の製造間接費実際発生額は 132,000円であった。",
  section4CalcItems: [
    {
      id: "s4-1",
      label: "1. 指図書#201の製造間接費予定配賦額",
      prompt: "指図書#201に予定配賦される製造間接費はいくらか。",
      unit: "円",
      expectedNumber: 80000,
      points: 4,
      explanation: "@800円 × 100時間 ＝ 80,000円です。",
    },
    {
      id: "s4-2",
      label: "2. 当月完成品原価（#201）",
      prompt: "当月完成した指図書#201の完成品原価（売上原価）はいくらか。",
      unit: "円",
      expectedNumber: 380000,
      points: 4,
      explanation:
        "月初80,000 ＋ 材料120,000 ＋ 労務100,000 ＋ 間接費80,000 ＝ 380,000円です。",
    },
    {
      id: "s4-3",
      label: "3. 月末仕掛品原価（#202）",
      prompt: "月末未完成の指図書#202の月末仕掛品原価はいくらか。",
      unit: "円",
      expectedNumber: 190000,
      points: 4,
      explanation:
        "材料90,000 ＋ 労務60,000 ＋ 間接費(@800×50h＝40,000) ＝ 190,000円です。",
    },
    {
      id: "s4-4",
      label: "4. 製造間接費配賦差異（不利差異の金額）",
      prompt: "当月の製造間接費配賦差異（配賦不足＝不利差異）の金額を正の整数で答えなさい。",
      unit: "円",
      expectedNumber: 12000,
      points: 4,
      explanation:
        "予定配賦額合計＝80,000＋40,000＝120,000円。実際発生額 132,000円との差額 12,000円が不利差異（借方差異）です。",
    },
  ],

  // 第5問：工業簿記 総合原価計算・標準原価・CVP分析（3問×4点＝12点）
  section5Title: "第5問：総合原価計算・標準原価計算・CVP分析（12点）",
  section5Lead:
    "次の3つの独立した計算問題に答えなさい（単位に注意し、半角数字で入力）。",
  section5Items: [
    {
      id: "s5-1",
      label: "1. 単純総合原価計算（先入先出法・直接材料費）",
      prompt:
        "月初仕掛品なし。当月投入 1,000個（直接材料費 600,000円、始点投入）、当月完成 800個、月末仕掛品 200個（進捗度50%）のとき、月末仕掛品の直接材料費はいくらか。",
      unit: "円",
      expectedNumber: 120000,
      points: 4,
      explanation:
        "直接材料は始点投入なので進捗度を掛けません。600,000円 × (200個 ÷ 1,000個) ＝ 120,000円です。",
    },
    {
      id: "s5-2",
      label: "2. 標準原価計算：直接材料費の価格差異",
      prompt:
        "標準単価 @500円/kg、実際単価 @520円/kg、標準消費量 400kg、実際消費量 420kg のとき、材料価格差異（不利差異）の金額を正の整数で答えなさい。",
      unit: "円",
      expectedNumber: 8400,
      points: 4,
      explanation:
        "(実際単価520円 − 標準単価500円) × 実際消費量420kg ＝ 8,400円（不利差異）です。",
    },
    {
      id: "s5-3",
      label: "3. CVP分析：損益分岐点売上高",
      prompt:
        "販売単価 2,000円、単位あたり変動費 1,200円、月間固定費 1,600,000円のとき、損益分岐点売上高はいくらか。",
      unit: "円",
      expectedNumber: 4000000,
      points: 4,
      explanation:
        "貢献利益率＝(2,000−1,200)÷2,000＝0.4（40%）。損益分岐点売上高＝1,600,000 ÷ 0.4 ＝ 4,000,000円です。",
    },
  ],
};

export const GRADE2_MOCK_EXAM_2: Grade2MockExamDefinition = {
  id: "g2-mock-02",
  title: "日商簿記2級 本試験形式 模擬試験（第2回：連結・固定資産・標準原価重点）",
  subtitle: "商業簿記60点・工業簿記40点／制限時間90分／70点以上で合格",
  timeLimitSeconds: GRADE2_EXAM_TIME_SECONDS,
  passingScore: GRADE2_PASSING_SCORE,

  section1JournalIds: ["g2-q44", "g2-q45", "g2-q14", "g2-q16", "g2-q51"],

  section2Title: "第2問：固定資産（定率法・生産高比例法・リース・火災）（20点）",
  section2Lead:
    "固定資産に関する次の各資料に基づき、該当する金額を計算しなさい（単位：円、半角数字で入力）。",
  section2Items: [
    {
      id: "m2-s2-1",
      label: "1. 定率法による当期減価償却費",
      prompt:
        "取得原価 800,000円、期首減価償却累計額 200,000円の備品について、定率法（償却率25%）で算定する当期減価償却費はいくらか。",
      unit: "円",
      expectedNumber: 150000,
      points: 4,
      explanation: "(800,000 − 200,000) × 25% ＝ 150,000円です。",
    },
    {
      id: "m2-s2-2",
      label: "2. 生産高比例法による当期減価償却費",
      prompt:
        "取得原価 1,200,000円、残存価額 200,000円、総見積走行距離 100,000km の車両について、当期走行距離 22,000km の減価償却費はいくらか。",
      unit: "円",
      expectedNumber: 220000,
      points: 4,
      explanation: "(1,200,000 − 200,000) × 22,000 ÷ 100,000 ＝ 220,000円です。",
    },
    {
      id: "m2-s2-3",
      label: "3. 圧縮記帳後の減価償却費（定額法）",
      prompt:
        "取得原価 1,000,000円の機械装置について国庫補助金 400,000円の直接減額方式による圧縮記帳を行った。耐用年数6年・残存価額ゼロ・定額法の1年あたり減価償却費はいくらか。",
      unit: "円",
      expectedNumber: 100000,
      points: 4,
      explanation: "圧縮後の帳簿価額 600,000円 ÷ 6年 ＝ 100,000円です。",
    },
    {
      id: "m2-s2-4",
      label: "4. リース資産の1年あたり減価償却費",
      prompt:
        "所有権移転外ファイナンス・リース（リース期間5年、見積現金購入価額 600,000円、残価保証なし）について、リース期間定額法で計算する1年あたり減価償却費はいくらか。",
      unit: "円",
      expectedNumber: 120000,
      points: 4,
      explanation: "600,000円 ÷ 5年 ＝ 120,000円です。",
    },
    {
      id: "m2-s2-5",
      label: "5. 火災焼失時の保険差益",
      prompt:
        "帳簿価額 450,000円の建物が焼失し、保険会社から 580,000円の保険金支払が確定した。計上される保険差益はいくらか。",
      unit: "円",
      expectedNumber: 130000,
      points: 4,
      explanation: "保険金 580,000 − 帳簿価額 450,000 ＝ 130,000円です。",
    },
  ],

  section3Title: "第3問：連結財務諸表の作成（20点）",
  section3Lead:
    "【資料】P社は×1年4月1日にS社（資本金 600,000円・利益剰余金 200,000円）の株式80%を 720,000円で取得した。のれんは10年で定額償却する。×1年度中、S社の当期純利益は 150,000円、P社の売上高 3,000,000円、S社の売上高 1,200,000円（うちP社からS社への内部売上 400,000円）。期末にS社が保有するP社仕入商品は 100,000円（P社利益率25%）。",
  section3Items: [
    {
      id: "m2-s3-1",
      label: "1. 支配獲得日の「のれん」計上額",
      prompt: "×1年4月1日に計上されるのれんはいくらか。",
      unit: "円",
      expectedNumber: 80000,
      points: 4,
      explanation: "S社純資産 800,000 × 80% ＝ 640,000円。取得原価 720,000 − 640,000 ＝ 80,000円。",
    },
    {
      id: "m2-s3-2",
      label: "2. ×1年度の「のれん償却」",
      prompt: "×1年度の連結P/Lに計上されるのれん償却額はいくらか。",
      unit: "円",
      expectedNumber: 8000,
      points: 4,
      explanation: "80,000円 ÷ 10年 ＝ 8,000円です。",
    },
    {
      id: "m2-s3-3",
      label: "3. 連結P/L：売上高",
      prompt: "内部売上を相殺消去した後の連結売上高はいくらか。",
      unit: "円",
      expectedNumber: 3800000,
      points: 4,
      explanation: "P社 3,000,000 ＋ S社 1,200,000 − 内部売上 400,000 ＝ 3,800,000円です。",
    },
    {
      id: "m2-s3-4",
      label: "4. 期末商品の未実現利益消去額",
      prompt: "S社保有の期末商品に含まれる未実現利益はいくらか。",
      unit: "円",
      expectedNumber: 25000,
      points: 4,
      explanation: "100,000円 × 25% ＝ 25,000円です。",
    },
    {
      id: "m2-s3-5",
      label: "5. 非支配株主に帰属する当期純利益",
      prompt: "×1年度の非支配株主に帰属する当期純利益はいくらか。",
      unit: "円",
      expectedNumber: 30000,
      points: 4,
      explanation: "S社当期純利益 150,000円 × 非支配株主持分20% ＝ 30,000円です。",
    },
  ],

  section4JournalIds: ["g2-q54", "g2-q32", "g2-q40"],
  section4CalcTitle: "第4問(2)：部門別計算（直接配賦法）（16点）",
  section4CalcLead:
    "【資料】部門費第1次集計額：切削部門 300,000円、組立部門 250,000円、動力部門 100,000円、修繕部門 120,000円。動力部門の供給量：切削60kWh・組立40kWh・修繕20kWh。修繕部門の修繕回数：切削3回・組立1回・動力1回。直接配賦法で計算しなさい。",
  section4CalcItems: [
    {
      id: "m2-s4-1",
      label: "1. 動力部門費の切削部門への配賦額",
      prompt: "直接配賦法による動力部門費の切削部門への配賦額はいくらか。",
      unit: "円",
      expectedNumber: 60000,
      points: 4,
      explanation: "100,000 × 60 / (60+40) ＝ 60,000円（補助部門は無視）。",
    },
    {
      id: "m2-s4-2",
      label: "2. 修繕部門費の切削部門への配賦額",
      prompt: "直接配賦法による修繕部門費の切削部門への配賦額はいくらか。",
      unit: "円",
      expectedNumber: 90000,
      points: 4,
      explanation: "120,000 × 3 / (3+1) ＝ 90,000円。",
    },
    {
      id: "m2-s4-3",
      label: "3. 切削部門費の合計（第2次集計後）",
      prompt: "配賦後の切削部門費合計はいくらか。",
      unit: "円",
      expectedNumber: 450000,
      points: 4,
      explanation: "300,000 ＋ 動力60,000 ＋ 修繕90,000 ＝ 450,000円。",
    },
    {
      id: "m2-s4-4",
      label: "4. 組立部門費の合計（第2次集計後）",
      prompt: "配賦後の組立部門費合計はいくらか。",
      unit: "円",
      expectedNumber: 320000,
      points: 4,
      explanation: "250,000 ＋ 動力40,000 ＋ 修繕30,000 ＝ 320,000円。",
    },
  ],

  section5Title: "第5問：標準原価計算の差異分析（12点）",
  section5Lead:
    "【資料】製品1個あたり標準原価カード：直接材料費 2kg×@400円、直接労務費 1.5時間×@1,200円。当月生産データ：完成品 300個（月初・月末仕掛品なし）。実際消費データ：材料実際消費量 620kg（実際単価 @390円）、直接作業時間 440時間（実際賃率 @1,250円）。",
  section5Items: [
    {
      id: "m2-s5-1",
      label: "1. 材料価格差異（有利差異の金額）",
      prompt: "材料価格差異（有利差異）の金額を正の整数で答えなさい。",
      unit: "円",
      expectedNumber: 6200,
      points: 4,
      explanation: "(標準400 − 実際390) × 実際620kg ＝ ＋6,200円（有利差異）。",
    },
    {
      id: "m2-s5-2",
      label: "2. 材料数量差異（不利差異の金額）",
      prompt: "材料数量差異（不利差異）の金額を正の整数で答えなさい。",
      unit: "円",
      expectedNumber: 8000,
      points: 4,
      explanation: "標準消費量＝300個×2kg＝600kg。@400 × (620 − 600) ＝ 8,000円（不利差異）。",
    },
    {
      id: "m2-s5-3",
      label: "3. 作業時間差異（有利差異の金額）",
      prompt: "直接労務費の作業時間差異（有利差異）の金額を正の整数で答えなさい。",
      unit: "円",
      expectedNumber: 12000,
      points: 4,
      explanation: "標準時間＝300個×1.5h＝450時間。@1,200 × (450 − 440) ＝ ＋12,000円（有利差異）。",
    },
  ],
};

export const GRADE2_MOCK_EXAM_3: Grade2MockExamDefinition = {
  id: "g2-mock-03",
  title: "日商簿記2級 本試験形式 模擬試験（第3回：純資産・総合原価・CVP重点）",
  subtitle: "商業簿記60点・工業簿記40点／制限時間90分／70点以上で合格",
  timeLimitSeconds: GRADE2_EXAM_TIME_SECONDS,
  passingScore: GRADE2_PASSING_SCORE,

  section1JournalIds: ["g2-q04", "g2-q46", "g2-q49", "g2-q22", "g2-q53"],

  section2Title: "第2問：純資産（株主資本等変動計算書）・税効果会計（20点）",
  section2Lead:
    "【資料】期首残高：資本金 2,000,000円、資本準備金 300,000円、利益準備金 170,000円、繰越利益剰余金 800,000円。期中取引：①繰越利益剰余金から 400,000円の配当を決議し、会社法規定の最小限度の利益準備金を積み立てた。②新株 100株を1株 8,000円で発行し、会社法規定の最低額を資本金とした。③当期純利益は 520,000円。④将来減算一時差異 150,000円（実効税率30%）。",
  section2Items: [
    {
      id: "m3-s2-1",
      label: "1. 配当に伴う利益準備金の積立額",
      prompt: "会社法上限（資本金の1/4）を考慮した利益準備金の積立額はいくらか。",
      unit: "円",
      expectedNumber: 30000,
      points: 4,
      explanation: "資本金の1/4＝500,000円。既存準備金合計 470,000円のため上限まで残り 30,000円。min(400,000×1/10, 30,000)＝30,000円。",
    },
    {
      id: "m3-s2-2",
      label: "2. 期末の資本金残高",
      prompt: "新株発行後の期末資本金はいくらか。",
      unit: "円",
      expectedNumber: 2400000,
      points: 4,
      explanation: "期首 2,000,000 ＋ 新株払込 800,000の1/2（400,000）＝ 2,400,000円。",
    },
    {
      id: "m3-s2-3",
      label: "3. 期末の資本準備金残高",
      prompt: "新株発行後の期末資本準備金はいくらか。",
      unit: "円",
      expectedNumber: 700000,
      points: 4,
      explanation: "期首 300,000 ＋ 新株の残り半額 400,000 ＝ 700,000円。",
    },
    {
      id: "m3-s2-4",
      label: "4. 期末の繰越利益剰余金残高",
      prompt: "配当・準備金積立・当期純利益計上後の期末繰越利益剰余金はいくらか。",
      unit: "円",
      expectedNumber: 890000,
      points: 4,
      explanation: "期首 800,000 − 配当 400,000 − 準備金積立 30,000 ＋ 純利益 520,000 ＝ 890,000円。",
    },
    {
      id: "m3-s2-5",
      label: "5. 繰延税金資産の計上額",
      prompt: "将来減算一時差異 150,000円（実効税率30%）に対する繰延税金資産はいくらか。",
      unit: "円",
      expectedNumber: 45000,
      points: 4,
      explanation: "150,000 × 30% ＝ 45,000円です。",
    },
  ],

  section3Title: "第3問：決算整理後 財務諸表の金額算定（20点）",
  section3Lead:
    "【資料】売上高 6,000,000円、売上原価 3,700,000円、販管費（整理前）1,100,000円。決算整理：①賞与引当金 180,000円繰入、②退職給付費用 120,000円計上、③売買目的有価証券（帳簿 250,000円・時価 290,000円）、④その他有価証券（取得 400,000円・時価 460,000円、税効果なし）、⑤外貨建売掛金 2,000ドル（HR @145円・CR @150円）。",
  section3Items: [
    {
      id: "m3-s3-1",
      label: "1. P/L：売上総利益",
      prompt: "損益計算書の売上総利益はいくらか。",
      unit: "円",
      expectedNumber: 2300000,
      points: 4,
      explanation: "売上高 6,000,000 − 売上原価 3,700,000 ＝ 2,300,000円。",
    },
    {
      id: "m3-s3-2",
      label: "2. P/L：営業利益",
      prompt: "決算整理後の営業利益はいくらか。",
      unit: "円",
      expectedNumber: 900000,
      points: 4,
      explanation: "売上総利益 2,300,000 − 販管費(1,100,000＋180,000＋120,000＝1,400,000) ＝ 900,000円。",
    },
    {
      id: "m3-s3-3",
      label: "3. P/L：有価証券評価益（営業外収益）",
      prompt: "売買目的有価証券の時価評価により計上される評価益はいくらか。",
      unit: "円",
      expectedNumber: 40000,
      points: 4,
      explanation: "時価 290,000 − 帳簿 250,000 ＝ 40,000円。",
    },
    {
      id: "m3-s3-4",
      label: "4. P/L：為替差益（営業外収益）",
      prompt: "外貨建売掛金の期末換算替えにより計上される為替差益はいくらか。",
      unit: "円",
      expectedNumber: 10000,
      points: 4,
      explanation: "2,000ドル × (150 − 145) ＝ 10,000円。",
    },
    {
      id: "m3-s3-5",
      label: "5. B/S：その他有価証券評価差額金（純資産）",
      prompt: "貸借対照表の純資産の部に記載されるその他有価証券評価差額金はいくらか。",
      unit: "円",
      expectedNumber: 60000,
      points: 4,
      explanation: "時価 460,000 − 取得原価 400,000 ＝ 60,000円。",
    },
  ],

  section4JournalIds: ["g2-q57", "g2-q62", "g2-q64"],
  section4CalcTitle: "第4問(2)：総合原価計算（先入先出法）（16点）",
  section4CalcLead:
    "【資料】月初仕掛品 100個（加工進捗度50%：材料費 60,000円・加工費 40,000円）、当月投入 500個（直接材料費 300,000円・加工費 416,000円）、当月完成 480個、月末仕掛品 120個（加工進捗度50%）。直接材料は始点投入。先入先出法で計算しなさい。",
  section4CalcItems: [
    {
      id: "m3-s4-1",
      label: "1. 加工費の当月投入換算量",
      prompt: "先入先出法における加工費の当月投入換算量は何個か。",
      unit: "個",
      expectedNumber: 490,
      points: 4,
      explanation: "完成480 ＋ 月末(120×0.5＝60) − 月初(100×0.5＝50) ＝ 490個。",
    },
    {
      id: "m3-s4-2",
      label: "2. 月末仕掛品の直接材料費",
      prompt: "月末仕掛品 120個の直接材料費はいくらか。",
      unit: "円",
      expectedNumber: 72000,
      points: 4,
      explanation: "当月投入材料費 300,000 ÷ 当月投入500個 × 月末120個 ＝ 72,000円。",
    },
    {
      id: "m3-s4-3",
      label: "3. 月末仕掛品の加工費（単価を割切計算）",
      prompt: "当月投入加工費を490,000円と読み替えた場合（計算簡略化：@1,000円/換算個）、月末仕掛品加工費はいくらか。",
      unit: "円",
      expectedNumber: 60000,
      points: 4,
      explanation: "@1,000円 × 月末換算量60個 ＝ 60,000円。",
    },
    {
      id: "m3-s4-4",
      label: "4. 完成品総合原価（問3の@1,000円前提：当月投入加工費490,000円）",
      prompt: "月初合計100,000円＋当月投入合計790,000円−月末合計132,000円で求める完成品総合原価はいくらか。",
      unit: "円",
      expectedNumber: 758000,
      points: 4,
      explanation: "100,000 ＋ 790,000 − (72,000＋60,000) ＝ 758,000円。",
    },
  ],

  section5Title: "第5問：直接原価計算・CVP分析（12点）",
  section5Lead:
    "【資料】販売単価 @1,000円、単位変動費 @600円、月間固定費 800,000円、当月実際売上高 2,500,000円（2,500個）。",
  section5Items: [
    {
      id: "m3-s5-1",
      label: "1. 損益分岐点売上高",
      prompt: "損益分岐点売上高はいくらか。",
      unit: "円",
      expectedNumber: 2000000,
      points: 4,
      explanation: "貢献利益率＝(1,000−600)÷1,000＝0.4。800,000 ÷ 0.4 ＝ 2,000,000円。",
    },
    {
      id: "m3-s5-2",
      label: "2. 目標営業利益 400,000円を達成する売上高",
      prompt: "営業利益 400,000円を得るために必要な売上高はいくらか。",
      unit: "円",
      expectedNumber: 3000000,
      points: 4,
      explanation: "(固定費 800,000 ＋ 目標利益 400,000) ÷ 0.4 ＝ 3,000,000円。",
    },
    {
      id: "m3-s5-3",
      label: "3. 安全余裕率（%）",
      prompt: "当月実際売上高 2,500,000円に対する安全余裕率は何%か（整数で回答）。",
      unit: "%",
      expectedNumber: 20,
      points: 4,
      explanation: "(2,500,000 − 2,000,000) ÷ 2,500,000 ＝ 0.20（20%）。",
    },
  ],
};

export const GRADE2_MOCK_EXAMS: Grade2MockExamDefinition[] = [
  GRADE2_MOCK_EXAM,
  GRADE2_MOCK_EXAM_2,
  GRADE2_MOCK_EXAM_3,
];

export function normalizeNumericAnswer(raw: string): number | null {
  const cleaned = raw
    .normalize("NFKC")
    .replace(/[\s　,，￥¥円個]/g, "")
    .trim();
  if (!/^-?\d+$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export type Grade2ExamAnswers = {
  journals: Record<string, EntryLine[]>;
  numerics: Record<string, string>;
};

export type Grade2ExamSectionScore = {
  id: Grade2ExamSectionId;
  label: string;
  earned: number;
  max: number;
};

export type Grade2ExamResult = {
  totalEarned: number;
  totalMax: number;
  passed: boolean;
  sections: Grade2ExamSectionScore[];
  journalCorrectness: Record<string, boolean>;
  numericCorrectness: Record<string, boolean>;
};

export function scoreGrade2MockExam(
  exam: Grade2MockExamDefinition,
  answers: Grade2ExamAnswers,
): Grade2ExamResult {
  const journalCorrectness: Record<string, boolean> = {};
  const numericCorrectness: Record<string, boolean> = {};

  const scoreJournalGroup = (ids: string[]) => {
    let earned = 0;
    const max = ids.length * 4;
    for (const id of ids) {
      const q: Grade2Question | undefined = getGrade2Question(id);
      const submitted = answers.journals[id] ?? [];
      const ok = q ? scoreJournalEntry(submitted, q.expected).correct : false;
      journalCorrectness[id] = ok;
      if (ok) earned += 4;
    }
    return { earned, max };
  };

  const scoreNumericGroup = (items: NumericSubQuestion[]) => {
    let earned = 0;
    let max = 0;
    for (const item of items) {
      max += item.points;
      const parsed = normalizeNumericAnswer(answers.numerics[item.id] ?? "");
      const ok = parsed !== null && parsed === item.expectedNumber;
      numericCorrectness[item.id] = ok;
      if (ok) earned += item.points;
    }
    return { earned, max };
  };

  const s1 = scoreJournalGroup(exam.section1JournalIds);
  const s2 = scoreNumericGroup(exam.section2Items);
  const s3 = scoreNumericGroup(exam.section3Items);
  const s4j = scoreJournalGroup(exam.section4JournalIds);
  const s4c = scoreNumericGroup(exam.section4CalcItems);
  const s5 = scoreNumericGroup(exam.section5Items);

  const sections: Grade2ExamSectionScore[] = [
    { id: "sec1", label: "第1問（商業仕訳）", earned: s1.earned, max: s1.max },
    { id: "sec2", label: "第2問（個別論点）", earned: s2.earned, max: s2.max },
    { id: "sec3", label: "第3問（財務諸表）", earned: s3.earned, max: s3.max },
    {
      id: "sec4",
      label: "第4問（工業仕訳・個別）",
      earned: s4j.earned + s4c.earned,
      max: s4j.max + s4c.max,
    },
    { id: "sec5", label: "第5問（総合・標準・CVP）", earned: s5.earned, max: s5.max },
  ];

  const totalEarned = sections.reduce((sum, sec) => sum + sec.earned, 0);
  const totalMax = sections.reduce((sum, sec) => sum + sec.max, 0);

  return {
    totalEarned,
    totalMax,
    passed: totalEarned >= exam.passingScore,
    sections,
    journalCorrectness,
    numericCorrectness,
  };
}
