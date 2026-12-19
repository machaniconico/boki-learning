import test from "node:test";
import assert from "node:assert/strict";
import {
  divideWithRounding,
  normalizeNumericAnswer,
  parseScaledInteger,
  scoreNumeric,
} from "../../lib/numeric.ts";
import type { NumericSpec } from "../../lib/numeric.ts";
import { normalizeNumericAnswer as normalizeFromMock } from "../../lib/mock-grade2.ts";

const yenSpec: NumericSpec = { expected: "12300", unit: "円", scale: 0, sign: "none" };

test("scoreNumeric accepts full-width digits, commas, yen marks and unit suffixes", () => {
  const inputs = ["12300", "１２３００", "１２，３００", "12,300", "12,300円", "12,300 円", " 12 300 ", "１２，３００円"];
  for (const raw of inputs) {
    const result = scoreNumeric(raw, yenSpec);
    assert.equal(result.correct, true, `should accept: ${JSON.stringify(raw)}`);
    assert.equal(result.reason, "correct");
    assert.equal(result.parsedScaled, 12300n);
  }

  const thousand: NumericSpec = { expected: "500", unit: "千円", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("500千円", thousand).correct, true);
  assert.equal(scoreNumeric("500", thousand).correct, true);

  const percent: NumericSpec = { expected: "25", unit: "%", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("25%", percent).correct, true);
  assert.equal(scoreNumeric("２５％", percent).correct, true);

  const count: NumericSpec = { expected: "8", unit: "個", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("8個", count).correct, true);

  const hours: NumericSpec = { expected: "8", unit: "時間", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("8時間", hours).correct, true);

  const years: NumericSpec = { expected: "5", unit: "年", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("5年", years).correct, true);

  const wrong = scoreNumeric("12,301円", yenSpec);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.reason, "amount");
  assert.equal(wrong.parsedScaled, 12301n);
});

test("scoreNumeric treats △, ▲ and leading minus as negative only when sign allows it", () => {
  const signed: NumericSpec = { expected: "-450", unit: "円", scale: 0, sign: "signed" };
  for (const raw of ["△450", "▲450", "-450", "△450円", "▲４５０"]) {
    const result = scoreNumeric(raw, signed);
    assert.equal(result.correct, true, `should accept: ${JSON.stringify(raw)}`);
    assert.equal(result.parsedScaled, -450n);
  }

  // 符号が違う（正の値で回答）
  const positive = scoreNumeric("450", signed);
  assert.equal(positive.correct, false);
  assert.equal(positive.reason, "sign");

  // expected が正で、負として回答
  const signedPositive: NumericSpec = { expected: "450", unit: "円", scale: 0, sign: "signed" };
  assert.equal(scoreNumeric("450", signedPositive).correct, true);
  const negativeAnswer = scoreNumeric("△450", signedPositive);
  assert.equal(negativeAnswer.correct, false);
  assert.equal(negativeAnswer.reason, "sign");

  // sign: "none" では負号を許さない
  const none: NumericSpec = { expected: "450", unit: "円", scale: 0, sign: "none" };
  for (const raw of ["△450", "▲450", "-450"]) {
    assert.equal(scoreNumeric(raw, none).correct, false, `sign none must reject: ${JSON.stringify(raw)}`);
  }

  // parseScaledInteger は負号記号を負数として読む
  assert.equal(parseScaledInteger("△450", 0), -450n);
  assert.equal(parseScaledInteger("▲450", 0), -450n);
  assert.equal(parseScaledInteger("-450", 0), -450n);
});

