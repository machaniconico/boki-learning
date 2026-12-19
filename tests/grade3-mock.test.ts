import assert from "node:assert/strict";
import test from "node:test";
import {
  GRADE3_MOCK_EXAMS as exams, scoreGrade3MockExam as score,
  type Grade3ExamAnswers, type Grade3MockExamDefinition,
} from "../lib/mock-grade3.ts";
import { getQuestion } from "../lib/questions.ts";
import { normalizeNumericAnswer } from "../lib/numeric.ts";

function answers(exam: Grade3MockExamDefinition, journals = 15, second = 5, third = 7): Grade3ExamAnswers {
  return {
    journals: Object.fromEntries(exam.section1JournalIds.slice(0, journals).map(id => [id, getQuestion(id)!.expected])),
    numerics: Object.fromEntries([...exam.section2Items.slice(0, second), ...exam.section3Items.slice(0, third)]
      .map(item => [item.id, String(item.expectedNumber)])),
  };
}

test("全2回の出題範囲・ID・配点", () => {
  assert.deepEqual(exams.map(e => e.id), ["g3-mock-01", "g3-mock-02"]);
  const ids = new Set<string>();
  for (const exam of exams) {
    assert.equal(exam.timeLimitSeconds, 3600);
    assert.equal(exam.passingScore, 70);
    assert.equal(exam.section1JournalIds.length, 15);
    for (const id of exam.section1JournalIds) {
      assert.match(id, /^q(?:[1-9]|[1-6]\d|70)$/);
      assert.ok(getQuestion(id));
      assert.ok(!ids.has(id), id);
      ids.add(id);
    }
    assert.equal(exam.section2Items.length, 5);
    assert.equal(exam.section3Items.length, 7);
    for (const item of [...exam.section2Items, ...exam.section3Items]) {
      assert.ok(item.id && !ids.has(item.id), item.id);
      ids.add(item.id);
      assert.ok(Number.isSafeInteger(item.expectedNumber));
      assert.equal(item.points, exam.section2Items.includes(item) ? 4 : 5);
    }
    const result = score(exam, answers(exam));
    assert.deepEqual(result.sections.map(s => [s.id, s.max, s.earned]),
      [["sec1",45,45], ["sec2",20,20], ["sec3",35,35]]);
    assert.equal(result.totalMax, 100);
    for (const section of result.sections) {
      for (const field of section.fields) assert.ok(field.correct && field.explanation.trim());
    }
  }
});

test("全24問の金額を再計算し、B/Sは負債と純資産からも検算する", () => {
  const [a, b] = exams;
  assert.deepEqual(a.section2Items.map(q => q.expectedNumber), [
    20000+45000-3000-50000, 64000+90000-30000-55000, 4280+1760+3960, 85000+120000-70000, 159000-96000+72000,
  ]);
  const average = (40*500+60*600)/100;
  assert.deepEqual(b.section2Items.map(q => q.expectedNumber), [
    40*500+30*600, 70*average, 30*average+30*640, 84000-24000, 96000/4,
  ]);
  const cost = 80000+520000-100000;
  const provision = 150000*2/100;
  const depreciation = 300000/5;
  const prepaid = 24000*6/12;
  const gross = 900000-cost;
  const profit = gross-120000-(24000-prepaid)-(provision-1000)-depreciation;
  const assets = 200000+150000-provision+100000+300000-60000-depreciation+prepaid;
  assert.equal(assets, 100000+333000+profit);
  assert.deepEqual(a.section3Items.map(q => q.expectedNumber),
    [cost, provision-1000, depreciation, prepaid, gross, profit, assets]);

  const cost2 = 110000+690000-90000;
  const provision2 = 200000*3/100;
  const accumulated = 72000+480000/10;
  const interest = 300000*4/100*6/12;
  const expenses = 180000+10000+36000-12000+provision2-4000+accumulated-72000;
  const profit2 = 1100000-cost2-expenses-interest;
  const assets2 = 340000+200000-provision2+90000+480000-accumulated+12000;
  assert.equal(assets2, 160000+300000+10000+interest+400000+profit2);
  assert.deepEqual(b.section3Items.map(q => q.expectedNumber),
    [cost2, provision2, accumulated, interest, expenses, profit2, assets2]);
});

for (const exam of exams) {
  test(exam.id + " 満点・未回答・合格境界", () => {
    for (const [input, points, passed] of [
      [answers(exam), 100, true],
      [{ journals: {}, numerics: {} }, 0, false],
      [answers(exam, 15, 5, 1), 70, true],
      [answers(exam, 15, 1, 4), 69, false],
    ] as const) {
      const result = score(exam, input);
      assert.equal(result.totalMax, 100);
      assert.equal(result.totalScore, points);
      assert.equal(result.passed, passed);
      assert.equal(result.sections.flatMap(s => s.fields).length, 27);
    }
    assert.equal(score({ ...exam, passingScore: 71 }, answers(exam, 15, 5, 1)).passed, false);
  });
}

test("数値の正規化と採点", () => {
  const exam = exams[0];
  const id = exam.section2Items[0].id;
  for (const [raw, parsed] of [
    ["１２,０００", 12000], ["　1 2， 000 ", 12000], ["－１２,０００", -12000],
    ["abc", null], ["", null], ["   ", null], ["NaN", null], [NaN, null], ["11999", 11999],
  ] as const) {
    assert.equal(normalizeNumericAnswer(String(raw)), parsed);
    const result = score(exam, { journals: {}, numerics: { [id]: raw as string } });
    assert.equal(result.totalScore, parsed === 12000 ? 4 : 0);
    assert.equal(result.sections[1].fields[0].correct, parsed === 12000);
  }
});

test("ビルド済みSSRに3級100点模試の見出しと両回を表示", async () => {
  const { default: worker } = await import(new URL("../dist/server/index.js", import.meta.url).href);
  const response = await worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200);
  const html = (await response.text()).replace(/<!--.*?-->/g, "");
  const section = html.match(/<section[^>]*id="grade3-full-mock"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(section, /<h2[^>]*>日商簿記3級 本試験形式 100点模擬試験（全2回）<\/h2>/);
  for (const exam of exams) assert.ok(section.includes(exam.title));
});
