"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  GRADE1_MOCK_EXAMS,
  GRADE1_PART_SUBJECTS,
  GRADE1_SESSION_META_KEY,
  isJournalAnswer,
  isCalcAnswer,
  isClozeAnswer,
  scoreGrade1MockExam,
  toGrade1MockHistoryEntry,
  type Grade1MockSessionMeta,
} from "../../lib/grade1/mock";
import type { Grade1Question } from "../../lib/grade1/types";
import { GRADE1_SUBJECT_LABELS as labels } from "../../lib/learning-types";
import type { ActiveMockSession, SavedStateV4 } from "../../lib/persistence";
import { formatElapsedTime, toggleId } from "../study-utils";
import { Grade1AnswerFields } from "./Grade1Exercise";
import type { MockResult } from "./Grade1MockResult";

const titles = { partA: "前半（商業簿記・会計学）", partB: "後半（工業簿記・原価計算）" };
const modes = {
  full: ["partA", "partB"],
  partA: ["partA"],
  partB: ["partB"],
} as const;
function readMeta(session: ActiveMockSession): Grade1MockSessionMeta | null {
  const meta = session.answers[GRADE1_SESSION_META_KEY] as Partial<Grade1MockSessionMeta> | null;
  if (!meta || !Array.isArray(meta.parts)) return null;
  const parts = Object.values(modes).find(
    (parts) => parts.length === meta.parts?.length && parts.every((p, i) => p === meta.parts?.[i]),
  );
  const currentPart = meta.currentPart;
  return parts && currentPart && parts.some((p) => p === currentPart) ? { parts, currentPart } : null;
}

function answered(q: Grade1Question, value: unknown) {
  switch (q.kind) {
    case "journal": {
      if (!isJournalAnswer(value)) return false;
      const used = value.filter((l) => l.account.trim() || l.amount.trim());
      return (
        used.some((l) => l.side === "debit") &&
        used.some((l) => l.side === "credit") &&
        used.every((l) => l.account.trim() && l.amount.trim())
      );
    }
    case "choice":
      return q.choices.some((c) => c.id === value);
    case "truefalse":
      return typeof value === "boolean";
    case "cloze":
      return isClozeAnswer(value) && q.blanks.every((b) => value[b.id]?.trim());
    case "calc":
      return (
        isCalcAnswer(value) &&
        q.steps.every(({ id, spec }) => {
          const v = value[id];
          return typeof v === "string"
            ? v.trim() && spec.sign !== "fu"
            : v?.value.trim() && (spec.sign !== "fu" || v.direction);
        })
      );
  }
}

