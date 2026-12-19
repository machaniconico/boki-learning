import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GRADE1_QUESTION_IDS, loadAllGrade1Questions } from "../../lib/grade1/catalog.ts";
import {
  GRADE1_CUTOFF_PERCENT,
  GRADE1_MOCK_EXAMS,
  GRADE1_PART_SECONDS,
  GRADE1_PART_SUBJECTS,
  GRADE1_PASSING_SCORE,
  GRADE1_SESSION_META_KEY,
  GRADE1_SUBJECT_MAX,
  buildGrade1ModelAnswers,
  judgeGrade1Mock,
  scoreGrade1MockExam,
  toGrade1MockHistoryEntry,
} from "../../lib/grade1/mock.ts";
import type {
  Grade1MockExamDefinition,
  Grade1MockItem,
  Grade1MockOptions,
  Grade1MockPart,
} from "../../lib/grade1/mock.ts";
import type { Grade1Question } from "../../lib/grade1/types.ts";
import { GRADE1_SUBJECTS } from "../../lib/learning-types.ts";
import type { Grade1Subject } from "../../lib/learning-types.ts";
import { scoreCalculationQuestion } from "../../lib/scoring-calculation.ts";
import type { CalculationSubmission } from "../../lib/scoring-calculation.ts";

type Scores = Partial<Record<Grade1Subject, number>>;
type Answers = Record<string, unknown>;

const PREFIX_SUBJECT: ReadonlyArray<readonly [string, Grade1Subject]> = [
  ["g1-com-", "commercial"],
  ["g1-acc-", "accounting"],
  ["g1-ind-", "industrial"],
  ["g1-cost-", "costing"],
];

function subjectFromPrefix(id: string): Grade1Subject | undefined {
  return PREFIX_SUBJECT.find(([prefix]) => id.startsWith(prefix))?.[1];
}

function scores(commercial: number, accounting: number, industrial: number, costing: number) {
  return { commercial, accounting, industrial, costing };
}

let mapPromise: Promise<ReadonlyMap<string, Grade1Question>> | undefined;
function getQuestionMap(): Promise<ReadonlyMap<string, Grade1Question>> {
  mapPromise ??= loadAllGrade1Questions().then(
    (questions) => new Map(questions.map((question) => [question.id, question] as const)),
  );
  return mapPromise;
}

function inScope(
  exam: Grade1MockExamDefinition,
  parts: readonly Grade1MockPart[],
): Grade1MockItem[] {
  const subjects = new Set<Grade1Subject>(parts.flatMap((part) => [...GRADE1_PART_SUBJECTS[part]]));
  return exam.items.filter((item) => subjects.has(item.subject));
}

function questionOf(map: ReadonlyMap<string, Grade1Question>, id: string): Grade1Question {
  const question = map.get(id);
  assert.ok(question, "question must be loaded: " + id);
  return question;
}

/** 設問データだけから作る「確実に誤り」の解答（形は各 scorer の入力と同じ）。 */
function wrongAnswer(question: Grade1Question): unknown {
  switch (question.kind) {
    case "journal":
      return [
        { side: "debit", account: "存在しない勘定科目ゼロ", amount: "1" },
        { side: "credit", account: "存在しない勘定科目ゼロ", amount: "1" },
      ];
    case "choice":
      return "__no-such-choice__";
    case "truefalse":
      return !question.answer;
    case "cloze":
      return Object.fromEntries(question.blanks.map((blank) => [blank.id, "存在しない語句ゼロ"]));
    case "calc":
      return Object.fromEntries(question.steps.map((step) => [step.id, "987654321987"]));
    default: {
      const unreachable: never = question;
      return unreachable;
    }
  }
}

function sumBySubject(
  results: ReadonlyArray<{ subject: Grade1Subject; earned: number }>,
  subject: Grade1Subject,
): number {
  return results.filter((result) => result.subject === subject).reduce((sum, result) => sum + result.earned, 0);
}

