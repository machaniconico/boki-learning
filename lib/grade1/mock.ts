import { GRADE1_SUBJECTS, type Grade1Subject } from "../learning-types.ts";
import type { Grade1MockHistoryEntry } from "../persistence.ts";
import { scoreJournalEntry, type EntryLine } from "../scoring.ts";
import { scoreChoiceQuestion, scoreClozeQuestion, scoreTrueFalseQuestion } from "../scoring-theory.ts";
import { scoreCalculationQuestion, type CalculationSubmission } from "../scoring-calculation.ts";
import { subjectFor, type Grade1Question } from "./types.ts";

export const GRADE1_PASSING_SCORE = 70;
export const GRADE1_SUBJECT_MAX = 25;
export const GRADE1_CUTOFF_PERCENT = 40;
export const GRADE1_PART_SECONDS = 90 * 60;
export const GRADE1_SESSION_META_KEY = "__g1";
export type Grade1MockPart = "partA" | "partB";
export type Grade1MockSessionMeta = { parts: readonly Grade1MockPart[]; currentPart: Grade1MockPart };
export const GRADE1_PART_SUBJECTS: Readonly<Record<Grade1MockPart, readonly Grade1Subject[]>> = {
  partA: ["commercial", "accounting"],
  partB: ["industrial", "costing"],
};
export type Grade1MockItem = { id: string; subject: Grade1Subject; questionId: string; points: number };
export type Grade1MockExamDefinition = {
  id: string;
  title: string;
  subtitle: string;
  partASeconds: number;
  partBSeconds: number;
  items: readonly Grade1MockItem[];
};

function mockItems(questionIds: readonly string[]): Grade1MockItem[] {
  return questionIds.map((questionId, i) => ({
    id: "item-" + (i + 1),
    questionId,
    subject: subjectFor(questionId),
    points: 5,
  }));
}

export const GRADE1_MOCK_EXAMS: readonly Grade1MockExamDefinition[] = [
  {
    id: "g1-mock-01",
    title: "第1回　本試験形式模試",
    subtitle: "連結・退職給付から原価配分・投資判断まで",
    partASeconds: GRADE1_PART_SECONDS,
    partBSeconds: GRADE1_PART_SECONDS,
    items: [
      "g1-com-j01",
      "g1-com-j06",
      "g1-com-c03",
      "g1-com-c05",
      "g1-com-c06",
      "g1-acc-t01",
      "g1-acc-t05",
      "g1-acc-t07",
      "g1-acc-c04",
      "g1-acc-c05",
      "g1-ind-j02",
      "g1-ind-j05",
      "g1-ind-c03",
      "g1-ind-c04",
      "g1-ind-c05",
      "g1-cost-t03",
      "g1-cost-t06",
      "g1-cost-c01",
      "g1-cost-c03",
      "g1-cost-c05",
    ].map((questionId, i) => ({
      id: "item-" + (i + 1),
      questionId,
      subject: subjectFor(questionId),
      points: 5,
    })),
  },
  {
    id: "g1-mock-02",
    title: "第2回　本試験形式模試",
    subtitle: "企業結合・外貨換算から工程別・ABC・予算差異まで",
    partASeconds: GRADE1_PART_SECONDS,
    partBSeconds: GRADE1_PART_SECONDS,
    items: mockItems([
      "g1-com-j35",
      "g1-com-j41",
      "g1-com-j45",
      "g1-com-c10",
      "g1-com-c11",

      "g1-acc-t45",
      "g1-acc-t48",
      "g1-acc-t49",
      "g1-acc-c07",
      "g1-acc-c08",

      "g1-ind-j31",
      "g1-ind-j33",
      "g1-ind-j35",
      "g1-ind-c07",
      "g1-ind-c08",

      "g1-cost-t32",
      "g1-cost-t35",
      "g1-cost-t36",
      "g1-cost-c07",
      "g1-cost-c08",
    ]),
  },
  {
    id: "g1-mock-03",
    title: "第3回　本試験形式模試",
    subtitle: "成果連結・C/F・ヘッジから振替価格・戦略的原価計算まで",
    partASeconds: GRADE1_PART_SECONDS,
    partBSeconds: GRADE1_PART_SECONDS,
    items: mockItems([
      "g1-com-j32",
      "g1-com-j40",
      "g1-com-j48",
      "g1-com-c08",
      "g1-com-c09",

      "g1-acc-t46",
      "g1-acc-t47",
      "g1-acc-t50",
      "g1-acc-c01",
      "g1-acc-c09",

      "g1-ind-j32",
      "g1-ind-j34",
      "g1-ind-j36",
      "g1-ind-c06",
      "g1-ind-c09",

      "g1-cost-t38",
      "g1-cost-t40",
      "g1-cost-t41",
      "g1-cost-c10",
      "g1-cost-c11",
    ]),
  },
];

