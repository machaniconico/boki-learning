import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deriveErrorTagsFromReason, reviewOrderWithTags } from "../../lib/error-tags.ts";
import { GRADE1_LESSON_IDS, GRADE1_QUESTION_IDS } from "../../lib/grade1/catalog.ts";
import {
  GRADE1_RANK_LABELS,
  calculateGrade1Readiness,
  cutoffRiskFromScore,
  rankFromPredictedTotal,
} from "../../lib/grade1/readiness.ts";
import type { Grade1ReadinessInput } from "../../lib/grade1/readiness.ts";
import { GRADE1_SUBJECTS, GRADE1_SUBJECT_LABELS } from "../../lib/learning-types.ts";
import type { ErrorTag, Grade1Subject, LearningReason } from "../../lib/learning-types.ts";
import type { Grade1MockHistoryEntry, LearningAttempt } from "../../lib/persistence.ts";
import { reviewOrder } from "../../lib/progress.ts";
import { calculateDaysUntilExam } from "../../lib/study-date.ts";

/** 2026-12-20 12:00（ローカル）。Date.now() は使わない。 */
const NOW = new Date(2026, 11, 20, 12, 0, 0).getTime();

const PREFIX: Readonly<Record<Grade1Subject, string>> = {
  commercial: "g1-com-",
  accounting: "g1-acc-",
  industrial: "g1-ind-",
  costing: "g1-cost-",
};

function questionIds(subject: Grade1Subject): string[] {
  return GRADE1_QUESTION_IDS.filter((id) => id.startsWith(PREFIX[subject]));
}

const ALL_QUESTIONS: string[] = [...GRADE1_QUESTION_IDS];
const FIN_LESSONS = GRADE1_LESSON_IDS.filter((id) => id.startsWith("l1-fin-"));
const MGT_LESSONS = GRADE1_LESSON_IDS.filter((id) => id.startsWith("l1-mgt-"));
const ALL_LESSONS: string[] = [...GRADE1_LESSON_IDS];

function input(overrides: Partial<Grade1ReadinessInput> = {}): Grade1ReadinessInput {
  return {
    completedQuestionIds: [],
    completedLessonIds: [],
    mockHistory: [],
    examDateIso: null,
    nowMs: NOW,
    ...overrides,
  };
}

function mockEntry(
  examId: string,
  values: readonly [number, number, number, number],
  at: number,
  totalEarned: number = values.reduce((sum, value) => sum + value, 0),
): Grade1MockHistoryEntry {
  return {
    examId,
    at,
    scores: { commercial: values[0], accounting: values[1], industrial: values[2], costing: values[3] },
    totalEarned,
    passed: totalEarned >= 70,
  };
}

function scoresOf(commercial: number, accounting: number, industrial: number, costing: number) {
  return { commercial, accounting, industrial, costing };
}

