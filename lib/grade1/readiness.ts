import { GRADE1_SUBJECT_LABELS, GRADE1_SUBJECTS, type Grade1Subject } from "../learning-types.ts";
import type { Grade1MockHistoryEntry } from "../persistence.ts";
import type { ReadinessRank } from "../readiness-grade2.ts";
import { calculateDaysUntilExam } from "../study-date.ts";
import { GRADE1_LESSON_IDS, GRADE1_QUESTION_COUNTS, GRADE1_QUESTION_IDS } from "./catalog.ts";
import { GRADE1_PART_SUBJECTS, GRADE1_SUBJECT_MAX } from "./mock.ts";
import { subjectFor } from "./types.ts";

export type CutoffRisk = "safe" | "watch" | "danger";
export type Grade1ReadinessInput = {
  completedQuestionIds: readonly string[];
  completedLessonIds: readonly string[];
  mockHistory: readonly Grade1MockHistoryEntry[];
  examDateIso: string | null;
  nowMs: number;
};
export type Grade1ReadinessReport = {
  subjectScores: Record<Grade1Subject, number>;
  cutoffRisk: Record<Grade1Subject, CutoffRisk>;
  weakestSubject: Grade1Subject;
  predictedTotal: number;
  rank: ReadinessRank;
  rankLabel: string;
  bestMockTotal: number | null;
  daysUntilExam: number | null;
  recommendedDailyQuestions: number;
  nextActionAdvice: string;
};
export const GRADE1_RANK_LABELS: Readonly<Record<ReadinessRank, string>> = {
  S: "合格有望",
  A: "合格圏",
  B: "あと一歩",
  C: "要強化",
  D: "基礎固め",
};

export function cutoffRiskFromScore(score: number): CutoffRisk {
  return score >= 13 ? "safe" : score >= 10 ? "watch" : "danger";
}

export function rankFromPredictedTotal(total: number, hasDanger: boolean): ReadinessRank {
  if (total < 35) return "D";
  if (hasDanger || total < 55) return "C";
  return total >= 85 ? "S" : total >= 70 ? "A" : "B";
}

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

export function calculateGrade1Readiness(input: Grade1ReadinessInput): Grade1ReadinessReport {
  const questions = new Set(input.completedQuestionIds);
  const lessons = new Set(input.completedLessonIds);
  const counts = { commercial: 0, accounting: 0, industrial: 0, costing: 0 };
  let remaining = GRADE1_QUESTION_IDS.length;
  for (const id of GRADE1_QUESTION_IDS) {
    if (!questions.has(id)) continue;
    counts[subjectFor(id)]++;
    remaining--;
  }
  let best: Grade1MockHistoryEntry | undefined;
  for (const entry of input.mockHistory) {
    if (
      !best ||
      entry.totalEarned > best.totalEarned ||
      (entry.totalEarned === best.totalEarned && entry.at >= best.at)
    )
      best = entry;
  }
  const subjectScores = { ...counts };
  const cutoffRisk = {} as Record<Grade1Subject, CutoffRisk>;
  let weakestSubject: Grade1Subject = GRADE1_SUBJECTS[0];
  let predictedTotal = 0;
  for (const subject of GRADE1_SUBJECTS) {
    const prefix = GRADE1_PART_SUBJECTS.partA.includes(subject) ? "l1-fin-" : "l1-mgt-";
    const group = GRADE1_LESSON_IDS.filter((id) => id.startsWith(prefix));
    const done = group.filter((id) => lessons.has(id)).length;
    const total = GRADE1_QUESTION_COUNTS[subject];
    const daily = Math.round(
      ((35 * done * total + 65 * counts[subject] * group.length) * GRADE1_SUBJECT_MAX) /
        (100 * group.length * total),
    );
    const raw = best?.scores[subject] ?? 0;
    const mock = Number.isFinite(raw) ? clamp(Math.trunc(raw), 0, GRADE1_SUBJECT_MAX) : 0;
    const score = best ? Math.round((55 * daily + 45 * mock) / 100) : daily;
    subjectScores[subject] = score;
    cutoffRisk[subject] = cutoffRiskFromScore(score);
    predictedTotal += score;
    if (score < subjectScores[weakestSubject]) weakestSubject = subject;
  }
  const worst = cutoffRisk[weakestSubject];
  const rank = rankFromPredictedTotal(predictedTotal, worst === "danger");
  const daysUntilExam = calculateDaysUntilExam(input.examDateIso, input.nowMs);
  const target = daysUntilExam && daysUntilExam > 0 ? clamp(Math.ceil(remaining / daysUntilExam), 5, 30) : 10;
  const label = GRADE1_SUBJECT_LABELS[weakestSubject];
  const nextActionAdvice =
    worst === "danger"
      ? label + "の足切りを避けるため、まず基本問題で10点を目指しましょう。"
      : worst === "watch"
        ? label + "を解き直し、13点以上を目指しましょう。"
        : best
          ? label + "の取りこぼしを減らして、総点を伸ばしましょう。"
          : "全科目が安全圏です。全回模試で時間配分を確かめましょう。";
  return {
    subjectScores,
    cutoffRisk,
    weakestSubject,
    predictedTotal,
    rank,
    rankLabel: GRADE1_RANK_LABELS[rank],
    bestMockTotal: best?.totalEarned ?? null,
    daysUntilExam,
    recommendedDailyQuestions: Math.min(remaining, target),
    nextActionAdvice,
  };
}