describe("constants & exam definitions", () => {
  it("M01 constants are 70 / 25 / 40 / 5400", () => {
    assert.equal(GRADE1_PASSING_SCORE, 70);
    assert.equal(GRADE1_SUBJECT_MAX, 25);
    assert.equal(GRADE1_CUTOFF_PERCENT, 40);
    assert.equal(GRADE1_PART_SECONDS, 5400);
  });

  it("M02 GRADE1_PART_SUBJECTS maps partA to commercial+accounting and partB to industrial+costing", () => {
    assert.deepEqual([...GRADE1_PART_SUBJECTS.partA], ["commercial", "accounting"]);
    assert.deepEqual([...GRADE1_PART_SUBJECTS.partB], ["industrial", "costing"]);
  });

  it("M03 GRADE1_MOCK_EXAMS has at least one exam with unique ids", () => {
    assert.ok(GRADE1_MOCK_EXAMS.length >= 1);
    const ids = GRADE1_MOCK_EXAMS.map((exam) => exam.id);
    assert.ok(ids.every((id) => typeof id === "string" && id.length > 0));
    assert.equal(new Set(ids).size, ids.length);
  });

  it("M04 every exam sums to exactly 25 points per subject (100 total)", () => {
    for (const exam of GRADE1_MOCK_EXAMS) {
      for (const subject of GRADE1_SUBJECTS) {
        const total = exam.items
          .filter((item) => item.subject === subject)
          .reduce((sum, item) => sum + item.points, 0);
        assert.equal(total, 25, exam.id + " " + subject);
      }
      assert.equal(exam.items.reduce((sum, item) => sum + item.points, 0), 100, exam.id);
    }
  });

  it("M05 every exam questionId exists in GRADE1_QUESTION_IDS and is unique within the exam", () => {
    const known = new Set(GRADE1_QUESTION_IDS);
    for (const exam of GRADE1_MOCK_EXAMS) {
      const seen = new Set<string>();
      for (const item of exam.items) {
        assert.ok(known.has(item.questionId), exam.id + " unknown " + item.questionId);
        assert.ok(!seen.has(item.questionId), exam.id + " duplicate " + item.questionId);
        seen.add(item.questionId);
      }
    }
  });

  it("M06 every exam item id is non-empty and unique, and points are positive integers", () => {
    for (const exam of GRADE1_MOCK_EXAMS) {
      const seen = new Set<string>();
      for (const item of exam.items) {
        assert.equal(typeof item.id, "string");
        assert.ok(item.id.length > 0, exam.id + " has an empty item id");
        assert.ok(!seen.has(item.id), exam.id + " duplicate item id " + item.id);
        seen.add(item.id);
        assert.ok(Number.isInteger(item.points) && item.points > 0, exam.id + " " + item.id + " points");
      }
    }
  });

  it("M07 every item.subject matches the questionId prefix and the loaded question.subject", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      for (const item of exam.items) {
        assert.equal(item.subject, subjectFromPrefix(item.questionId), exam.id + " prefix " + item.questionId);
        assert.equal(item.subject, questionOf(map, item.questionId).subject, exam.id + " loaded " + item.questionId);
      }
    }
  });

  it("M08 every exam has both part seconds equal to 5400 and at least 3 items per subject", () => {
    for (const exam of GRADE1_MOCK_EXAMS) {
      assert.equal(exam.partASeconds, 5400, exam.id);
      assert.equal(exam.partBSeconds, 5400, exam.id);
      for (const subject of GRADE1_SUBJECTS) {
        assert.ok(exam.items.filter((item) => item.subject === subject).length >= 3, exam.id + " " + subject);
      }
    }
  });
});

