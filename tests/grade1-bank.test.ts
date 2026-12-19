import assert from "node:assert/strict";
import test from "node:test";
import { describeDiagram, diagramTable, validateDiagram, type DiagramSpec } from "../lib/diagram-spec.ts";
import {
  GRADE1_LESSON_IDS, GRADE1_QUESTION_COUNTS, GRADE1_QUESTION_IDS,
  grade1QuestionLoaders, loadAllGrade1Lessons, loadAllGrade1Questions,
} from "../lib/grade1/catalog.ts";
import { buildGrade1ModelAnswers, GRADE1_MOCK_EXAMS, scoreGrade1MockExam } from "../lib/grade1/mock.ts";
import { GRADE1_ALL_ACCOUNTS, GRADE1_TOPICS } from "../lib/grade1/types.ts";
import { questions } from "../lib/questions.ts";
import { GRADE2_ALL_ACCOUNTS, grade2Questions } from "../lib/questions-grade2.ts";
import { scoreJournalEntry } from "../lib/scoring.ts";
import { scoreCalculationQuestion } from "../lib/scoring-calculation.ts";
import { normalizeTheoryAnswer, scoreChoiceQuestion, scoreClozeQuestion, scoreTrueFalseQuestion } from "../lib/scoring-theory.ts";

const bank = await loadAllGrade1Questions();
const lessons = await loadAllGrade1Lessons();

function unique(values: string[], label: string) {
  assert.ok(values.every(value => value.trim()), label);
  assert.equal(new Set(values).size, values.length, label);
}

test("1級224問のID・科目別ローダー・既存級との非衝突", async () => {
  const ids = bank.map(q => q.id);
  assert.equal(ids.length, 224);
  unique(ids, "問題ID");
  assert.deepEqual(ids, GRADE1_QUESTION_IDS);
  const existing = new Set([...questions, ...grade2Questions].map(q => q.id));
  assert.deepEqual(GRADE1_QUESTION_COUNTS, { commercial: 67, accounting: 59, industrial: 46, costing: 52 });
  const calcCounts = { commercial: 11, accounting: 9, industrial: 9, costing: 11 };
  const prefixes = { commercial: "com", accounting: "acc", industrial: "ind", costing: "cost" };
  for (const subject of Object.keys(prefixes) as (keyof typeof prefixes)[]) {
    const loaded = await grade1QuestionLoaders[subject]();
    assert.equal(loaded.length, GRADE1_QUESTION_COUNTS[subject]);
    assert.deepEqual(loaded, bank.filter(q => q.subject === subject));
    assert.equal(loaded.filter(q => q.kind === "calc").length, calcCounts[subject]);
    for (const q of loaded) {
      assert.equal(q.grade, "1", q.id);
      assert.ok(!existing.has(q.id), q.id);
      assert.ok(GRADE1_TOPICS.find(t => t.key === q.topic)?.subjects.includes(subject), q.id);
      const kind = q.kind === "journal" ? "j" : q.kind === "calc" ? "c" : "t";
      assert.match(q.id, new RegExp(`^g1-${prefixes[subject]}-${kind}[0-9]{2}$`));
    }
  }
});

test("1級の全34トピックにそれぞれ3問以上の演習がある", () => {
  for (const { key } of GRADE1_TOPICS) {
    assert.ok(bank.filter(q => q.topic === key).length >= 3, key);
  }
});

test("1級34単元は全トピックを網羅し、カタログと一致する", () => {
  const ids = lessons.map(l => l.id);
  assert.equal(ids.length, 34);
  assert.equal(GRADE1_TOPICS.length, 34);
  assert.equal(new Set(lessons.map(l => l.topic)).size, 34);
  assert.deepEqual(lessons.map(l => l.order), ids.map((_, i) => i + 1));
  unique(ids, "単元ID");
  assert.deepEqual(ids, GRADE1_LESSON_IDS);
  assert.deepEqual(new Set(lessons.map(l => l.topic)), new Set(GRADE1_TOPICS.map(t => t.key)));
  for (const lesson of lessons) {
    const topic = GRADE1_TOPICS.find(t => t.key === lesson.topic);
    assert.equal(topic?.domain, lesson.domain, lesson.id);
    assert.ok(topic?.subjects.includes(lesson.subject), lesson.id);
    const { choices, answerIndex } = lesson.miniQuiz;
    assert.equal(choices.length, 3, lesson.id);
    assert.ok(lesson.miniQuiz.question.trim() && lesson.miniQuiz.explanation.trim(), lesson.id);
    assert.ok(lesson.summary.trim() && lesson.pitfall.trim(), lesson.id);
    if (lesson.order > (lesson.domain === "financial" ? 8 : 26)) {
      assert.ok(lesson.keyPoints.length >= 3 && lesson.keyPoints.length <= 4, lesson.id);
      assert.ok(lesson.formulas.length >= 2 && lesson.formulas.length <= 3, lesson.id);
    }
    unique(choices.map(normalizeTheoryAnswer), lesson.id);
    assert.ok(choices[answerIndex], lesson.id);
  }
});

