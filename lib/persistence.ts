import { GRADE1_SUBJECTS } from "./learning-types.ts";
import type { Attempt } from "./progress.ts";
import type { ErrorTag, Grade, Grade1Subject, LearningReason } from "./learning-types.ts";

export const STORAGE_KEY_V4 = "ledger-path-state-v4";
export const STORAGE_KEY_V3 = "ledger-path-state-v3";
export const STORAGE_KEY_V2 = "ledger-path-state-v2";
export const STORAGE_KEY_V1 = "ledger-path-state-v1";

export type LearningAttempt = Attempt & {
  earned?: number;
  max?: number;
  reason?: LearningReason;
  errorTags?: ErrorTag[];
  firstWrongStepId?: string;
};

export type Grade2MockHistoryEntry = {
  examId?: string;
  score: number;
  max: number;
  passed: boolean;
  at: number;
};

export type Grade1MockHistoryEntry = {
  examId: string;
  at: number;
  scores: Record<Grade1Subject, number>;
  totalEarned: number;
  passed: boolean;
};

export type ActiveMockSession = {
  grade: "2" | "1";
  examId: string;
  startedAt: number;
  remainingSeconds: number;
  answers: Record<string, unknown>;
  flaggedIds: string[];
  updatedAt: number;
};

export type SavedStateV4 = {
  version: 4;
  activeGrade: Grade;
  nickname: string;
  dailyMinutes: number;
  completed: string[];
  review: string[];
  bookmarks: string[];
  attempts: LearningAttempt[];
  completedLessons: string[];
  g2MockHistory: Grade2MockHistoryEntry[];
  g1MockHistory: Grade1MockHistoryEntry[];
  examDateIso: string | null;
  g1ExamDateIso: string | null;
  memo: string;
  scratchpads: Record<string, string>;
  activeMockSession: ActiveMockSession | null;
};

export type PersistenceDeps = {
  validQuestionIds: ReadonlySet<string>;
  validLessonIds: ReadonlySet<string>;
};

export type RestoreStatus = "restored-v4" | "migrated" | "fresh" | "unsupported-future" | "corrupted";

export type RestoreResult = {
  status: RestoreStatus;
  state: SavedStateV4;
  canWrite: boolean; // unsupported-future のときは false（上書き禁止）
  sourceKey: string | null;
};

export function createInitialState(): SavedStateV4 {
  return {
    version: 4, activeGrade: "3", nickname: "", dailyMinutes: 15,
    completed: [], review: [], bookmarks: [], attempts: [], completedLessons: [],
    g2MockHistory: [], g1MockHistory: [], examDateIso: null, g1ExamDateIso: null,
    memo: "", scratchpads: {}, activeMockSession: null,
  };
}

type Data = Record<string, unknown>;

function isRecord(value: unknown): value is Data {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function records(input: unknown): Data[] {
  return Array.isArray(input) ? input.filter(isRecord) : [];
}

function cleanIds(input: unknown, valid?: ReadonlySet<string>): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((id): id is string => typeof id === "string" && (!valid || valid.has(id))))];
}

function examDate(input: unknown): string | null {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
  const date = new Date(input);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(input) ? input : null;
}

const reasons = new Set<string>([
  "correct", "unanswered", "unbalanced", "account", "amount", "side", "wrong-choice",
  "wrong-boolean", "wrong-term", "invalid-number", "sign", "rounding", "carry-forward", "calculation",
] satisfies LearningReason[]);
const tags = new Set<string>([
  "account", "side", "balance", "calc", "unit", "concept", "memory", "misread", "time", "guess",
] satisfies ErrorTag[]);

function cleanAttempts(input: unknown, ids: ReadonlySet<string>): LearningAttempt[] {
  const attempts: LearningAttempt[] = [];
  for (const entry of records(input)) {
    const { questionId, correct, at, durationMs, earned, max, reason, errorTags, firstWrongStepId } = entry;
    if (typeof questionId !== "string" || !ids.has(questionId) ||
        typeof correct !== "boolean" || !nonNegative(at)) continue;
    const attempt: LearningAttempt = { questionId, correct, at };
    if (nonNegative(durationMs)) attempt.durationMs = durationMs;
    if (nonNegative(max)) attempt.max = max;
    if (nonNegative(earned) && (attempt.max === undefined || earned <= attempt.max)) attempt.earned = earned;
    if (typeof reason === "string" && reasons.has(reason)) attempt.reason = reason as LearningReason;
    if (Array.isArray(errorTags)) attempt.errorTags = cleanIds(errorTags, tags) as ErrorTag[];
    if (typeof firstWrongStepId === "string") attempt.firstWrongStepId = firstWrongStepId;
    attempts.push(attempt);
  }
  return attempts;
}

function grade2History(input: unknown): Grade2MockHistoryEntry[] {
  return records(input).flatMap(({ examId, score, max, passed, at }) => {
    if (!nonNegative(score) || !nonNegative(max) || !max || score > max ||
        typeof passed !== "boolean" || !nonNegative(at)) return [];
    return [{ score, max, passed, at, ...(typeof examId === "string" && { examId }) }];
  });
}

