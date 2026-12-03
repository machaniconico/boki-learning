"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  normalizeAmount,
  scoreJournalEntry,
  type EntryLine,
  type ReasonCode,
  type ScoreResult,
} from "../../lib/scoring";
import {
  GRADE2_ACCOUNT_GROUPS,
  GRADE2_CATEGORIES,
  grade2CategoryAccuracy,
  grade2CategoryLabel,
  grade2Questions,
  type Grade2CategoryKey,
  type Grade2Subject,
} from "../../lib/questions-grade2";
import { GRADE2_LESSONS } from "../../lib/lessons-grade2";
import { calculateGrade2Readiness } from "../../lib/readiness-grade2";
import { reviewOrder, type Attempt } from "../../lib/progress";
import { Grade2Textbook } from "./Grade2Textbook";
import { Grade2MockExam } from "./Grade2MockExam";
import { Grade2Cheatsheet } from "./Grade2Cheatsheet";

const INITIAL_LINES = 4;
const MIN_LINES = 2;
const MAX_LINES = 8;

const blankLine = (index: number): EntryLine => ({
  side: index % 2 === 0 ? "debit" : "credit",
  account: "",
  amount: "",
});

const blankLines = (): EntryLine[] =>
  Array.from({ length: INITIAL_LINES }, (_, idx) => blankLine(idx));

const reasonMessages: Record<ReasonCode, string> = {
  correct: "正解です。借方と貸方が正しく一致しています。",
  unanswered: "未入力の項目があります。勘定科目と金額を確認しましょう。",
  unbalanced: "借方と貸方の合計が一致していません。まず合計額を確認しましょう。",
  account: "勘定科目が異なります。2級特有の科目や商業・工業の区分を整理しましょう。",
  amount: "金額が異なります。計算過程を電卓・メモで確認しましょう。",
  side: "借方と貸方が逆です。資産・費用の増加（不利差異含む）は借方から考えましょう。",
};

const grade2QuestionIds = new Set(grade2Questions.map((q) => q.id));

type StatusFilter = "all" | "incomplete" | "review" | "bookmarked";

export type Grade2MockHistoryEntry = {
  examId?: string;
  score: number;
  max: number;
  passed: boolean;
  at: number;
};

