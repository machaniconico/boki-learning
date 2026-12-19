import type { Grade1Lesson, Grade1Question, Grade1Subject } from "./types.ts";

function ids(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => prefix + String(index + 1).padStart(2, "0"));
}

export const GRADE1_QUESTION_IDS: readonly string[] = [
  ...ids("g1-com-j", 30), ...ids("g1-com-c", 6), ...ids("g1-com-t", 4),
  ...ids("g1-acc-t", 44), ...ids("g1-acc-c", 6),
  ...ids("g1-ind-j", 30), ...ids("g1-ind-c", 6), ...ids("g1-ind-t", 1),
  ...ids("g1-cost-t", 31), ...ids("g1-cost-c", 6),
];

export const GRADE1_LESSON_IDS: readonly string[] = [...ids("l1-fin-", 20), ...ids("l1-mgt-", 14)];

export const GRADE1_QUESTION_COUNTS: Readonly<Record<Grade1Subject, number>> = {
  commercial: 40, accounting: 50, industrial: 37, costing: 37,
};

export const grade1QuestionLoaders: Record<Grade1Subject, () => Promise<readonly Grade1Question[]>> = {
  commercial: async () => (await import("./questions-commercial.ts")).grade1CommercialQuestions,
  accounting: async () => (await import("./questions-accounting.ts")).grade1AccountingQuestions,
  industrial: async () => (await import("./questions-industrial.ts")).grade1IndustrialQuestions,
  costing: async () => (await import("./questions-costing.ts")).grade1CostingQuestions,
};

export async function loadAllGrade1Questions(): Promise<Grade1Question[]> {
  return (await Promise.all(Object.values(grade1QuestionLoaders).map(load => load()))).flat();
}

export async function loadAllGrade1Lessons(): Promise<Grade1Lesson[]> {
  const [financial, management] = await Promise.all([
    import("./lessons-financial.ts"), import("./lessons-management.ts"),
  ]);
  return [...financial.GRADE1_FINANCIAL_LESSONS, ...management.GRADE1_MANAGEMENT_LESSONS];
}