test("勘定科目は重複なく2級を包含し、仕訳84問は貸借一致・自己正答", () => {
  unique(GRADE1_ALL_ACCOUNTS, "勘定科目");
  const accounts = new Set(GRADE1_ALL_ACCOUNTS);
  for (const account of GRADE2_ALL_ACCOUNTS) assert.ok(accounts.has(account), account);
  const journals = bank.filter(q => q.kind === "journal");
  assert.equal(journals.length, 84);
  for (const { id, expected } of journals) {
    const totals = { debit: 0n, credit: 0n };
    for (const line of expected) {
      assert.ok(accounts.has(line.account), id + " " + line.account);
      assert.ok(BigInt(line.amount) > 0n, id);
      totals[line.side] += BigInt(line.amount);
    }
    assert.equal(totals.debit, totals.credit, id);
    assert.ok(scoreJournalEntry(expected, expected).correct, id);
  }
});

test("理論100問の選択肢・訂正文・空欄対応と自己正答", () => {
  const theory = bank.filter(q => q.kind !== "journal" && q.kind !== "calc");
  assert.equal(theory.length, 100);
  for (const q of theory) {
    switch (q.kind) {
      case "choice": {
        assert.ok(q.choices.length >= 2, q.id);
        unique(q.choices.map(c => c.id), q.id);
        unique(q.choices.map(c => normalizeTheoryAnswer(c.text)), q.id);
        const answer = q.choices.find(c => c.id === q.correctChoiceId);
        assert.ok(answer, q.id);
        assert.ok(scoreChoiceQuestion(answer.id, q.correctChoiceId, 2).correct, q.id);
        break;
      }
      case "truefalse":
        if (!q.answer) assert.ok(q.correction.trim(), q.id);
        assert.ok(scoreTrueFalseQuestion(q.answer, q.answer, 2, q.correction).correct, q.id);
        break;
      case "cloze": {
        const placeholders = Array.from(q.text.matchAll(/\{\{([^{}]+)\}\}/g), match => match[1]);
        const ids = q.blanks.map(b => b.id);
        assert.ok(ids.length > 0, q.id);
        unique(ids, q.id);
        assert.deepEqual(placeholders.sort(), ids.sort(), q.id);
        const answers = Object.fromEntries(q.blanks.map(b => [b.id, b.accepted[0]]));
        assert.ok(scoreClozeQuestion(answers, q.blanks).correct, q.id);
        break;
      }
    }
  }
});

test("計算40問のステップ・自己正答・図解の有無", () => {
  const calculations = bank.filter(q => q.kind === "calc");
  assert.equal(calculations.length, 40);
  for (const { id, steps, explanation } of calculations) {
    assert.ok(steps.length >= 2, id);
    unique(steps.map(step => step.id), id);
    const answers = Object.fromEntries(steps.map(step => [step.id, step.spec.expected]));
    assert.ok(scoreCalculationQuestion(answers, steps).correct, id);
    assert.ok(explanation.diagram, id);
  }
});

function checkDiagram(spec: DiagramSpec, id: string) {
  assert.ok(spec, id);
  assert.deepEqual(validateDiagram(spec), [], id);
  assert.ok(describeDiagram(spec).trim(), id);
  const { headers, rows } = diagramTable(spec);
  assert.ok(headers.length && rows.length, id);
  for (const row of rows) assert.equal(row.length, headers.length, id);
}

test("問題解説と全単元の図解は検算を通り、説明と矩形の表を持つ", () => {
  for (const { id, explanation } of bank) {
    if (explanation.diagram) checkDiagram(explanation.diagram, id);
  }
  for (const { id, diagram } of lessons) checkDiagram(diagram, id);
});

test("1級本試験形式模試は第1回から第3回まであり、全60問が重複しない", () => {
  assert.deepEqual(GRADE1_MOCK_EXAMS.map(exam => exam.id), ["g1-mock-01", "g1-mock-02", "g1-mock-03"]);
  const ids = GRADE1_MOCK_EXAMS.flatMap(exam => exam.items.map(item => item.questionId));
  assert.equal(ids.length, 60);
  unique(ids, "模試の問題ID");
});

test("1級本試験形式模試は全3回とも模範解答で全科目25点、合計100点で合格する", () => {
  const bankById = new Map(bank.map(question => [question.id, question]));
  for (const exam of GRADE1_MOCK_EXAMS) {
    const answers = buildGrade1ModelAnswers(exam, bankById);
    const result = scoreGrade1MockExam(exam, bankById, answers);
    assert.equal(result.totalEarned, 100, exam.id);
    assert.equal(result.totalMax, 100, exam.id);
    assert.equal(result.passed, true, exam.id);
    assert.deepEqual(result.subjects.map(subject => subject.earned), [25, 25, 25, 25], exam.id);
  }
});
