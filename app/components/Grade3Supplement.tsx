"use client";

import { useState } from "react";
import { GRADE3_LESSONS as lessons, type Grade3Lesson } from "../../lib/lessons-grade3";
import {
  GRADE3_COMPREHENSIVE_QUESTIONS as bank,
  type Grade3ComprehensiveQuestion,
} from "../../lib/grade3-comprehensive";
import type { LearningScore } from "../../lib/learning-types";
import type { LearningAttempt } from "../../lib/persistence";
import { scoreCalculationQuestion } from "../../lib/scoring-calculation";
import { scoreChoiceQuestion } from "../../lib/scoring-theory";
import { Grade3FullMockExam } from "./Grade3FullMockExam";
import { DiagramRenderer } from "./DiagramRenderer";

type Props = {
  completedLessons: string[];
  completed: string[];
  review: string[];
  onToggleLessonComplete: (id: string) => void;
  onRecordAttempt: (id: string, correct: boolean, details: Partial<LearningAttempt>) => void;
};

function Reader({ lesson, done, toggle }: { lesson: Grade3Lesson; done: boolean; toggle: () => void }) {
  const [picked, pick] = useState<number>();
  const quiz = lesson.miniQuiz;
  const correct = picked === quiz.answerIndex;
  return (
    <article className="lesson-reader">
      <div className="lesson-reader-head">
        <div className="lesson-reader-badges">
          <span className="freq-badge">出題頻度 {lesson.frequency}</span>
          <span className="time-badge">目安 {lesson.estimatedMinutes}分</span>
        </div>
        <h3 aria-live="polite">{lesson.title}</h3>
        <p className="lesson-summary">{lesson.summary}</p>
      </div>
      <section className="lesson-block">
        <h4>要点</h4>
        <ul className="lesson-points">
          {lesson.keyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>
      <section className="lesson-block">
        <h4>公式・計算ルール</h4>
        <dl className="formula-list">
          {lesson.formulas.map((f) => (
            <div key={f.label} className="formula-row">
              <dt>{f.label}</dt>
              <dd>{f.expression}</dd>
            </div>
          ))}
        </dl>
      </section>
      <DiagramRenderer spec={lesson.diagram} />
      <aside className="lesson-pitfall">
        <strong>間違えやすい点</strong>
        <p>{lesson.pitfall}</p>
      </aside>
      <section className="lesson-quiz">
        <h4>ミニチェック</h4>
        <p>{quiz.question}</p>
        <div className="mini-quiz-choices">
          {quiz.choices.map((choice, i) => (
            <button
              key={choice}
              aria-pressed={picked === i}
              className={`mini-quiz-btn ${picked === i ? (correct ? "is-correct" : "is-wrong") : ""}`}
              onClick={() => pick(i)}
            >
              {choice}
            </button>
          ))}
        </div>
        <div role="status">
          {picked !== undefined && (
            <p>
              <strong>{correct ? "正解" : "要確認"}</strong>　{quiz.explanation}
            </p>
          )}
        </div>
      </section>
      <div className="lesson-actions">
        <button aria-pressed={done} className={done ? "secondary-button" : "primary-button"} onClick={toggle}>
          {done ? "読了済み（解除する）" : "この単元を読了にする"}
        </button>
        <a className="secondary-button" href="#grade3-textbook">
          目次へ戻る
        </a>
      </div>
    </article>
  );
}

function Exercise({
  question: q,
  record,
}: {
  question: Grade3ComprehensiveQuestion;
  record: Props["onRecordAttempt"];
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState<LearningScore>();
  function grade() {
    if (score) return;
    const result =
      q.kind === "choice"
        ? scoreChoiceQuestion(answers.choice, q.correctChoiceId, 2)
        : scoreCalculationQuestion(answers, q.steps);
    setScore(result);
    const wrong = result.fields.find((f) => !f.correct);
    record(q.id, result.correct, {
      earned: result.earned,
      max: result.max,
      reason: wrong?.reason ?? "correct",
      firstWrongStepId: q.kind === "calc" ? wrong?.id : undefined,
    });
    requestAnimationFrame(() => document.getElementById("g3-result")?.focus());
  }
  return (
    <article className="lesson-reader">
      <div className="lesson-reader-head">
        <h3 aria-live="polite">{q.label}</h3>
        <p>{q.prompt}</p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          grade();
        }}
      >
        {q.kind === "choice" ? (
          q.choices.map((c) => (
            <label key={c.id} className="g1-choice">
              <input
                type="radio"
                name="g3-choice"
                required
                disabled={!!score}
                checked={answers.choice === c.id}
                onChange={() => setAnswers({ choice: c.id })}
              />
              {c.text}
            </label>
          ))
        ) : (
          <>
            <strong>解答欄（円）</strong>
            {q.steps.map(({ id, label, spec, formula }, i) => {
              const field = score?.fields[i];
              return (
                <div className="g1-step" key={id}>
                  <label>
                    {i + 1}. {label}
                    <input
                      inputMode="numeric"
                      value={answers[id] ?? ""}
                      readOnly={!!score}
                      aria-invalid={field && !field.correct}
                      aria-describedby={field ? "g3-" + id : undefined}
                      onChange={(e) => setAnswers({ ...answers, [id]: e.target.value })}
                    />
                  </label>
                  {field && (
                    <p id={"g3-" + id}>
                      <strong>
                        {field.correct
                          ? "正解"
                          : field.reason === "carry-forward"
                            ? "前の誤答を引き継いでいます"
                            : field.reason === "unanswered"
                              ? "未入力"
                              : field.reason === "invalid-number"
                                ? "数値の形式を確認"
                                : "不正解"}
                      </strong>
                      　{formula} ＝ {Number(spec.expected).toLocaleString("ja-JP")}円
                    </p>
                  )}
                </div>
              );
            })}
          </>
        )}
        {!score && (
          <button
            className="primary-button"
            type="submit"
            disabled={!Object.values(answers).some((v) => v.trim())}
          >
            答え合わせ
          </button>
        )}
      </form>
      {score && (
        <>
          <div
            role="status"
            tabIndex={-1}
            id="g3-result"
            className={`feedback ${score.correct ? "is-correct" : "is-wrong"}`}
          >
            <strong>
              {score.correct ? "正解" : "要確認"}　{score.earned} / {score.max}点
            </strong>
            {q.kind === "choice" && <p>正答　{q.choices.find((c) => c.id === q.correctChoiceId)?.text}</p>}
            <p>{q.explanation}</p>
          </div>
          <DiagramRenderer spec={q.diagram} />
          <div className="lesson-actions">
            <button
              className="secondary-button"
              onClick={() => {
                setScore(undefined);
                requestAnimationFrame(() =>
                  document.querySelector<HTMLInputElement>("#grade3-exercises input:not([readonly])")?.focus(),
                );
              }}
            >
              解き直す
            </button>
            <a className="secondary-button" href="#grade3-exercises">
              問題選択へ
            </a>
          </div>
        </>
      )}
    </article>
  );
}

