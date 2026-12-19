import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  STORAGE_KEY_V3,
  STORAGE_KEY_V4,
  createInitialState,
  migrateV3ToV4,
  parseSavedState,
  restoreFromStorageMap,
  serializeSavedState,
} from "../../lib/persistence.ts";
import type { PersistenceDeps, SavedStateV4 } from "../../lib/persistence.ts";

const deps: PersistenceDeps = {
  validQuestionIds: new Set(["q1", "q2", "q3", "g1-q1", "g1-q2"]),
  validLessonIds: new Set(["l1", "l2"]),
};

function v3Fixture(): Record<string, unknown> {
  return {
    version: 3,
    nickname: "さくら",
    dailyMinutes: 30,
    completed: ["q1", "q2"],
    review: ["q2"],
    bookmarks: ["q1"],
    attempts: [
      { questionId: "q1", correct: true, at: 1_700_000_000_000, durationMs: 1234 },
      { questionId: "q2", correct: false, at: 1_700_000_100_000, durationMs: 5678 },
    ],
    completedLessons: ["l1"],
    g2MockHistory: [{ score: 40, max: 50, passed: true, at: 1_700_000_200_000 }],
    examDateIso: "2027-02-21",
    memo: "メモです",
  };
}

function v4With(overrides: Record<string, unknown>): string {
  return JSON.stringify({ ...createInitialState(), ...overrides });
}

test("restoreFromStorageMap migrates v3 state to v4 preserving grade 2/3 progress and durationMs", () => {
  const result = restoreFromStorageMap({ [STORAGE_KEY_V3]: JSON.stringify(v3Fixture()) }, deps);
  assert.equal(result.status, "migrated");
  assert.equal(result.canWrite, true);
  assert.equal(result.sourceKey, STORAGE_KEY_V3);

  const state = result.state;
  assert.equal(state.version, 4);
  assert.ok(["3", "2", "1"].includes(state.activeGrade));
  assert.equal(state.nickname, "さくら");
  assert.equal(state.dailyMinutes, 30);
  assert.deepEqual(state.completed, ["q1", "q2"]);
  assert.deepEqual(state.review, ["q2"]);
  assert.deepEqual(state.bookmarks, ["q1"]);
  assert.deepEqual(state.completedLessons, ["l1"]);
  assert.equal(state.examDateIso, "2027-02-21");
  assert.equal(state.memo, "メモです");

  assert.equal(state.attempts.length, 2);
  assert.ok(state.attempts.some((attempt) => attempt.durationMs === 1234));
  assert.ok(state.attempts.some((attempt) => attempt.durationMs === 5678));

  assert.equal(state.g2MockHistory.length, 1);
  assert.equal(state.g2MockHistory[0].score, 40);
  assert.equal(state.g2MockHistory[0].max, 50);
  assert.equal(state.g2MockHistory[0].at, 1_700_000_200_000);

  // v4 で追加された項目は初期値
  assert.deepEqual(state.g1MockHistory, []);
  assert.equal(state.g1ExamDateIso, null);
  assert.equal(state.activeMockSession, null);

  // migrateV3ToV4 を直接呼んでも同じ内容
  const direct = migrateV3ToV4(v3Fixture(), deps);
  assert.ok(direct);
  assert.equal(direct.version, 4);
  assert.deepEqual(direct.completed, ["q1", "q2"]);
});

test("restoreFromStorageMap preserves grade 1 ids when present in validQuestionIds", () => {
  const raw = v4With({
    activeGrade: "1",
    completed: ["g1-q1", "q1", "g1-ghost"],
    review: ["g1-q2", "g1-ghost"],
    bookmarks: ["g1-q1", "unknown"],
  });
  const result = restoreFromStorageMap({ [STORAGE_KEY_V4]: raw }, deps);
  assert.equal(result.status, "restored-v4");
  assert.equal(result.canWrite, true);
  assert.equal(result.sourceKey, STORAGE_KEY_V4);
  assert.equal(result.state.activeGrade, "1");
  assert.deepEqual(result.state.completed, ["g1-q1", "q1"]);
  assert.deepEqual(result.state.review, ["g1-q2"]);
  assert.deepEqual(result.state.bookmarks, ["g1-q1"]);

  // 有効IDに無ければ級1のIDでも落とす
  const strict: PersistenceDeps = {
    validQuestionIds: new Set(["q1"]),
    validLessonIds: new Set(["l1"]),
  };
  const strictResult = restoreFromStorageMap({ [STORAGE_KEY_V4]: raw }, strict);
  assert.deepEqual(strictResult.state.completed, ["q1"]);
  assert.deepEqual(strictResult.state.review, []);
  assert.deepEqual(strictResult.state.bookmarks, []);
});

