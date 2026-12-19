"use client";

import { useState } from "react";
import { GRADE1_SUBJECT_LABELS as labels } from "../../lib/learning-types";
import type { scoreGrade1MockExam } from "../../lib/grade1/mock";
import type { Grade1Question } from "../../lib/grade1/types";
import { ExplanationPanel } from "./ExplanationPanel";
import { SubjectRow } from "./Grade1Readiness";

export type MockResult = ReturnType<typeof scoreGrade1MockExam>;

export function Grade1MockResult({
  result,
  questions,
  onReview,
  onReset,
}: {
  result: MockResult;
  questions: ReadonlyMap<string, Grade1Question>;
  onReview: (q: Grade1Question) => void;
  onReset: () => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const { passed, status, failReason, cutoffSubjects, itemResults } = result;
  const taken = new Set(itemResults.map((item) => item.subject));
  const rows = [...result.subjects].sort(
    (a, b) => Number(cutoffSubjects.includes(b.subject)) - Number(cutoffSubjects.includes(a.subject)),
  );
  const weakest = rows.filter((row) => taken.has(row.subject)).sort((a, b) => a.earned - b.earned)[0];
  const retry = itemResults.find((item) => item.subject === weakest.subject && !item.correct);
  return (
    <section className="g1-paper g1-report">
      <h2 tabIndex={-1} id="g1-mock-heading">
        模試結果
      </h2>
      <p className="g1-total">
        {result.totalEarned} / {result.totalMax}点
      </p>
      <h3>{status === "incomplete" ? "半回模試のため合否判定なし" : passed === true ? "合格" : "不合格"}</h3>
      {(failReason === "both" || failReason === "total") && <p>合計70点未満</p>}
      {!!cutoffSubjects.length && (
        <p className="g1-alert">足切り　{cutoffSubjects.map((s) => labels[s]).join("・")}</p>
      )}
      <div>
        <p className="g1-meta">各科目25点満点。縦線は足切り基準の10点です。</p>
        {rows.map(({ subject, earned, meetsCutoff }) => (
          <SubjectRow
            key={subject}
            subject={subject}
            score={taken.has(subject) ? earned : undefined}
            status={!taken.has(subject) ? "未受験" : meetsCutoff ? "基準達成" : "足切り"}
            tone={!taken.has(subject) ? undefined : meetsCutoff ? "safe" : "danger"}
          />
        ))}
      </div>
      <div className="g1-actions">
        {retry && (
          <button className="primary-button" onClick={() => onReview(questions.get(retry.questionId)!)}>
            {labels[weakest.subject]}を復習する
          </button>
        )}
        <button className="line-button" onClick={onReset}>
          模試選択に戻る
        </button>
      </div>
      <h3>設問別の得点と解説</h3>
      {itemResults.map(({ itemId, questionId, subject, earned, max, correct }, i) => {
        const q = questions.get(questionId)!;
        return (
          <details
            key={itemId}
            className="g1-breakdown"
            onToggle={(event) => {
              const open = event.currentTarget.open;
              setExpanded((ids) => (open ? [...ids, itemId] : ids.filter((id) => id !== itemId)));
            }}
          >
            <summary>
              問{i + 1}　{labels[subject]}　{q.label}　
              <b>
                {earned} / {max}点　{correct ? "正解" : "要復習"}
              </b>
            </summary>
            {expanded.includes(itemId) && (
              <>
                <p>{q.kind === "cloze" ? q.text.replace(/\{\{[^{}]+\}\}/g, "［　］") : q.prompt}</p>
                <ExplanationPanel subject={subject} explanation={q.explanation} />
                <button className="line-button" onClick={() => onReview(q)}>
                  この問題を解き直す
                </button>
              </>
            )}
          </details>
        );
      })}
    </section>
  );
}