function expectedDaily(remaining: number, days: number | null): number {
  if (remaining === 0) return 0;
  if (days === null || days <= 0) return Math.min(remaining, 10);
  return Math.min(remaining, Math.min(30, Math.max(5, Math.ceil(remaining / days))));
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

describe("calculateGrade1Readiness", () => {
  it("R01 empty input gives all scores 0, all danger, weakest commercial, total 0, rank D, bestMockTotal null", () => {
    const report = calculateGrade1Readiness(input());
    assert.deepEqual(report.subjectScores, scoresOf(0, 0, 0, 0));
    assert.deepEqual(report.cutoffRisk, {
      commercial: "danger", accounting: "danger", industrial: "danger", costing: "danger",
    });
    assert.equal(report.weakestSubject, "commercial");
    assert.equal(report.predictedTotal, 0);
    assert.equal(report.rank, "D");
    assert.equal(report.bestMockTotal, null);
    assert.equal(report.daysUntilExam, null);
  });

  it("R02 all questions and lessons without mocks give 25 each, total 100, rank S, all safe", () => {
    const report = calculateGrade1Readiness(
      input({ completedQuestionIds: ALL_QUESTIONS, completedLessonIds: ALL_LESSONS }),
    );
    assert.deepEqual(report.subjectScores, scoresOf(25, 25, 25, 25));
    assert.equal(report.predictedTotal, 100);
    assert.equal(report.rank, "S");
    assert.deepEqual(Object.values(report.cutoffRisk), ["safe", "safe", "safe", "safe"]);
    assert.equal(report.bestMockTotal, null);
  });

  it("R03 all fin lessons only give commercial 9, accounting 9, industrial 0, costing 0", () => {
    const report = calculateGrade1Readiness(input({ completedLessonIds: FIN_LESSONS }));
    assert.equal(FIN_LESSONS.length, 20);
    assert.deepEqual(report.subjectScores, scoresOf(9, 9, 0, 0));
    assert.equal(report.predictedTotal, 18);
  });

  it("R04 all mgt lessons only give industrial 9, costing 9, commercial 0, accounting 0", () => {
    const report = calculateGrade1Readiness(input({ completedLessonIds: MGT_LESSONS }));
    assert.equal(MGT_LESSONS.length, 14);
    assert.deepEqual(report.subjectScores, scoresOf(0, 0, 9, 9));
    assert.equal(report.predictedTotal, 18);
  });

  it("R05 commercial drill 54/50/42/38 of 67 without lessons gives 13 safe / 12 watch / 10 watch / 9 danger", () => {
    const commercial = questionIds("commercial");
    assert.equal(commercial.length, 67);
    const expected: Array<[number, number, "safe" | "watch" | "danger"]> = [
      [54, 13, "safe"],
      [50, 12, "watch"],
      [42, 10, "watch"],
      [38, 9, "danger"],
    ];
    for (const [done, score, risk] of expected) {
      const report = calculateGrade1Readiness(input({ completedQuestionIds: commercial.slice(0, done) }));
      assert.equal(report.subjectScores.commercial, score, "done=" + done);
      assert.equal(report.cutoffRisk.commercial, risk, "done=" + done);
      assert.equal(report.subjectScores.accounting, 0);
    }
  });

  it("R06 duplicate and unknown question or lesson ids are ignored", () => {
    const noisy = calculateGrade1Readiness(input({
      completedQuestionIds: ["g1-com-j01", "g1-com-j01", "g1-com-j02", "unknown-question", "g2-com-001", ""],
      completedLessonIds: ["l1-fin-01", "l1-fin-01", "l1-xxx-99", "lesson-unknown"],
    }));
    const clean = calculateGrade1Readiness(input({
      completedQuestionIds: ["g1-com-j01", "g1-com-j02"],
      completedLessonIds: ["l1-fin-01"],
    }));
    assert.deepEqual(noisy, clean);
    assert.equal(noisy.subjectScores.commercial, 1);
    const onlyUnknown = calculateGrade1Readiness(input({
      completedQuestionIds: ["nope", "nope"],
      completedLessonIds: ["nope"],
    }));
    assert.deepEqual(onlyUnknown, calculateGrade1Readiness(input()));
  });

  it("R07 daily 0 blended with a 25-per-subject mock gives 11 each (watch), total 44, rank C", () => {
    const report = calculateGrade1Readiness(input({ mockHistory: [mockEntry("m1", [25, 25, 25, 25], 1000)] }));
    assert.deepEqual(report.subjectScores, scoresOf(11, 11, 11, 11));
    assert.deepEqual(Object.values(report.cutoffRisk), ["watch", "watch", "watch", "watch"]);
    assert.equal(report.predictedTotal, 44);
    assert.equal(report.rank, "C");
    assert.equal(report.bestMockTotal, 100);
  });

  it("R08 daily 25 blended with a 0-per-subject mock gives 14 each (safe), total 56, rank B", () => {
    const report = calculateGrade1Readiness(input({
      completedQuestionIds: ALL_QUESTIONS,
      completedLessonIds: ALL_LESSONS,
      mockHistory: [mockEntry("m1", [0, 0, 0, 0], 1000)],
    }));
    assert.deepEqual(report.subjectScores, scoresOf(14, 14, 14, 14));
    assert.deepEqual(Object.values(report.cutoffRisk), ["safe", "safe", "safe", "safe"]);
    assert.equal(report.predictedTotal, 56);
    assert.equal(report.rank, "B");
    assert.equal(report.bestMockTotal, 0);
  });

  it("R09 reference mock is the highest totalEarned, ties broken by latest at", () => {
    // 合計が最大の模試が、新しさに関係なく選ばれる
    const best = mockEntry("best", [25, 25, 0, 0], 1);
    const recent = mockEntry("recent", [10, 10, 10, 10], 999);
    for (const history of [[best, recent], [recent, best]]) {
      const report = calculateGrade1Readiness(input({ mockHistory: history }));
      assert.equal(report.bestMockTotal, 50);
      assert.deepEqual(report.subjectScores, scoresOf(11, 11, 0, 0));
    }

    // 同点なら at が大きい方
    const earlier = mockEntry("earlier", [25, 25, 0, 0], 100);
    const later = mockEntry("later", [0, 0, 25, 25], 200);
    for (const history of [[earlier, later], [later, earlier]]) {
      const report = calculateGrade1Readiness(input({ mockHistory: history }));
      assert.equal(report.bestMockTotal, 50);
      assert.deepEqual(report.subjectScores, scoresOf(0, 0, 11, 11));
    }

    // 合計も at も同じなら配列で後ろの方
    const first = mockEntry("first", [25, 25, 0, 0], 100);
    const second = mockEntry("second", [0, 0, 25, 25], 100);
    assert.deepEqual(
      calculateGrade1Readiness(input({ mockHistory: [first, second] })).subjectScores,
      scoresOf(0, 0, 11, 11),
    );
    assert.deepEqual(
      calculateGrade1Readiness(input({ mockHistory: [second, first] })).subjectScores,
      scoresOf(11, 11, 0, 0),
    );
  });

  it("R10 out-of-range mock scores are clamped to 0..25, non-finite ones become 0, and nothing throws", () => {
    const wild = mockEntry("wild", [100, -5, Number.POSITIVE_INFINITY, 12.9], 5, 70);
    let report: ReturnType<typeof calculateGrade1Readiness> | undefined;
    assert.doesNotThrow(() => {
      report = calculateGrade1Readiness(input({ mockHistory: [wild] }));
    });
    // daily 0 のため 45% のみ反映: 25→11, 0→0, 0→0, trunc(12.9)=12→5
    assert.deepEqual(report?.subjectScores, scoresOf(11, 0, 0, 5));
    assert.equal(report?.bestMockTotal, 70);

    const nan = mockEntry("nan", [Number.NaN, Number.NEGATIVE_INFINITY, 25.9, 3], 6, 60);
    let second: ReturnType<typeof calculateGrade1Readiness> | undefined;
    assert.doesNotThrow(() => {
      second = calculateGrade1Readiness(input({ mockHistory: [nan] }));
    });
    // NaN→0, -Infinity→0, 25.9→25→11, 3→round(1.35)=1
    assert.deepEqual(second?.subjectScores, scoresOf(0, 0, 11, 1));
    for (const value of Object.values(second?.subjectScores ?? {})) {
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 25);
    }
  });

  it("R11 everything complete except commercial questions gives commercial 9 (danger), total 84, rank capped at C", () => {
    const withoutCommercial = ALL_QUESTIONS.filter((id) => !id.startsWith(PREFIX.commercial));
    const report = calculateGrade1Readiness(
      input({ completedQuestionIds: withoutCommercial, completedLessonIds: ALL_LESSONS }),
    );
    assert.deepEqual(report.subjectScores, scoresOf(9, 25, 25, 25));
    assert.equal(report.predictedTotal, 84);
    assert.equal(report.cutoffRisk.commercial, "danger");
    assert.equal(report.weakestSubject, "commercial");
    assert.equal(report.rank, "C");
    assert.equal(report.rankLabel, GRADE1_RANK_LABELS.C);
  });

  it("R12 weakestSubject tie-break follows GRADE1_SUBJECTS order", () => {
    const report = calculateGrade1Readiness(input({
      completedLessonIds: FIN_LESSONS,
      completedQuestionIds: questionIds("commercial"),
    }));
    assert.deepEqual(report.subjectScores, scoresOf(25, 9, 0, 0));
    assert.equal(report.weakestSubject, "industrial");
    assert.deepEqual(GRADE1_SUBJECTS.slice(2), ["industrial", "costing"]);
  });

  it("R13 advice includes the weakest subject label and 足切り when any subject is danger", () => {
    const withoutCommercial = ALL_QUESTIONS.filter((id) => !id.startsWith(PREFIX.commercial));
    const report = calculateGrade1Readiness(
      input({ completedQuestionIds: withoutCommercial, completedLessonIds: ALL_LESSONS }),
    );
    assert.ok(report.nextActionAdvice.includes(GRADE1_SUBJECT_LABELS.commercial));
    assert.ok(report.nextActionAdvice.includes("足切り"));

    const empty = calculateGrade1Readiness(input());
    assert.ok(empty.nextActionAdvice.includes(GRADE1_SUBJECT_LABELS[empty.weakestSubject]));
    assert.ok(empty.nextActionAdvice.includes("足切り"));
  });

  it("R14 advice includes the weakest subject label when the worst risk is watch", () => {
    const others = ALL_QUESTIONS.filter((id) => !id.startsWith(PREFIX.commercial));
    const report = calculateGrade1Readiness(input({
      completedQuestionIds: [...others, ...questionIds("commercial").slice(0, 4)],
      completedLessonIds: ALL_LESSONS,
    }));
    assert.deepEqual(report.subjectScores, scoresOf(10, 25, 25, 25));
    assert.equal(report.cutoffRisk.commercial, "watch");
    assert.equal(report.weakestSubject, "commercial");
    assert.equal(report.rank, "S");
    assert.ok(report.nextActionAdvice.includes(GRADE1_SUBJECT_LABELS.commercial));
  });

  it("R15 advice includes 模試 when all subjects are safe and mockHistory is empty", () => {
    const report = calculateGrade1Readiness(
      input({ completedQuestionIds: ALL_QUESTIONS, completedLessonIds: ALL_LESSONS }),
    );
    assert.deepEqual(Object.values(report.cutoffRisk), ["safe", "safe", "safe", "safe"]);
    assert.ok(report.nextActionAdvice.includes("模試"));

    const inputs: Grade1ReadinessInput[] = [
      input(),
      input({ completedLessonIds: FIN_LESSONS }),
      input({ mockHistory: [mockEntry("m", [25, 25, 25, 25], 1)] }),
      input({ completedQuestionIds: ALL_QUESTIONS, completedLessonIds: ALL_LESSONS, mockHistory: [mockEntry("m", [20, 20, 20, 20], 1)] }),
    ];
    for (const value of inputs) {
      assert.ok(calculateGrade1Readiness(value).nextActionAdvice.length > 0);
    }
  });

  it("R16 daysUntilExam is null without an exam date and otherwise equals calculateDaysUntilExam(examDateIso, nowMs)", () => {
    assert.equal(calculateGrade1Readiness(input({ examDateIso: null })).daysUntilExam, null);
    for (const date of ["2027-01-15", "2026-12-20", "2026-12-01", "not-a-date"]) {
      const report = calculateGrade1Readiness(input({ examDateIso: date }));
      assert.equal(report.daysUntilExam, calculateDaysUntilExam(date, NOW), date);
    }
    assert.equal(calculateGrade1Readiness(input({ examDateIso: "2027-01-15" })).daysUntilExam, 26);
  });

  it("R17 recommendedDailyQuestions is 0 when all done and min(remaining, 10) without a date or with days <= 0", () => {
    const all = ALL_QUESTIONS;
    assert.equal(all.length, 224);
    for (const date of [null, "2027-01-15", "2026-12-01", "2026-12-20", "bad"]) {
      assert.equal(
        calculateGrade1Readiness(input({ completedQuestionIds: all, examDateIso: date })).recommendedDailyQuestions,
        0,
        String(date),
      );
    }
    assert.equal(calculateGrade1Readiness(input()).recommendedDailyQuestions, 10);
    assert.equal(calculateGrade1Readiness(input({ examDateIso: "bad" })).recommendedDailyQuestions, 10);
    assert.equal(calculateGrade1Readiness(input({ examDateIso: "2026-12-20" })).recommendedDailyQuestions, 10);
    assert.equal(calculateGrade1Readiness(input({ examDateIso: "2026-12-01" })).recommendedDailyQuestions, 10);
    const almost = all.slice(0, all.length - 3);
    assert.equal(calculateGrade1Readiness(input({ completedQuestionIds: almost })).recommendedDailyQuestions, 3);
    assert.equal(
      calculateGrade1Readiness(input({ completedQuestionIds: almost, examDateIso: "2026-12-01" })).recommendedDailyQuestions,
      3,
    );
  });

  it("R18 recommendedDailyQuestions is clamp(ceil(remaining / days), 5, 30) capped by remaining", () => {
    const cases: Array<{ date: string; done: number; literal?: number }> = [
      { date: "2027-01-19", done: 0, literal: 8 },
      { date: "2027-12-20", done: 0, literal: 5 },
      { date: "2026-12-23", done: 0, literal: 30 },
      { date: "2026-12-23", done: 222, literal: 2 },
      { date: "2027-02-01", done: 100 },
      { date: "2026-12-21", done: 10 },
    ];
    for (const { date, done, literal } of cases) {
      const days = calculateDaysUntilExam(date, NOW);
      assert.ok(days !== null && days > 0, date);
      const report = calculateGrade1Readiness(
        input({ completedQuestionIds: ALL_QUESTIONS.slice(0, done), examDateIso: date }),
      );
      assert.equal(report.daysUntilExam, days);
      assert.equal(report.recommendedDailyQuestions, expectedDaily(224 - done, days), date + " done=" + done);
      if (literal !== undefined) assert.equal(report.recommendedDailyQuestions, literal, date + " done=" + done);
    }
  });

  it("R19 same input twice gives deep-equal reports and input arrays are not mutated", () => {
    const value = deepFreeze(input({
      completedQuestionIds: [...ALL_QUESTIONS.slice(0, 90), "dup", "dup"],
      completedLessonIds: [...ALL_LESSONS.slice(0, 9), "l1-fin-01"],
      mockHistory: [mockEntry("a", [10, 12, 14, 16], 100), mockEntry("b", [20, 5, 8, 12], 200)],
      examDateIso: "2027-01-15",
    }));
    const snapshot = structuredClone(value);
    const first = calculateGrade1Readiness(value);
    const second = calculateGrade1Readiness(value);
    assert.deepEqual(first, second);
    assert.deepEqual(value, snapshot);
    assert.notStrictEqual(first.subjectScores, second.subjectScores);
  });

  it("R20 rankLabel equals GRADE1_RANK_LABELS[rank]", () => {
    assert.deepEqual(GRADE1_RANK_LABELS, {
      S: "合格有望", A: "合格圏", B: "あと一歩", C: "要強化", D: "基礎固め",
    });
    const inputs = [
      input(),
      input({ completedQuestionIds: ALL_QUESTIONS, completedLessonIds: ALL_LESSONS }),
      input({ mockHistory: [mockEntry("m", [25, 25, 25, 25], 1)] }),
      input({ completedQuestionIds: ALL_QUESTIONS, completedLessonIds: ALL_LESSONS, mockHistory: [mockEntry("m", [0, 0, 0, 0], 1)] }),
    ];
    for (const value of inputs) {
      const report = calculateGrade1Readiness(value);
      assert.equal(report.rankLabel, GRADE1_RANK_LABELS[report.rank]);
    }
  });
});

