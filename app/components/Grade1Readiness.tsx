"use client";

import {
  GRADE1_SUBJECT_LABELS as labels,
  GRADE1_SUBJECTS,
  type Grade1Subject,
} from "../../lib/learning-types";
import { GRADE1_SUBJECT_MAX } from "../../lib/grade1/mock";
import { calculateGrade1Readiness, type Grade1ReadinessInput } from "../../lib/grade1/readiness";

const risks = { safe: "安全", watch: "注意", danger: "危険" };

export function SubjectRow({
  subject,
  score,
  status,
  tone,
}: {
  subject: Grade1Subject;
  score?: number;
  status: string;
  tone?: "safe" | "watch" | "danger";
}) {
  return (
    <div className="g1-score-row" data-subject={subject}>
      <b>{labels[subject]}</b>
      <div className="g1-track" aria-hidden="true">
        {score !== undefined && <span style={{ width: (score / GRADE1_SUBJECT_MAX) * 100 + "%" }} />}
      </div>
      <span className="g1-points">{score !== undefined && `${score} / ${GRADE1_SUBJECT_MAX}点`}</span>
      <strong className="g1-risk" data-tone={tone}>
        {status}
      </strong>
    </div>
  );
}

export function Grade1Readiness({
  input,
  onDate,
  onPractice,
  onMock,
}: {
  input: Grade1ReadinessInput;
  onDate: (date: string | null) => void;
  onPractice: (subject: Grade1Subject) => void;
  onMock: () => void;
}) {
  const report = calculateGrade1Readiness(input);
  const { weakestSubject, daysUntilExam: days, bestMockTotal } = report;
  return (
    <section id="g1-readiness" className="g1-paper g1-report" aria-labelledby="g1-report-title">
      <h2 id="g1-report-title">合格可能性</h2>
      <div className="g1-report-grid">
        <div>
          <p className="g1-total">
            {report.rank}　{report.rankLabel}
          </p>
          <p>
            予測得点　<b>{report.predictedTotal} / 100点</b>
          </p>
          <p>模試最高点　{bestMockTotal === null ? "未受験" : bestMockTotal + "点"}</p>
          <label className="g1-date">
            試験日
            <input
              type="date"
              value={input.examDateIso ?? ""}
              onChange={(e) => onDate(e.target.value || null)}
            />
          </label>
          <p aria-live="polite">
            {days === null
              ? "試験日未設定"
              : days < 0
                ? "試験日を過ぎました"
                : days === 0
                  ? "試験当日"
                  : "あと" + days + "日"}
            　1日{report.recommendedDailyQuestions}問を推奨
          </p>
        </div>
        <div>
          <h3>足切りリスク</h3>
          <p className="g1-meta">縦線は10点。13点以上で安全、10〜12点は注意、10点未満は危険です。</p>
          {GRADE1_SUBJECTS.map((subject) => (
            <SubjectRow
              key={subject}
              subject={subject}
              score={report.subjectScores[subject]}
              status={risks[report.cutoffRisk[subject]]}
              tone={report.cutoffRisk[subject]}
            />
          ))}
        </div>
      </div>
      <p>
        <b>次の一手　</b>
        {report.nextActionAdvice}
      </p>
      <div className="g1-actions">
        <button className="secondary-button" onClick={() => onPractice(weakestSubject)}>
          {labels[weakestSubject]}を練習する
        </button>
        <button className="line-button" onClick={onMock}>
          模試へ
        </button>
      </div>
    </section>
  );
}
