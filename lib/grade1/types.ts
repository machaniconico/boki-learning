import type { DiagramSpec } from "../diagram-spec.ts";
import type { ErrorTag, Grade1Subject } from "../learning-types.ts";
import type { Difficulty } from "../questions.ts";
import { GRADE2_ACCOUNT_GROUPS } from "../questions-grade2.ts";
import type { EntryLine } from "../scoring.ts";
import type { CalculationStep } from "../scoring-calculation.ts";
import type { ClozeBlankSpec } from "../scoring-theory.ts";

export type { Grade1Subject };

type Domain = "financial" | "management";

function topic<K extends string>(key: K, domain: Domain, label: string, summary: string) {
  const subjects: Grade1Subject[] = domain === "financial"
    ? ["commercial", "accounting"] : ["industrial", "costing"];
  return { key, domain, subjects, label, summary };
}

export const GRADE1_TOPICS = [
  topic("g1-fin-consol-basic", "financial", "連結会計", "支配獲得時の相殺消去と取得後の利益配分を学ぶ。"),
  topic("g1-fin-retirement", "financial", "退職給付", "退職給付債務と年金資産の増減から費用を求める。"),
  topic("g1-fin-lease", "financial", "リース会計", "取引の分類と利息法による返済計算を学ぶ。"),
  topic("g1-fin-impairment-aro", "financial", "減損と資産除去債務", "回収可能価額と除去費用の現在価値を求める。"),
  topic("g1-fin-securities", "financial", "金融商品", "保有目的ごとに期末評価と差額の処理を選ぶ。"),
  topic("g1-fin-tax-effect", "financial", "税効果会計", "一時差異の解消時に生じる税負担を見積もる。"),
  topic("g1-fin-revenue", "financial", "収益認識", "履行義務を識別し、取引価格を配分する。"),
  topic("g1-fin-theory-core", "financial", "会計理論の基礎", "利益の測定と純資産の変動を結び付ける。"),
  topic("g1-mgt-standard", "management", "標準原価計算", "標準と実際の差異を要因別に分析する。"),
  topic("g1-mgt-process", "management", "総合原価計算", "仕損を考慮して完成品と仕掛品に原価を配分する。"),
  topic("g1-mgt-department", "management", "部門別計算", "補助部門の用役を製造部門に配賦する。"),
  topic("g1-mgt-cvp-direct", "management", "直接原価計算とCVP分析", "貢献利益から目標販売量を求める。"),
  topic("g1-mgt-capex", "management", "設備投資の意思決定", "将来のキャッシュフローを現在価値で比較する。"),
  topic("g1-mgt-decision", "management", "業務的意思決定", "代替案間で異なる収益と原価を抽出する。"),
];

export type Grade1TopicKey = typeof GRADE1_TOPICS[number]["key"];

export const GRADE1_ACCOUNT_GROUPS = [
  ...GRADE2_ACCOUNT_GROUPS,
  { label: "連結・退職給付", accounts: [
    "利益剰余金", "非支配株主に帰属する当期純利益", "為替換算調整勘定", "負ののれん発生益",
    "退職給付に係る負債", "退職給付に係る資産", "数理計算上の差異", "退職給付に係る調整額",
  ] },
  { label: "固定資産・リース", accounts: [
    "資産除去債務", "利息費用", "資産除去債務履行差額", "減損損失", "減損損失累計額",
    "使用権資産", "リース負債", "リース資産減価償却累計額", "支払リース料",
  ] },
  { label: "金融商品・株式報酬", accounts: [
    "新株予約権", "株式報酬費用", "新株予約権戻入益", "繰延ヘッジ損益", "投資有価証券",
  ] },
  { label: "工事契約・収益認識", accounts: [
    "完成工事高", "完成工事原価", "完成工事未収入金", "未成工事支出金", "未成工事受入金",
    "工事損失引当金", "工事損失引当金繰入額", "返品資産",
  ] },
  { label: "標準原価・仕損", accounts: ["標準原価差異", "正常仕損費", "異常仕損費"] },
];

export const GRADE1_ALL_ACCOUNTS = GRADE1_ACCOUNT_GROUPS.flatMap(group => group.accounts);

export type G1Explanation = {
  conclusion: string;
  diagram?: DiagramSpec;
  steps: { title: string; body: string; formula?: string; result?: string }[];
  check?: string;
  pitfalls: { tag: ErrorTag; text: string }[];
  basis?: string;
  related?: { lessonId?: string; glossaryIds?: string[] };
};

type QuestionBase = {
  id: string;
  grade: "1";
  subject: Grade1Subject;
  topic: Grade1TopicKey;
  difficulty: Difficulty;
  basisVersion?: string;
  label: string;
  prompt: string;
  hint: string;
  explanation: G1Explanation;
  tags?: string[];
};

export type Grade1Question = QuestionBase & (
  | { kind: "journal"; expected: EntryLine[] }
  | { kind: "choice"; choices: { id: string; text: string }[]; correctChoiceId: string }
  | { kind: "truefalse"; answer: true; correction?: string }
  | { kind: "truefalse"; answer: false; correction: string }
  | { kind: "cloze"; text: string; blanks: (ClozeBlankSpec & { wordBank?: string[] })[] }
  | { kind: "calc"; materials: { kind: "text"; body: string }[] |
      { kind: "table"; caption: string; headers: string[]; rows: string[][] }[];
      steps: CalculationStep[] }
);