export type Grade1MockFailReason = "none" | "total" | "cutoff" | "both";
export type Grade1MockStatus = "complete" | "incomplete";
export type Grade1MockSubjectScore = {
  subject: Grade1Subject;
  earned: number;
  max: number;
  meetsCutoff: boolean;
};
export type Grade1MockJudgment = {
  status: Grade1MockStatus;
  totalEarned: number;
  totalMax: number;
  passed: boolean | null;
  meetsTotal: boolean;
  failReason: Grade1MockFailReason | null;
  subjects: Grade1MockSubjectScore[];
  cutoffSubjects: Grade1Subject[];
};
export type Grade1MockItemResult = {
  itemId: string;
  questionId: string;
  subject: Grade1Subject;
  earned: number;
  max: number;
  correct: boolean;
};
export type Grade1MockOptions = { completedParts?: readonly Grade1MockPart[] };

function scope({ completedParts = ["partA", "partB"] }: Grade1MockOptions = {}) {
  if (!completedParts.length || completedParts.some((p) => p !== "partA" && p !== "partB")) {
    throw new RangeError("受験範囲が不正です");
  }
  return new Set(completedParts.flatMap((p) => GRADE1_PART_SUBJECTS[p]));
}

export function judgeGrade1Mock(
  scores: Partial<Record<Grade1Subject, number>>,
  options?: Grade1MockOptions,
): Grade1MockJudgment {
  const selected = scope(options);
  const max = GRADE1_SUBJECT_MAX;
  const subjects = GRADE1_SUBJECTS.map((subject) => {
    const earned = selected.has(subject) ? scores[subject] : 0;
    if (earned === undefined || !Number.isInteger(earned) || earned < 0 || earned > max) {
      throw new RangeError("科目点が不正です " + subject);
    }
    return { subject, earned, max, meetsCutoff: earned * 100 >= max * GRADE1_CUTOFF_PERCENT };
  });
  const cutoffSubjects = subjects
    .filter((s) => selected.has(s.subject) && !s.meetsCutoff)
    .map((s) => s.subject);
  const totalEarned = subjects.reduce((sum, s) => sum + s.earned, 0);
  const meetsTotal = totalEarned >= GRADE1_PASSING_SCORE;
  const complete = selected.size === GRADE1_SUBJECTS.length;
  const failReason = meetsTotal
    ? cutoffSubjects.length
      ? "cutoff"
      : "none"
    : cutoffSubjects.length
      ? "both"
      : "total";
  return {
    subjects,
    cutoffSubjects,
    totalEarned,
    totalMax: selected.size * max,
    meetsTotal,
    status: complete ? "complete" : "incomplete",
    passed: complete ? failReason === "none" : null,
    failReason: complete ? failReason : null,
  };
}

type Bank = ReadonlyMap<string, Grade1Question>;
function lookup(bank: Bank, id: string) {
  const question = bank.get(id);
  if (!question) throw new Error("設問がありません " + id);
  return question;
}