test("restoreFromStorageMap sanitizes invalid entries and enforces nickname/memo limits", () => {
  const raw = v4With({
    nickname: "n".repeat(1000),
    memo: "m".repeat(500_000),
    dailyMinutes: "not-a-number",
    completed: ["q1", "q1", "ghost", 42, null, { x: 1 }],
    review: ["ghost", "q2", "q2"],
    bookmarks: "not-an-array",
    completedLessons: ["l1", "l-ghost", 7],
    scratchpads: { q1: "ok", q2: 123, q3: { nested: true } },
    attempts: [{ questionId: "ghost", correct: true, at: 1, durationMs: 10 }, "garbage", null],
  });
  const result = restoreFromStorageMap({ [STORAGE_KEY_V4]: raw }, deps);
  const state = result.state;

  assert.ok(state.nickname.length < 1000, "nickname must be truncated or limited");
  assert.ok(state.memo.length < 500_000, "memo must be truncated or limited");
  assert.equal(typeof state.nickname, "string");
  assert.equal(typeof state.memo, "string");

  assert.ok(Number.isFinite(state.dailyMinutes));
  assert.equal(state.dailyMinutes, 15);

  assert.deepEqual(state.completed, ["q1"]);
  assert.deepEqual(state.review, ["q2"]);
  assert.deepEqual(state.bookmarks, []);
  assert.deepEqual(state.completedLessons, ["l1"]);

  for (const value of Object.values(state.scratchpads)) {
    assert.equal(typeof value, "string");
  }
  assert.equal(state.scratchpads.q1, "ok");

  assert.ok(state.attempts.every((attempt) => (attempt as { questionId?: string }).questionId !== "ghost"));
  assert.ok(state.attempts.every((attempt) => typeof attempt === "object" && attempt !== null));
});

test("restoreFromStorageMap refuses to overwrite unsupported future schema versions (canWrite: false)", () => {
  const future = JSON.stringify({ ...createInitialState(), version: 5, nickname: "future-user" });
  const result = restoreFromStorageMap({ [STORAGE_KEY_V4]: future }, deps);
  assert.equal(result.status, "unsupported-future");
  assert.equal(result.canWrite, false);
  assert.equal(result.state.version, 4);

  // 古い v3 が残っていても、未来バージョンがある限り上書き禁止
  const withV3 = restoreFromStorageMap(
    { [STORAGE_KEY_V4]: future, [STORAGE_KEY_V3]: JSON.stringify(v3Fixture()) },
    deps,
  );
  assert.equal(withV3.status, "unsupported-future");
  assert.equal(withV3.canWrite, false);

  // 通常の v4 は書き込み可
  const normal = restoreFromStorageMap({ [STORAGE_KEY_V4]: serializeSavedState(createInitialState()) }, deps);
  assert.equal(normal.canWrite, true);
});

test("restoreFromStorageMap falls back to v3 when v4 JSON is corrupted", () => {
  const result = restoreFromStorageMap(
    { [STORAGE_KEY_V4]: "{not valid json", [STORAGE_KEY_V3]: JSON.stringify(v3Fixture()) },
    deps,
  );
  assert.equal(result.status, "migrated");
  assert.equal(result.sourceKey, STORAGE_KEY_V3);
  assert.equal(result.canWrite, true);
  assert.equal(result.state.nickname, "さくら");
  assert.deepEqual(result.state.completed, ["q1", "q2"]);

  // 何も使えない場合は初期状態
  const corruptedOnly = restoreFromStorageMap({ [STORAGE_KEY_V4]: "{not valid json" }, deps);
  assert.equal(corruptedOnly.status, "corrupted");
  assert.deepEqual(corruptedOnly.state, createInitialState());

  // ストレージが空
  const fresh = restoreFromStorageMap({}, deps);
  assert.equal(fresh.status, "fresh");
  assert.equal(fresh.canWrite, true);
  assert.equal(fresh.sourceKey, null);
  assert.deepEqual(fresh.state, createInitialState());

  const nullish = restoreFromStorageMap({ [STORAGE_KEY_V4]: null, [STORAGE_KEY_V3]: undefined }, deps);
  assert.equal(nullish.status, "fresh");
});

