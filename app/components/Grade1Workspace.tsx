"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GRADE1_QUESTION_IDS, loadAllGrade1Lessons, loadAllGrade1Questions } from "../../lib/grade1/catalog";
import { GRADE1_TOPICS, type Grade1Lesson, type Grade1Question } from "../../lib/grade1/types";
import { GRADE1_SUBJECTS, GRADE1_SUBJECT_LABELS as labels } from "../../lib/learning-types";
import type { LearningAttempt, SavedStateV4 } from "../../lib/persistence";
import { deriveErrorTagsFromReason, reviewOrderWithTags } from "../../lib/error-tags";
import { Grade1MockExam, useGrade1Mock } from "./Grade1MockExam";
import { Grade1MockResult } from "./Grade1MockResult";
import { Grade1Readiness } from "./Grade1Readiness";
import { DiagramRenderer } from "./DiagramRenderer";
import { Grade1Exercise } from "./Grade1Exercise";

export type Grade1Mode = "今日" | "テキスト" | "演習" | "模試" | "総整理";
type Props = {
  mode: Grade1Mode;
  setMode: (mode: Grade1Mode) => void;
  state: SavedStateV4;
  updateStudy: (patch: Partial<SavedStateV4>) => void;
  now: number;
  onQuestionChange: (id: string) => void;
  onRecordAttempt: (id: string, correct: boolean, details: Partial<LearningAttempt>) => void;
  onToggleBookmark: (id: string) => void;
  onToggleLessonComplete: (id: string) => void;
  onOpenTools: () => void;
};

const bookSubjects = ["all", ...GRADE1_SUBJECTS] as const;
const questionIds = new Set(GRADE1_QUESTION_IDS);
const formats = { journal: "仕訳", calc: "総合計算", truefalse: "○×", cloze: "穴埋め", choice: "選択" };

function problemTitle(q: Grade1Question) {
  if (q.kind !== "cloze") return q.label;
  const topic = GRADE1_TOPICS.find((t) => t.key === q.topic);
  return topic?.label + "（" + q.id + "）";
}

function useBank<T>(load: () => Promise<T[]>, enabled: boolean) {
  const [data, setData] = useState<T[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled || data || error) return;
    let live = true;
    load().then(
      (items) => {
        if (live) setData(items);
      },
      () => {
        if (live) setError(true);
      },
    );
    return () => {
      live = false;
    };
  }, [enabled, data, error, load]);
  const status = error ? (
    <p role="alert">
      教材を読み込めませんでした。
      <button className="line-button" onClick={() => setError(false)}>
        再読み込み
      </button>
    </p>
  ) : (
    <p role="status">教材を読み込み中…</p>
  );
  return { data, status };
}

