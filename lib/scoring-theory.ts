import { scoreField, summarizeFields } from "./scoring.ts";
import type { LearningScore } from "./learning-types.ts";

export type ClozeBlankSpec = {
  id: string;
  accepted: string[];
  points: number;
};

export function normalizeTheoryAnswer(value: string): string {
  return value.normalize("NFKC").replace(/\s/g, "");
}

export function scoreChoiceQuestion(
  submittedChoiceId: string | null | undefined,
  correctChoiceId: string,
  points: number,
): LearningScore {
  const reason = !submittedChoiceId ? "unanswered" : submittedChoiceId === correctChoiceId ? "correct" : "wrong-choice";
  return summarizeFields([scoreField("choice", points, reason)]);
}

export function scoreTrueFalseQuestion(
  submitted: boolean | null | undefined,
  expected: boolean,
  points: number,
  correction?: string,
): LearningScore {
  const reason = submitted == null ? "unanswered" : submitted === expected ? "correct" : "wrong-boolean";
  const field = scoreField("boolean", points, reason);
  if (reason === "wrong-boolean" && correction) field.feedback = correction;
  return summarizeFields([field]);
}

export function scoreClozeQuestion(
  submitted: Readonly<Record<string, string>>,
  blanks: readonly ClozeBlankSpec[],
): LearningScore {
  return summarizeFields(blanks.map(({ id, accepted, points }) => {
    const answer = normalizeTheoryAnswer(submitted[id] ?? "");
    const matches = accepted.some((term) => normalizeTheoryAnswer(term) === answer);
    return scoreField(id, points, !answer ? "unanswered" : matches ? "correct" : "wrong-term");
  }));
}