test("restoreFromStorageMap validates grade 1 mock scores (0..25 per subject, 100 max) and recomputes passed (total>=70 and every subject>=10)", () => {
  const raw = v4With({
    g1MockHistory: [
      // 合計ちょうど70・全科目10以上 → 合格（自己申告の passed:false は無視して再計算）
      {
        examId: "e-pass",
        at: 1_700_000_000_000,
        scores: { commercial: 25, accounting: 25, industrial: 10, costing: 10 },
        totalEarned: 70,
        passed: false,
      },
      // 合計84で70以上だが costing 9 < 10 の足切り → 不合格（自己申告の passed:true は無視）
      {
        examId: "e-cutoff",
        at: 1_700_000_100_000,
        scores: { commercial: 25, accounting: 25, industrial: 25, costing: 9 },
        totalEarned: 84,
        passed: true,
      },
      // 全科目10以上だが合計69 < 70 → 不合格（自己申告の passed:true は無視）
      {
        examId: "e-short",
        at: 1_700_000_150_000,
        scores: { commercial: 17, accounting: 17, industrial: 17, costing: 18 },
        totalEarned: 69,
        passed: true,
      },
      // 科目満点(25)超過 → 拒否
      {
        examId: "e-over",
        at: 1_700_000_200_000,
        scores: { commercial: 26, accounting: 25, industrial: 25, costing: 24 },
        totalEarned: 100,
        passed: true,
      },
      // 負の値 → 拒否
      {
        examId: "e-neg",
        at: 1_700_000_300_000,
        scores: { commercial: -1, accounting: 25, industrial: 25, costing: 25 },
        totalEarned: 74,
        passed: false,
      },
      // 非数 → 拒否
      {
        examId: "e-nan",
        at: 1_700_000_400_000,
        scores: { commercial: "x", accounting: 25, industrial: 25, costing: 25 },
        totalEarned: 75,
        passed: false,
      },
      // 科目欠落 → 拒否
      {
        examId: "e-missing",
        at: 1_700_000_500_000,
        scores: { commercial: 25, accounting: 25, industrial: 25 },
        totalEarned: 75,
        passed: true,
      },
    ],
  });
  const result = restoreFromStorageMap({ [STORAGE_KEY_V4]: raw }, deps);
  const history = result.state.g1MockHistory;
  const ids = history.map((entry) => entry.examId);
  assert.deepEqual(ids, ["e-pass", "e-cutoff", "e-short"]);

  const pass = history.find((entry) => entry.examId === "e-pass");
  const cutoff = history.find((entry) => entry.examId === "e-cutoff");
  const short = history.find((entry) => entry.examId === "e-short");
  assert.ok(pass && cutoff && short);

  // 合格ライン（合計70・各科目10）ちょうどは合格
  assert.equal(pass.passed, true);
  assert.deepEqual(pass.scores, { commercial: 25, accounting: 25, industrial: 10, costing: 10 });
  assert.equal(pass.totalEarned, 70);

  // 40%足切り（科目10点＝40%未満）は合計が70以上でも不合格
  assert.equal(cutoff.passed, false);
  assert.equal(cutoff.scores.costing, 9);
  assert.equal(cutoff.totalEarned, 84);

  // 合計不足は全科目10以上でも不合格
  assert.equal(short.passed, false);
  assert.deepEqual(short.scores, { commercial: 17, accounting: 17, industrial: 17, costing: 18 });
  assert.equal(short.totalEarned, 69);

  // 超過・負値・非数・科目欠落はいずれも履歴に残らない
  for (const rejected of ["e-over", "e-neg", "e-nan", "e-missing"]) {
    assert.ok(!ids.includes(rejected), `${rejected} must be rejected`);
  }
});

