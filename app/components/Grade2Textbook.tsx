"use client";

import { useState } from "react";
import {
  GRADE2_LESSONS,
  type Grade2Lesson,
} from "../../lib/lessons-grade2";
import type { Grade2CategoryKey, Grade2Subject } from "../../lib/questions-grade2";
import { BokiDiagram } from "./Diagrams";

type Grade2TextbookProps = {
  completedLessons: string[];
  onToggleLessonComplete: (lessonId: string) => void;
  onJumpToCategoryDrill: (category: Grade2CategoryKey) => void;
};

export function Grade2Textbook({
  completedLessons,
  onToggleLessonComplete,
  onJumpToCategoryDrill,
}: Grade2TextbookProps) {
  const [subjectFilter, setSubjectFilter] = useState<"all" | Grade2Subject>("all");
  const [selectedId, setSelectedId] = useState<string>(GRADE2_LESSONS[0].id);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  const completedSet = new Set(completedLessons);
  const filteredLessons =
    subjectFilter === "all"
      ? GRADE2_LESSONS
      : GRADE2_LESSONS.filter((lesson) => lesson.subject === subjectFilter);

  const activeLesson: Grade2Lesson =
    filteredLessons.find((l) => l.id === selectedId) ?? filteredLessons[0] ?? GRADE2_LESSONS[0];

  const isCompleted = completedSet.has(activeLesson.id);
  const completionRate = Math.round((completedLessons.length / GRADE2_LESSONS.length) * 100);

  const selectLesson = (id: string) => {
    setSelectedId(id);
    setQuizChoice(null);
  };

  return (
    <section className="content-section grade2-textbook" id="grade2-textbook" aria-labelledby="g2-textbook-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">TEXTBOOK &amp; DIAGRAMS</p>
          <h2 id="g2-textbook-title">日商簿記2級 要点テキスト＆図解</h2>
        </div>
        <div className="textbook-progress-chip">
          読了 {completedLessons.length} / {GRADE2_LESSONS.length} 単元（{completionRate}%）
        </div>
      </div>

      <div className="subject-filter-bar" role="group" aria-label="テキスト科目フィルタ">
        <button
          type="button"
          className={`filter-pill ${subjectFilter === "all" ? "is-active" : ""}`}
          aria-pressed={subjectFilter === "all"}
          onClick={() => setSubjectFilter("all")}
        >
          すべて（{GRADE2_LESSONS.length}単元）
        </button>
        <button
          type="button"
          className={`filter-pill ${subjectFilter === "commercial" ? "is-active" : ""}`}
          aria-pressed={subjectFilter === "commercial"}
          onClick={() => setSubjectFilter("commercial")}
        >
          商業簿記（{GRADE2_LESSONS.filter(l => l.subject === "commercial").length}単元・60点）
        </button>
        <button
          type="button"
          className={`filter-pill is-industrial ${subjectFilter === "industrial" ? "is-active" : ""}`}
          aria-pressed={subjectFilter === "industrial"}
          onClick={() => setSubjectFilter("industrial")}
        >
          工業簿記（{GRADE2_LESSONS.filter(l => l.subject === "industrial").length}単元・40点）
        </button>
      </div>

      <div className="textbook-layout">
        <nav className="lesson-toc" aria-label="単元一覧">
          {filteredLessons.map((lesson) => {
            const active = lesson.id === activeLesson.id;
            const done = completedSet.has(lesson.id);
            return (
              <button
                type="button"
                key={lesson.id}
                className={`lesson-toc-item ${active ? "is-active" : ""} ${
                  lesson.subject === "industrial" ? "is-industrial" : ""
                }`}
                aria-current={active ? "true" : undefined}
                onClick={() => selectLesson(lesson.id)}
              >
                <span className="lesson-toc-meta">
                  <span className={`subject-tag ${lesson.subject}`}>
                    {lesson.subject === "commercial" ? "商業" : "工業"}
                  </span>
                  <span className="freq-badge">頻出 {lesson.frequency}</span>
                  {done && <span className="done-badge">✓ 読了</span>}
                </span>
                <strong>
                  {String(lesson.order).padStart(2, "0")}. {lesson.title}
                </strong>
              </button>
            );
          })}
        </nav>

        <article className="lesson-reader" aria-live="polite">
          <div className="lesson-reader-head">
            <div className="lesson-reader-badges">
              <span className={`subject-tag ${activeLesson.subject}`}>
                {activeLesson.subject === "commercial" ? "商業簿記" : "工業簿記"}
              </span>
              <span className="freq-badge">出題頻度 {activeLesson.frequency}</span>
              <span className="time-badge">目安 {activeLesson.estimatedMinutes}分</span>
            </div>
            <h3>{activeLesson.title}</h3>
            <p className="lesson-summary">{activeLesson.summary}</p>
          </div>

          <section className="lesson-block">
            <h4>押さえるべき要点</h4>
            <ul className="lesson-points">
              {activeLesson.keyPoints.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </section>

          {activeLesson.formulas.length > 0 && (
            <section className="lesson-block">
              <h4>重要公式・計算ルール</h4>
              <dl className="formula-list">
                {activeLesson.formulas.map((f) => (
                  <div key={f.label} className="formula-row">
                    <dt>{f.label}</dt>
                    <dd>{f.expression}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {activeLesson.diagram && (
            <section className="lesson-block">
              <h4>図解で理解する</h4>
              <BokiDiagram type={activeLesson.diagram} />
            </section>
          )}

          <section className="lesson-block">
            <h4>代表仕訳例</h4>
            <p className="example-caption">{activeLesson.exampleEntry.caption}</p>
            <div className="example-journal-table" role="region" aria-label="代表仕訳">
              <div>
                <h5>借方</h5>
                <ul>
                  {activeLesson.exampleEntry.debit.map((d, i) => (
                    <li key={i}>
                      <span>{d.account}</span>
                      <strong className="tabular-nums">¥{d.amount}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h5>貸方</h5>
                <ul>
                  {activeLesson.exampleEntry.credit.map((c, i) => (
                    <li key={i}>
                      <span>{c.account}</span>
                      <strong className="tabular-nums">¥{c.amount}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <aside className="lesson-pitfall">
            <strong>本試験のひっかけ注意</strong>
            <p>{activeLesson.pitfall}</p>
          </aside>

          <section className="lesson-quiz">
            <h4>理解度ミニチェック</h4>
            <p>{activeLesson.miniQuiz.question}</p>
            <div className="mini-quiz-choices">
              {activeLesson.miniQuiz.choices.map((choice, idx) => {
                const selected = quizChoice === idx;
                const isAnswer = idx === activeLesson.miniQuiz.answerIndex;
                const stateClass =
                  quizChoice === null
                    ? ""
                    : isAnswer
                      ? "is-correct"
                      : selected
                        ? "is-wrong"
                        : "";
                return (
                  <button
                    type="button"
                    key={choice}
                    className={`mini-quiz-btn ${stateClass}`}
                    onClick={() => setQuizChoice(idx)}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
            {quizChoice !== null && (
              <div
                className={`feedback ${
                  quizChoice === activeLesson.miniQuiz.answerIndex ? "is-correct" : "is-wrong"
                }`}
                role="status"
              >
                <strong>
                  {quizChoice === activeLesson.miniQuiz.answerIndex ? "正解！" : "もう一度確認"}
                </strong>
                <p>{activeLesson.miniQuiz.explanation}</p>
              </div>
            )}
          </section>

          <div className="lesson-actions">
            <button
              type="button"
              className={isCompleted ? "secondary-button" : "primary-button"}
              onClick={() => onToggleLessonComplete(activeLesson.id)}
            >
              {isCompleted ? "✓ 読了済み（解除する）" : "この単元を読了にする"}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onJumpToCategoryDrill(activeLesson.category)}
            >
              この単元の仕訳問題を解く →
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
