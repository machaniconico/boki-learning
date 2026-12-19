import { scoreField, summarizeFields } from "./scoring.ts";
import { scoreNumeric } from "./numeric.ts";
import type { LearningScore } from "./learning-types.ts";
import type { FavorableUnfavorable, NumericSpec } from "./numeric.ts";

export type CalculationStep = {
  id: string;
  label: string;
  points: number;
  spec: NumericSpec;
  dependsOn?: string[];
  /** 前段ステップの誤答値から計算した場合に carry-forward を診断するための任意コールバック */
  carryForwardCheck?: (prevParsed: Readonly<Record<string, bigint>>, actualScaled: bigint) => boolean;
};

export type CalculationSubmission = {
  value: string;
  direction?: FavorableUnfavorable | null;
};

export type CalculationScoreResult = LearningScore & {
  firstWrongStepId: string | null;
};

export function scoreCalculationQuestion(
  submitted: Readonly<Record<string, CalculationSubmission | string>>,
  steps: readonly CalculationStep[],
): CalculationScoreResult {
  const previous: Record<string, bigint> = Object.create(null);
  const wrong = new Set<string>();
  const fields = steps.map(({ id, spec, points, dependsOn, carryForwardCheck }) => {
    const input = submitted[id] ?? "";
    const answer = typeof input === "string" ? { value: input } : input;
    const result = scoreNumeric(answer.value, spec, answer.direction);
    const carried = !result.correct && result.parsedScaled !== null &&
      dependsOn?.some((key) => wrong.has(key)) &&
      dependsOn.every((dep) => dep in previous) &&
      carryForwardCheck?.(previous, result.parsedScaled);
    if (result.parsedScaled !== null) previous[id] = result.parsedScaled;
    if (!result.correct) wrong.add(id);
    return scoreField(id, points, carried ? "carry-forward" : result.reason);
  });
  return { ...summarizeFields(fields), firstWrongStepId: fields.find((field) => !field.correct)?.id ?? null };
}