describe("risk & rank helpers", () => {
  it("R30 cutoffRiskFromScore: 25 safe, 13 safe, 12 watch, 10 watch, 9 danger, 0 danger", () => {
    assert.equal(cutoffRiskFromScore(25), "safe");
    assert.equal(cutoffRiskFromScore(13), "safe");
    assert.equal(cutoffRiskFromScore(12), "watch");
    assert.equal(cutoffRiskFromScore(10), "watch");
    assert.equal(cutoffRiskFromScore(9), "danger");
    assert.equal(cutoffRiskFromScore(0), "danger");
  });

  it("R31 rankFromPredictedTotal boundaries: 85 S, 84 A, 70 A, 69 B, 55 B, 54 C, 35 C, 34 D", () => {
    const expected: Array<[number, string]> = [
      [100, "S"], [85, "S"], [84, "A"], [70, "A"], [69, "B"], [55, "B"], [54, "C"], [35, "C"], [34, "D"], [0, "D"],
    ];
    for (const [total, rank] of expected) {
      assert.equal(rankFromPredictedTotal(total, false), rank, "total=" + total);
    }
  });

  it("R32 danger caps the rank: (90,true) C, (60,true) C, (40,true) C, (30,true) D", () => {
    assert.equal(rankFromPredictedTotal(90, true), "C");
    assert.equal(rankFromPredictedTotal(60, true), "C");
    assert.equal(rankFromPredictedTotal(40, true), "C");
    assert.equal(rankFromPredictedTotal(30, true), "D");
    assert.equal(rankFromPredictedTotal(35, true), "C");
    assert.equal(rankFromPredictedTotal(34, true), "D");
    assert.equal(rankFromPredictedTotal(100, true), "C");
  });
});

