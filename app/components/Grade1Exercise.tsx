"use client";

import { useState } from "react";
import { GRADE1_ACCOUNT_GROUPS, type Grade1Question } from "../../lib/grade1/types";
import { GRADE1_SUBJECT_LABELS, type LearningReason, type LearningScore } from "../../lib/learning-types";
import type { LearningAttempt } from "../../lib/persistence";
import { isCalcAnswer, isClozeAnswer, isJournalAnswer } from "../../lib/grade1/mock";
import { scoreJournalEntry, scoreField, summarizeFields } from "../../lib/scoring";
import { scoreCalculationQuestion } from "../../lib/scoring-calculation";
import { scoreChoiceQuestion, scoreClozeQuestion, scoreTrueFalseQuestion } from "../../lib/scoring-theory";
import { JournalRows, blankLine, submitShortcut } from "./AccountCombobox";
import { ERROR_TAG_LABELS, ExplanationPanel } from "./ExplanationPanel";

type Calc = Extract<Grade1Question, { kind: "calc" }>;
type Props = {
  question: Grade1Question;
  bank: Grade1Question[];
  starred: boolean;
  onBookmark: () => void;
  onScored: (correct: boolean, details: Partial<LearningAttempt>) => void;
  onOpenTools: () => void;
  onToggleTag: (tag: "memory" | "guess") => void;
  latest?: LearningAttempt;
  next?: () => void;
};

const reasons: Record<LearningReason, string> = {
  correct: "正解",
  unanswered: "未入力",
  unbalanced: "貸借不一致",
  account: "勘定科目を確認",
  side: "借貸が逆です",
  amount: "金額を確認",
  "wrong-choice": "選択肢を確認",
  "wrong-boolean": "正誤を確認",
  "wrong-term": "語句を確認",
  "invalid-number": "数値の形式を確認",
  sign: "符号・有利不利を確認",
  rounding: "端数処理を確認",
  "carry-forward": "前段の誤答を引き継いでいます（carry-forward）",
  calculation: "計算を確認",
};

