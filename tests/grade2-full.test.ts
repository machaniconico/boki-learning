import assert from "node:assert/strict";
import test from "node:test";
import { validateDiagram } from "../lib/diagram-spec.ts";
import { GRADE1_QUESTION_IDS } from "../lib/grade1/catalog.ts";
import { GRADE2_COMPREHENSIVE_QUESTIONS as bank } from "../lib/grade2-comprehensive.ts";
import { GRADE3_COMPREHENSIVE_QUESTIONS } from "../lib/grade3-comprehensive.ts";
import { GRADE2_LESSONS } from "../lib/lessons-grade2.ts";
import { createInitialState, parseSavedState, serializeSavedState } from "../lib/persistence.ts";
import { GRADE2_CATEGORIES, grade2Questions } from "../lib/questions-grade2.ts";
import { questions } from "../lib/questions.ts";
import { scoreCalculationQuestion } from "../lib/scoring-calculation.ts";

test("grade 2 lesson IDs, order, subject categories and quizzes", () => {
  const ids = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0"));
  assert.deepEqual(
    GRADE2_LESSONS.map((l) => l.id),
    [...ids("l-com-", 10), ...ids("l-ind-", 7), "l-com-11", "l-com-12", "l-com-13", "l-ind-08", "l-ind-09"],
  );
  GRADE2_LESSONS.forEach((lesson, i) => {
    assert.equal(lesson.order, i + 1);
    assert.ok(
      GRADE2_CATEGORIES.some((c) => c.key === lesson.category && c.subject === lesson.subject),
      lesson.id,
    );
    assert.equal(lesson.miniQuiz.choices.length, 3);
    assert.equal(new Set(lesson.miniQuiz.choices).size, 3);
  });
});

test("grade 2 comprehensive IDs and section counts across all grades", () => {
  const used = new Set([
    ...GRADE1_QUESTION_IDS,
    ...[...questions, ...grade2Questions, ...GRADE3_COMPREHENSIVE_QUESTIONS].map((q) => q.id),
  ]);
  assert.equal(bank.length, 20);
  for (const [section, count] of Object.entries({ q2: 6, q3: 4, q4: 6, q5: 4 })) {
    const group = bank.filter((q) => q.section === section);
    assert.equal(group.length, count);
    group.forEach((q, i) => {
      assert.equal(q.id, `g2-${section}-0${i + 1}`);
      assert.equal(q.subject, ["q2", "q3"].includes(section) ? "commercial" : "industrial");
      assert.ok(!used.has(q.id), q.id);
      used.add(q.id);
    });
  }
});

