import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTheoryAnswer,
  scoreChoiceQuestion,
  scoreClozeQuestion,
  scoreTrueFalseQuestion,
} from "../../lib/scoring-theory.ts";
import type { ClozeBlankSpec } from "../../lib/scoring-theory.ts";
import { scoreCalculationQuestion } from "../../lib/scoring-calculation.ts";
import type { CalculationStep } from "../../lib/scoring-calculation.ts";

test("scoreChoiceQuestion scores exact match and reports wrong-choice or unanswered", () => {
  const ok = scoreChoiceQuestion("b", "b", 3);
  assert.equal(ok.correct, true);
  assert.equal(ok.earned, 3);
  assert.equal(ok.max, 3);
  assert.equal(ok.fields.length, 1);
  assert.equal(ok.fields[0].correct, true);
  assert.equal(ok.fields[0].earned, 3);
  assert.equal(ok.fields[0].max, 3);

  const wrong = scoreChoiceQuestion("a", "b", 3);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.earned, 0);
  assert.equal(wrong.max, 3);
  assert.equal(wrong.fields[0].correct, false);
  assert.equal(wrong.fields[0].reason, "wrong-choice");

  for (const missing of [null, undefined]) {
    const result = scoreChoiceQuestion(missing, "b", 3);
    assert.equal(result.correct, false);
    assert.equal(result.earned, 0);
    assert.equal(result.max, 3);
    assert.equal(result.fields[0].reason, "unanswered");
  }
});

test("scoreTrueFalseQuestion scores boolean match and includes correction feedback on mismatch", () => {
  const okTrue = scoreTrueFalseQuestion(true, true, 2);
  assert.equal(okTrue.correct, true);
  assert.equal(okTrue.earned, 2);
  assert.equal(okTrue.max, 2);

  const okFalse = scoreTrueFalseQuestion(false, false, 2);
  assert.equal(okFalse.correct, true);
  assert.equal(okFalse.earned, 2);

  const correction = "減価償却費は費用であり、資産ではない。";
  const wrong = scoreTrueFalseQuestion(true, false, 2, correction);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.earned, 0);
  assert.equal(wrong.max, 2);
  assert.equal(wrong.fields[0].reason, "wrong-boolean");
  assert.ok(
    wrong.fields.some((field) => typeof field.feedback === "string" && field.feedback.includes(correction)),
    "mismatch must carry the correction as feedback",
  );

  // 正解時は誤り訂正のフィードバックを付けない
  const okWithCorrection = scoreTrueFalseQuestion(false, false, 2, correction);
  assert.equal(okWithCorrection.correct, true);
  assert.ok(okWithCorrection.fields.every((field) => !field.feedback?.includes(correction)));

  for (const missing of [null, undefined]) {
    const result = scoreTrueFalseQuestion(missing, true, 2, correction);
    assert.equal(result.correct, false);
    assert.equal(result.earned, 0);
    assert.equal(result.fields[0].reason, "unanswered");
  }
});

