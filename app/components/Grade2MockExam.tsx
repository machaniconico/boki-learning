"use client";

import { useEffect, useMemo, useState } from "react";
import type { EntryLine } from "../../lib/scoring";
import {
  GRADE2_ACCOUNT_GROUPS,
  getGrade2Question,
} from "../../lib/questions-grade2";
import {
  GRADE2_MOCK_EXAMS,
  scoreGrade2MockExam,
  type Grade2ExamAnswers,
  type Grade2ExamResult,
  type Grade2ExamSectionId,
  type Grade2MockExamDefinition,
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

function createInitialAnswers(exam: Grade2MockExamDefinition): Grade2ExamAnswers {
  const journals: Record<string, EntryLine[]> = {};
  for (const id of [...exam.section1JournalIds, ...exam.section4JournalIds]) {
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

type MockHistoryItem = {
  examId?: string;
  score: number;
  max: number;
  passed: boolean;
  at: number;
};

type Grade2MockExamProps = {
  mockHistory?: MockHistoryItem[];
  onExamCompleted?: (score: number, max: number, passed: boolean, examId: string) => void;
};

export function Grade2MockExam({
  mockHistory = [],
  onExamCompleted,
}: Grade2MockExamProps) {
  const [selectedExamId, setSelectedExamId] = useState<string>(GRADE2_MOCK_EXAMS[0].id);
  const activeExam = useMemo(
    () => GRADE2_MOCK_EXAMS.find((e) => e.id === selectedExamId) ?? GRADE2_MOCK_EXAMS[0],
    [selectedExamId],
  );

  const [started, setStarted] = useState(false);
  const [activeSec, setActiveSec] = useState<Grade2ExamSectionId>("sec1");
  const [answers, setAnswers] = useState<Grade2ExamAnswers>(() => createInitialAnswers(activeExam));
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState(activeExam.timeLimitSeconds);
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
      activeExam.section1JournalIds
        .map((id) => getGrade2Question(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q)),
    [activeExam],
  );

  const sec4Questions = useMemo(
    () =>
      activeExam.section4JournalIds
        .map((id) => getGrade2Question(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q)),
    [activeExam],
  );

  const bestByExam = useMemo(() => {
    const map = new Map<string, MockHistoryItem>();
    for (const item of mockHistory) {
      const id = item.examId ?? GRADE2_MOCK_EXAMS[0].id;
      const cur = map.get(id);
      if (!cur || item.score > cur.score) map.set(id, item);
    }
    return map;
  }, [mockHistory]);

  const startExam = (exam: Grade2MockExamDefinition = activeExam) => {
    setSelectedExamId(exam.id);
    setAnswers(createInitialAnswers(exam));
    setFlaggedIds([]);
    setRemainingSeconds(exam.timeLimitSeconds);
    setResult(null);
    setActiveSec("sec1");
    setStarted(true);
  };

  const toggleFlag = (id: string) => {
    setFlaggedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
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
    const scored = scoreGrade2MockExam(activeExam, answers);
    setResult(scored);
    onExamCompleted?.(scored.totalEarned, scored.totalMax, scored.passed, activeExam.id);
  };

  const answeredCount = useMemo(() => {
    let count = 0;
    for (const id of [...activeExam.section1JournalIds, ...activeExam.section4JournalIds]) {
      const lines = answers.journals[id] ?? [];
      if (lines.some((l) => l.account.trim() && l.amount.trim())) count += 1;
    }
    const allNumIds = [
      ...activeExam.section2Items,
      ...activeExam.section3Items,
      ...activeExam.section4CalcItems,
      ...activeExam.section5Items,
    ].map((i) => i.id);
    for (const id of allNumIds) {
      if ((answers.numerics[id] ?? "").trim()) count += 1;
    }
    return count;
  }, [activeExam, answers]);

  const totalQuestionCount =
    activeExam.section1JournalIds.length +
    activeExam.section2Items.length +
    activeExam.section3Items.length +
    activeExam.section4JournalIds.length +
    activeExam.section4CalcItems.length +
    activeExam.section5Items.length;

  const renderJournalBlock = (questionId: string, index: number) => {
    const q = getGrade2Question(questionId);
    if (!q) return null;
    const lines = answers.journals[questionId] ?? createBlankLines();
    const judged = result ? result.journalCorrectness[questionId] : undefined;
    const flagged = flaggedIds.includes(questionId);

    return (
      <div key={questionId} className={`exam-question-box ${flagged ? "is-flagged" : ""}`}>
        <div className="exam-question-head">
          <strong>問{index + 1}（4点）{q.label}</strong>
          <div className="exam-head-actions">
            {!result && (
              <button
                type="button"
                className={`flag-btn ${flagged ? "is-active" : ""}`}
                aria-pressed={flagged}
                onClick={() => toggleFlag(questionId)}
              >
                {flagged ? "⚑ 見直し中" : "⚐ 後で見直す"}
              </button>
            )}
            {judged !== undefined && (
              <span className={`exam-judge-badge ${judged ? "is-ok" : "is-ng"}`}>
                {judged ? "正解 +4点" : "不正解 0点"}
              </span>
            )}
          </div>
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
        const flagged = flaggedIds.includes(item.id);
        return (
          <div key={item.id} className={`exam-question-box ${flagged ? "is-flagged" : ""}`}>
            <div className="exam-question-head">
              <strong>{item.label}（{item.points}点）</strong>
              <div className="exam-head-actions">
                {!result && (
                  <button
                    type="button"
                    className={`flag-btn ${flagged ? "is-active" : ""}`}
                    aria-pressed={flagged}
                    onClick={() => toggleFlag(item.id)}
                  >
                    {flagged ? "⚑ 見直し中" : "⚐ 後で見直す"}
                  </button>
                )}
                {judged !== undefined && (
                  <span className={`exam-judge-badge ${judged ? "is-ok" : "is-ng"}`}>
                    {judged ? `正解 +${item.points}点` : "不正解 0点"}
                  </span>
                )}
              </div>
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
      <section className="content-section grade2-mock-hub" id="grade2-mock" aria-labelledby="g2-mock-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GRADE 2 FULL MOCK EXAMS</p>
            <h2 id="g2-mock-title">日商簿記2級 本試験形式 模擬試験（全3回）</h2>
          </div>
          <p>すべて本試験準拠の「商業60点・工業40点／90分／70点合格」構成です。</p>
        </div>

        <div className="mock-exam-cards">
          {GRADE2_MOCK_EXAMS.map((exam, idx) => {
            const best = bestByExam.get(exam.id);
            return (
              <article key={exam.id} className="mock-exam-card">
                <div className="mock-exam-card-head">
                  <span className="subject-tag commercial">第{idx + 1}回 予想模試</span>
                  {best && (
                    <span className={`exam-judge-badge ${best.passed ? "is-ok" : "is-ng"}`}>
                      最高 {best.score}点（{best.passed ? "合格圏" : "要復習"}）
                    </span>
                  )}
                </div>
                <h3>{exam.title.replace(/^日商簿記2級 本試験形式 模擬試験/, "模擬試験")}</h3>
                <p className="mock-exam-card-sub">{exam.subtitle}</p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => startExam(exam)}
                >
                  第{idx + 1}回を始める →
                </button>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  const lowTime = remainingSeconds <= 600 && !result;

  return (
    <section className="content-section grade2-exam-shell" id="grade2-mock" aria-labelledby="g2-exam-active-title">
      <div className="exam-topbar">
        <div>
          <p className="eyebrow">GRADE 2 MOCK EXAM</p>
          <h2 id="g2-exam-active-title">{activeExam.title}</h2>
        </div>
        <div className="exam-topbar-right">
          <span className="exam-progress-pill tabular-nums">
            入力済 {answeredCount} / {totalQuestionCount} 問
            {flaggedIds.length > 0 && ` ・ ⚑見直し ${flaggedIds.length}`}
          </span>
          <span className={`step-chip mock-step-chip ${lowTime ? "is-low-time" : ""}`}>
            <span className="mock-timer tabular-nums" aria-label={`残り時間 ${formatRemaining(remainingSeconds)}`}>
              残り {formatRemaining(remainingSeconds)}
            </span>
          </span>
          {!result ? (
            <button type="button" className="primary-button" onClick={finishExam}>
              全問を採点する
            </button>
          ) : (
            <button type="button" className="secondary-button" onClick={() => setStarted(false)}>
              模試一覧へ戻る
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
            ["sec4", "第4問 工業仕訳・個別/部門/総合 (28点)"],
            ["sec5", "第5問 工業計算・CVP (12点)"],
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
            <h3>{activeExam.section2Title}</h3>
            <p className="exam-lead">{activeExam.section2Lead}</p>
            {renderNumericBlock(activeExam.section2Items)}
          </div>
        )}

        {activeSec === "sec3" && (
          <div>
            <h3>{activeExam.section3Title}</h3>
            <p className="exam-lead">{activeExam.section3Lead}</p>
            {renderNumericBlock(activeExam.section3Items)}
          </div>
        )}

        {activeSec === "sec4" && (
          <div>
            <h3>第4問(1)：工業簿記 仕訳問題（3問 × 4点 ＝ 12点）</h3>
            <p className="exam-lead">次の工業簿記に関する取引を仕訳しなさい。</p>
            {sec4Questions.map((q, idx) => renderJournalBlock(q.id, idx))}
            <h3 className="exam-subhead">{activeExam.section4CalcTitle}</h3>
            <p className="exam-lead">{activeExam.section4CalcLead}</p>
            {renderNumericBlock(activeExam.section4CalcItems)}
          </div>
        )}

        {activeSec === "sec5" && (
          <div>
            <h3>{activeExam.section5Title}</h3>
            <p className="exam-lead">{activeExam.section5Lead}</p>
            {renderNumericBlock(activeExam.section5Items)}
          </div>
        )}
      </div>
    </section>
  );
}