describe("judgeGrade1Mock (full)", () => {
  it("M10 25/25/10/10 totals 70 and passes with failReason none and no cutoffSubjects", () => {
    const result = judgeGrade1Mock(scores(25, 25, 10, 10));
    assert.equal(result.status, "complete");
    assert.equal(result.totalEarned, 70);
    assert.equal(result.meetsTotal, true);
    assert.equal(result.passed, true);
    assert.equal(result.failReason, "none");
    assert.deepEqual(result.cutoffSubjects, []);
  });

  it("M11 cutoff boundary: 10 meets cutoff, 9 does not", () => {
    const ten = judgeGrade1Mock(scores(10, 10, 10, 10));
    assert.deepEqual(ten.subjects.map((subject) => subject.meetsCutoff), [true, true, true, true]);
    assert.deepEqual(ten.cutoffSubjects, []);
    const nine = judgeGrade1Mock(scores(25, 25, 10, 9));
    assert.deepEqual(nine.subjects.map((subject) => subject.meetsCutoff), [true, true, true, false]);
    assert.deepEqual(nine.cutoffSubjects, ["costing"]);
  });

  it("M12 25/25/25/9 (84) fails with failReason cutoff and cutoffSubjects [costing]", () => {
    const result = judgeGrade1Mock(scores(25, 25, 25, 9));
    assert.equal(result.totalEarned, 84);
    assert.equal(result.meetsTotal, true);
    assert.equal(result.passed, false);
    assert.equal(result.failReason, "cutoff");
    assert.deepEqual(result.cutoffSubjects, ["costing"]);
  });

  it("M13 17/17/17/18 (69) fails with failReason total and no cutoffSubjects", () => {
    const result = judgeGrade1Mock(scores(17, 17, 17, 18));
    assert.equal(result.totalEarned, 69);
    assert.equal(result.meetsTotal, false);
    assert.equal(result.passed, false);
    assert.equal(result.failReason, "total");
    assert.deepEqual(result.cutoffSubjects, []);
  });

  it("M14 18/18/17/17 (70) passes", () => {
    const result = judgeGrade1Mock(scores(18, 18, 17, 17));
    assert.equal(result.totalEarned, 70);
    assert.equal(result.meetsTotal, true);
    assert.equal(result.passed, true);
    assert.equal(result.failReason, "none");
  });

  it("M15 25/25/10/9 (69) fails with failReason both", () => {
    const result = judgeGrade1Mock(scores(25, 25, 10, 9));
    assert.equal(result.totalEarned, 69);
    assert.equal(result.meetsTotal, false);
    assert.equal(result.passed, false);
    assert.equal(result.failReason, "both");
    assert.deepEqual(result.cutoffSubjects, ["costing"]);
  });

  it("M16 9/9/9/9 lists all four cutoffSubjects in GRADE1_SUBJECTS order", () => {
    const result = judgeGrade1Mock(scores(9, 9, 9, 9));
    assert.deepEqual(result.cutoffSubjects, [...GRADE1_SUBJECTS]);
    assert.equal(result.failReason, "both");
    assert.equal(result.passed, false);
  });

  it("M17 cutoffSubjects order does not depend on input key order", () => {
    const reversed: Scores = { costing: 9, industrial: 9, accounting: 9, commercial: 9 };
    assert.deepEqual(judgeGrade1Mock(reversed).cutoffSubjects, [...GRADE1_SUBJECTS]);
    const shuffled: Scores = { industrial: 3, commercial: 25, costing: 4, accounting: 25 };
    assert.deepEqual(judgeGrade1Mock(shuffled).cutoffSubjects, ["industrial", "costing"]);
    assert.deepEqual(judgeGrade1Mock(shuffled), judgeGrade1Mock(scores(25, 25, 3, 4)));
  });

  it("M18 subjects has 4 entries in GRADE1_SUBJECTS order with max 25, totalMax 100, status complete", () => {
    const result = judgeGrade1Mock(scores(20, 15, 12, 8));
    assert.equal(result.status, "complete");
    assert.equal(result.totalMax, 100);
    assert.equal(result.totalEarned, 55);
    assert.equal(result.subjects.length, 4);
    assert.deepEqual(result.subjects.map((subject) => subject.subject), [...GRADE1_SUBJECTS]);
    assert.deepEqual(result.subjects.map((subject) => subject.max), [25, 25, 25, 25]);
    assert.deepEqual(result.subjects.map((subject) => subject.earned), [20, 15, 12, 8]);
  });

  it("M19 throws RangeError for a missing subject, -1, 26, 10.5, NaN and a non-number", () => {
    const base = scores(20, 20, 20, 20);
    const invalid: Scores[] = [
      { accounting: 20, industrial: 20, costing: 20 },
      { ...base, commercial: -1 },
      { ...base, accounting: 26 },
      { ...base, industrial: 10.5 },
      { ...base, costing: Number.NaN },
      { ...base, commercial: "20" as unknown as number },
      { ...base, commercial: null as unknown as number },
      { ...base, costing: Number.POSITIVE_INFINITY },
    ];
    for (const value of invalid) {
      assert.throws(() => judgeGrade1Mock(value), RangeError, JSON.stringify(value));
    }
  });

  it("M20 completedParts [partB, partA] and duplicated parts behave as a full exam", () => {
    const input = scores(25, 25, 10, 9);
    const expected = judgeGrade1Mock(input);
    assert.deepEqual(judgeGrade1Mock(input, { completedParts: ["partB", "partA"] }), expected);
    assert.deepEqual(judgeGrade1Mock(input, { completedParts: ["partA", "partA", "partB", "partB"] }), expected);
    assert.deepEqual(judgeGrade1Mock(input, { completedParts: ["partA", "partB"] }), expected);
    assert.equal(expected.status, "complete");
  });

  it("M21 throws RangeError for empty completedParts or an unknown part", () => {
    const input = scores(20, 20, 20, 20);
    assert.throws(() => judgeGrade1Mock(input, { completedParts: [] }), RangeError);
    assert.throws(
      () => judgeGrade1Mock(input, { completedParts: ["partC" as unknown as Grade1MockPart] }),
      RangeError,
    );
    assert.throws(
      () => judgeGrade1Mock(input, { completedParts: ["partA", "partZ" as unknown as Grade1MockPart] }),
      RangeError,
    );
  });

  it("M22 does not mutate scores or options and returns fresh arrays", () => {
    const input = Object.freeze(scores(25, 25, 10, 9));
    const options: Grade1MockOptions = Object.freeze({
      completedParts: Object.freeze(["partA", "partB"] as Grade1MockPart[]),
    });
    const snapshot = structuredClone({ input, options });
    const first = judgeGrade1Mock(input, options);
    const second = judgeGrade1Mock(input, options);
    assert.deepEqual({ input, options }, snapshot);
    assert.notStrictEqual(first.subjects, second.subjects);
    assert.notStrictEqual(first.cutoffSubjects, second.cutoffSubjects);
    assert.notStrictEqual(first.subjects[0], second.subjects[0]);
    first.subjects.pop();
    first.cutoffSubjects.push("commercial");
    assert.equal(second.subjects.length, 4);
    assert.deepEqual(second.cutoffSubjects, ["costing"]);
    assert.deepEqual(judgeGrade1Mock(input, options), second);
  });
});