test("scoreClozeQuestion normalizes NFKC/spaces and awards per-blank points", () => {
  assert.equal(normalizeTheoryAnswer("ＡＢＣ"), "ABC");
  assert.equal(normalizeTheoryAnswer("  借方  "), normalizeTheoryAnswer("借方"));
  assert.equal(normalizeTheoryAnswer("ｶﾌﾞｼｷ"), normalizeTheoryAnswer("カブシキ"));

  const blanks: ClozeBlankSpec[] = [
    { id: "b1", accepted: ["借方", "かりかた"], points: 2 },
    { id: "b2", accepted: ["ABC"], points: 3 },
  ];

  const all = scoreClozeQuestion({ b1: " 借方 ", b2: "ＡＢＣ" }, blanks);
  assert.equal(all.correct, true);
  assert.equal(all.earned, 5);
  assert.equal(all.max, 5);
  assert.equal(all.fields.length, 2);
  assert.deepEqual(
    all.fields.map((field) => field.id),
    ["b1", "b2"],
  );
  assert.ok(all.fields.every((field) => field.correct));

  // 別解の受理
  const alt = scoreClozeQuestion({ b1: "かりかた", b2: "ABC" }, blanks);
  assert.equal(alt.correct, true);
  assert.equal(alt.earned, 5);

  // 部分点
  const partial = scoreClozeQuestion({ b1: "借方", b2: "XYZ" }, blanks);
  assert.equal(partial.correct, false);
  assert.equal(partial.earned, 2);
  assert.equal(partial.max, 5);
  const b1 = partial.fields.find((field) => field.id === "b1");
  const b2 = partial.fields.find((field) => field.id === "b2");
  assert.ok(b1 && b2);
  assert.equal(b1.correct, true);
  assert.equal(b1.earned, 2);
  assert.equal(b1.max, 2);
  assert.equal(b2.correct, false);
  assert.equal(b2.earned, 0);
  assert.equal(b2.max, 3);
  assert.equal(b2.reason, "wrong-term");

  // 未回答の空欄
  const missing = scoreClozeQuestion({ b1: "借方" }, blanks);
  assert.equal(missing.earned, 2);
  assert.equal(missing.fields.find((field) => field.id === "b2")?.reason, "unanswered");

  const none = scoreClozeQuestion({}, blanks);
  assert.equal(none.correct, false);
  assert.equal(none.earned, 0);
  assert.equal(none.max, 5);
});

const stepsIndependent: CalculationStep[] = [
  {
    id: "s1",
    label: "材料費",
    points: 2,
    spec: { expected: "1000", unit: "円", scale: 0, sign: "none" },
  },
  {
    id: "s2",
    label: "労務費",
    points: 3,
    spec: { expected: "2000", unit: "円", scale: 0, sign: "none" },
  },
];

test("scoreCalculationQuestion scores each step independently and records firstWrongStepId", () => {
  const all = scoreCalculationQuestion({ s1: "1,000", s2: { value: "2000" } }, stepsIndependent);
  assert.equal(all.correct, true);
  assert.equal(all.earned, 5);
  assert.equal(all.max, 5);
  assert.equal(all.firstWrongStepId, null);
  assert.equal(all.fields.length, 2);
  assert.deepEqual(
    all.fields.map((field) => field.id),
    ["s1", "s2"],
  );

  // 前段が誤りでも後段が正しければ加点（連動加点なし）
  const firstWrong = scoreCalculationQuestion({ s1: "900", s2: "2000" }, stepsIndependent);
  assert.equal(firstWrong.correct, false);
  assert.equal(firstWrong.earned, 3);
  assert.equal(firstWrong.max, 5);
  assert.equal(firstWrong.firstWrongStepId, "s1");
  assert.equal(firstWrong.fields.find((field) => field.id === "s1")?.correct, false);
  assert.equal(firstWrong.fields.find((field) => field.id === "s1")?.earned, 0);
  assert.equal(firstWrong.fields.find((field) => field.id === "s2")?.correct, true);
  assert.equal(firstWrong.fields.find((field) => field.id === "s2")?.earned, 3);

  // 後段のみ誤り
  const secondWrong = scoreCalculationQuestion({ s1: "1000", s2: "1" }, stepsIndependent);
  assert.equal(secondWrong.earned, 2);
  assert.equal(secondWrong.firstWrongStepId, "s2");

  // 未回答
  const blank = scoreCalculationQuestion({}, stepsIndependent);
  assert.equal(blank.correct, false);
  assert.equal(blank.earned, 0);
  assert.equal(blank.firstWrongStepId, "s1");
  assert.equal(blank.fields.find((field) => field.id === "s1")?.reason, "unanswered");
});

