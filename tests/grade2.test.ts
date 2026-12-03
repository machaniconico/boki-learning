import assert from "node:assert/strict";
import test from "node:test";
import { questions as grade3Questions } from "../lib/questions.ts";
import {
  GRADE2_ALL_ACCOUNTS,
  GRADE2_CATEGORIES,
  grade2Questions,
  grade2QuestionsByCategory,
  getGrade2Question,
  grade2CategoryAccuracy,
} from "../lib/questions-grade2.ts";
import { GRADE2_LESSONS } from "../lib/lessons-grade2.ts";
import {
  GRADE2_MOCK_EXAM,
  normalizeNumericAnswer,
  scoreGrade2MockExam,
  type Grade2ExamAnswers,
} from "../lib/mock-grade2.ts";
import { normalizeAmount, scoreJournalEntry } from "../lib/scoring.ts";

const g2AccountSet = new Set(GRADE2_ALL_ACCOUNTS);

test("grade 2 bank covers commercial and industrial categories with >= 40 questions", () => {
  assert.ok(grade2Questions.length >= 40, `expected >= 40 questions, got ${grade2Questions.length}`);
  const commercialCount = grade2Questions.filter((q) => q.subject === "commercial").length;
  const industrialCount = grade2Questions.filter((q) => q.subject === "industrial").length;
  assert.ok(commercialCount >= 20, `expected >= 20 commercial questions, got ${commercialCount}`);
  assert.ok(industrialCount >= 15, `expected >= 15 industrial questions, got ${industrialCount}`);
});

test("grade 2 question ids are unique and do not collide with grade 3 ids", () => {
  const g3Ids = new Set(grade3Questions.map((q) => q.id));
  const g2Ids = grade2Questions.map((q) => q.id);
  assert.equal(new Set(g2Ids).size, g2Ids.length, "duplicate grade 2 question id");
  for (const id of g2Ids) {
    assert.ok(!g3Ids.has(id), `grade 2 id ${id} collides with grade 3`);
  }
});

test("every grade 2 question balances (debit total === credit total)", () => {
  for (const q of grade2Questions) {
    let debit = 0n;
    let credit = 0n;
    for (const line of q.expected) {
      const normalized = normalizeAmount(line.amount);
      assert.notEqual(normalized, null, `${q.id}: invalid amount ${line.amount}`);
      const val = BigInt(normalized!);
      if (line.side === "debit") debit += val;
      else credit += val;
    }
    assert.equal(debit, credit, `${q.id}: debit ${debit} !== credit ${credit}`);
  }
});

test("every grade 2 expected account exists in GRADE2_ALL_ACCOUNTS without duplicates", () => {
  assert.equal(
    new Set(GRADE2_ALL_ACCOUNTS).size,
    GRADE2_ALL_ACCOUNTS.length,
    "duplicate account in GRADE2_ALL_ACCOUNTS",
  );
  for (const q of grade2Questions) {
    for (const line of q.expected) {
      assert.ok(
        g2AccountSet.has(line.account),
        `${q.id}: account "${line.account}" missing from GRADE2_ALL_ACCOUNTS`,
      );
    }
  }
});

test("every grade 2 question self-scores as correct and maps to a valid category", () => {
  const categoryKeys = new Set(GRADE2_CATEGORIES.map((c) => c.key));
  for (const q of grade2Questions) {
    assert.ok(categoryKeys.has(q.category), `${q.id}: unknown category ${q.category}`);
    const result = scoreJournalEntry(q.expected, q.expected);
    assert.deepEqual(result, { correct: true, reason: "correct" }, `${q.id}: self-score failed`);
  }
  for (const category of GRADE2_CATEGORIES) {
    assert.ok(
      grade2QuestionsByCategory(category.key).length >= 2,
      `category ${category.key} needs >= 2 questions`,
    );
  }
});

test("grade 2 textbook has 10 commercial and 7 industrial lessons with valid mini quizzes", () => {
  const commercial = GRADE2_LESSONS.filter((l) => l.subject === "commercial");
  const industrial = GRADE2_LESSONS.filter((l) => l.subject === "industrial");
  assert.equal(commercial.length, 10);
  assert.equal(industrial.length, 7);
  for (const lesson of GRADE2_LESSONS) {
    assert.ok(
      lesson.miniQuiz.answerIndex >= 0 &&
        lesson.miniQuiz.answerIndex < lesson.miniQuiz.choices.length,
      `${lesson.id}: invalid miniQuiz answerIndex`,
    );
  }
});

test("grade 2 mock exam totals 100 points and enforces 70-point passing line", () => {
  // Blank answers => 0 / 100, failed
  const emptyResult = scoreGrade2MockExam(GRADE2_MOCK_EXAM, {
    journals: {},
    numerics: {},
  });
  assert.equal(emptyResult.totalMax, 100);
  assert.equal(emptyResult.totalEarned, 0);
  assert.equal(emptyResult.passed, false);

  // Perfect answers (including full-width / comma formatting) => 100 / 100, passed
  const perfect: Grade2ExamAnswers = { journals: {}, numerics: {} };
  for (const id of [
    ...GRADE2_MOCK_EXAM.section1JournalIds,
    ...GRADE2_MOCK_EXAM.section4JournalIds,
  ]) {
    const q = getGrade2Question(id);
    assert.ok(q, `mock exam references missing question ${id}`);
    perfect.journals[id] = q.expected;
  }
  const allNumericItems = [
    ...GRADE2_MOCK_EXAM.section2Items,
    ...GRADE2_MOCK_EXAM.section3Items,
    ...GRADE2_MOCK_EXAM.section4CalcItems,
    ...GRADE2_MOCK_EXAM.section5Items,
  ];
  for (const item of allNumericItems) {
    perfect.numerics[item.id] = `¥${item.expectedNumber.toLocaleString("ja-JP")}円`;
  }

  const perfectResult = scoreGrade2MockExam(GRADE2_MOCK_EXAM, perfect);
  assert.equal(perfectResult.totalEarned, 100);
  assert.equal(perfectResult.passed, true);
  assert.equal(perfectResult.sections.length, 5);
});

test("normalizeNumericAnswer handles full-width digits, commas, yen marks, and invalid input", () => {
  assert.equal(normalizeNumericAnswer("１,２３４,５６０円"), 1234560);
  assert.equal(normalizeNumericAnswer(" ¥80,000 "), 80000);
  assert.equal(normalizeNumericAnswer(""), null);
  assert.equal(normalizeNumericAnswer("abc"), null);
});

test("grade2CategoryAccuracy aggregates attempts cleanly", () => {
  const rows = grade2CategoryAccuracy([
    { questionId: "g2-q01", correct: true, at: 1000 },
    { questionId: "g2-q02", correct: false, at: 2000 },
    { questionId: "q1", correct: true, at: 3000 }, // grade 3 ignored
  ]);
  const merch = rows.find((r) => r.category === "g2-merchandise");
  assert.equal(merch?.total, 2);
  assert.equal(merch?.correct, 1);
  assert.equal(merch?.accuracy, 0.5);
});