describe("judgeGrade1Mock (half)", () => {
  it("M30 partA only 25/25 is incomplete with passed null, failReason null, total 50/50, meetsTotal false", () => {
    const result = judgeGrade1Mock({ commercial: 25, accounting: 25 }, { completedParts: ["partA"] });
    assert.equal(result.status, "incomplete");
    assert.equal(result.passed, null);
    assert.equal(result.failReason, null);
    assert.equal(result.totalEarned, 50);
    assert.equal(result.totalMax, 50);
    assert.equal(result.meetsTotal, false);
    assert.deepEqual(result.cutoffSubjects, []);
  });

  it("M31 partA only 9/10 lists [commercial]; industrial and costing are earned 0, max 25, meetsCutoff false and excluded", () => {
    const result = judgeGrade1Mock({ commercial: 9, accounting: 10 }, { completedParts: ["partA"] });
    assert.deepEqual(result.cutoffSubjects, ["commercial"]);
    assert.equal(result.totalEarned, 19);
    assert.equal(result.totalMax, 50);
    assert.deepEqual(result.subjects.map((subject) => subject.subject), [...GRADE1_SUBJECTS]);
    assert.deepEqual(result.subjects[0], { subject: "commercial", earned: 9, max: 25, meetsCutoff: false });
    assert.deepEqual(result.subjects[1], { subject: "accounting", earned: 10, max: 25, meetsCutoff: true });
    assert.deepEqual(result.subjects[2], { subject: "industrial", earned: 0, max: 25, meetsCutoff: false });
    assert.deepEqual(result.subjects[3], { subject: "costing", earned: 0, max: 25, meetsCutoff: false });
  });

  it("M32 partB only validates industrial and costing and accepts missing partA scores", () => {
    const result = judgeGrade1Mock({ industrial: 10, costing: 25 }, { completedParts: ["partB"] });
    assert.equal(result.status, "incomplete");
    assert.equal(result.totalEarned, 35);
    assert.equal(result.totalMax, 50);
    assert.deepEqual(result.cutoffSubjects, []);
    assert.deepEqual(result.subjects[0], { subject: "commercial", earned: 0, max: 25, meetsCutoff: false });
    assert.deepEqual(result.subjects[1], { subject: "accounting", earned: 0, max: 25, meetsCutoff: false });
    assert.deepEqual(result.subjects[2], { subject: "industrial", earned: 10, max: 25, meetsCutoff: true });
    assert.deepEqual(result.subjects[3], { subject: "costing", earned: 25, max: 25, meetsCutoff: true });
    assert.equal(result.passed, null);
    assert.equal(result.failReason, null);
  });

  it("M33 out-of-scope scores, even invalid ones, are ignored and reported as earned 0", () => {
    const noisy: Scores = {
      commercial: 12,
      accounting: 20,
      industrial: Number.NaN,
      costing: -5,
      ...({ unknown: 999 } as object),
    };
    const result = judgeGrade1Mock(noisy, { completedParts: ["partA"] });
    assert.equal(result.totalEarned, 32);
    assert.equal(result.subjects[2].earned, 0);
    assert.equal(result.subjects[3].earned, 0);
    assert.equal(result.subjects[2].meetsCutoff, false);
    assert.deepEqual(result.cutoffSubjects, []);
    const partB = judgeGrade1Mock(
      { commercial: "x" as unknown as number, accounting: 1000, industrial: 11, costing: 12 },
      { completedParts: ["partB"] },
    );
    assert.equal(partB.totalEarned, 23);
    assert.equal(partB.subjects[0].earned, 0);
    assert.equal(partB.subjects[1].earned, 0);
  });

  it("M34 a missing or invalid in-scope score throws RangeError", () => {
    const partA: Grade1MockOptions = { completedParts: ["partA"] };
    const partB: Grade1MockOptions = { completedParts: ["partB"] };
    assert.throws(() => judgeGrade1Mock({ commercial: 20 }, partA), RangeError);
    assert.throws(() => judgeGrade1Mock({ commercial: 26, accounting: 20 }, partA), RangeError);
    assert.throws(() => judgeGrade1Mock({ commercial: 20, accounting: Number.NaN }, partA), RangeError);
    assert.throws(() => judgeGrade1Mock({ commercial: 20, accounting: 1.5 }, partA), RangeError);
    assert.throws(() => judgeGrade1Mock({ industrial: 20 }, partB), RangeError);
    assert.throws(() => judgeGrade1Mock({ industrial: -1, costing: 20 }, partB), RangeError);
    assert.throws(() => judgeGrade1Mock({}, partB), RangeError);
  });
});