test("scoreCalculationQuestion diagnoses carry-forward without awarding points when prior step is wrong", () => {
  const steps: CalculationStep[] = [
    {
      id: "s1",
      label: "第1段",
      points: 2,
      spec: { expected: "1000", unit: "円", scale: 0, sign: "none" },
    },
    {
      id: "s2",
      label: "第2段（第1段の2倍）",
      points: 3,
      spec: { expected: "2000", unit: "円", scale: 0, sign: "none" },
      dependsOn: ["s1"],
      carryForwardCheck: (prev, actual) => prev.s1 !== undefined && actual === prev.s1 * 2n,
    },
  ];

  // s1 を 900 と誤答し、それを使って s2 = 1800 と計算（繰越誤り）
  const carried = scoreCalculationQuestion({ s1: "900", s2: "1800" }, steps);
  assert.equal(carried.correct, false);
  assert.equal(carried.earned, 0);
  assert.equal(carried.max, 5);
  assert.equal(carried.firstWrongStepId, "s1");
  const s2 = carried.fields.find((field) => field.id === "s2");
  assert.ok(s2);
  assert.equal(s2.correct, false);
  assert.equal(s2.earned, 0);
  assert.equal(s2.reason, "carry-forward");

  // 繰越パターンに一致しない誤答は carry-forward にしない
  const unrelated = scoreCalculationQuestion({ s1: "900", s2: "1234" }, steps);
  assert.equal(unrelated.earned, 0);
  const s2Unrelated = unrelated.fields.find((field) => field.id === "s2");
  assert.ok(s2Unrelated);
  assert.notEqual(s2Unrelated.reason, "carry-forward");
  assert.equal(s2Unrelated.earned, 0);

  // 前段が正しいなら carry-forward は診断しない
  const prevOk = scoreCalculationQuestion({ s1: "1000", s2: "1234" }, steps);
  assert.equal(prevOk.earned, 2);
  assert.notEqual(prevOk.fields.find((field) => field.id === "s2")?.reason, "carry-forward");

  // 両方正解なら満点
  const perfect = scoreCalculationQuestion({ s1: "1000", s2: "2000" }, steps);
  assert.equal(perfect.correct, true);
  assert.equal(perfect.earned, 5);
  assert.equal(perfect.firstWrongStepId, null);
});

test("scoreCalculationQuestion guards carryForwardCheck when the dependency is unanswered or invalid", () => {
  // 依存先 a が未回答/不正値のとき prev.a は未定義。非ガードの carryForwardCheck は
  // prev.a * 2n で TypeError になり得るため、例外を投げず carry-forward にもならないこと。
  const steps: CalculationStep[] = [
    {
      id: "a",
      label: "第1段",
      points: 2,
      spec: { expected: "1000", unit: "円", scale: 0, sign: "none" },
    },
    {
      id: "b",
      label: "第2段（第1段の2倍）",
      points: 3,
      spec: { expected: "2000", unit: "円", scale: 0, sign: "none" },
      dependsOn: ["a"],
      carryForwardCheck: (prev, actual) => actual === (prev.a as bigint) * 2n,
    },
  ];

  const cases: Array<{ label: string; answers: Record<string, string>; aReason: string }> = [
    { label: "a が未回答 (空文字)", answers: { a: "", b: "999" }, aReason: "unanswered" },
    { label: "a が不正値 (abc)", answers: { a: "abc", b: "999" }, aReason: "" },
  ];

  for (const { label, answers, aReason } of cases) {
    let result: ReturnType<typeof scoreCalculationQuestion> | undefined;
    assert.doesNotThrow(() => {
      result = scoreCalculationQuestion(answers, steps);
    }, `${label}: carryForwardCheck must not throw TypeError`);
    assert.ok(result, `${label}: result must be returned`);

    assert.equal(result.correct, false, label);
    assert.equal(result.earned, 0, label);
    assert.equal(result.max, 5, label);
    assert.equal(result.firstWrongStepId, "a", label);

    const fieldA = result.fields.find((field) => field.id === "a");
    assert.ok(fieldA, `${label}: field a`);
    assert.equal(fieldA.correct, false, label);
    assert.equal(fieldA.earned, 0, label);
    if (aReason) {
      assert.equal(fieldA.reason, aReason, label);
    }

    // b は carry-forward ではなく、通常の誤答（金額誤り等）として扱う
    const fieldB = result.fields.find((field) => field.id === "b");
    assert.ok(fieldB, `${label}: field b`);
    assert.equal(fieldB.correct, false, label);
    assert.equal(fieldB.earned, 0, label);
    assert.notEqual(fieldB.reason, "carry-forward", `${label}: must not be diagnosed as carry-forward`);
  }
});