test("scoreNumeric compares decimals as scaled integers without floating point drift", () => {
  assert.equal(parseScaledInteger("12.5", 1), 125n);
  assert.equal(parseScaledInteger("12", 1), 120n);
  assert.equal(parseScaledInteger("12", 2), 1200n);
  assert.equal(parseScaledInteger("12.34", 2), 1234n);
  assert.equal(parseScaledInteger("0.3", 1), 3n);
  assert.equal(parseScaledInteger("0.07", 2), 7n);
  assert.equal(parseScaledInteger("-0.05", 2), -5n);
  assert.equal(parseScaledInteger("１２．５", 1), 125n);
  assert.equal(parseScaledInteger("1,234.56", 2), 123456n);

  const pct: NumericSpec = { expected: "12.5", unit: "%", scale: 1, sign: "none" };
  const ok = scoreNumeric("12.5%", pct);
  assert.equal(ok.correct, true);
  assert.equal(ok.parsedScaled, 125n);
  assert.equal(scoreNumeric("12.4", pct).correct, false);
  assert.equal(scoreNumeric("12.6", pct).correct, false);

  // 0.1 + 0.2 のような浮動小数の誤差に依存しない
  const third: NumericSpec = { expected: "0.3", unit: "%", scale: 1, sign: "none" };
  assert.equal(scoreNumeric("0.3", third).correct, true);
  assert.equal(scoreNumeric("0.30000000000000004", third).correct, false);

  // scale 2 で expected が少ない桁数でも厳密比較
  const two: NumericSpec = { expected: "12.5", unit: "%", scale: 2, sign: "none" };
  assert.equal(scoreNumeric("12.50", two).correct, true);
  assert.equal(scoreNumeric("12.5", two).parsedScaled, 1250n);
  assert.equal(scoreNumeric("12.51", two).correct, false);
});

test("scoreNumeric rejects extra decimal places, empty and non-numeric input", () => {
  // 桁超過
  assert.equal(parseScaledInteger("12.345", 2), null);
  assert.equal(parseScaledInteger("12.5", 0), null);
  assert.equal(parseScaledInteger("12.55", 1), null);
  const pct: NumericSpec = { expected: "12.5", unit: "%", scale: 1, sign: "none" };
  const extra = scoreNumeric("12.55", pct);
  assert.equal(extra.correct, false);
  assert.equal(extra.reason, "invalid-number");
  assert.equal(extra.parsedScaled, null);

  // 空文字・非数値
  assert.equal(parseScaledInteger("", 0), null);
  assert.equal(parseScaledInteger("abc", 0), null);
  assert.equal(parseScaledInteger("1.2.3", 1), null);
  assert.equal(parseScaledInteger("12a", 0), null);

  const empty = scoreNumeric("", yenSpec);
  assert.equal(empty.correct, false);
  assert.equal(empty.reason, "unanswered");
  assert.equal(empty.parsedScaled, null);

  const text = scoreNumeric("abc", yenSpec);
  assert.equal(text.correct, false);
  assert.equal(text.reason, "invalid-number");
  assert.equal(text.parsedScaled, null);

  const decimalOnInteger = scoreNumeric("12300.5", yenSpec);
  assert.equal(decimalOnInteger.correct, false);
  assert.equal(decimalOnInteger.parsedScaled, null);
});

test("scoreNumeric honors tolerance inclusively and defaults to exact match", () => {
  const tolerant: NumericSpec = { expected: "1000", unit: "円", scale: 0, sign: "none", tolerance: 5 };
  assert.equal(scoreNumeric("1000", tolerant).correct, true);
  assert.equal(scoreNumeric("1005", tolerant).correct, true);
  assert.equal(scoreNumeric("995", tolerant).correct, true);
  const over = scoreNumeric("1006", tolerant);
  assert.equal(over.correct, false);
  assert.equal(over.reason, "amount");
  assert.equal(scoreNumeric("994", tolerant).correct, false);

  // 既定は完全一致
  const exact: NumericSpec = { expected: "1000", unit: "円", scale: 0, sign: "none" };
  assert.equal(scoreNumeric("1000", exact).correct, true);
  assert.equal(scoreNumeric("1001", exact).correct, false);
  assert.equal(scoreNumeric("999", exact).correct, false);

  const zeroTol: NumericSpec = { expected: "1000", unit: "円", scale: 0, sign: "none", tolerance: 0 };
  assert.equal(scoreNumeric("1001", zeroTol).correct, false);

  // 許容誤差はスケール済み整数単位
  const scaled: NumericSpec = { expected: "12.5", unit: "%", scale: 1, sign: "none", tolerance: 1 };
  assert.equal(scoreNumeric("12.6", scaled).correct, true);
  assert.equal(scoreNumeric("12.4", scaled).correct, true);
  assert.equal(scoreNumeric("12.7", scaled).correct, false);
  assert.equal(scoreNumeric("12.3", scaled).correct, false);
});