describe("scoreGrade1MockExam", () => {
  it("M40 model answers score 25 per subject, 100 total, passed true, every item correct", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const answers = buildGrade1ModelAnswers(exam, map);
      const result = scoreGrade1MockExam(exam, map, answers);
      assert.equal(result.status, "complete", exam.id);
      assert.equal(result.totalEarned, 100, exam.id);
      assert.equal(result.totalMax, 100, exam.id);
      assert.equal(result.passed, true, exam.id);
      assert.equal(result.failReason, "none", exam.id);
      assert.deepEqual(result.subjects.map((subject) => subject.earned), [25, 25, 25, 25], exam.id);
      assert.equal(result.itemResults.length, exam.items.length, exam.id);
      assert.ok(result.itemResults.every((item) => item.correct && item.earned === item.max), exam.id);
    }
  });

  it("M41 empty answers score 0 with failReason both and all four cutoffSubjects", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const result = scoreGrade1MockExam(exam, map, {});
      assert.equal(result.totalEarned, 0, exam.id);
      assert.equal(result.passed, false, exam.id);
      assert.equal(result.failReason, "both", exam.id);
      assert.deepEqual(result.cutoffSubjects, [...GRADE1_SUBJECTS], exam.id);
      assert.ok(result.itemResults.every((item) => item.earned === 0 && !item.correct), exam.id);
    }
  });

  it("M42 removing any single answer from the model answers lowers totalEarned by exactly that item's points", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      for (const item of exam.items) {
        const answers: Answers = { ...model };
        delete answers[item.questionId];
        const result = scoreGrade1MockExam(exam, map, answers);
        assert.equal(result.totalEarned, 100 - item.points, exam.id + " " + item.questionId);
        const own = result.itemResults.find((entry) => entry.itemId === item.id);
        assert.equal(own?.earned, 0, exam.id + " " + item.questionId);
      }
    }
  });

  it("M43 itemResults follow exam.items order with max equal to item.points and correct equal to earned === max", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      const answers: Answers = {};
      exam.items.forEach((item, index) => {
        if (index % 2 === 0) answers[item.questionId] = model[item.questionId];
      });
      const result = scoreGrade1MockExam(exam, map, answers);
      assert.equal(result.itemResults.length, exam.items.length, exam.id);
      exam.items.forEach((item, index) => {
        const entry = result.itemResults[index];
        assert.equal(entry.itemId, item.id, exam.id);
        assert.equal(entry.questionId, item.questionId, exam.id);
        assert.equal(entry.subject, item.subject, exam.id);
        assert.equal(entry.max, item.points, exam.id);
        assert.equal(entry.earned, index % 2 === 0 ? item.points : 0, exam.id + " " + item.id);
        assert.equal(entry.correct, entry.earned === entry.max, exam.id + " " + item.id);
      });
    }
  });

  it("M44 multi-step calc partial credit equals floor(score.earned * points / score.max)", async () => {
    const map = await getQuestionMap();
    let checked = 0;
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      for (const item of exam.items) {
        const question = questionOf(map, item.questionId);
        if (question.kind !== "calc" || question.steps.length < 2) continue;
        const lastStep = question.steps[question.steps.length - 1];
        const submitted = {
          ...(model[item.questionId] as Record<string, CalculationSubmission | string>),
          [lastStep.id]: "987654321987",
        };
        const direct = scoreCalculationQuestion(submitted, question.steps);
        assert.ok(direct.earned > 0 && direct.earned < direct.max, "premise: partial credit for " + item.questionId);
        const result = scoreGrade1MockExam(exam, map, { ...model, [item.questionId]: submitted });
        const entry = result.itemResults.find((candidate) => candidate.itemId === item.id);
        assert.equal(entry?.earned, Math.floor((direct.earned * item.points) / direct.max), item.questionId);
        assert.equal(entry?.max, item.points);
        assert.equal(entry?.correct, false);
        checked += 1;
      }
    }
    assert.ok(checked >= 1, "at least one multi-step calc item must exist in the exam definitions");
  });

  it("M45 non-calc kinds are all-or-nothing: a wrong answer earns 0", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      for (const item of exam.items) {
        const question = questionOf(map, item.questionId);
        if (question.kind === "calc") continue;
        const result = scoreGrade1MockExam(exam, map, { ...model, [item.questionId]: wrongAnswer(question) });
        const entry = result.itemResults.find((candidate) => candidate.itemId === item.id);
        assert.equal(entry?.earned, 0, exam.id + " " + item.questionId + " " + question.kind);
        assert.equal(entry?.correct, false);
        assert.equal(result.totalEarned, 100 - item.points, exam.id + " " + item.questionId);

        if (question.kind === "cloze" && question.blanks.length >= 2) {
          const [first, ...rest] = question.blanks;
          const partial: Record<string, string> = { [first.id]: first.accepted[0] };
          for (const blank of rest) partial[blank.id] = "存在しない語句ゼロ";
          const half = scoreGrade1MockExam(exam, map, { ...model, [item.questionId]: partial });
          assert.equal(
            half.itemResults.find((candidate) => candidate.itemId === item.id)?.earned,
            0,
            exam.id + " " + item.questionId + " partially correct cloze",
          );
        }
      }
    }
  });

  it("M46 malformed answers (42, \"x\", null, {}) score 0 without throwing", async () => {
    const map = await getQuestionMap();
    const malformed: unknown[] = [42, "x", null, {}, undefined];
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      for (const value of malformed) {
        const all = Object.fromEntries(exam.items.map((item) => [item.questionId, value]));
        let result: ReturnType<typeof scoreGrade1MockExam> | undefined;
        assert.doesNotThrow(() => {
          result = scoreGrade1MockExam(exam, map, all);
        }, exam.id + " " + String(value));
        assert.equal(result?.totalEarned, 0, exam.id + " " + String(value));

        const first = exam.items[0];
        let mixed: ReturnType<typeof scoreGrade1MockExam> | undefined;
        assert.doesNotThrow(() => {
          mixed = scoreGrade1MockExam(exam, map, { ...model, [first.questionId]: value });
        });
        assert.equal(mixed?.totalEarned, 100 - first.points, exam.id + " " + String(value));
      }
    }
  });

  it("M47 answer keys that are not exam questionIds, including GRADE1_SESSION_META_KEY, are ignored", async () => {
    assert.equal(GRADE1_SESSION_META_KEY, "__g1");
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      const baseline = scoreGrade1MockExam(exam, map, model);
      const examIds = new Set(exam.items.map((item) => item.questionId));
      const outsider = GRADE1_QUESTION_IDS.find((id) => !examIds.has(id));
      assert.ok(outsider, "an id outside the exam must exist");
      const noisy: Answers = {
        ...model,
        [GRADE1_SESSION_META_KEY]: { parts: ["partA"], currentPart: "partA" },
        [outsider]: "x",
        "g1-no-such-question": 42,
        unrelated: { a: 1 },
      };
      assert.deepEqual(scoreGrade1MockExam(exam, map, noisy), baseline, exam.id);
      const emptyWithMeta = scoreGrade1MockExam(exam, map, {
        [GRADE1_SESSION_META_KEY]: { parts: ["partA", "partB"], currentPart: "partB" },
      });
      assert.equal(emptyWithMeta.totalEarned, 0, exam.id);
    }
  });

  it("M48 partA half mock returns only commercial and accounting itemResults with status incomplete and passed null", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      const result = scoreGrade1MockExam(exam, map, model, { completedParts: ["partA"] });
      const expectedItems = exam.items.filter(
        (item) => item.subject === "commercial" || item.subject === "accounting",
      );
      assert.equal(result.status, "incomplete", exam.id);
      assert.equal(result.passed, null, exam.id);
      assert.equal(result.failReason, null, exam.id);
      assert.deepEqual(
        result.itemResults.map((entry) => entry.itemId),
        expectedItems.map((item) => item.id),
        exam.id,
      );
      assert.ok(result.itemResults.every((entry) => entry.subject === "commercial" || entry.subject === "accounting"));
      assert.equal(result.totalEarned, 50, exam.id);
      assert.equal(result.totalMax, 50, exam.id);
      assert.equal(result.subjects[2].earned, 0, exam.id);
      assert.equal(result.subjects[3].earned, 0, exam.id);

      const partB = scoreGrade1MockExam(exam, map, model, { completedParts: ["partB"] });
      assert.ok(partB.itemResults.every((entry) => entry.subject === "industrial" || entry.subject === "costing"));
      assert.equal(partB.status, "incomplete", exam.id);
      assert.equal(partB.totalEarned, 50, exam.id);
    }
  });

  it("M49 throws Error naming the questionId when an in-scope question is missing from questionsById", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const target = exam.items[0];
      const without = new Map(map);
      without.delete(target.questionId);
      const model = buildGrade1ModelAnswers(exam, map);
      assert.throws(
        () => scoreGrade1MockExam(exam, without, model),
        (error: unknown) => error instanceof Error && error.message.includes(target.questionId),
        exam.id,
      );

      const outOfScope = exam.items.find((item) => item.subject === "industrial");
      assert.ok(outOfScope);
      const withoutPartB = new Map(map);
      withoutPartB.delete(outOfScope.questionId);
      assert.doesNotThrow(
        () => scoreGrade1MockExam(exam, withoutPartB, model, { completedParts: ["partA"] }),
        exam.id + " out-of-scope questions are not loaded",
      );
    }
  });

  it("M50 subject earned in the judgment equals the sum of itemResults.earned for that subject", async () => {
    const map = await getQuestionMap();
    for (const exam of GRADE1_MOCK_EXAMS) {
      const model = buildGrade1ModelAnswers(exam, map);
      const answers: Answers = {};
      exam.items.forEach((item, index) => {
        if (index % 3 !== 0) answers[item.questionId] = model[item.questionId];
      });
      const result = scoreGrade1MockExam(exam, map, answers);
      for (const subject of result.subjects) {
        assert.equal(subject.earned, sumBySubject(result.itemResults, subject.subject), exam.id + " " + subject.subject);
      }
      assert.equal(
        result.totalEarned,
        result.itemResults.reduce((sum, entry) => sum + entry.earned, 0),
        exam.id,
      );
    }
  });

  it("M51 toGrade1MockHistoryEntry maps a complete judgment to examId, at, four subject scores, totalEarned and boolean passed", async () => {
    const map = await getQuestionMap();
    const at = 1_800_000_000_000;
    const exam = GRADE1_MOCK_EXAMS[0];
    const perfect = scoreGrade1MockExam(exam, map, buildGrade1ModelAnswers(exam, map));
    assert.deepEqual(toGrade1MockHistoryEntry(exam.id, perfect, at), {
      examId: exam.id,
      at,
      scores: scores(25, 25, 25, 25),
      totalEarned: 100,
      passed: true,
    });
    const empty = scoreGrade1MockExam(exam, map, {});
    assert.deepEqual(toGrade1MockHistoryEntry(exam.id, empty, at), {
      examId: exam.id,
      at,
      scores: scores(0, 0, 0, 0),
      totalEarned: 0,
      passed: false,
    });
    const cutoff = judgeGrade1Mock(scores(25, 25, 10, 9));
    const entry = toGrade1MockHistoryEntry("custom", cutoff, 123);
    assert.deepEqual(entry, {
      examId: "custom",
      at: 123,
      scores: scores(25, 25, 10, 9),
      totalEarned: 69,
      passed: false,
    });
    assert.equal(typeof entry.passed, "boolean");
  });

  it("M52 toGrade1MockHistoryEntry throws for an incomplete judgment", () => {
    const half = judgeGrade1Mock({ commercial: 25, accounting: 25 }, { completedParts: ["partA"] });
    assert.equal(half.status, "incomplete");
    assert.throws(() => toGrade1MockHistoryEntry("any", half, 1), Error);
  });
});
