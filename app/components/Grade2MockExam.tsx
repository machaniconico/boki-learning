"use client";

import { useEffect, useMemo, useState } from "react";
import type { EntryLine } from "../../lib/scoring";
import {
  GRADE2_ACCOUNT_GROUPS,
  getGrade2Question,
} from "../../lib/questions-grade2";
import {
  GRADE2_MOCK_EXAM,
  scoreGrade2MockExam,
  type Grade2ExamAnswers,
  type Grade2ExamResult,
  type Grade2ExamSectionId,
  type NumericSubQuestion,
} from "../../lib/mock-grade2";

const INITIAL_LINES = 4;

function createBlankLines(): EntryLine[] {
  return Array.from({ length: INITIAL_LINES }, (_, idx) => ({
    side: idx % 2 === 0 ? "debit" : "credit",
    account: "",
    amount: "",
  }));
}

function createInitialAnswers(): Grade2ExamAnswers {
  const journals: Record<string, EntryLine[]> = {};
  for (const id of [
    ...GRADE2_MOCK_EXAM.section1JournalIds,
    ...GRADE2_MOCK_EXAM.section4JournalIds,
  ]) {
    journals[id] = createBlankLines();
  }
  return { journals, numerics: {} };
}

function formatRemaining(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type Grade2MockExamProps = {
  onExamCompleted?: (score: number, max: number, passed: boolean) => void;
};

export function Grade2MockExam({ onExamCompleted }: Grade2MockExamProps) {
  const [started, setStarted] = useState(false);
  const [activeSec, setActiveSec] = useState<Grade2ExamSectionId>("sec1");
  const [answers, setAnswers] = useState<Grade2ExamAnswers>(createInitialAnswers);
  const [remainingSeconds, setRemainingSeconds] = useState(GRADE2_MOCK_EXAM.timeLimitSeconds);
  const [result, setResult] = useState<Grade2ExamResult | null>(null);

  useEffect(() => {
    if (!started || result) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, result]);

  const sec1Questions = useMemo(
    () =>
      GRADE2_MOCK_EXAM.section1JournalIds
        .map((id) => getGrade2Question(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q)),
    [],
  );

  const sec4Questions = useMemo(
    () =>
      GRADE2_MOCK_EXAM.section4JournalIds
        .map((id) => getGrade2Question(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q)),
    [],
  );

  const startExam = () => {
    setAnswers(createInitialAnswers());
    setRemainingSeconds(GRADE2_MOCK_EXAM.timeLimitSeconds);
    setResult(null);
    setActiveSec("sec1");
    setStarted(true);
  };

  const updateJournalLine = (
    questionId: string,
    lineIndex: number,
    patch: Partial<EntryLine>,
  ) => {
    setAnswers((prev) => {
      const current = prev.journals[questionId] ?? createBlankLines();
      const nextLines = current.map((line, idx) =>
        idx === lineIndex ? { ...line, ...patch } : line,
      );
      return {
        ...prev,
        journals: { ...prev.journals, [questionId]: nextLines },
      };
    });
  };

  const updateNumeric = (itemId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      numerics: { ...prev.numerics, [itemId]: value },
    }));
  };

  const finishExam = () => {
    const scored = scoreGrade2MockExam(GRADE2_MOCK_EXAM, answers);
    setResult(scored);
    onExamCompleted?.(scored.totalEarned, scored.totalMax, scored.passed);
  };

  const renderJournalBlock = (questionId: string, index: number) => {
    const q = getGrade2Question(questionId);
    if (!q) return null;
    const lines = answers.journals[questionId] ?? createBlankLines();
    const judged = result ? result.journalCorrectness[questionId] : undefined;

    return (
      <div key={questionId} className="exam-question-box">
        <div className="exam-question-head">
          <strong>問{index + 1}（4点）{q.label}</strong>
          {judged !== undefined && (
            <span className={`exam-judge-badge ${judged ? "is-ok" : "is-ng"}`}>
              {judged ? "正解 +4点" : "不正解 0点"}
            </span>
          )}
        </div>
        <p className="exam-prompt">{q.prompt}</p>
        <div className="exam-journal-rows">
          {lines.map((line, lineIdx) => (
            <div className="exam-entry-row" key={lineIdx}>
              <select
                aria-label={`問${index + 1} 行${lineIdx + 1} 区分`}
                className={`side-select ${line.side}`}
                disabled={Boolean(result)}
                value={line.side}
                onChange={(e) =>
                  updateJournalLine(questionId, lineIdx, {
                    side: e.target.value === "credit" ? "credit" : "debit",
                  })
                }
              >
                <option value="debit">借方</option>
                <option value="credit">貸方</option>
              </select>
              <select
                aria-label={`問${index + 1} 行${lineIdx + 1} 勘定科目`}
                disabled={Boolean(result)}
                value={line.account}
                onChange={(e) =>
                  updateJournalLine(questionId, lineIdx, { account: e.target.value })
                }
              >
                <option value="">勘定科目を選択</option>
                {GRADE2_ACCOUNT_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.accounts.map((acc) => (
                      <option key={acc} value={acc}>{acc}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label={`問${index + 1} 行${lineIdx + 1} 金額`}
                className="tabular-nums"
                inputMode="numeric"
                placeholder="金額"
                disabled={Boolean(result)}
                value={line.amount}
                onChange={(e) =>
                  updateJournalLine(questionId, lineIdx, { amount: e.target.value })
                }
              />
            </div>
          ))}
        </div>
        {result && (
          <div className={`feedback ${judged ? "is-correct" : "is-wrong"}`}>
            <p>
              <strong>正答：</strong>
              {q.expected
                .map(
                  (l) =>
                    `${l.side === "debit" ? "借" : "貸"} ${l.account} ${Number(l.amount).toLocaleString("ja-JP")}円`,
                )
                .join(" ／ ")}
            </p>
            <p>{q.explanation}</p>
          </div>
        )}
      </div>
    );
  };

  const renderNumericBlock = (items: NumericSubQuestion[]) => (
    <div className="exam-numeric-list">
      {items.map((item) => {
        const judged = result ? result.numericCorrectness[item.id] : undefined;
        return (
          <div key={item.id} className="exam-question-box">
            <div className="exam-question-head">
              <strong>{item.label}（{item.points}点）</strong>
              {judged !== undefined && (
                <span className={`exam-judge-badge ${judged ? "is-ok" : "is-ng"}`}>
                  {judged ? `正解 +${item.points}点` : "不正解 0点"}
                </span>
              )}
            </div>
            <p className="exam-prompt">{item.prompt}</p>
            <label className="exam-numeric-input">
              <span className="sr-only">{item.label}の解答</span>
              <input
                type="text"
                inputMode="numeric"
                className="tabular-nums"
                placeholder="半角数字で入力"
                disabled={Boolean(result)}
                value={answers.numerics[item.id] ?? ""}
                onChange={(e) => updateNumeric(item.id, e.target.value)}
              />
              <span>{item.unit}</span>
            </label>
            {result && (
              <div className={`feedback ${judged ? "is-correct" : "is-wrong"}`}>
                <p>
                  <strong>正答：</strong>
                  <span className="tabular-nums">
                    {item.expectedNumber.toLocaleString("ja-JP")} {item.unit}
                  </span>
                </p>
                <p>{item.explanation}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  if (!started) {
    return (
      <section className="mock-section grade2-mock-banner" id="grade2-mock" aria-labelledby="g2-mock-title">
        <div>
          <p className="eyebrow light">GRADE 2 FULL MOCK EXAM</p>
          <h2 id="g2-mock-title">{GRADE2_MOCK_EXAM.title}</h2>
          <p>{GRADE2_MOCK_EXAM.subtitle}</p>
        </div>
        <div className="mock-meta">
          <span><b>100</b> 点満点</span>
          <span><b>90</b> 分計測</span>
          <span><b>70</b> 点合格</span>
        </div>
        <button className="ivory-button" type="button" onClick={startExam}>
          2級 本試験模試を始める
        </button>
      </section>
    );
  }

  return (
    <section className="content-section grade2-exam-shell" id="grade2-mock" aria-labelledby="g2-exam-active-title">
      <div className="exam-topbar">
        <div>
          <p className="eyebrow">GRADE 2 MOCK EXAM</p>
          <h2 id="g2-exam-active-title">{GRADE2_MOCK_EXAM.title}</h2>
        </div>
        <div className="exam-topbar-right">
          <span className="step-chip mock-step-chip">
            <span className="mock-timer tabular-nums" aria-label={`残り時間 ${formatRemaining(remainingSeconds)}`}>
              残り {formatRemaining(remainingSeconds)}
            </span>
          </span>
          {!result ? (
            <button type="button" className="primary-button" onClick={finishExam}>
              全問を採点する
            </button>
          ) : (
            <button type="button" className="secondary-button" onClick={startExam}>
              もう一度挑戦する
            </button>
          )}
        </div>
      </div>

      {result && (
        <div className={`exam-result-summary ${result.passed ? "is-pass" : "is-fail"}`} role="status">
          <div className="exam-result-score">
            <span className="exam-pass-pill">
              {result.passed ? "合格ライン達成（70点以上）" : "あと少し（合格ライン70点）"}
            </span>
            <strong className="tabular-nums">
              {result.totalEarned} / {result.totalMax} 点
            </strong>
          </div>
          <ul className="exam-section-scores">
            {result.sections.map((sec) => (
              <li key={sec.id}>
                <span>{sec.label}</span>
                <strong className="tabular-nums">
                  {sec.earned} / {sec.max}点
                </strong>
              </li>
            ))}
          </ul>
          <p className="exam-disclaimer">
            各タブ（第1問〜第5問）を切り替えると、すべての正答と詳細解説を確認できます。
          </p>
        </div>
      )}

      <div className="exam-tabs" role="tablist" aria-label="大問切替">
        {(
          [
            ["sec1", "第1問 商業仕訳 (20点)"],
            ["sec2", "第2問 個別論点 (20点)"],
            ["sec3", "第3問 財務諸表 (20点)"],
            ["sec4", "第4問 工業仕訳・個別 (28点)"],
            ["sec5", "第5問 総合・標準・CVP (12点)"],
          ] as [Grade2ExamSectionId, string][]
        ).map(([id, label]) => (
          <button
            type="button"
            role="tab"
            key={id}
            aria-selected={activeSec === id}
            className={`exam-tab ${activeSec === id ? "is-active" : ""}`}
            onClick={() => setActiveSec(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="exam-panel">
        {activeSec === "sec1" && (
          <div>
            <h3>第1問：商業簿記 仕訳問題（5問 × 4点 ＝ 20点）</h3>
            <p className="exam-lead">次の各取引について仕訳を行いなさい。</p>
            {sec1Questions.map((q, idx) => renderJournalBlock(q.id, idx))}
          </div>
        )}

        {activeSec === "sec2" && (
          <div>
            <h3>{GRADE2_MOCK_EXAM.section2Title}</h3>
            <p className="exam-lead">{GRADE2_MOCK_EXAM.section2Lead}</p>
            {renderNumericBlock(GRADE2_MOCK_EXAM.section2Items)}
          </div>
        )}

        {activeSec === "sec3" && (
          <div>
            <h3>{GRADE2_MOCK_EXAM.section3Title}</h3>
            <p className="exam-lead">{GRADE2_MOCK_EXAM.section3Lead}</p>
            {renderNumericBlock(GRADE2_MOCK_EXAM.section3Items)}
          </div>
        )}

        {activeSec === "sec4" && (
          <div>
            <h3>第4問(1)：工業簿記 仕訳問題（3問 × 4点 ＝ 12点）</h3>
            <p className="exam-lead">次の工業簿記に関する取引を仕訳しなさい。</p>
            {sec4Questions.map((q, idx) => renderJournalBlock(q.id, idx))}
            <h3 className="exam-subhead">{GRADE2_MOCK_EXAM.section4CalcTitle}</h3>
            <p className="exam-lead">{GRADE2_MOCK_EXAM.section4CalcLead}</p>
            {renderNumericBlock(GRADE2_MOCK_EXAM.section4CalcItems)}
          </div>
        )}

        {activeSec === "sec5" && (
          <div>
            <h3>{GRADE2_MOCK_EXAM.section5Title}</h3>
            <p className="exam-lead">{GRADE2_MOCK_EXAM.section5Lead}</p>
            {renderNumericBlock(GRADE2_MOCK_EXAM.section5Items)}
          </div>
        )}
      </div>
    </section>
  );
}