// 問題資料から独立に検算。最終値は貸借一致や総差異など別経路でも照合する。
const checks: Record<string, number[]> = {
  "g2-q2-01": [450000 - 500000 * 0.8, 80000 - 50000 * 0.2, 70000 * 0.2, 120000 + 70000 * 0.8 - 5000],
  "g2-q2-02": [600000 + 100000, 40000 / 10, 150000 + 90000 - 44000, 780000 + 200000 + 90000 - 40000],
  "g2-q2-03": [140 * 900, 140 * 980, 140 * 80, 80000 - 70000, 60 * 950 + 140 * 980 - 180000],
  "g2-q2-04": [1200000 - 200000, (1000000 * 2) / 5, (600000 * 2) / 5, 1000000 * 0.6 * 0.6],
  "g2-q2-05": [320000 + 24000 - 2000, 342000 + 10000, 362000 + 18000, 380000 - 28000],
  "g2-q2-06": [110000 * 3 - 300000, 300000 / 3, (300000 * 2) / 3, 330000 / 3],
  "g2-q3-01": [150000 - 20000, 130000 / 50, 250000 + 1600 + 30000, 2600 + 90000 + 339000 + 500000],
  "g2-q3-02": [40000 + 60000 + 10000, 340000 - 60000, 450000 - 280000 - 90000, 180000 + 60000],
  "g2-q3-03": [980000 - 600000, 380000 - 200000, 180000 - 10000, 170000 - 20000, 150000 - 45000],
  "g2-q3-04": [90000 + 196000 + 114000, 800000 - 240000, 400000 + 560000, 960000 - 460000, 960000 - 460000 - 400000],
  "g2-q4-01": [
    (50000 * 5) / 8,
    100000 + 31250 + 10000,
    25000 + 8000,
    (4000 * 5) / 8 + 5000,
    250000 - (80000 + 15000 + 8000 + 1500 + 5000),
  ],
  "g2-q4-02": [80000 - 5000, 60000 * 0.8, 140000 + 48000 + 12000 - 5000, 195000 / 50],
  "g2-q4-03": [
    (114000 / 950) * 150,
    (108000 / 900) * 100,
    800 * (120 + 120),
    150 * 110 + 100 * 120,
    26500 + 700 * 110 + 750 * 120,
  ],
  "g2-q4-04": [120000 + 60000, 200 * 200, 100 * 100, 700 * (200 + 100)],
  "g2-q4-05": [(100000 * 3) / 5, 250000 - 100000, (150000 * 2) / 5, 150000 / 500],
  "g2-q4-06": [20000 + 105000 - 15000, 80 * 1200, 110000 + 96000 + 54000, 260000 - 10000, 250000 + 30000],
  "g2-q5-01": [20 * 210, -10 * 500, -50 * 290, 10 * 1200, 460000 - 210 * 480 - 290 * 1250],
  "g2-q5-02": [120000 + 540 * 200, 228000 - 230000, -40 * 400, -60 * 200, 500 * 400 - 230000],
  "g2-q5-03": [2000 - 1200, 480000 / 0.4, 640000 / 0.4, 900 * 800 - 480000],
  "g2-q5-04": [900 * 400, 360000 - 240000, 200 * 200, 100 * 200, 900 * (1000 - 700 - 100) - 40000],
};

for (const q of bank) {
  test(q.id + " independent amounts, scoring, carry-forward and diagram", () => {
    assert.deepEqual(validateDiagram(q.diagram), []);
    assert.ok(q.explanation && q.pitfall);
    assert.ok(q.steps.length >= 3 && q.steps.length <= 5);
    assert.deepEqual(
      q.steps.map((s) => Number(s.spec.expected)),
      checks[q.id],
    );
    const answers = Object.fromEntries(q.steps.map((s) => [s.id, s.spec.expected]));
    assert.equal(Object.keys(answers).length, q.steps.length);
    const result = scoreCalculationQuestion(answers, q.steps);
    assert.ok(result.correct);
    assert.equal(result.earned, result.max);
    assert.equal(result.firstWrongStepId, null);
    const dependent = q.steps.filter((s) => s.dependsOn?.length);
    assert.ok(dependent.length);
    for (const step of dependent) {
      assert.ok(step.carryForwardCheck);
      for (const dep of step.dependsOn!) {
        assert.ok(q.steps.slice(0, q.steps.indexOf(step)).some((s) => s.id === dep));
      }
    }
  });
}

test("carried mistakes are diagnosed without points and invalid input is not carried", () => {
  const { steps } = bank.find((q) => q.id === "g2-q3-03")!;
  const answers = { gross: "390000", operating: "190000", ordinary: "180000", before: "160000", net: "112000" };
  const result = scoreCalculationQuestion(answers, steps);
  assert.equal(result.firstWrongStepId, "gross");
  assert.equal(result.earned, 0);
  assert.ok(result.fields.slice(1).every((f) => f.reason === "carry-forward"));
  const invalid = scoreCalculationQuestion({ ...answers, gross: "abc" }, steps);
  assert.equal(invalid.fields[1].reason, "amount");
});

test("v4 restores comprehensive scores, review and lesson progress", () => {
  const state = createInitialState();
  state.activeGrade = "2";
  state.completed = ["g2-q2-01"];
  state.completedLessons = ["l-com-11", "l-ind-09"];
  state.review = ["g2-q5-02"];
  state.attempts = [
    { questionId: "g2-q5-02", at: 1000, correct: false, earned: 4, max: 10, firstWrongStepId: "efficiency" },
  ];
  const restored = parseSavedState(serializeSavedState(state), {
    validQuestionIds: new Set(bank.map((q) => q.id)),
    validLessonIds: new Set(GRADE2_LESSONS.map((lesson) => lesson.id)),
  });
  assert.deepEqual(restored, state);
});