type Update = (patch: Partial<SavedStateV4>) => void;
function focusHeading() {
  requestAnimationFrame(() => {
    document.getElementById("g1-mock-heading")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

// タブを移動しても期限は固定し、解答や見直しが変わったときに残り時間を保存する。
export function useGrade1Mock(
  state: SavedStateV4,
  update: Update,
  questions: ReadonlyMap<string, Grade1Question>,
  visible: boolean,
) {
  const [result, setResult] = useState<MockResult>();
  const session = state.activeMockSession?.grade === "1" ? state.activeMockSession : null;
  const exam = GRADE1_MOCK_EXAMS.find((e) => e.id === session?.examId);
  const meta = session && readMeta(session);
  const deadline =
    session && meta && exam && questions.size ? session.updatedAt + session.remainingSeconds * 1000 : null;
  const advance = meta?.currentPart === "partA" && meta.parts.length === 2;

  function submit(half = false) {
    if (!session || !meta || !exam || deadline === null) return;
    const at = Math.min(Date.now(), deadline);
    if (advance && (!half || at >= deadline)) {
      const next: Grade1MockSessionMeta = { ...meta, currentPart: "partB" };
      update({
        activeMockSession: {
          ...session,
          updatedAt: at,
          remainingSeconds: exam.partBSeconds,
          answers: { ...session.answers, [GRADE1_SESSION_META_KEY]: next },
        },
      });
    } else {
      const scored = scoreGrade1MockExam(exam, questions, session.answers, {
        completedParts: half ? ["partA"] : meta.parts,
      });
      setResult(scored);
      update({
        activeMockSession: null,
        ...(scored.status === "complete" && {
          g1MockHistory: [...state.g1MockHistory, toGrade1MockHistoryEntry(exam.id, scored, at)],
        }),
      });
    }
    if (visible) focusHeading();
  }

  const expire = useEffectEvent(() => {
    if (deadline !== null && Date.now() >= deadline) submit();
  });
  useEffect(() => {
    if (deadline === null) return;
    let timer: number;
    function schedule(end: number) {
      const delay = end - Date.now();
      if (delay <= 0) expire();
      else timer = window.setTimeout(() => schedule(end), Math.min(Math.ceil(delay), 60000));
    }
    timer = window.setTimeout(() => schedule(deadline), 0);
    document.addEventListener("visibilitychange", expire);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", expire);
    };
  }, [deadline]);

  function save(patch: Partial<Pick<ActiveMockSession, "answers" | "flaggedIds">>) {
    if (!session || deadline === null) return;
    const updatedAt = Date.now();
    if (updatedAt >= deadline) return submit();
    update({
      activeMockSession: { ...session, ...patch, updatedAt, remainingSeconds: Math.max(0, Math.round((deadline - updatedAt) / 1000)) },
    });
  }
  return { session, meta, deadline, exam, submit, advance, save, result, reset: () => setResult(undefined) };
}

function Countdown({ deadline }: { deadline: number }) {
  const [seconds, setSeconds] = useState<number>();
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    const first = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [deadline]);
  const warn = seconds !== undefined && seconds <= 300;
  return (
    <div className={warn ? "g1-alert" : ""}>
      <strong role="timer">残り {seconds === undefined ? "計測中" : formatElapsedTime(seconds)}</strong>
      <span aria-live="polite">{warn && "　残り5分以内です"}</span>
    </div>
  );
}

export function Grade1MockExam({
  mock,
  bank,
  update,
  onOpenTools,
}: {
  mock: ReturnType<typeof useGrade1Mock>;
  bank: Grade1Question[];
  update: Update;
  onOpenTools: () => void;
}) {
  const [selected, select] = useState(GRADE1_MOCK_EXAMS[0]);
  const [mode, setMode] = useState<keyof typeof modes>("full");
  const [index, setIndex] = useState(() => {
    if (!mock.meta || !mock.exam || !mock.session) return 0;
    const { currentPart } = mock.meta;
    const { answers } = mock.session;
    const items = mock.exam.items.filter((item) => GRADE1_PART_SUBJECTS[currentPart].includes(item.subject));
    const last = Object.keys(answers)
      .reverse()
      .find((id) => items.some((item) => item.questionId === id));
    return Math.max(
      0,
      items.findIndex((item) => item.questionId === last),
    );
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const { session, meta, deadline, exam, submit, save, advance } = mock;

  function begin() {
    const parts = modes[mode];
    const currentPart = parts[0];
    const at = Date.now();
    update({
      activeMockSession: {
        grade: "1",
        examId: selected.id,
        startedAt: at,
        updatedAt: at,
        flaggedIds: [],
        remainingSeconds: currentPart === "partA" ? selected.partASeconds : selected.partBSeconds,
        answers: { [GRADE1_SESSION_META_KEY]: { parts, currentPart } satisfies Grade1MockSessionMeta },
      },
    });
    focusHeading();
  }

  if (!session)
    return (
      <section className="g1-paper g1-mock-setup">
        <h2 id="g1-mock-heading" tabIndex={-1}>
          本試験形式模試
        </h2>
        <label>
          模試を選択
          <select value={selected.id} onChange={(e) => select(GRADE1_MOCK_EXAMS[e.target.selectedIndex])}>
            {GRADE1_MOCK_EXAMS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
        <p>{selected.subtitle}</p>
        <fieldset>
          <legend>受験モード</legend>
          {(Object.keys(modes) as (keyof typeof modes)[]).map((key) => (
            <label className="g1-choice" key={key}>
              <input type="radio" name="mock-mode" checked={mode === key} onChange={() => setMode(key)} />
              {key === "full" ? "全回　前半・後半 各90分" : "半回　" + titles[key] + " 90分"}
            </label>
          ))}
        </fieldset>
        <p>
          {mode === "full"
            ? "合格には合計70点以上、かつ全科目で各10点以上が必要です。前半の提出後、すぐに後半が始まります。"
            : "50点満点で採点します。合否判定は行わず、模試履歴には残りません。"}
        </p>
        <p className="g1-meta">
          解答は自動保存されます。画面を離れても時間は進み、時間切れで自動提出されます。
        </p>
        <button className="primary-button" onClick={begin}>
          模試を始める
        </button>
      </section>
    );

  if (!meta || !exam || deadline === null)
    return (
      <section className="g1-paper">
        <p role="alert">保存した模試を再開できません。設定から学習記録を書き出して保管できます。</p>
        <button
          className="line-button"
          onClick={() => {
            if (window.confirm("保存した1級模試の解答を破棄しますか？")) update({ activeMockSession: null });
          }}
        >
          下書きを破棄
        </button>
      </section>
    );

  const items = exam.items.filter((item) => GRADE1_PART_SUBJECTS[meta.currentPart].includes(item.subject));
  const list = items.map((item) => bank.find((q) => q.id === item.questionId)!);
  const { answers, flaggedIds } = session;
  const missing = list.filter((q) => !answered(q, answers[q.id]));
  const flagged = list.filter((q) => flaggedIds.includes(q.id));
  const q = list[index];
  const counts = "未回答 " + missing.length + "問　見直し " + flagged.length + "問";
  function move(i: number) {
    setIndex(i);
    focusHeading();
  }
  return (
    <section className="g1-paper g1-exam">
      <div className="g1-actions">
        <b>
          {meta.parts.length === 2 ? "全回" : "半回"}　{titles[meta.currentPart]}
        </b>
        <Countdown deadline={deadline} />
      </div>
      <p className="g1-meta">
        {counts}　{meta.currentPart === "partB" && meta.parts.length === 2 && "前半は提出済み"}
      </p>
      <select aria-label="設問を移動" value={index} onChange={(e) => move(Number(e.target.value))}>
        {list.map((item, i) => (
          <option key={item.id} value={i}>
            問{i + 1}　{labels[item.subject]}　{item.kind === "cloze" ? "空欄補充" : item.label}
            {missing.includes(item) ? "（未回答）" : "（回答済み）"}
            {flagged.includes(item) && " 見直し"}
          </option>
        ))}
      </select>
      <div className="g1-actions">
        <b data-subject={q.subject}>
          {labels[q.subject]}　問{index + 1} / {list.length}　{items[index].points}点
        </b>
        <button
          className="line-button"
          aria-pressed={flagged.includes(q)}
          onClick={() => save({ flaggedIds: toggleId(flaggedIds, q.id) })}
        >
          {flagged.includes(q) ? "見直しを解除" : "見直しに追加"}
        </button>
        <button className="line-button" onClick={onOpenTools}>
          電卓・メモ
        </button>
      </div>
      <h2 id="g1-mock-heading" tabIndex={-1}>
        {q.kind === "cloze" ? "空欄補充" : q.label}
      </h2>
      <p>{q.kind === "cloze" ? "空欄に当てはまる語句を選びなさい。" : q.prompt}</p>
      <Grade1AnswerFields
        key={q.id}
        question={q}
        bank={bank}
        answer={answers[q.id]}
        mock
        onChange={(value) => {
          // キーの挿入順で最後に編集した設問へ復帰する。
          const next = { ...answers };
          delete next[q.id];
          next[q.id] = value;
          save({ answers: next });
        }}
      />
      <div className="g1-actions">
        <button className="line-button" disabled={!index} onClick={() => move(index - 1)}>
          前の問題
        </button>
        <button
          className="secondary-button"
          disabled={index === list.length - 1}
          onClick={() => move(index + 1)}
        >
          次の問題
        </button>
        <button className="primary-button" onClick={() => dialog.current?.showModal()}>
          {advance ? "前半を提出" : "提出して採点"}
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="g1-confirm" className="g1-paper">
        <h3 id="g1-confirm">提出しますか？</h3>
        <p>{counts}</p>
        <p>
          {advance
            ? "提出すると前半の解答は変更できません。後半の制限時間は90分です。"
            : "提出すると解答は変更できません。"}
        </p>
        <div className="g1-actions">
          <button className="line-button" onClick={() => dialog.current?.close()}>
            解答に戻る
          </button>
          {advance && (
            <button className="line-button" onClick={() => submit(true)}>
              前半だけで終了・半回採点
            </button>
          )}
          <button className="primary-button" onClick={() => submit()}>
            {advance ? "提出して後半を開始" : "採点する"}
          </button>
        </div>
      </dialog>
    </section>
  );
}