describe("error tags & review integration", () => {
  const QID = "g1-com-j01";
  const BASE = new Date(2026, 11, 1, 9, 0, 0).getTime();

  type Step = readonly [correct: boolean, tags?: ErrorTag[] | undefined];

  function attempts(steps: readonly Step[], questionId: string = QID, offset = 0): LearningAttempt[] {
    return steps.map(([correct, tags], index) => ({
      questionId,
      correct,
      at: BASE + (offset + index) * 60_000,
      ...(tags !== undefined && { errorTags: tags }),
    }));
  }

  function boxOf(steps: readonly Step[]): number | undefined {
    return reviewOrderWithTags(attempts(steps), NOW).find((item) => item.questionId === QID)?.box;
  }

  const W: Step = [false];
  const C: Step = [true];
  const WM: Step = [false, ["memory"]];
  const CG: Step = [true, ["guess"]];

  it("E01 deriveErrorTagsFromReason maps account, side, unbalanced, amount, calculation, rounding, sign and invalid-number", () => {
    assert.deepEqual(deriveErrorTagsFromReason("account"), ["account"]);
    assert.deepEqual(deriveErrorTagsFromReason("side"), ["side"]);
    assert.deepEqual(deriveErrorTagsFromReason("unbalanced"), ["balance"]);
    for (const reason of ["amount", "calculation", "rounding", "sign", "invalid-number"] as const) {
      assert.deepEqual(deriveErrorTagsFromReason(reason), ["calc"], reason);
    }
  });

  it("E02 returns [] for correct, unanswered and unknown reasons, as a fresh array each call", () => {
    const empty: LearningReason[] = [
      "correct", "unanswered", "wrong-choice", "wrong-boolean", "wrong-term", "carry-forward",
      "no-such-reason" as unknown as LearningReason,
    ];
    for (const reason of empty) {
      assert.deepEqual(deriveErrorTagsFromReason(reason), [], reason);
    }
    const first = deriveErrorTagsFromReason("correct");
    const second = deriveErrorTagsFromReason("correct");
    assert.notStrictEqual(first, second);
    first.push("guess");
    assert.deepEqual(deriveErrorTagsFromReason("correct"), []);

    const tagged = deriveErrorTagsFromReason("account");
    tagged.push("guess");
    assert.deepEqual(deriveErrorTagsFromReason("account"), ["account"]);
    assert.notStrictEqual(deriveErrorTagsFromReason("amount"), deriveErrorTagsFromReason("amount"));
  });

  it("E03 reviewOrderWithTags deep-equals reviewOrder when no attempt has errorTags (undefined or [])", () => {
    const plain: LearningAttempt[] = [
      ...attempts([W, C, C, C], "g1-com-j01"),
      ...attempts([C], "g1-com-j02", 10),
      ...attempts([C, W], "g1-acc-t01", 20),
      ...attempts([C, C], "g1-ind-j01", 30),
      { questionId: "g1-cost-t01", correct: true, at: NOW + 86_400_000 },
    ];
    const withEmpty = plain.map((attempt, index) => (index % 2 === 0 ? { ...attempt, errorTags: [] as ErrorTag[] } : attempt));
    assert.deepEqual(reviewOrderWithTags(plain, NOW), reviewOrder(plain, NOW));
    assert.deepEqual(reviewOrderWithTags(withEmpty, NOW), reviewOrder(plain, NOW));
    const shuffled = [...plain].reverse();
    assert.deepEqual(reviewOrderWithTags(shuffled, NOW), reviewOrder(shuffled, NOW));
    assert.deepEqual(reviewOrderWithTags([], NOW), []);
  });

  it("E04 tags other than guess and memory do not change the result", () => {
    const others: ErrorTag[] = ["account", "side", "balance", "calc", "unit", "concept", "misread", "time"];
    const steps: Step[] = [W, C, C, W, C, C, C];
    const plain = attempts(steps);
    const tagged = attempts(steps.map(([correct]): Step => [correct, others]));
    assert.deepEqual(reviewOrderWithTags(tagged, NOW), reviewOrder(plain, NOW));
  });

  it("E05 a first-ever correct attempt tagged guess stays in box 1", () => {
    const items = reviewOrderWithTags(attempts([CG]), NOW);
    assert.equal(items.length, 1);
    assert.equal(items[0].box, 1);
    const asWrong = reviewOrder(attempts([W]), NOW);
    assert.deepEqual(items, asWrong);
    assert.equal(reviewOrder(attempts([C]), NOW)[0].box, 2);
  });

  it("E06 a guess-tagged correct attempt keeps the box reached by the preceding history", () => {
    assert.equal(boxOf([C, C]), 3);
    assert.equal(boxOf([C, C, CG]), 3);
    assert.equal(boxOf([C, CG]), 2);
    assert.equal(boxOf([W, CG]), 1);
    assert.equal(boxOf([C, CG, C]), 3);
    const [item] = reviewOrderWithTags(attempts([C, C, CG]), NOW);
    assert.equal(item.attemptCount, 3);
    assert.equal(item.lastAttemptAt, BASE + 2 * 60_000);
  });

  it("E07 guess on a wrong attempt and memory on a correct attempt have no effect", () => {
    const guessWrong = attempts([C, [false, ["guess"]]]);
    assert.deepEqual(reviewOrderWithTags(guessWrong, NOW), reviewOrder(attempts([C, W]), NOW));

    const memoryCorrect = attempts([[true, ["memory"]], [true, ["memory"]]]);
    assert.deepEqual(reviewOrderWithTags(memoryCorrect, NOW), reviewOrder(attempts([C, C]), NOW));

    const memoryAfterPlainWrong = attempts([W, [true, ["memory"]]]);
    assert.deepEqual(reviewOrderWithTags(memoryAfterPlainWrong, NOW), reviewOrder(attempts([W, C]), NOW));
  });

  it("E08 wrong(memory) then 1 correct stays in box 1, 2 corrects reach box 2, 3 corrects reach box 3", () => {
    assert.equal(boxOf([WM]), 1);
    assert.equal(boxOf([WM, C]), 1);
    assert.equal(boxOf([WM, C, C]), 2);
    assert.equal(boxOf([WM, C, C, C]), 3);
    assert.equal(boxOf([C, C, WM, C]), 1);
    assert.equal(boxOf([C, C, WM, C, C]), 2);
    assert.equal(boxOf([W, C]), 2);
  });

  it("E09 a guess-tagged correct between the two corrects resets the streak", () => {
    assert.equal(boxOf([WM, C, CG, C]), 1);
    assert.equal(boxOf([WM, C, CG, C, C]), 2);
    assert.equal(boxOf([WM, CG, C]), 1);
    assert.equal(boxOf([WM, CG, C, C]), 2);
  });

  it("E10 a later wrong attempt without memory restores single-correct promotion", () => {
    assert.equal(boxOf([WM, C, W, C]), 2);
    assert.equal(boxOf([WM, W, C]), 2);
    assert.equal(boxOf([WM, [false, ["guess"]], C]), 2);
    assert.equal(boxOf([WM, [false, []], C]), 2);
    assert.equal(boxOf([W, WM, C]), 1);
    assert.equal(boxOf([W, WM, C, C]), 2);
  });

  it("E11 reviewOrderWithTags does not mutate attempts", () => {
    const value = deepFreeze([
      ...attempts([WM, C, CG, C, C]),
      ...attempts([C, C], "g1-acc-t01", 20),
    ]);
    const snapshot = structuredClone(value);
    const result = reviewOrderWithTags(value, NOW);
    assert.deepEqual(value, snapshot);
    assert.ok(result.length >= 1);
    assert.notStrictEqual(result, value as unknown);
    assert.deepEqual(reviewOrderWithTags(value, NOW), result);
  });
});