test("restoreFromStorageMap sanitizes dailyMinutes to 5|10|15|30 and falls back to 15", () => {
  const readDailyMinutes = (value: unknown): number =>
    restoreFromStorageMap({ [STORAGE_KEY_V4]: v4With({ dailyMinutes: value }) }, deps).state.dailyMinutes;

  // 許可値はそのまま保持
  for (const allowed of [5, 10, 15, 30]) {
    assert.equal(readDailyMinutes(allowed), allowed);
  }

  // 許可値以外は 15 にフォールバック
  for (const invalid of [100000, 0, 12]) {
    assert.equal(readDailyMinutes(invalid), 15, `dailyMinutes ${invalid} must fall back to 15`);
  }
});

test("serializeSavedState and parseSavedState round-trip v4 state cleanly", () => {
  assert.equal(STORAGE_KEY_V4, "ledger-path-state-v4");
  assert.equal(STORAGE_KEY_V3, "ledger-path-state-v3");
  assert.equal(STORAGE_KEY_V2, "ledger-path-state-v2");
  assert.equal(STORAGE_KEY_V1, "ledger-path-state-v1");

  const initial = createInitialState();
  assert.equal(initial.version, 4);
  assert.deepEqual(initial.completed, []);
  assert.deepEqual(initial.review, []);
  assert.deepEqual(initial.bookmarks, []);
  assert.deepEqual(initial.attempts, []);
  assert.deepEqual(initial.completedLessons, []);
  assert.deepEqual(initial.g2MockHistory, []);
  assert.deepEqual(initial.g1MockHistory, []);
  assert.equal(initial.examDateIso, null);
  assert.equal(initial.g1ExamDateIso, null);
  assert.equal(initial.activeMockSession, null);
  assert.deepEqual(initial.scratchpads, {});

  // 初期状態のラウンドトリップ
  const initialRaw = serializeSavedState(initial);
  assert.equal(typeof initialRaw, "string");
  assert.equal(JSON.parse(initialRaw).version, 4);
  assert.deepEqual(parseSavedState(initialRaw, deps), initial);

  // 値が入った状態のラウンドトリップ
  const filled: SavedStateV4 = {
    ...initial,
    activeGrade: "2",
    nickname: "たろう",
    dailyMinutes: 30,
    completed: ["q1", "g1-q1"],
    review: ["q2"],
    bookmarks: ["q3"],
    completedLessons: ["l1", "l2"],
    g2MockHistory: [{ examId: "m1", score: 38, max: 50, passed: true, at: 1_700_000_000_000 }],
    g1MockHistory: [
      {
        examId: "g1m1",
        at: 1_700_000_100_000,
        scores: { commercial: 15, accounting: 14, industrial: 16, costing: 15 },
        totalEarned: 60,
        passed: false,
      },
    ],
    examDateIso: "2027-02-21",
    g1ExamDateIso: "2027-06-13",
    memo: "復習メモ",
    scratchpads: { q1: "計算用メモ" },
    activeMockSession: {
      grade: "2",
      examId: "m2",
      startedAt: 1_700_000_200_000,
      remainingSeconds: 3000,
      answers: { q1: "a" },
      flaggedIds: ["q1"],
      updatedAt: 1_700_000_300_000,
    },
  };
  const filledRaw = serializeSavedState(filled);
  const parsed = parseSavedState(filledRaw, deps);
  assert.ok(parsed);
  assert.deepEqual(parsed.completed, filled.completed);
  assert.deepEqual(parsed.activeMockSession, filled.activeMockSession);
  assert.deepEqual(parsed.g2MockHistory, filled.g2MockHistory);
  assert.deepEqual(parsed.scratchpads, filled.scratchpads);
  assert.equal(parsed.nickname, "たろう");
  assert.equal(parsed.g1ExamDateIso, "2027-06-13");
  assert.equal(parsed.version, 4);

  // 2周目でも安定（冪等）
  const again = parseSavedState(serializeSavedState(parsed), deps);
  assert.deepEqual(again, parsed);

  // 壊れた JSON は null
  assert.equal(parseSavedState("{broken", deps), null);
  assert.equal(parseSavedState("", deps), null);
});
