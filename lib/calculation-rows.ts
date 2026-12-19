import type { CalculationStep } from "./scoring-calculation.ts";

// 各式を正答と誤答の引継ぎ判定の両方に使う。依存先は同じ設問内の先行欄のみ。
export type Row =
  | [id: string, label: string, formula: string, value: number]
  | [
      id: string,
      label: string,
      formula: string,
      dependencies: string[],
      compute: (...values: bigint[]) => bigint | null,
    ];

export function exactQuotient(amount: bigint, divisor: bigint) {
  return divisor !== 0n && amount % divisor === 0n ? amount / divisor : null;
}

export function calculationSteps(id: string, rows: Row[]) {
  const expected: Record<string, bigint> = {};
  return rows.map((row) => {
    const [key, label, formula, source] = row;
    const dependsOn = typeof source === "number" ? [] : source;
    const evaluate = (values: Readonly<Record<string, bigint>>) =>
      row.length === 4 ? BigInt(row[3]) : row[4](...dependsOn.map((dep) => values[dep]));
    const value = evaluate(expected);
    if (value === null) throw new Error(id + " " + key + " に円未満の端数があります");
    expected[key] = value;
    return {
      id: key,
      label,
      formula,
      points: 2,
      spec: { expected: String(expected[key]), unit: "円", scale: 0, sign: value < 0n ? "signed" : "none" },
      dependsOn,
      carryForwardCheck: row.length === 5 ? (previous, actual) => evaluate(previous) === actual : undefined,
    } satisfies CalculationStep & { formula: string };
  });
}