export type Grade1Lesson = {
  id: string;
  domain: Domain;
  subject: Grade1Subject;
  topic: Grade1TopicKey;
  order: number;
  title: string;
  frequency: "A" | "B" | "C";
  estimatedMinutes: number;
  basisVersion?: string;
  summary: string;
  keyPoints: string[];
  formulas: { label: string; expression: string }[];
  pitfall: string;
  diagram: DiagramSpec;
  miniQuiz: { question: string; choices: string[]; answerIndex: number; explanation: string };
};

// 全科目の教材で共通の図と、採点データと解説を同じ数値から作るためのヘルパー。
type Line = [label: string, amount: number];

export function ledger(account: string, description: string, debit: Line[], credit: Line[]): DiagramSpec {
  const entry = ([label, amount]: Line) => ({ label, amount });
  return { kind: "t-account", title: account + "（円）", account, description,
    debit: debit.map(entry), credit: credit.map(entry) };
}

export function subjectFor(id: string): Grade1Subject {
  if (id.startsWith("g1-com-")) return "commercial";
  if (id.startsWith("g1-acc-")) return "accounting";
  if (id.startsWith("g1-ind-")) return "industrial";
  if (id.startsWith("g1-cost-")) return "costing";
  throw new Error("未知の1級問題ID " + id);
}

function questionBase(id: string, topic: Grade1TopicKey, label: string, prompt: string,
  hint: string, difficulty: Difficulty): Omit<QuestionBase, "explanation"> {
  return {
    id, grade: "1", subject: subjectFor(id),
    topic, label, prompt, hint, difficulty,
    ...(topic === "g1-fin-lease" && { basisVersion: "2026" }),
  };
}

export { questionBase as financialQuestion };

type Amounts = Record<string, number>;

export function journal(id: string, topic: Grade1TopicKey, label: string, prompt: string,
  debit: Amounts, credit: Amounts, hint: string, reason: string, pitfall: string): Grade1Question {
  const lines = (side: EntryLine["side"], amounts: Amounts): EntryLine[] =>
    Object.entries(amounts).map(([account, amount]) => ({ side, account, amount: String(amount) }));
  const expected = [...lines("debit", debit), ...lines("credit", credit)];
  const format = (amounts: Amounts) => Object.entries(amounts).map(([name, yen]) => name + " " + yen + "円").join("、");
  return {
    ...questionBase(id, topic, label, prompt, hint, expected.length > 2 ? "advanced" : "standard"),
    kind: "journal", expected,
    explanation: {
      conclusion: "借方 " + format(debit) + " ／ 貸方 " + format(credit),
      diagram: ledger(label, "左が借方、右が貸方です。", Object.entries(debit), Object.entries(credit)),
      steps: [{ title: label, body: reason }],
      pitfalls: [{ tag: "account", text: pitfall }],
    },
  };
}

type Calculation = [label: string, formula: string, yen: number, options?: {
  direction?: "favorable" | "unfavorable";
  from?: string[];
  check?: CalculationStep["carryForwardCheck"];
}];

export function calculate(id: string, topic: Grade1TopicKey, label: string, body: string, hint: string,
  calculations: [Calculation, Calculation, ...Calculation[]], diagram: DiagramSpec, pitfall: string): Grade1Question {
  const prompt = calculations.map(([name]) => name).join("、") + "を順に求めなさい（円）。";
  const [last, , amount] = calculations[calculations.length - 1];
  return {
    ...questionBase(id, topic, label, prompt, hint, "advanced"),
    kind: "calc", materials: body.split(/(?<=。)/).map(body => ({ kind: "text" as const, body })),
    steps: calculations.map(([label, , yen, options], index) => ({
      id: "s" + (index + 1), label, points: 2,
      dependsOn: options?.from, carryForwardCheck: options?.check,
      spec: { expected: String(yen), unit: "円", scale: 0, sign: "none", expectedDirection: options?.direction },
    })),
    explanation: {
      conclusion: last + "は" + amount + "円。", diagram,
      steps: calculations.map(([title, formula, yen]) => ({
        title, body: formula + " ＝ " + yen + "円", formula, result: yen + "円",
      })),
      pitfalls: [{ tag: "calc", text: pitfall }],
    },
  };
}

type TheoryAnswer = true | string | [term: string, ...alternatives: string[]] |
  { options: [string, string, string]; correct: 0 | 1 | 2 };

export function theory(id: string, topic: Grade1TopicKey, label: string, prompt: string,
  answer: TheoryAnswer, hint: string, reason: string, pitfall: string): Grade1Question {
  const base = questionBase(id, topic, label, prompt, hint, "standard");
  const explain = (conclusion: string): G1Explanation => ({
    conclusion, steps: [{ title: label, body: reason }],
    pitfalls: [{ tag: "concept", text: pitfall }],
  });
  if (answer === true) return { ...base, kind: "truefalse", answer, explanation: explain("正しい。") };
  if (typeof answer === "string") {
    return { ...base, kind: "truefalse", answer: false, correction: answer, explanation: explain(answer) };
  }
  if (Array.isArray(answer)) {
    return {
      ...base, kind: "cloze", prompt: label + "について、空欄に当てはまる語句を答えなさい。", text: prompt,
      blanks: [{ id: "b1", accepted: answer, points: 2 }],
      explanation: explain(prompt.replace("{{b1}}", answer[0])),
    };
  }
  const choices = answer.options.map((text, i) => ({ id: String(i + 1), text }));
  const correct = choices[answer.correct];
  return { ...base, kind: "choice", choices, correctChoiceId: correct.id, explanation: explain(correct.text) };
}