function model(q: Grade1Question) {
  switch (q.kind) {
    case "journal":
      return q.expected.map((line) => ({ ...line }));
    case "choice":
      return q.correctChoiceId;
    case "truefalse":
      return q.answer;
    case "cloze":
      return Object.fromEntries(q.blanks.map((b) => [b.id, b.accepted[0]]));
    case "calc":
      return Object.fromEntries(
        q.steps.map(({ id, spec }) => [id, { value: spec.expected, direction: spec.expectedDirection }]),
      );
  }
}

export function buildGrade1ModelAnswers(
  exam: Grade1MockExamDefinition,
  questionsById: Bank,
): Record<string, unknown> {
  return Object.fromEntries(
    exam.items.map(({ questionId }) => [questionId, model(lookup(questionsById, questionId))]),
  );
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function isJournalAnswer(value: unknown): value is EntryLine[] {
  return (
    Array.isArray(value) &&
    value.every(
      (line) =>
        record(line) &&
        (line.side === "debit" || line.side === "credit") &&
        typeof line.account === "string" &&
        typeof line.amount === "string",
    )
  );
}

export function isClozeAnswer(value: unknown): value is Record<string, string> {
  return record(value) && Object.values(value).every((v) => typeof v === "string");
}

export function isCalcAnswer(value: unknown): value is Record<string, CalculationSubmission | string> {
  return (
    record(value) &&
    Object.values(value).every(
      (v) =>
        typeof v === "string" ||
        (record(v) &&
          typeof v.value === "string" &&
          (v.direction == null || v.direction === "favorable" || v.direction === "unfavorable")),
    )
  );
}

function scoreItem(q: Grade1Question, answer: unknown, points: number): number {
  switch (q.kind) {
    case "journal":
      return isJournalAnswer(answer) && scoreJournalEntry(answer, q.expected).correct ? points : 0;
    case "choice":
      return scoreChoiceQuestion(typeof answer === "string" ? answer : null, q.correctChoiceId, points)
        .earned;
    case "truefalse":
      return scoreTrueFalseQuestion(
        typeof answer === "boolean" ? answer : null,
        q.answer,
        points,
        q.correction,
      ).earned;
    case "cloze":
      return isClozeAnswer(answer) && scoreClozeQuestion(answer, q.blanks).correct ? points : 0;
    case "calc": {
      if (!isCalcAnswer(answer)) return 0;
      const score = scoreCalculationQuestion(answer, q.steps);
      return Math.floor((score.earned * points) / score.max);
    }
    default:
      return q satisfies never;
  }
}

export function scoreGrade1MockExam(
  exam: Grade1MockExamDefinition,
  questionsById: Bank,
  answers: Record<string, unknown>,
  options?: Grade1MockOptions,
): Grade1MockJudgment & { itemResults: Grade1MockItemResult[] } {
  const selected = scope(options);
  const scores = { commercial: 0, accounting: 0, industrial: 0, costing: 0 };
  const itemResults = exam.items
    .filter((item) => selected.has(item.subject))
    .map(({ id, questionId, subject, points }) => {
      const earned = scoreItem(lookup(questionsById, questionId), answers[questionId], points);
      scores[subject] += earned;
      return { itemId: id, questionId, subject, earned, max: points, correct: earned === points };
    });
  return { ...judgeGrade1Mock(scores, options), itemResults };
}

export function toGrade1MockHistoryEntry(
  examId: string,
  judgment: Grade1MockJudgment,
  at: number,
): Grade1MockHistoryEntry {
  if (judgment.status !== "complete" || judgment.passed === null) throw new Error("半回模試は履歴対象外です");
  const scores = { commercial: 0, accounting: 0, industrial: 0, costing: 0 };
  for (const { subject, earned } of judgment.subjects) scores[subject] = earned;
  return { examId, at, scores, totalEarned: judgment.totalEarned, passed: judgment.passed };
}