type Grade2WorkspaceProps = {
  greetingName: string;
  currentStreak: number;
  completed: string[];
  review: string[];
  bookmarks: string[];
  attempts: Attempt[];
  calculationNow: number;
  completedLessons: string[];
  mockHistory: Grade2MockHistoryEntry[];
  examDateIso: string | null;
  onExamDateChange: (next: string | null) => void;
  onRecordAttempt: (questionId: string, correct: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
  onToggleLessonComplete: (lessonId: string) => void;
  onRecordMockResult: (score: number, max: number, passed: boolean, examId: string) => void;
  onOpenTools: () => void;
};

export function Grade2Workspace({
  greetingName,
  currentStreak,
  completed,
  review,
  bookmarks,
  attempts,
  calculationNow,
  completedLessons,
  mockHistory,
  examDateIso,
  onExamDateChange,
  onRecordAttempt,
  onToggleBookmark,
  onToggleLessonComplete,
  onRecordMockResult,
  onOpenTools,
}: Grade2WorkspaceProps) {
  const [subjectFilter, setSubjectFilter] = useState<"all" | Grade2Subject>("all");
  const [activeCategory, setActiveCategory] = useState<"all" | Grade2CategoryKey>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [accountQuery, setAccountQuery] = useState("");
  const [questionId, setQuestionId] = useState<string>(grade2Questions[0].id);
  const [lines, setLines] = useState<EntryLine[]>(blankLines);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [hintOpen, setHintOpen] = useState(false);

  const completedSet = useMemo(() => new Set(completed), [completed]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const g2CompletedCount = useMemo(
    () => grade2Questions.filter((q) => completedSet.has(q.id)).length,
    [completedSet],
  );
  const commercialTotal = useMemo(
    () => grade2Questions.filter((q) => q.subject === "commercial").length,
    [],
  );
  const industrialTotal = useMemo(
    () => grade2Questions.filter((q) => q.subject === "industrial").length,
    [],
  );

  const g2Attempts = useMemo(
    () => attempts.filter((a) => grade2QuestionIds.has(a.questionId)),
    [attempts],
  );

  const reviewQueue = useMemo(() => {
    const due = reviewOrder(g2Attempts, calculationNow)
      .filter((item) => item.due && grade2QuestionIds.has(item.questionId))
      .map((item) => item.questionId);
    const merged = new Set(due);
    review.filter((id) => grade2QuestionIds.has(id)).forEach((id) => merged.add(id));
    return [...merged];
  }, [g2Attempts, calculationNow, review]);

  const reviewQueueSet = useMemo(() => new Set(reviewQueue), [reviewQueue]);

  const readiness = useMemo(
    () =>
      calculateGrade2Readiness({
        completedQuestionIds: completed,
        completedLessonIds: completedLessons,
        mockScores: mockHistory.map((m) => m.score),
        examDateIso,
        nowMs: calculationNow,
      }),
    [completed, completedLessons, mockHistory, examDateIso, calculationNow],
  );

  const visibleCategories = useMemo(
    () =>
      subjectFilter === "all"
        ? GRADE2_CATEGORIES
        : GRADE2_CATEGORIES.filter((c) => c.subject === subjectFilter),
    [subjectFilter],
  );

  const filteredQuestions = useMemo(() => {
    return grade2Questions.filter((q) => {
      if (subjectFilter !== "all" && q.subject !== subjectFilter) return false;
      if (activeCategory !== "all" && q.category !== activeCategory) return false;
      if (statusFilter === "incomplete" && completedSet.has(q.id)) return false;
      if (statusFilter === "review" && !reviewQueueSet.has(q.id)) return false;
      if (statusFilter === "bookmarked" && !bookmarkSet.has(q.id)) return false;
      return true;
    });
  }, [subjectFilter, activeCategory, statusFilter, completedSet, reviewQueueSet, bookmarkSet]);

  const currentQuestion =
    grade2Questions.find((q) => q.id === questionId) ??
    filteredQuestions[0] ??
    grade2Questions[0];

  const isBookmarked = bookmarkSet.has(currentQuestion.id);

  // 勘定科目クイック絞り込み（現在選択済みの科目は必ず残す）
  const filteredAccountGroups = useMemo(() => {
    const q = accountQuery.trim().normalize("NFKC").toLowerCase();
    if (!q) return GRADE2_ACCOUNT_GROUPS;
    const selectedSet = new Set(lines.map((l) => l.account).filter(Boolean));
    return GRADE2_ACCOUNT_GROUPS.map((group) => ({
      ...group,
      accounts: group.accounts.filter(
        (acc) => acc.toLowerCase().includes(q) || selectedSet.has(acc),
      ),
    })).filter((group) => group.accounts.length > 0);
  }, [accountQuery, lines]);

  // リアルタイム貸借合計＆差額計算（答えは一切参照しない）
  const balanceTotals = useMemo(() => {
    let debit = 0n;
    let credit = 0n;
    for (const line of lines) {
      const normalized = normalizeAmount(line.amount);
      if (!normalized) continue;
      const val = BigInt(normalized);
      if (line.side === "debit") debit += val;
      else credit += val;
    }
    return { debit, credit, diff: debit - credit };
  }, [lines]);

  const accuracyRows = useMemo(() => grade2CategoryAccuracy(g2Attempts), [g2Attempts]);
  const weakRows = useMemo(
    () =>
      accuracyRows
        .filter((row) => row.accuracy === null || row.accuracy < 0.7)
        .slice(0, 6),
    [accuracyRows],
  );

  const selectQuestion = (id: string) => {
    setQuestionId(id);
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
    setAccountQuery("");
    document.getElementById("g2-practice")?.scrollIntoView({ behavior: "smooth" });
  };

  const jumpToCategoryDrill = (cat: Grade2CategoryKey) => {
    const catObj = GRADE2_CATEGORIES.find((c) => c.key === cat);
    if (catObj) setSubjectFilter(catObj.subject);
    setActiveCategory(cat);
    setStatusFilter("all");
    const first = grade2Questions.find((q) => q.category === cat);
    if (first) selectQuestion(first.id);
  };

  const updateLine = (index: number, patch: Partial<EntryLine>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const addLine = () => {
    setLines((prev) => (prev.length >= MAX_LINES ? prev : [...prev, blankLine(prev.length)]));
  };

  const removeLine = () => {
    setLines((prev) => (prev.length <= MIN_LINES ? prev : prev.slice(0, -1)));
  };

  const submitAnswer = (event: FormEvent) => {
    event.preventDefault();
    const scored = scoreJournalEntry(lines, currentQuestion.expected);
    setResult(scored);
    if (scored.reason !== "unanswered") {
      onRecordAttempt(currentQuestion.id, scored.correct);
    }
  };

  const moveNext = () => {
    const pool = filteredQuestions.length > 0 ? filteredQuestions : grade2Questions;
    const idx = pool.findIndex((q) => q.id === currentQuestion.id);
    const next = pool[(idx + 1) % pool.length];
    if (next) selectQuestion(next.id);
  };

  const formatExpected = (expected: EntryLine[]) =>
    expected
      .map(
        (l) =>
          `${l.side === "debit" ? "借方" : "貸方"} ${l.account} ${BigInt(l.amount).toLocaleString("ja-JP")}円`,
      )
      .join(" ／ ");

  return (
    <div className="grade2-workspace">
      {/* 2級 合格診断＆学習プランナー ヒーロー */}
      <section className="hero ledger-grid grade2-hero" id="today" aria-labelledby="g2-today-title">
        <div className="hero-copy">
          <p className="eyebrow">日商簿記2級 合格プログラム（商業60点・工業40点）</p>
          <h1 id="g2-today-title">
            {greetingName}さん、<br />70点合格へ最短距離で。
          </h1>
          <p className="hero-lead">
            商業10単元・工業7単元の要点テキスト＆図解、頻出仕訳65問、本試験形式90分模試3回分、印刷対応チートシートまで完備しています。
          </p>
          <dl className="hero-metrics" aria-label="2級の学習状況">
            <div>
              <dt>連続学習日数</dt>
              <dd className="tabular-nums">{currentStreak}<span>日</span></dd>
            </div>
            <div>
              <dt>テキスト読了</dt>
              <dd className="tabular-nums">{completedLessons.length}<span> / {GRADE2_LESSONS.length}単元</span></dd>
            </div>
            <div>
              <dt>2級仕訳完了</dt>
              <dd className="tabular-nums">{g2CompletedCount}<span> / {grade2Questions.length}問</span></dd>
            </div>
          </dl>
          <div className="hero-cta-row">
            <a className="primary-button" href="#grade2-textbook">
              要点テキストを読む <span aria-hidden="true">→</span>
            </a>
            <a className="secondary-button" href="#grade2-mock">
              90分 本試験模試（3回）
            </a>
            <button type="button" className="secondary-button" onClick={onOpenTools}>
              電卓・計算メモ
            </button>
          </div>
        </div>

        <aside className="today-card readiness-card" aria-label="2級 合格到達度診断">
          <div className="card-kicker">
            <span>合格到達度診断</span>
            <span className={`rank-pill rank-${readiness.rank.toLowerCase()}`}>
              判定 {readiness.rank}・{readiness.rankLabel}
            </span>
          </div>
          <div className="readiness-score-row">
            <strong className="readiness-score tabular-nums">
              {readiness.predictedScore}<span> / 100点予測</span>
            </strong>
            <small>合格ライン 70点</small>
          </div>

          <div className="readiness-bars">
            <div className="progress-row">
              <span>商業簿記 到達目安（60点配分）</span>
              <strong className="tabular-nums">{readiness.commercialScore} / 60点</strong>
            </div>
            <div className="progress-track" role="progressbar" aria-label="商業簿記到達度" aria-valuemin={0} aria-valuemax={60} aria-valuenow={readiness.commercialScore}>
              <span style={{ width: `${Math.round((readiness.commercialScore / 60) * 100)}%` }} />
            </div>

            <div className="progress-row">
              <span>工業簿記 到達目安（40点配分）</span>
              <strong className="tabular-nums">{readiness.industrialScore} / 40点</strong>
            </div>
            <div className="progress-track goal-progress" role="progressbar" aria-label="工業簿記到達度" aria-valuemin={0} aria-valuemax={40} aria-valuenow={readiness.industrialScore}>
              <span style={{ width: `${Math.round((readiness.industrialScore / 40) * 100)}%` }} />
            </div>
          </div>

          <p className="readiness-advice">{readiness.nextActionAdvice}</p>

          <div className="exam-date-planner">
            <label htmlFor="target-exam-date">目標試験日</label>
            <input
              id="target-exam-date"
              type="date"
              value={examDateIso ?? ""}
              onChange={(e) => onExamDateChange(e.target.value || null)}
            />
            {readiness.daysUntilExam !== null && (
              <span className="exam-countdown tabular-nums">
                {readiness.daysUntilExam > 0
                  ? `あと ${readiness.daysUntilExam} 日（推奨 ${readiness.recommendedDailyQuestions}問/日）`
                  : readiness.daysUntilExam === 0
                    ? "本日が目標試験日！"
                    : "目標日を通過"}
              </span>
            )}
          </div>
        </aside>
      </section>

      {/* 1. 要点テキスト＆図解 */}
      <Grade2Textbook
        completedLessons={completedLessons}
        onToggleLessonComplete={onToggleLessonComplete}
        onJumpToCategoryDrill={jumpToCategoryDrill}
      />

      {/* 2. 2級 仕訳ドリル */}
      <section className="practice-section" id="g2-practice" aria-labelledby="g2-practice-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GRADE 2 JOURNAL DRILL</p>
            <h2 id="g2-practice-title">2級 仕訳トレーニング（商業35問・工業30問）</h2>
          </div>
          <span className="step-chip">
            {currentQuestion.subject === "commercial" ? "商業簿記" : "工業簿記"} ・{" "}
            {grade2CategoryLabel(currentQuestion.category)}
          </span>
        </div>

        <div className="practice-layout">
          <article className="question-card">
            <div className="question-meta">
              <p className="question-label">{currentQuestion.id.toUpperCase()}</p>
              <span className={`subject-tag ${currentQuestion.subject}`}>
                {currentQuestion.subject === "commercial" ? "商業簿記" : "工業簿記"}
              </span>
              <span className="category-badge">
                {grade2CategoryLabel(currentQuestion.category)}
              </span>
              <button
                type="button"
                className={`bookmark-btn ${isBookmarked ? "is-active" : ""}`}
                aria-pressed={isBookmarked}
                onClick={() => onToggleBookmark(currentQuestion.id)}
              >
                {isBookmarked ? "★ 付箋済み" : "☆ 付箋を付ける"}
              </button>
            </div>
            <h3>{currentQuestion.label}</h3>
            <p className="question-prompt">{currentQuestion.prompt}</p>
            <div className="hint-block">
              <button
                className="hint-button"
                type="button"
                aria-expanded={hintOpen}
                onClick={() => setHintOpen((v) => !v)}
              >
                {hintOpen ? "ヒントを閉じる" : "ヒントを見る"}
              </button>
              {hintOpen && <p>手がかり：{currentQuestion.hint}</p>}
            </div>
          </article>

          <form className="entry-card" onSubmit={submitAnswer}>
            <div className="entry-toolbar">
              <label className="account-search-field">
                <span className="sr-only">勘定科目をキーワードで絞り込み</span>
                <input
                  type="search"
                  placeholder="勘定科目を絞り込み（例：のれん、差異、引当）"
                  value={accountQuery}
                  onChange={(e) => setAccountQuery(e.target.value)}
                />
              </label>
            </div>

            <div className="entry-head" aria-hidden="true">
              <span>区分</span><span>勘定科目</span><span>金額</span>
            </div>
            {lines.map((line, index) => (
              <div className="entry-row" key={index}>
                <label className="side-field">
                  <span className="sr-only">2級仕訳行{index + 1}の区分</span>
                  <select
                    className={`side-select ${line.side}`}
                    value={line.side}
                    onChange={(e) =>
                      updateLine(index, {
                        side: e.target.value === "credit" ? "credit" : "debit",
                      })
                    }
                  >
                    <option value="debit">借方</option>
                    <option value="credit">貸方</option>
                  </select>
                </label>
                <label>
                  <span className="sr-only">2級仕訳行{index + 1}の勘定科目</span>
                  <select
                    value={line.account}
                    onChange={(e) => updateLine(index, { account: e.target.value })}
                  >
                    <option value="">選択してください</option>
                    {filteredAccountGroups.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.accounts.map((acc) => (
                          <option key={acc} value={acc}>{acc}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <label className="amount-field">
                  <span className="sr-only">2級仕訳行{index + 1}の金額</span>
                  <span aria-hidden="true">¥</span>
                  <input
                    className="tabular-nums"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={line.amount}
                    onChange={(e) => updateLine(index, { amount: e.target.value })}
                  />
                </label>
              </div>
            ))}

            {/* リアルタイム貸借合計＆差額ナビ */}
            <div className="balance-bar tabular-nums" aria-live="polite">
              <span>借方合計: <strong>¥{balanceTotals.debit.toLocaleString("ja-JP")}</strong></span>
              <span>貸方合計: <strong>¥{balanceTotals.credit.toLocaleString("ja-JP")}</strong></span>
              <span
                className={`balance-status ${
                  balanceTotals.debit === 0n && balanceTotals.credit === 0n
                    ? ""
                    : balanceTotals.diff === 0n
                      ? "is-balanced"
                      : "is-unbalanced"
                }`}
              >
                {balanceTotals.debit === 0n && balanceTotals.credit === 0n
                  ? "金額未入力"
                  : balanceTotals.diff === 0n
                    ? "✓ 貸借一致"
                    : `差額 ¥${(balanceTotals.diff < 0n ? -balanceTotals.diff : balanceTotals.diff).toLocaleString("ja-JP")}`}
              </span>
            </div>

            <div className="line-controls">
              <button
                className="line-button"
                type="button"
                onClick={removeLine}
                disabled={lines.length <= MIN_LINES}
              >
                行を削除
              </button>
              <span className="line-count">現在 {lines.length} 行</span>
              <button
                className="line-button"
                type="button"
                onClick={addLine}
                disabled={lines.length >= MAX_LINES}
              >
                行を追加
              </button>
            </div>

            {result && (
              <div className={`feedback ${result.correct ? "is-correct" : "is-wrong"}`} role="status" aria-live="polite">
                <strong>{result.correct ? "正解" : "要確認"}</strong>
                <p>{reasonMessages[result.reason]}</p>
                <p className="answer-line">
                  <b>正答：</b>{formatExpected(currentQuestion.expected)}
                </p>
                <p>{currentQuestion.explanation}</p>
              </div>
            )}

            <div className="form-actions">
              {!result ? (
                <button className="primary-button" type="submit">答え合わせ</button>
              ) : !result.correct ? (
                <button className="secondary-button" type="button" onClick={() => setResult(null)}>
                  もう一度解く
                </button>
              ) : null}
              <button className="secondary-button" type="button" onClick={moveNext}>
                次の問題へ
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 3. カテゴリ別問題バンク */}
      <section className="content-section" id="curriculum" aria-labelledby="g2-curriculum-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GRADE 2 CURRICULUM</p>
            <h2 id="g2-curriculum-title">2級 カテゴリ＆条件から選ぶ</h2>
          </div>
          <p>商業簿記10カテゴリ（{commercialTotal}問）・工業簿記7カテゴリ（{industrialTotal}問）</p>
        </div>

        <div className="subject-filter-bar" role="group" aria-label="仕訳科目フィルタ">
          <button
            type="button"
            className={`filter-pill ${subjectFilter === "all" ? "is-active" : ""}`}
            onClick={() => { setSubjectFilter("all"); setActiveCategory("all"); }}
          >
            すべて（{grade2Questions.length}問）
          </button>
          <button
            type="button"
            className={`filter-pill ${subjectFilter === "commercial" ? "is-active" : ""}`}
            onClick={() => { setSubjectFilter("commercial"); setActiveCategory("all"); }}
          >
            商業簿記（{commercialTotal}問）
          </button>
          <button
            type="button"
            className={`filter-pill is-industrial ${subjectFilter === "industrial" ? "is-active" : ""}`}
            onClick={() => { setSubjectFilter("industrial"); setActiveCategory("all"); }}
          >
            工業簿記（{industrialTotal}問）
          </button>
        </div>

        <div className="status-filter-bar" role="group" aria-label="学習状態フィルタ">
          {(
            [
              ["all", "全状態"],
              ["incomplete", "未完了のみ"],
              ["review", `要復習（${reviewQueue.length}）`],
              ["bookmarked", `★付箋付き（${bookmarks.filter((id) => grade2QuestionIds.has(id)).length}）`],
            ] as [StatusFilter, string][]
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`status-chip ${statusFilter === key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="category-grid">
          {visibleCategories.map((cat) => {
            const catQs = grade2Questions.filter((q) => q.category === cat.key);
            const doneCount = catQs.filter((q) => completedSet.has(q.id)).length;
            const pct = Math.round((doneCount / catQs.length) * 100);
            const active = activeCategory === cat.key;
            return (
              <button
                type="button"
                key={cat.key}
                className={`category-card ${active ? "is-active" : ""}`}
                onClick={() => setActiveCategory(active ? "all" : cat.key)}
              >
                <span className="category-card-head">
                  <strong>{cat.label}</strong>
                  <small>{doneCount} / {catQs.length} 問</small>
                </span>
                <span className="category-summary">{cat.summary}</span>
                <span className="category-progress" aria-hidden="true">
                  <span style={{ width: `${pct}%` }} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="question-bank">
          <div className="question-bank-heading">
            <h3>
              {activeCategory === "all" ? "該当カテゴリ" : grade2CategoryLabel(activeCategory)}の問題一覧
            </h3>
            <span className="count-badge">{filteredQuestions.length} 問</span>
          </div>
          {filteredQuestions.length > 0 ? (
            <div className="question-picker">
              {filteredQuestions.map((item) => {
                const isDone = completedSet.has(item.id);
                const starred = bookmarkSet.has(item.id);
                const isCurrent = item.id === currentQuestion.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`question-picker-card ${isCurrent ? "is-current" : ""}`}
                    onClick={() => selectQuestion(item.id)}
                  >
                    <span className="question-picker-meta">
                      <span className={`subject-tag ${item.subject}`}>
                        {item.subject === "commercial" ? "商業" : "工業"}
                      </span>
                      <span className="category-badge">{grade2CategoryLabel(item.category)}</span>
                      {starred && <span className="star-mark" aria-label="付箋付き">★</span>}
                    </span>
                    <strong>{item.label}</strong>
                    <small>{isDone ? "✓ 完了済み" : "未完了"} →</small>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="empty-state">選択した条件に該当する問題がありません。フィルタを切り替えてください。</p>
          )}
        </div>
      </section>

      {/* 4. 2級 復習キュー＆弱点分析 */}
      <section className="content-section" id="review" aria-labelledby="g2-review-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GRADE 2 REVIEW &amp; WEAKNESS</p>
            <h2 id="g2-review-title">2級 復習キュー＆弱点分析</h2>
          </div>
          <span className="count-badge">要復習 {reviewQueue.length} 問</span>
        </div>

        {reviewQueue.length > 0 ? (
          <div className="review-list">
            {reviewQueue.map((id) => {
              const q = grade2Questions.find((item) => item.id === id);
              if (!q) return null;
              return (
                <button type="button" key={id} onClick={() => selectQuestion(id)}>
                  <span>
                    <small>{q.subject === "commercial" ? "商業" : "工業"} · {grade2CategoryLabel(q.category)}</small>
                    <strong>{q.label}</strong>
                  </span>
                  <span>解き直す →</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="empty-state">2級の復習待ち問題はありません。間違えた問題が自動でここに追加されます。</p>
        )}

        {weakRows.length > 0 && (
          <aside className="weakness-card g2-weakness-box">
            <p className="eyebrow">NEXT FOCUS</p>
            <h3>次に伸ばしたい2級論点</h3>
            <ul>
              {weakRows.map((row) => (
                <li key={row.category}>
                  <span>{grade2CategoryLabel(row.category)}</span>
                  <strong>
                    {row.accuracy === null ? "未着手" : `正答率 ${Math.round(row.accuracy * 100)}%`}
                  </strong>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      {/* 5. 2級 本試験形式 90分模試（全3回） */}
      <Grade2MockExam
        mockHistory={mockHistory}
        onExamCompleted={onRecordMockResult}
      />

      {/* 6. 試験直前 総まとめチートシート（印刷対応） */}
      <Grade2Cheatsheet />
    </div>
  );
}