function Reader({ lesson, done, toggle }: { lesson: Grade1Lesson; done: boolean; toggle: () => void }) {
  const [answer, setAnswer] = useState<number>();
  const [step, setStep] = useState<number | null>(null);
  const quiz = lesson.miniQuiz;
  return (
    <article className="g1-paper reader">
      <p className="g1-meta">
        {labels[lesson.subject]}　約{lesson.estimatedMinutes}分　頻出度 {lesson.frequency}
      </p>
      <h2>{lesson.title}</h2>
      <p>{lesson.summary}</p>
      <ul>
        {lesson.keyPoints.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {lesson.formulas.map((f) => (
        <p key={f.label}>
          <b>{f.label}</b>　<code>{f.expression}</code>
        </p>
      ))}
      <DiagramRenderer spec={lesson.diagram} activeStep={step} onStepSelect={setStep} />
      <p>
        <b>注意点　</b>
        {lesson.pitfall}
      </p>
      {lesson.relatedNotes?.map(({ title, body }) => (
        <details key={title}>
          <summary>{title}</summary>
          <p>{body}</p>
        </details>
      ))}
      <h3>ミニチェック</h3>
      <p>{quiz.question}</p>
      {quiz.choices.map((choice, i) => (
        <button className="g1-choice" key={i} aria-pressed={answer === i} onClick={() => setAnswer(i)}>
          {choice}
        </button>
      ))}
      {answer !== undefined && (
        <p role="status">
          <b>{answer === quiz.answerIndex ? "正解" : "要確認"}</b>　{quiz.explanation}
        </p>
      )}
      <button className="primary-button" onClick={toggle} aria-pressed={done}>
        {done ? "読了済み・取り消す" : "読了にする"}
      </button>
    </article>
  );
}

const initial = { subject: "", format: "", status: "" };

export default function Grade1Workspace({
  mode,
  setMode,
  state,
  updateStudy,
  now,
  onQuestionChange,
  onRecordAttempt,
  onToggleBookmark,
  onToggleLessonComplete,
  onOpenTools,
}: Props) {
  const bank = useBank(loadAllGrade1Questions, true);
  const lessons = useBank(loadAllGrade1Lessons, mode === "テキスト");
  const [bookSubject, setBookSubject] = useState<(typeof bookSubjects)[number]>("all");
  const [selection, setSelection] = useState<Pick<Grade1Lesson, "topic">>();
  const currentCard = useRef<HTMLButtonElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const focusReader = useRef(false);
  const [filters, setFilters] = useState(initial);
  const [selected, setSelected] = useState("");
  const { completed, attempts, review, bookmarks, completedLessons } = state;
  const reviewQueue = useMemo(() => {
    const due = reviewOrderWithTags(
      attempts.filter((a) => questionIds.has(a.questionId)),
      now,
    )
      .filter((item) => item.due)
      .map((item) => item.questionId);
    return [...new Set([...due, ...review.filter((id) => questionIds.has(id))])];
  }, [attempts, review, now]);
  const byId = useMemo(() => new Map(bank.data?.map((q) => [q.id, q])), [bank.data]);
  const mock = useGrade1Mock(state, updateStudy, byId, mode === "模試");
  function openMock() {
    setMode("模試");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const questions = bank.data ?? [];
  const pool = questions.filter((q) => {
    if (filters.subject && filters.subject !== q.subject) return false;
    const format = q.kind === "journal" || q.kind === "calc" ? q.kind : "theory";
    if (filters.format && filters.format !== format) return false;
    switch (filters.status) {
      case "review":
        return reviewQueue.includes(q.id);
      case "pending":
        return !completed.includes(q.id);
      case "done":
        return completed.includes(q.id);
      case "star":
        return bookmarks.includes(q.id);
      default:
        return true;
    }
  });
  if (filters.status === "review") pool.sort((a, b) => reviewQueue.indexOf(a.id) - reviewQueue.indexOf(b.id));
  // 採点・ブックマーク解除で一覧から外れても、次へ進むまで解説と入力を保持する。
  const current = questions.find((q) => q.id === selected) ?? pool[0];
  const activeId = current?.id ?? "";
  useEffect(() => {
    onQuestionChange(activeId);
  }, [activeId, onQuestionChange]);
  const latestIndex = attempts.findLastIndex((a) => a.questionId === activeId);
  const chapters = (lessons.data ?? []).filter((item) => bookSubject === "all" || item.subject === bookSubject);
  const chapter = Math.max(0, chapters.findIndex((item) => item.topic === selection?.topic));
  const lesson = chapters[chapter];
  function readTopic(topic: Grade1Lesson["topic"]) {
    if (mode !== "テキスト") {
      setBookSubject("all");
      setMode("テキスト");
    }
    focusReader.current = true;
    setSelection({ topic });
  }
  useEffect(() => {
    if (mode !== "テキスト" || !lesson) return;
    const card = currentCard.current;
    const list = card?.parentElement;
    if (card && list) {
      const bottom = card.offsetTop + card.offsetHeight;
      if (card.offsetTop < list.scrollTop) list.scrollTop = card.offsetTop;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    }
    if (focusReader.current) {
      focusReader.current = false;
      reader.current?.focus({ preventScroll: true });
      reader.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [mode, lesson, selection, bookSubject]);
  function start(id: string, filter = initial) {
    setFilters(filter);
    setSelected(id);
    setMode("演習");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function filter(patch: Partial<typeof initial>) {
    setFilters({ ...filters, ...patch });
    setSelected("");
  }
  const suggested =
    reviewQueue[0] ?? questions.find((q) => !completed.includes(q.id))?.id ?? questions[0]?.id;
  const recommendation = questions.find((q) => q.id === suggested);
  const total = questions.filter((q) => completed.includes(q.id)).length;
  return (
    <div id="today" className="grade1-workspace">
      {mode === "今日" &&
        (bank.data ? (
          <>
            <div className="g1-today ledger-grid">
              <section>
                <p className="eyebrow">日商簿記1級　学習記録</p>
                <h1>今日の一問</h1>
                <p>{recommendation && problemTitle(recommendation)}</p>
                <div className="g1-actions">
                  <button className="primary-button" onClick={() => start(suggested)}>
                    {reviewQueue.length ? "復習を始める" : "演習を始める"}
                  </button>
                  <button className="secondary-button" onClick={() => setMode("テキスト")}>
                    テキストを読む
                  </button>
                  <a className="line-button" href="#g1-readiness">
                    合格可能性を見る
                  </a>
                  <button className="line-button" onClick={openMock}>
                    {mock.session ? "模試を再開" : mock.result ? "模試結果を見る" : "模試へ"}
                  </button>
                </div>
                <p className="g1-meta">
                  正解済み {total} / {questions.length}問　復習待ち {reviewQueue.length}問
                </p>
              </section>
              <section className="g1-paper">
                <h2>科目別の進み具合</h2>
                {GRADE1_SUBJECTS.map((subject) => {
                  const group = questions.filter((q) => q.subject === subject);
                  const count = group.filter((q) => completed.includes(q.id)).length;
                  return (
                    <button
                      className="g1-subject"
                      key={subject}
                      onClick={() => start(group[0].id, { ...initial, subject })}
                    >
                      <b>{labels[subject]}</b>
                      <progress aria-label={labels[subject]} value={count} max={group.length} />
                      <span>
                        {count} / {group.length} →
                      </span>
                    </button>
                  );
                })}
              </section>
            </div>
            <Grade1Readiness
              input={{
                completedQuestionIds: completed,
                completedLessonIds: completedLessons,
                mockHistory: state.g1MockHistory,
                examDateIso: state.g1ExamDateIso,
                nowMs: now,
              }}
              onDate={(g1ExamDateIso) => updateStudy({ g1ExamDateIso })}
              onMock={openMock}
              onPractice={(subject) => {
                const group = questions.filter((q) => q.subject === subject);
                const target =
                  group.find((q) => reviewQueue.includes(q.id)) ??
                  group.find((q) => !completed.includes(q.id)) ??
                  group[0];
                start(target.id, { ...initial, subject });
              }}
            />
          </>
        ) : (
          bank.status
        ))}
      <section hidden={mode !== "テキスト"}>
        {lessons.data ? (
          <div className="g1-book">
            <div>
              <div className="g1-toc-heading">
                <h2>テキスト</h2>
                <span role="status">
                  読了 {chapters.filter((item) => completedLessons.includes(item.id)).length} / {chapters.length}単元
                </span>
              </div>
              <div className="g1-toc-filters" role="group" aria-label="テキスト科目フィルタ">
                {bookSubjects.map((subject) => (
                  <button
                    key={subject}
                    data-subject={subject}
                    aria-pressed={bookSubject === subject}
                    onClick={() => {
                      if (subject === bookSubject) return;
                      setBookSubject(subject);
                      setSelection(undefined);
                    }}
                  >
                    {subject === "all" ? "すべて" : labels[subject]}
                  </button>
                ))}
              </div>
              <nav key={bookSubject} className="g1-toc-list" aria-label="1級の単元一覧">
                {chapters.map((item) => (
                  <button
                    key={item.id}
                    className="g1-toc-card"
                    data-subject={item.subject}
                    aria-current={item === lesson ? "true" : undefined}
                    ref={item === lesson ? currentCard : undefined}
                    onClick={() => readTopic(item.topic)}
                  >
                    <span className="g1-toc-meta">
                      <b>{labels[item.subject]}</b>
                      <span>頻出度 {item.frequency}</span>
                      {completedLessons.includes(item.id) && <strong>✓ 読了</strong>}
                    </span>
                    <strong className="g1-toc-title">
                      <span>{String(item.order).padStart(2, "0")}</span>
                      {item.title}
                    </strong>
                  </button>
                ))}
              </nav>
            </div>
            {lesson ? (
              <div className="g1-book-content" ref={reader} tabIndex={-1} role="region" aria-label={lesson.title}>
                <Reader
                  key={lesson.id}
                  lesson={lesson}
                  done={completedLessons.includes(lesson.id)}
                  toggle={() => onToggleLessonComplete(lesson.id)}
                />
                <div className="g1-actions">
                  <button className="line-button" disabled={!chapter} onClick={() => readTopic(chapters[chapter - 1].topic)}>
                    前の単元
                  </button>
                  <button className="line-button" disabled={chapter === chapters.length - 1} onClick={() => readTopic(chapters[chapter + 1].topic)}>
                    次の単元
                  </button>
                  <button className="line-button" onClick={() => currentCard.current?.focus()}>目次に戻る</button>
                </div>
              </div>
            ) : <p role="status">この科目には単元がありません。</p>}
          </div>
        ) : (
          lessons.status
        )}
      </section>
      <section hidden={mode !== "演習"}>
        <div className="g1-filters">
          <label>
            科目
            <select value={filters.subject} onChange={(e) => filter({ subject: e.target.value })}>
              <option value="">全科目</option>
              {GRADE1_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {labels[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            出題形式
            <select value={filters.format} onChange={(e) => filter({ format: e.target.value })}>
              <option value="">全形式</option>
              <option value="journal">仕訳</option>
              <option value="theory">理論</option>
              <option value="calc">総合計算</option>
            </select>
          </label>
          <label>
            状態
            <select value={filters.status} onChange={(e) => filter({ status: e.target.value })}>
              <option value="">すべて</option>
              <option value="pending">未正解</option>
              <option value="review">要復習</option>
              <option value="done">正解済み</option>
              <option value="star">ブックマーク</option>
            </select>
          </label>
          <label>
            問題（{pool.length}問）
            <select value={activeId} disabled={!current} onChange={(e) => setSelected(e.target.value)}>
              {current && !pool.includes(current) && (
                <option value={activeId}>表示中　{current.label}</option>
              )}
              {pool.map((q) => (
                <option key={q.id} value={q.id}>
                  {formats[q.kind]}　{problemTitle(q)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!bank.data ? (
          bank.status
        ) : current ? (
          <Grade1Exercise
            key={activeId}
            question={current}
            bank={questions}
            starred={bookmarks.includes(activeId)}
            onBookmark={() => {
              setSelected(activeId);
              onToggleBookmark(activeId);
            }}
            onScored={(correct, details) => {
              setSelected(activeId);
              onRecordAttempt(
                activeId,
                correct,
                !correct && details.reason
                  ? { ...details, errorTags: deriveErrorTagsFromReason(details.reason) }
                  : details,
              );
            }}
            latest={attempts[latestIndex]}
            onToggleTag={(tag) => {
              const latest = attempts[latestIndex];
              const tags = latest.errorTags ?? [];
              const errorTags = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
              updateStudy({
                attempts: attempts.map((a, i) => (i === latestIndex ? { ...a, errorTags } : a)),
              });
            }}
            onOpenTools={onOpenTools}
            next={
              pool.some((q) => q !== current)
                ? () => start(pool[(pool.indexOf(current) + 1) % pool.length].id, filters)
                : undefined
            }
          />
        ) : (
          <p className="empty-state">
            条件に合う問題がありません。
            <button className="line-button" onClick={() => filter(initial)}>
              条件をクリア
            </button>
          </p>
        )}
      </section>
      {mode === "模試" &&
        (!bank.data ? (
          bank.status
        ) : mock.result ? (
          <Grade1MockResult
            result={mock.result}
            questions={byId}
            onReview={(q) => start(q.id, { ...initial, subject: q.subject })}
            onReset={() => {
              mock.reset();
              openMock();
            }}
          />
        ) : state.activeMockSession?.grade === "2" ? (
          <p role="alert">2級の模試を保存中です。2級の模試を終了してから開始してください。</p>
        ) : (
          <Grade1MockExam
            key={mock.meta?.currentPart ?? "setup"}
            mock={mock}
            bank={questions}
            update={updateStudy}
            onOpenTools={onOpenTools}
          />
        ))}
      {mode === "総整理" && (
        <section className="g1-paper reader">
          <h2>論点別の総整理</h2>
          {GRADE1_TOPICS.map((t) => {
            const group = questions.filter((q) => q.topic === t.key);
            const target =
              group.find((q) => reviewQueue.includes(q.id)) ??
              group.find((q) => !completed.includes(q.id)) ??
              group[0];
            return (
              <div className="g1-topic" key={t.key}>
                <div>
                  <b>{t.label}</b>
                  <p>{t.summary}</p>
                </div>
                {target ? (
                  <button className="line-button" onClick={() => start(target.id)}>
                    {group.filter((q) => completed.includes(q.id)).length} / {group.length}問　
                    {reviewQueue.includes(target.id) ? "復習" : "演習"}
                  </button>
                ) : (
                  <button className="line-button" onClick={() => readTopic(t.key)}>テキストを読む</button>
                )}
              </div>
            );
          })}
          {!bank.data && bank.status}
        </section>
      )}
    </div>
  );
}