function Materials({ materials }: Pick<Calc, "materials">) {
  const [pinned, pin] = useState<number[]>([]);
  const [done, mark] = useState<number[]>([]);
  const toggle = (items: number[], i: number) =>
    items.includes(i) ? items.filter((n) => n !== i) : [...items, i];
  function card(i: number) {
    const m = materials[i];
    return (
      <article key={i} className="g1-material">
        <div className="g1-actions">
          <b>資料 {i + 1}</b>
          <button
            type="button"
            className="line-button"
            aria-pressed={pinned.includes(i)}
            disabled={pinned.length >= 2 && !pinned.includes(i)}
            onClick={() => pin(toggle(pinned, i))}
          >
            {pinned.includes(i) ? "固定解除" : "ピン留め"}
          </button>
          <label>
            <input type="checkbox" checked={done.includes(i)} onChange={() => mark(toggle(done, i))} />{" "}
            処理済み
          </label>
        </div>
        <div className={done.includes(i) ? "processed" : ""}>
          {m.kind === "text" ? (
            m.body
          ) : (
            <table>
              <caption>{m.caption}</caption>
              <thead>
                <tr>
                  {m.headers.map((h, j) => (
                    <th key={j} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.rows.map((row, j) => (
                  <tr key={j}>
                    {row.map((v, k) => (
                      <td key={k}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </article>
    );
  }
  return (
    <section className="g1-materials">
      <div className="g1-pinned">{pinned.map(card)}</div>
      {materials.map((_, i) => !pinned.includes(i) && card(i))}
    </section>
  );
}

// 既存の金額だけの出題にも対応し、方向が指定された演習では両方を判定する。
function practiceSteps(q: Calc) {
  return q.steps.map((step) =>
    step.spec.expectedDirection ? { ...step, spec: { ...step.spec, sign: "fu" as const } } : step,
  );
}

function wordOptions(answer: string, bank: Grade1Question[]) {
  const terms = bank.flatMap((q) => (q.kind === "cloze" ? q.blanks.map((b) => b.accepted[0]) : []));
  const others = [...new Set(terms)].filter((term) => term !== answer);
  const start = Math.max(0, terms.indexOf(answer) - 1);
  return [answer, ...[...others.slice(start), ...others.slice(0, start)].slice(0, 3)].sort((a, b) =>
    a.localeCompare(b, "ja"),
  );
}

export function Grade1Exercise({
  question: q,
  bank,
  starred,
  onBookmark,
  onScored,
  onOpenTools,
  onToggleTag,
  latest,
  next,
}: Props) {
  const [answer, setAnswer] = useState<unknown>();
  const [score, setScore] = useState<LearningScore>();

  function grade(): LearningScore {
    switch (q.kind) {
      case "journal":
        return summarizeFields([
          scoreField(
            "journal",
            2,
            scoreJournalEntry(isJournalAnswer(answer) ? answer : [], q.expected).reason,
          ),
        ]);
      case "choice":
        return scoreChoiceQuestion(typeof answer === "string" ? answer : undefined, q.correctChoiceId, 2);
      case "truefalse":
        return scoreTrueFalseQuestion(
          typeof answer === "boolean" ? answer : undefined,
          q.answer,
          2,
          q.correction,
        );
      case "cloze":
        return scoreClozeQuestion(isClozeAnswer(answer) ? answer : {}, q.blanks);
      case "calc":
        return scoreCalculationQuestion(isCalcAnswer(answer) ? answer : {}, practiceSteps(q));
    }
  }
  const steps = q.kind === "calc" ? practiceSteps(q) : [];
  const tag = score?.correct ? "guess" : "memory";
  return (
    <article className="g1-paper">
      <div className="g1-actions">
        <span className="g1-meta">
          {GRADE1_SUBJECT_LABELS[q.subject]}　{q.id}
        </span>
        <button className="line-button" aria-pressed={starred} onClick={onBookmark}>
          {starred ? "登録済み" : "ブックマーク"}
        </button>
        <button className="line-button" onClick={onOpenTools}>
          電卓・メモ
        </button>
      </div>
      <h2>{q.kind === "cloze" ? "空欄補充" : q.label}</h2>
      <p className="g1-prompt">{q.kind === "cloze" ? "空欄に当てはまる語句を選びなさい。" : q.prompt}</p>
      <details>
        <summary>ヒント</summary>
        {q.hint}
      </details>
      <form
        onKeyDown={submitShortcut}
        onSubmit={(event) => {
          event.preventDefault();
          if (score) return;
          const result = grade();
          setScore(result);
          const wrong = result.fields.find((f) => !f.correct);
          if (result.fields.some((f) => f.reason !== "unanswered")) {
            onScored(result.correct, {
              earned: result.earned,
              max: result.max,
              reason: wrong?.reason ?? "correct",
              firstWrongStepId: q.kind === "calc" ? wrong?.id : undefined,
            });
          }
          requestAnimationFrame(() => document.getElementById("g1-result")?.focus());
        }}
      >
        <Grade1AnswerFields question={q} bank={bank} answer={answer} onChange={setAnswer} score={score} />
        <div className="g1-actions">
          {!score ? (
            <button className="primary-button" type="submit">
              答え合わせ
            </button>
          ) : (
            <button className="secondary-button" type="button" onClick={() => setScore(undefined)}>
              もう一度解く
            </button>
          )}
          {next && (
            <button className="line-button" type="button" onClick={next}>
              次の問題へ
            </button>
          )}
        </div>
      </form>
      {score && (
        <>
          <div
            role="status"
            id="g1-result"
            tabIndex={-1}
            className={`feedback ${score.correct ? "is-correct" : "is-wrong"}`}
          >
            <strong>
              {score.correct ? "正解" : "要確認"}　{score.earned} / {score.max}点
            </strong>
            {score.fields
              .filter((f) => !f.correct)
              .map((f) => (
                <p key={f.id}>
                  {steps.find((s) => s.id === f.id)?.label}　{reasons[f.reason]}
                </p>
              ))}
            {q.kind === "truefalse" && !q.answer && <p>訂正文　{q.correction}</p>}
          </div>
          {latest && score.fields.some((f) => f.reason !== "unanswered") && (
            <div className="g1-actions">
              <button
                className="line-button"
                aria-pressed={latest.errorTags?.includes(tag) ?? false}
                onClick={() => onToggleTag(tag)}
              >
                {ERROR_TAG_LABELS[tag]}を記録
              </button>
              <span>{latest.errorTags?.map((t) => ERROR_TAG_LABELS[t]).join("・")}</span>
            </div>
          )}
          <ExplanationPanel explanation={q.explanation} subject={q.subject} />
        </>
      )}
    </article>
  );
}

export function Grade1AnswerFields({
  question: q,
  bank,
  answer,
  onChange,
  score,
  mock = false,
}: {
  question: Grade1Question;
  bank: Grade1Question[];
  answer: unknown;
  onChange: (answer: unknown) => void;
  score?: LearningScore;
  mock?: boolean;
}) {
  const [stepIndex, focusStep] = useState(0);
  const lines =
    isJournalAnswer(answer) && answer.length >= 2
      ? answer
      : Array.from({ length: 4 }, (_, i) => blankLine(i));
  const words = isClozeAnswer(answer) ? answer : {};
  const values = isCalcAnswer(answer) ? answer : {};
  const choice = answer == null ? undefined : String(answer);
  const choices =
    q.kind === "choice"
      ? q.choices
      : q.kind === "truefalse"
        ? [
            { id: "true", text: "○ 正しい" },
            { id: "false", text: "× 誤り" },
          ]
        : [];
  const steps = q.kind === "calc" ? (mock ? q.steps : practiceSteps(q)) : [];
  const spec = steps[stepIndex]?.spec;
  return (
    <>
      {q.kind === "journal" && (
        <>
          <JournalRows
            lines={lines}
            prefix={mock ? "模試" : ""}
            groups={GRADE1_ACCOUNT_GROUPS}
            disabled={!!score}
            update={(i, patch) => onChange(lines.map((line, j) => (i === j ? { ...line, ...patch } : line)))}
          />
          <div className="line-controls">
            <button
              type="button"
              className="line-button"
              disabled={!!score || lines.length <= 2}
              onClick={() => onChange(lines.slice(0, -1))}
            >
              行を削除
            </button>
            <button
              type="button"
              className="line-button"
              disabled={!!score || lines.length >= 8}
              onClick={() => onChange([...lines, blankLine(lines.length)])}
            >
              行を追加
            </button>
          </div>
        </>
      )}
      {choices.map((c) => (
        <label className="g1-choice" key={c.id}>
          <input
            type="radio"
            checked={choice === c.id}
            name={mock ? "mock-answer" : "answer"}
            disabled={!!score}
            onChange={() => onChange(q.kind === "truefalse" ? c.id === "true" : c.id)}
          />
          {c.text}
        </label>
      ))}
      {q.kind === "cloze" && (
        <>
          <p>{q.text.replace(/\{\{([^{}]+)\}\}/g, "［ $1 ］")}</p>
          {q.blanks.map((b) => (
            <label key={b.id}>
              語群 {b.id}
              <select
                disabled={!!score}
                value={words[b.id] ?? ""}
                onChange={(e) => onChange({ ...words, [b.id]: e.target.value })}
              >
                <option value="">語句を選択</option>
                {(b.wordBank ?? wordOptions(b.accepted[0], bank)).map((word) => (
                  <option key={word}>{word}</option>
                ))}
              </select>
            </label>
          ))}
        </>
      )}
      {q.kind === "calc" && (
        <div className="g1-calculation">
          <Materials materials={q.materials} />
          <section>
            <div className="g1-unit">
              単位 {spec.unit}　{spec.scale ? "小数第" + spec.scale + "位まで" : "整数"}
              {q.materials.some((m) => m.kind === "text" && m.body.includes("四捨五入")) &&
                "（円未満四捨五入）"}
            </div>
            {steps.map(({ id, label, spec, points }, i) => {
              const raw = values[id];
              const answer = typeof raw === "string" ? { value: raw } : (raw ?? { value: "" });
              const field = score?.fields[i];
              return (
                <div className="g1-step" key={id} onFocus={() => focusStep(i)}>
                  <label>
                    {i + 1}. {label}
                    {!mock && "（" + points + "点）"}
                    <input
                      inputMode={spec.sign === "signed" ? "text" : "decimal"}
                      value={answer.value}
                      readOnly={!!score}
                      aria-invalid={field && !field.correct}
                      aria-describedby={field ? "result-" + id : undefined}
                      onChange={(e) => onChange({ ...values, [id]: { ...answer, value: e.target.value } })}
                    />
                  </label>
                  {spec.sign === "fu" &&
                    (["favorable", "unfavorable"] as const).map((direction) => (
                      <button
                        type="button"
                        className="line-button"
                        key={direction}
                        disabled={!!score}
                        aria-pressed={answer.direction === direction}
                        onClick={() => onChange({ ...values, [id]: { ...answer, direction } })}
                      >
                        {direction === "favorable" ? "有利" : "不利"}
                      </button>
                    ))}
                  {field && (
                    <p id={"result-" + id}>
                      {field.earned} / {field.max}点　{reasons[field.reason]}　 正答 {spec.expected}
                      {spec.unit}
                      {spec.expectedDirection && (spec.expectedDirection === "favorable" ? " 有利" : " 不利")}
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      )}
    </>
  );
}
