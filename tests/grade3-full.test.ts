import assert from "node:assert/strict";
import test from "node:test";
import { validateDiagram } from "../lib/diagram-spec.ts";
import { GRADE1_QUESTION_IDS, GRADE1_LESSON_IDS } from "../lib/grade1/catalog.ts";
import { GRADE2_LESSONS } from "../lib/lessons-grade2.ts";
import { grade2Questions } from "../lib/questions-grade2.ts";
import { createInitialState, parseSavedState, serializeSavedState } from "../lib/persistence.ts";
import { questions } from "../lib/questions.ts";
import { GRADE3_LESSONS as lessons } from "../lib/lessons-grade3.ts";
import { GRADE3_COMPREHENSIVE_QUESTIONS as bank } from "../lib/grade3-comprehensive.ts";
import { scoreCalculationQuestion } from "../lib/scoring-calculation.ts";
import { scoreChoiceQuestion } from "../lib/scoring-theory.ts";

const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0"));

test("3級の単元順・要点・図解・ミニチェック", () => {
  assert.deepEqual(
    lessons.map((l) => l.id),
    ids("l3-", 12),
  );
  lessons.forEach((l, i) => {
    assert.equal(l.order, i + 1);
    assert.ok(l.title && l.summary && l.pitfall && l.estimatedMinutes > 0);
    assert.ok([3, 4].includes(l.keyPoints.length));
    assert.ok([1, 2, 3].includes(l.formulas.length));
    assert.deepEqual(validateDiagram(l.diagram), [], l.id);
    const quiz = l.miniQuiz;
    assert.equal(quiz.choices.length, 3);
    assert.equal(new Set(quiz.choices.map((c) => c.trim())).size, 3);
    assert.ok(quiz.choices[quiz.answerIndex] && quiz.explanation && quiz.question);
  });
});

test("3級の問題数と全級の問題・単元IDの一意性", () => {
  assert.equal(questions.length, 70);
  assert.deepEqual(
    bank.map((q) => q.id),
    [...ids("g3-q2-", 10), ...ids("g3-q3-", 6)],
  );
  assert.deepEqual(
    bank.filter((q) => q.kind === "choice").map((q) => q.id),
    ids("g3-q2-", 3),
  );
  const all = [
    ...GRADE1_QUESTION_IDS,
    ...GRADE1_LESSON_IDS,
    ...[...questions, ...grade2Questions, ...GRADE2_LESSONS, ...lessons, ...bank].map((q) => q.id),
  ];
  assert.equal(new Set(all).size, all.length);
});

// 手計算による各解答欄の照合値。自己採点だけでは検出できない正答データの変更も検知する。
const expected = [
  [18000, 54000, 26000],
  [48000, 15000, 45000],
  [300, 360, 5760, 5040],
  [220, 1760, 240, 2400],
  [2000, 12000, 21000],
  [3500, 5000, 1500],
  [60000, 12000, 72000, 192000],
  [90000, 130000, 1800, 800, 310800],
  [18000, 6000, 48000, 3000, 435000],
  [45000, 115000, 15000, 105000],
  [12000, 24000, 48000, 6000, 208000],
  [300000, 200000, 110000, 33000, 77000],
  [147000, 180000, 460000, 50000, 460000],
];

bank.forEach((q, index) =>
  test(q.id + " の図解・正答・採点", () => {
    assert.equal(q.section, index < 10 ? "q2" : "q3");
    assert.deepEqual(validateDiagram(q.diagram), []);
    if (q.kind === "choice") {
      assert.equal(q.correctChoiceId, ["2", "3", "1"][index]);
      assert.equal(new Set(q.choices.map((c) => c.text)).size, 3);
      assert.ok(q.choices.some((c) => c.id === q.correctChoiceId));
      for (const c of q.choices)
        assert.equal(scoreChoiceQuestion(c.id, q.correctChoiceId, 2).correct, c.id === q.correctChoiceId);
      return;
    }
    assert.ok(q.steps.length >= 3 && q.steps.length <= 5);
    assert.deepEqual(
      q.steps.map((s) => Number(s.spec.expected)),
      expected[index - 3],
    );
    const submitted = Object.fromEntries(q.steps.map((s) => [s.id, s.spec.expected]));
    assert.equal(Object.keys(submitted).length, q.steps.length);
    const result = scoreCalculationQuestion(submitted, q.steps);
    assert.ok(result.correct);
    assert.equal(result.earned, result.max);
    assert.equal(scoreCalculationQuestion({}, q.steps).earned, 0);
    assert.ok(q.steps.some((s) => s.carryForwardCheck));
    for (const [i, s] of q.steps.entries()) {
      for (const dep of s.dependsOn ?? []) assert.ok(q.steps.slice(0, i).some((prev) => prev.id === dep));
    }
  }),
);

test("分解法で最初の誤答と後続の計算への影響を区別する", () => {
  const q = bank[3];
  assert.ok(q.kind === "calc");
  const result = scoreCalculationQuestion({ cash: "17000", credit: "55000", daily: "25000" }, q.steps);
  assert.equal(result.firstWrongStepId, "cash");
  assert.deepEqual(
    result.fields.map((f) => f.reason),
    ["amount", "carry-forward", "carry-forward"],
  );
});

test("v4で3級の読了・正解・要復習とステップ別採点の記録を復元できる", () => {
  const state = createInitialState();
  state.completedLessons = lessons.map((l) => l.id);
  state.completed = [bank[0].id];
  state.review = [bank[3].id];
  state.attempts = [
    { questionId: bank[0].id, correct: true, earned: 2, max: 2, reason: "correct", at: 1 },
    {
      questionId: bank[3].id,
      correct: false,
      earned: 2,
      max: 6,
      reason: "amount",
      firstWrongStepId: "cash",
      at: 2,
    },
  ];
  const restored = parseSavedState(serializeSavedState(state), {
    validQuestionIds: new Set(bank.map((q) => q.id)),
    validLessonIds: new Set(lessons.map((l) => l.id)),
  });
  assert.deepEqual(restored, state);
});