test("scoreNumeric requires both magnitude and favorable/unfavorable for fu answers", () => {
  const fu: NumericSpec = {
    expected: "300",
    unit: "円",
    scale: 0,
    sign: "fu",
    expectedDirection: "favorable",
  };
  const good = scoreNumeric("300", fu, "favorable");
  assert.equal(good.correct, true);
  assert.equal(good.reason, "correct");
  assert.equal(good.parsedScaled, 300n);

  // 金額は正しいが方向が逆
  const wrongDirection = scoreNumeric("300", fu, "unfavorable");
  assert.equal(wrongDirection.correct, false);
  assert.equal(wrongDirection.reason, "sign");

  // 方向が未選択
  assert.equal(scoreNumeric("300", fu, null).correct, false);
  assert.equal(scoreNumeric("300", fu).correct, false);
  assert.equal(scoreNumeric("300", fu, undefined).correct, false);

  // 方向は正しいが金額が違う
  const wrongAmount = scoreNumeric("299", fu, "favorable");
  assert.equal(wrongAmount.correct, false);
  assert.equal(wrongAmount.reason, "amount");

  // 両方違う
  assert.equal(scoreNumeric("299", fu, "unfavorable").correct, false);

  // 不利差異が期待値のとき
  const unfav: NumericSpec = { ...fu, expectedDirection: "unfavorable" };
  assert.equal(scoreNumeric("300", unfav, "unfavorable").correct, true);
  assert.equal(scoreNumeric("300", unfav, "favorable").correct, false);
});

test("divideWithRounding handles floor, ceil, half-up and throws RangeError on zero divisor", () => {
  assert.equal(divideWithRounding(7n, 2n, "floor"), 3n);
  assert.equal(divideWithRounding(7n, 2n, "ceil"), 4n);
  assert.equal(divideWithRounding(7n, 2n, "half-up"), 4n);

  assert.equal(divideWithRounding(5n, 2n, "half-up"), 3n);
  assert.equal(divideWithRounding(4n, 3n, "half-up"), 1n);
  assert.equal(divideWithRounding(5n, 3n, "half-up"), 2n);
  assert.equal(divideWithRounding(1n, 3n, "half-up"), 0n);
  assert.equal(divideWithRounding(1n, 3n, "floor"), 0n);
  assert.equal(divideWithRounding(1n, 3n, "ceil"), 1n);

  // 割り切れる場合はどのモードでも同じ
  for (const mode of ["floor", "ceil", "half-up"] as const) {
    assert.equal(divideWithRounding(6n, 3n, mode), 2n);
    assert.equal(divideWithRounding(0n, 5n, mode), 0n);
  }

  // 負の被除数の floor / ceil は数学的な床・天井
  assert.equal(divideWithRounding(-7n, 2n, "floor"), -4n);
  assert.equal(divideWithRounding(-7n, 2n, "ceil"), -3n);

  // 大きな値でも BigInt のまま正確
  assert.equal(divideWithRounding(10n ** 30n + 1n, 10n ** 15n, "floor"), 10n ** 15n);
  assert.equal(divideWithRounding(10n ** 30n + 1n, 10n ** 15n, "ceil"), 10n ** 15n + 1n);

  for (const mode of ["floor", "ceil", "half-up"] as const) {
    assert.throws(() => divideWithRounding(1n, 0n, mode), RangeError);
  }
});

test("normalizeNumericAnswer keeps grade 2 integer behavior and is re-exported from mock-grade2", () => {
  assert.equal(normalizeNumericAnswer("12300"), 12300);
  assert.equal(normalizeNumericAnswer("12,300"), 12300);
  assert.equal(normalizeNumericAnswer("１２，３００"), 12300);
  assert.equal(normalizeNumericAnswer("12,300円"), 12300);
  assert.equal(normalizeNumericAnswer("0"), 0);

  // 不正入力は null
  assert.equal(normalizeNumericAnswer(""), null);
  assert.equal(normalizeNumericAnswer("abc"), null);
  assert.equal(normalizeNumericAnswer("12.5"), null);

  // 戻り値は number
  assert.equal(typeof normalizeNumericAnswer("100"), "number");

  // mock-grade2 から同一関数が再exportされている
  assert.equal(normalizeFromMock, normalizeNumericAnswer);
  assert.equal(normalizeFromMock("１，０００円"), 1000);
});