function grade1History(input: unknown): Grade1MockHistoryEntry[] {
  const history: Grade1MockHistoryEntry[] = [];
  for (const { examId, at, scores } of records(input)) {
    if (typeof examId !== "string" || !examId || !nonNegative(at) || !isRecord(scores)) continue;
    const values = GRADE1_SUBJECTS.map((subject) => scores[subject]);
    if (!values.every((score): score is number => nonNegative(score) && Number.isInteger(score) && score <= 25)) continue;
    const totalEarned = values.reduce((sum, score) => sum + score, 0);
    const passed = totalEarned >= 70 && values.every((score) => score * 100 >= 25 * 40);
    const [commercial, accounting, industrial, costing] = values;
    history.push({ examId, at, scores: { commercial, accounting, industrial, costing }, totalEarned, passed });
  }
  return history;
}

function cleanSession(input: unknown): ActiveMockSession | null {
  if (!isRecord(input)) return null;
  const { grade, examId, startedAt, remainingSeconds, answers, flaggedIds, updatedAt } = input;
  if ((grade !== "1" && grade !== "2") || typeof examId !== "string" || !examId ||
      !nonNegative(startedAt) || !nonNegative(remainingSeconds) ||
      !isRecord(answers) || !nonNegative(updatedAt)) return null;
  return { grade, examId, startedAt, remainingSeconds, answers, flaggedIds: cleanIds(flaggedIds), updatedAt };
}

function sanitize(data: Data, { validQuestionIds, validLessonIds }: PersistenceDeps): SavedStateV4 {
  const state = createInitialState();
  if (data.activeGrade === "2" || data.activeGrade === "1") state.activeGrade = data.activeGrade;
  if (typeof data.nickname === "string") state.nickname = data.nickname.slice(0, 20);
  if (typeof data.memo === "string") state.memo = data.memo.slice(0, 4000);
  if (typeof data.dailyMinutes === "number" && [5, 10, 15, 30].includes(data.dailyMinutes)) {
    state.dailyMinutes = data.dailyMinutes;
  }
  state.completed = cleanIds(data.completed, validQuestionIds);
  state.review = cleanIds(data.review, validQuestionIds);
  state.bookmarks = cleanIds(data.bookmarks, validQuestionIds);
  state.completedLessons = cleanIds(data.completedLessons, validLessonIds);
  state.attempts = cleanAttempts(data.attempts, validQuestionIds);
  state.g2MockHistory = grade2History(data.g2MockHistory);
  state.examDateIso = examDate(data.examDateIso);
  if (data.version === 4) {
    state.g1MockHistory = grade1History(data.g1MockHistory);
    state.g1ExamDateIso = examDate(data.g1ExamDateIso);
    state.activeMockSession = cleanSession(data.activeMockSession);
    if (isRecord(data.scratchpads)) {
      state.scratchpads = Object.fromEntries(Object.entries(data.scratchpads)
        .filter((pair): pair is [string, string] => typeof pair[1] === "string"));
    }
  }
  return state;
}

function decode(raw: string): Data | null {
  try {
    const data: unknown = JSON.parse(raw);
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

export function migrateV3ToV4(v3: Data, deps: PersistenceDeps): SavedStateV4 | null {
  return v3.version === 3 ? sanitize(v3, deps) : null;
}

function fromVersion(data: Data, deps: PersistenceDeps): SavedStateV4 | null {
  switch (data.version) {
    case 4: return sanitize(data, deps);
    case 3: return migrateV3ToV4(data, deps);
    case 2:
    case 1: return sanitize(data, deps);
    default: return null;
  }
}

export function parseSavedState(raw: string, deps: PersistenceDeps): SavedStateV4 | null {
  const data = decode(raw);
  return data && fromVersion(data, deps);
}

export function serializeSavedState(state: SavedStateV4): string {
  return JSON.stringify(state);
}

export const STORAGE_KEYS = [STORAGE_KEY_V4, STORAGE_KEY_V3, STORAGE_KEY_V2, STORAGE_KEY_V1] as const;

export function restoreFromStorageMap(
  storage: Readonly<Record<string, string | null | undefined>>,
  deps: PersistenceDeps,
): RestoreResult {
  let corrupted = false;
  for (const sourceKey of STORAGE_KEYS) {
    const raw = storage[sourceKey];
    if (raw == null) continue;
    corrupted = true;
    const data = decode(raw);
    if (!data) continue;
    if (typeof data.version === "number" && data.version > 4) {
      return { status: "unsupported-future", state: createInitialState(), canWrite: false, sourceKey };
    }
    if (sourceKey === STORAGE_KEY_V1 && data.version === undefined) data.version = 1;
    const state = fromVersion(data, deps);
    if (state) {
      const status = data.version === 4 ? "restored-v4" : "migrated";
      return { status, state, canWrite: true, sourceKey };
    }
  }
  return { status: corrupted ? "corrupted" : "fresh", state: createInitialState(), canWrite: true, sourceKey: null };
}
