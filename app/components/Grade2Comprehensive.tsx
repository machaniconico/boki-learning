"use client";

import { useState } from "react";
import {
  GRADE2_COMPREHENSIVE_QUESTIONS as bank,
  type Grade2ComprehensiveQuestion,
} from "../../lib/grade2-comprehensive";
import type { LearningAttempt } from "../../lib/persistence";
import { scoreCalculationQuestion, type CalculationScoreResult } from "../../lib/scoring-calculation";
import { DiagramRenderer } from "./DiagramRenderer";
import { BokiDiagram } from "./Diagrams";

const filters = { all: "すべて", q2: "第2問", q3: "第3問", q4: "第4問(2)", q5: "第5問" };
type Filter = keyof typeof filters;
type Props = {
  completed: string[];
  review: string[];
  onQuestionChange: (id: string) => void;
  onRecordAttempt: (id: string, correct: boolean, details?: Partial<LearningAttempt>) => void;
};

function focusStep(id: string) {
  requestAnimationFrame(() => document.getElementById("g2-step-" + id)?.focus());
}

function Exercise({
  question,
  record,
  next,
}: {
  question: Grade2ComprehensiveQuestion;
  record: Props["onRecordAttempt"];
  next: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState<CalculationScoreResult>();
  const { steps, id } = question;
  const firstWrong = steps.find((step) => step.id === score?.firstWrongStepId);

  function grade() {
    if (score) return;
    const result = scoreCalculationQuestion(answers, steps);
    setScore(result);
    record(id, result.correct, {
      earned: result.earned,
      max: result.max,
      firstWrongStepId: result.firstWrongStepId ?? undefined,
      reason: result.fields.find((field) => !field.correct)?.reason ?? "correct",
    });
    requestAnimationFrame(() => document.getElementById("g2-result")?.focus());
  }

  return (
    <article className="lesson-reader">
      <header className="lesson-reader-head">
        <h3 aria-live="polite">
          {filters[question.section]}　{question.label}
        </h3>
        <p>{question.prompt}</p>
      </header>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          grade();
        }}
      >
        <strong>解答欄（円）</strong>
        {steps.map((step, index) => {
          const field = score?.fields[index];
          return (
            <div className="g1-step" key={step.id}>
              <label>
                {index + 1}. {step.label}
                <input
                  id={"g2-step-" + step.id}
                  inputMode={question.section === "q5" ? "text" : "numeric"}
                  autoComplete="off"
                  readOnly={!!score}
                  aria-invalid={field && !field.correct}
                  aria-describedby={field ? "g2-feedback-" + step.id : undefined}
                  value={answers[step.id] ?? ""}
                  onChange={(event) => setAnswers({ ...answers, [step.id]: event.target.value })}
                />
              </label>
              {field && (
                <p id={"g2-feedback-" + step.id}>
                  <strong>
                    {field.correct
                      ? "正解"
                      : field.reason === "carry-forward"
                        ? "前の誤答を引き継いでいます。計算手順は合っています。"
                        : field.reason === "unanswered"
                          ? "未入力"
                          : field.reason === "invalid-number"
                            ? "整数で入力してください"
                            : field.reason === "sign"
                              ? "符号を確認"
                              : "不正解"}
                  </strong>
                  　{step.formula} ＝ {Number(step.spec.expected).toLocaleString("ja-JP")}円
                </p>
              )}
            </div>
          );
        })}
        {!score && (
          <button className="primary-button" disabled={!Object.values(answers).some((a) => a.trim())}>
            答え合わせ
          </button>
        )}
      </form>
      {score && (
        <>
          <div
            className={`feedback ${score.correct ? "is-correct" : "is-wrong"}`}
            id="g2-result"
            tabIndex={-1}
            role="status"
          >
            <strong>
              {score.correct ? "全問正解" : "要復習"}　{score.earned} / {score.max} 点
            </strong>
            {firstWrong && <p>最初に確認する欄は「{firstWrong.label}」です。</p>}
            <p>{question.explanation}</p>
            <p>
              <b>注意点</b>　{question.pitfall}
            </p>
          </div>
          {id === "g2-q5-02" && <BokiDiagram type="schlatter" />}
          <DiagramRenderer spec={question.diagram} />
          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setScore(undefined);
                if (!firstWrong) setAnswers({});
                focusStep(firstWrong?.id ?? steps[0].id);
              }}
            >
              {firstWrong ? "誤答を直す" : "もう一度解く"}
            </button>
            <button type="button" className="primary-button" onClick={next}>
              次の問題へ
            </button>
          </div>
        </>
      )}
    </article>
  );
}

export function Grade2Comprehensive({ completed, review, onRecordAttempt, onQuestionChange }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, select] = useState(bank[0].id);
  const visible = bank.filter((q) => filter === "all" || q.section === filter);
  const current = visible.find((q) => q.id === selected) ?? visible[0];

  function choose(id: string) {
    select(id);
    onQuestionChange(id);
  }

  return (
    <section
      id="grade2-comprehensive"
      className="content-section g2-study"
      aria-labelledby="g2-comprehensive-title"
      onFocus={() => onQuestionChange(current.id)}
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">GRADE 2 PRACTICE</p>
          <h2 id="g2-comprehensive-title">2級 総合計算演習</h2>
        </div>
        <span className="count-badge">
          正解済み {visible.filter((q) => completed.includes(q.id)).length} / {visible.length} 問
        </span>
      </div>
      <div className="subject-filter-bar" role="group" aria-label="大問フィルタ">
        {(Object.keys(filters) as Filter[]).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === filter}
            className={`filter-pill ${key === filter ? "is-active" : ""}`}
            onClick={() => {
              setFilter(key);
              if (key !== "all" && key !== current.section) choose(bank.find((q) => q.section === key)!.id);
            }}
          >
            {filters[key]}
          </button>
        ))}
      </div>
      <label>
        問題を選択
        <select value={current.id} onChange={(event) => choose(event.target.value)}>
          {visible.map((q) => (
            <option key={q.id} value={q.id}>
              {filters[q.section]}-{q.id.slice(-2)}　
              {review.includes(q.id) ? "要復習" : completed.includes(q.id) ? "正解済み" : "未解答"}　{q.label}
            </option>
          ))}
        </select>
      </label>
      <Exercise
        key={current.id}
        question={current}
        record={onRecordAttempt}
        next={() => {
          choose(visible[(visible.indexOf(current) + 1) % visible.length].id);
          requestAnimationFrame(() =>
            document.querySelector<HTMLSelectElement>("#grade2-comprehensive select")?.focus(),
          );
        }}
      />
    </section>
  );
}