const filters = { all: "すべて", q2: "第2問", q3: "第3問" } as const;
export function Grade3Supplement({
  completedLessons,
  completed,
  review,
  onToggleLessonComplete,
  onRecordAttempt,
}: Props) {
  const [lesson, selectLesson] = useState(lessons[0]);
  const [filter, setFilter] = useState<keyof typeof filters>("all");
  const [questionId, selectQuestion] = useState(bank[0].id);
  const visible = bank.filter((q) => filter === "all" || q.section === filter);
  const question = visible.find((q) => q.id === questionId) ?? visible[0];
  return (
    <>
      <section id="grade3-textbook" className="content-section g3-study" aria-labelledby="g3-book">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              読了 {lessons.filter((l) => completedLessons.includes(l.id)).length} / {lessons.length}
            </p>
            <h2 id="g3-book">3級 要点テキスト＆図解（全{lessons.length}単元）</h2>
          </div>
          <a className="secondary-button" href="#grade3-exercises">
            総合演習へ
          </a>
        </div>
        <div className="textbook-layout">
          <nav className="lesson-toc" aria-label="3級の目次">
            {lessons.map((l) => (
              <button
                key={l.id}
                aria-current={l === lesson ? "true" : undefined}
                className={`lesson-toc-item ${l === lesson ? "is-active" : ""}`}
                onClick={() => selectLesson(l)}
              >
                <span className="lesson-toc-meta">
                  第{l.order}単元　{l.estimatedMinutes}分
                  {completedLessons.includes(l.id) && <span className="done-badge">読了</span>}
                </span>
                <strong>{l.title}</strong>
              </button>
            ))}
          </nav>
          <Reader
            key={lesson.id}
            lesson={lesson}
            done={completedLessons.includes(lesson.id)}
            toggle={() => onToggleLessonComplete(lesson.id)}
          />
        </div>
      </section>
      <section id="grade3-exercises" className="content-section g3-study" aria-labelledby="g3-drill">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              正解済み {bank.filter((q) => completed.includes(q.id)).length} / {bank.length}
            </p>
            <h2 id="g3-drill">3級 第2問・第3問 総合演習（全{bank.length}問）</h2>
          </div>
          <a className="secondary-button" href="#grade3-full-mock">100点模試へ</a>
        </div>
        <div className="subject-filter-bar" role="group" aria-label="総合演習の絞り込み">
          {(["all", "q2", "q3"] as const).map((key) => (
            <button
              key={key}
              aria-pressed={filter === key}
              className={`filter-pill ${filter === key ? "is-active" : ""}`}
              onClick={() => {
                setFilter(key);
                selectQuestion(
                  key === "all" || key === question.section
                    ? question.id
                    : bank.find((q) => q.section === key)!.id,
                );
              }}
            >
              {filters[key]}
            </button>
          ))}
        </div>
        <label>
          問題選択
          <select value={question.id} onChange={(e) => selectQuestion(e.target.value)}>
            {visible.map((q) => (
              <option key={q.id} value={q.id}>
                {filters[q.section]}・{q.id.slice(-2)}　{q.label}
                {review.includes(q.id) ? "（要復習）" : completed.includes(q.id) ? "（正解済み）" : ""}
              </option>
            ))}
          </select>
        </label>
        <Exercise key={question.id} question={question} record={onRecordAttempt} />
      </section>
      <section id="grade3-full-mock" className="content-section g3-study" aria-labelledby="g3-mock-title">
        <Grade3FullMockExam />
      </section>
    </>
  );
}
