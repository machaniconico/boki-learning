import type { ErrorTag, LearningReason } from "./learning-types.ts";
import type { LearningAttempt } from "./persistence.ts";
import { reviewOrder, type Attempt, type ReviewItem } from "./progress.ts";
import type { ReasonCode } from "./scoring.ts";

export function deriveErrorTagsFromReason(reason: LearningReason | ReasonCode): ErrorTag[] {
  switch (reason) {
    case "account":
      return ["account"];
    case "side":
      return ["side"];
    case "unbalanced":
      return ["balance"];
    case "amount":
    case "calculation":
    case "rounding":
    case "sign":
    case "invalid-number":
      return ["calc"];
    default:
      return [];
  }
}

export function reviewOrderWithTags(attempts: readonly LearningAttempt[], now: number): ReviewItem[] {
  if (!attempts.some((a) => a.errorTags?.some((t) => t === "guess" || t === "memory"))) {
    return reviewOrder(attempts, now);
  }
  const replay: Attempt[] = [];
  const histories = new Map<string, { last?: Attempt; memory: boolean; streak: number; count: number }>();
  for (const { questionId, at, correct, errorTags } of [...attempts].sort((a, b) => a.at - b.at)) {
    if (!Number.isFinite(at)) throw new RangeError("attempt.at must be finite");
    if (at > now) continue;
    const state = histories.get(questionId) ?? { memory: false, streak: 0, count: 0 };
    histories.set(questionId, state);
    state.count++;
    const guess = correct && errorTags?.includes("guess");
    if (!correct) state.memory = errorTags?.includes("memory") ?? false;
    state.streak = correct && !guess ? state.streak + 1 : 0;
    const hold = guess || (correct && state.memory && state.streak === 1);
    if (state.streak >= 2) state.memory = false;
    // 昇格を保留した日は最後の操作時刻だけを更新し、期限と順序は reviewOrder に任せる。
    // 初回の推測正解は box 1 から始める。実際の試行数は再生後に戻す。
    if (hold && state.last) {
      state.last.at = at;
    } else {
      state.last = { questionId, correct: correct && !hold, at };
      replay.push(state.last);
    }
  }
  return reviewOrder(replay, now).map((item) => ({
    ...item,
    attemptCount: histories.get(item.questionId)!.count,
  }));
}
