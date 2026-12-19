import type { ReasonCode } from "./scoring.ts";

export type Grade = "3" | "2" | "1";
export type Grade2Subject = "commercial" | "industrial";
export type Grade1Subject = "commercial" | "accounting" | "industrial" | "costing";
export type Subject = Grade1Subject | "common";

export const GRADE1_SUBJECTS = ["commercial", "accounting", "industrial", "costing"] as const;
export const GRADE1_SUBJECT_LABELS: Readonly<Record<Grade1Subject, string>> = {
  commercial: "商業簿記",
  accounting: "会計学",
  industrial: "工業簿記",
  costing: "原価計算",
};

export type ErrorTag =
  | "account"
  | "side"
  | "balance"
  | "calc"
  | "unit"
  | "concept"
  | "memory"
  | "misread"
  | "time"
  | "guess";

export type LearningReason =
  | ReasonCode
  | "wrong-choice"
  | "wrong-boolean"
  | "wrong-term"
  | "invalid-number"
  | "sign"
  | "rounding"
  | "carry-forward"
  | "calculation";

export type FieldResult = {
  id: string;
  correct: boolean;
  earned: number;
  max: number;
  reason: LearningReason;
  feedback?: string;
};

export type LearningScore = {
  correct: boolean;
  earned: number;
  max: number;
  fields: FieldResult[];
};
