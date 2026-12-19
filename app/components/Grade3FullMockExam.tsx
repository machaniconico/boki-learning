"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  GRADE3_MOCK_EXAMS, JOURNAL_POINTS, scoreGrade3MockExam,
  type Grade3ExamAnswers, type Grade3MockExamDefinition,
} from "../../lib/mock-grade3";
import { ACCOUNT_GROUPS, getQuestion } from "../../lib/questions";
import { normalizeNumericAnswer } from "../../lib/numeric";
import { normalizeAmount } from "../../lib/scoring";
import { formatAnswer, formatElapsedTime, toggleId } from "../study-utils";
import { blankLine, JournalRows } from "./AccountCombobox";

function initialAnswers(exam: Grade3MockExamDefinition): Grade3ExamAnswers {
  return {
    journals: Object.fromEntries(exam.section1JournalIds.map(id =>
      [id, Array.from({ length: 4 }, (_, i) => blankLine(i))])),
    numerics: {},
  };
}

export function Grade3FullMockExam() {
  const [exam, setExam] = useState<Grade3MockExamDefinition>();
  const heading = useRef<HTMLHeadingElement>(null);

  function select(next?: Grade3MockExamDefinition) {
    setExam(next);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <div className="section-heading">
        <h2 id="g3-mock-title" ref={heading} tabIndex={-1}>日商簿記3級 本試験形式 100点模擬試験（全2回）</h2>
        <p>60分・70点以上で合格</p>
      </div>
      {exam ? <Attempt exam={exam} back={() => select()} /> : (
        <>
          <p className="exam-lead">第1問 仕訳45点 ／ 第2問 個別計算20点 ／ 第3問 決算35点。時間切れで自動採点します。回答はこの画面を離れると消えます。</p>
          <div className="mock-exam-cards">
            {GRADE3_MOCK_EXAMS.map((entry, i) => (
              <article key={entry.id} className="mock-exam-card">
                <h3>{entry.title}</h3>
                <button type="button" className="primary-button" onClick={() => select(entry)}>
                  第{i + 1}回を始める
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Countdown({ deadline, duration, expire }: {
  deadline: number;
  duration: number;
  expire: (expired: boolean) => void;
}) {
  const [remaining, setRemaining] = useState(duration);
  useEffect(() => {
    function tick() {
      const seconds = Math.ceil((deadline - Date.now()) / 1000);
      if (seconds <= 0) expire(true);
      else setRemaining(seconds);
    }
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, expire]);

  const low = remaining <= 600;
  return (
    <span className={`step-chip tabular-nums ${low ? "is-low-time" : ""}`}>
      <span role="status">{low && "残り10分以内"}</span>
      <span role="timer">{!low && "残り "}{formatElapsedTime(remaining)}</span>
    </span>
  );
}

function Attempt({ exam, back }: { exam: Grade3MockExamDefinition; back: () => void }) {
  const [answers, setAnswers] = useState(() => initialAnswers(exam));
  const [flags, setFlags] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [deadline, setDeadline] = useState(() => Date.now() + exam.timeLimitSeconds * 1000);
  const [expired, setExpired] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const finished = submitted || expired;
  const result = useMemo(() => finished ? scoreGrade3MockExam(exam, answers) : null, [finished, exam, answers]);
  const summary = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (finished) {
      summary.current?.focus();
      summary.current?.scrollIntoView({ block: "start" });
      return;
    }
  }, [finished]);

  function retry() {
    setAnswers(initialAnswers(exam));
    setFlags([]);
    setActive(0);
    setSubmitted(false);
    setExpired(false);
    setDeadline(Date.now() + exam.timeLimitSeconds * 1000);
    tabs.current?.querySelector("button")?.focus();
    tabs.current?.scrollIntoView({ block: "center" });
  }

  const sections = [
    {
      title: "仕訳", lead: "次の取引を仕訳しなさい。使わない行は空欄にしてください。",
      items: exam.section1JournalIds.map(id => ({ ...getQuestion(id)!, points: JOURNAL_POINTS })),
    },
    { title: exam.section2Title, lead: exam.section2Lead, items: exam.section2Items },
    { title: exam.section3Title, lead: exam.section3Lead, items: exam.section3Items },
  ];
  const section = sections[active];
  const count = exam.section1JournalIds.length + exam.section2Items.length + exam.section3Items.length;
  const complete = Object.values(answers.journals).filter(lines => {
    const used = lines.filter(line => line.account.trim() || line.amount.trim());
    return new Set(used.map(line => line.side)).size === 2 &&
      used.every(line => line.account.trim() && normalizeAmount(line.amount) !== null);
  }).length + Object.values(answers.numerics).filter(value => normalizeNumericAnswer(value) !== null).length;

  function submit() {
    const warning = count > complete ? `未回答・入力不備が${count - complete}問あります。` : "";
    if (window.confirm(`${warning}見直しは${flags.length}問です。回答を提出して採点しますか？`)) {
      setSubmitted(true);
    }
    if (Date.now() >= deadline) setExpired(true);
  }

  return (
    <div className="exam-panel">
      <h3>{exam.title}</h3>
      {result ? (
        <div ref={summary} tabIndex={-1} className={`exam-result-summary ${result.passed ? "is-pass" : "is-fail"}`}>
          <div className="exam-result-score" role="status">
            <span className="exam-pass-pill">{result.passed ? "合格" : "不合格"}</span>
            <strong>{result.totalScore} / {result.totalMax} 点</strong>
            {expired && "時間切れのため自動採点しました。"}
          </div>
          <ul className="exam-section-scores">
            {result.sections.map(s => <li key={s.id}>{s.label}<strong>{s.earned} / {s.max}点</strong></li>)}
          </ul>
          <p>各大問を選ぶと正答と解説を確認できます。</p>
          <div className="exam-topbar-right">
            <button type="button" className="primary-button" onClick={retry}>再受験する</button>
            <button type="button" className="secondary-button" onClick={back}>模試一覧へ戻る</button>
          </div>
        </div>
      ) : (
        <div className="exam-topbar">
          <Countdown deadline={deadline} duration={exam.timeLimitSeconds} expire={setExpired} />
          <span>入力済 {complete} / {count} 問</span>
          <button type="button" className="primary-button" onClick={submit}>回答を提出</button>
        </div>
      )}

      <div className="exam-tabs" ref={tabs} role="group" aria-label="大問切替">
        {sections.map(({ items }, i) => {
          const marked = items.filter(item => flags.includes(item.id)).length;
          return (
            <button key={i} type="button" aria-pressed={active === i}
              className={`exam-tab ${active === i ? "is-active" : ""}`} onClick={() => setActive(i)}>
              第{i + 1}問 {items.length * items[0].points}点{marked > 0 && `（見直し${marked}）`}
            </button>
          );
        })}
      </div>
      <h3>第{active + 1}問　{section.title}</h3>
      <p className="exam-lead">{section.lead}</p>
      {section.items.map((item, i) => {
        const { id, points, label, prompt } = item;
        const marked = flags.includes(id);
        const field = result?.sections[active].fields[i];
        return (
          <article key={id} className={`exam-question-box ${marked ? "is-flagged" : ""}`}>
            <div className="exam-question-head">
              <strong>問{i + 1}（{points}点）{label}</strong>
              {field ? (
                <span className={`exam-judge-badge ${field.correct ? "is-ok" : "is-ng"}`}>
                  {marked && "見直し・"}{field.correct ? "正解" : "不正解"} {field.earned}点
                </span>
              ) : (
                <button type="button" aria-pressed={marked} className={`flag-btn ${marked ? "is-active" : ""}`}
                  onClick={() => setFlags(prev => toggleId(prev, id))}>
                  {marked ? "見直し中" : "後で見直す"}
                </button>
              )}
            </div>
            <p className="exam-prompt">{prompt}</p>
            {"expected" in item ? (
              <div className="exam-journal-rows">
                <JournalRows groups={ACCOUNT_GROUPS} prefix={`問${i + 1} `} lines={answers.journals[id]}
                  disabled={finished} update={(index, patch) => {
                    if (Date.now() >= deadline) return;
                    setAnswers(prev => ({
                      ...prev, journals: { ...prev.journals, [id]: prev.journals[id].map((line, j) =>
                        j === index ? { ...line, ...patch } : line) },
                    }));
                  }} />
              </div>
            ) : (
              <label className="exam-numeric-input">
                <span className="sr-only">問{i + 1} {label}の解答</span>
                <input inputMode="numeric" disabled={finished} value={answers.numerics[id] ?? ""}
                  onChange={event => {
                    if (Date.now() >= deadline) return;
                    const value = event.target.value;
                    setAnswers(prev => ({ ...prev, numerics: { ...prev.numerics, [id]: value } }));
                  }} />
                {item.unit}
              </label>
            )}
            {field && (
              <div className={`feedback ${field.correct ? "is-correct" : "is-wrong"}`}>
                <p><strong>正答：</strong>{"expected" in item ? formatAnswer(item.expected) :
                  item.expectedNumber.toLocaleString("ja-JP") + item.unit}</p>
                <p>{field.explanation}</p>
              </div>
            )}
          </article>
        );
      })}
      <button type="button" className="secondary-button" onClick={() => {
        tabs.current?.querySelectorAll("button")[active]?.focus();
        tabs.current?.scrollIntoView({ block: "center" });
      }}>大問切替へ戻る</button>
    </div>
  );
}
