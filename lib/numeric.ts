export type RoundingMode = "floor" | "ceil" | "half-up";
export type NumericSignMode = "none" | "signed" | "fu";
export type FavorableUnfavorable = "favorable" | "unfavorable";

export type NumericSpec = {
  /** 正規化済み十進文字列または数値（例: "12300", "-450", "12.5"） */
  expected: string;
  unit: "円" | "千円" | "%" | "個" | "時間" | "年";
  scale: 0 | 1 | 2;
  /** 許容誤差（スケール済み整数単位、既定 0） */
  tolerance?: number;
  sign: NumericSignMode;
  /** sign === "fu" のときに必須 */
  expectedDirection?: FavorableUnfavorable;
};

export type NumericScoreResult = {
  correct: boolean;
  reason: "correct" | "unanswered" | "invalid-number" | "sign" | "amount";
  parsedScaled: bigint | null;
};

export function normalizeNumericAnswer(raw: string): number | null {
  const cleaned = raw
    .normalize("NFKC")
    .replace(/[\s　,，￥¥円個]/g, "")
    .trim();
  if (!/^-?\d+$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseDecimal(raw: string, scale: NumericSpec["scale"], unit?: NumericSpec["unit"]) {
  const cleaned = raw.normalize("NFKC").replace(/[\s,¥]/g, "");
  const match = /^([△▲-]?)(\d+)(?:\.(\d+))?(千円|円|%|個|時間|年)?$/.exec(cleaned);
  if (!match) return null;
  const [, sign, whole, fraction = "", suffix] = match;
  if (fraction.length > scale || (suffix && unit && suffix !== unit)) return null;
  const magnitude = BigInt(whole + fraction.padEnd(scale, "0"));
  return { scaled: sign ? -magnitude : magnitude, negative: Boolean(sign) };
}

export function parseScaledInteger(raw: string, scale: NumericSpec["scale"]): bigint | null {
  return parseDecimal(raw, scale)?.scaled ?? null;
}

function abs(value: bigint) {
  return value < 0n ? -value : value;
}

export function divideWithRounding(numerator: bigint, denominator: bigint, mode: RoundingMode): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder === 0n) return quotient;
  const negative = (numerator < 0n) !== (denominator < 0n);
  if (mode === "floor") return negative ? quotient - 1n : quotient;
  if (mode === "ceil") return negative ? quotient : quotient + 1n;
  return abs(remainder) * 2n < abs(denominator) ? quotient : quotient + (negative ? -1n : 1n);
}

export function scoreNumeric(
  raw: string,
  spec: NumericSpec,
  direction?: FavorableUnfavorable | null,
): NumericScoreResult {
  const parsed = parseDecimal(raw, spec.scale, spec.unit);
  const expected = parseScaledInteger(spec.expected, spec.scale);
  if (!parsed || expected === null) {
    return { correct: false, reason: raw.trim() ? "invalid-number" : "unanswered", parsedScaled: null };
  }
  const parsedScaled = parsed.scaled;
  if (
    (spec.sign !== "signed" && parsed.negative) ||
    (parsedScaled < 0n) !== (expected < 0n) ||
    (spec.sign === "fu" && (!direction || direction !== spec.expectedDirection))
  ) {
    return { correct: false, reason: "sign", parsedScaled };
  }
  const correct = abs(parsedScaled - expected) <= BigInt(spec.tolerance ?? 0);
  return { correct, reason: correct ? "correct" : "amount", parsedScaled };
}
