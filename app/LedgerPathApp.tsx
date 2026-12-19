"use client";

import { JournalRows, blankLine, submitShortcut } from "./components/AccountCombobox";

import Link from "next/link";
import {
  lazy, Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  scoreJournalEntry,
  type EntryLine,
  type ReasonCode,
  type ScoreResult,
} from "../lib/scoring";
import {
  ACCOUNT_GROUPS,
  CATEGORIES,
  categoryLabel,
  questions,
  type CategoryKey,
  type Difficulty,
  type Question,
} from "../lib/questions";
import {
  dailyGoalProgress,
  gradeReviews,
  streak,
} from "../lib/progress";
import { categoryAccuracy } from "../lib/stats";
import {
  DEFAULT_MOCK_QUESTION_COUNT,
  selectMockQuestions,
  summarizeMock,
  type MockResult,
} from "../lib/mock";
import { GRADE2_COMPREHENSIVE_QUESTIONS } from "../lib/grade2-comprehensive";
import { grade2Questions } from "../lib/questions-grade2";
import { GRADE2_LESSONS } from "../lib/lessons-grade2";
import { GRADE3_LESSONS } from "../lib/lessons-grade3";
import { GRADE3_COMPREHENSIVE_QUESTIONS } from "../lib/grade3-comprehensive";
import { Grade3Supplement } from "./components/Grade3Supplement";
import { Grade2Workspace } from "./components/Grade2Workspace";
import { StudyToolsDrawer } from "./components/StudyToolsDrawer";
import type { Grade as ActiveGrade } from "../lib/learning-types";
import { serializeSavedState, type SavedStateV4 } from "../lib/persistence";
import { useStudyStorage } from "./hooks/useStudyStorage";

import { StudySettings } from "./components/StudySettings";
import { GRADE1_QUESTION_IDS, GRADE1_LESSON_IDS } from "../lib/grade1/catalog";
import { formatElapsedTime, toggleId } from "./study-utils";
import type { Grade1Mode } from "./components/Grade1Workspace";
import type { LearningAttempt } from "../lib/persistence";

const Grade1Workspace = lazy(() => import("./components/Grade1Workspace").catch(() => ({
  default: function LoadError() {
    return <p className="empty-state" role="alert">1級の画面を読み込めませんでした。
      <button className="line-button" onClick={() => window.location.reload()}>再読み込み</button>
    </p>;
  },
})));
const modes: Grade1Mode[] = ["今日", "テキスト", "演習", "模試", "総整理"];

type CategoryFilter = CategoryKey | "all";
type MockResponse = Readonly<{
  id: string;
  lines: EntryLine[];
}>;

const INITIAL_ENTRY_LINES = 4;
const MIN_ENTRY_LINES = 2;
const MAX_ENTRY_LINES = 8;

const validQuestionIds = new Set(questions.map((question) => question.id));
const validAllQuestionIds = new Set([
  ...questions.map((question) => question.id),
  ...GRADE1_QUESTION_IDS,
  ...GRADE3_COMPREHENSIVE_QUESTIONS.map(question => question.id),
  ...GRADE2_COMPREHENSIVE_QUESTIONS.map(question => question.id),
  ...grade2Questions.map((question) => question.id),
]);
const grade2LessonIds = new Set(GRADE2_LESSONS.map(lesson => lesson.id));
const validLessonIds = new Set([...GRADE1_LESSON_IDS, ...grade2LessonIds, ...GRADE3_LESSONS.map(lesson => lesson.id)]);
const questionById = new Map(questions.map((question) => [question.id, question]));
const questionsByCategory = new Map(
  CATEGORIES.map((category) => [
    category.key,
    questions.filter((question) => question.category === category.key),
  ]),
);
const maxCategorySize = Math.max(
  ...CATEGORIES.map((category) => questionsByCategory.get(category.key)?.length ?? 0),
);
const crossCategoryQuestions = Array.from({ length: maxCategorySize }).flatMap((_, index) =>
  CATEGORIES.flatMap((category) => questionsByCategory.get(category.key)?.[index] ?? []),
);

const difficultyLabels: Record<Difficulty, string> = {
  basic: "基礎",
  standard: "標準",
  advanced: "応用",
};

const storageDeps = {
  validQuestionIds: validAllQuestionIds,
  validLessonIds,
  getStorage: () => window.localStorage,
};

const reasonMessages: Record<ReasonCode, string> = {
  correct: "正解です。借方と貸方が正しく一致しています。",
  unanswered: "未入力の項目があります。勘定科目と金額を確認しましょう。",
  unbalanced: "借方と貸方の合計が一致していません。まず合計額を確認しましょう。",
  account: "勘定科目が異なります。何が増え、何が減ったかを整理しましょう。",
  amount: "金額が異なります。取引の総額と内訳を確認しましょう。",
  side: "借方と貸方が逆です。資産・費用の増加は借方から考えましょう。",
};

const blankLines = (): EntryLine[] =>
  Array.from({ length: INITIAL_ENTRY_LINES }, (_, index) => blankLine(index));

function formatAnswer(lines: EntryLine[]) {
  return lines
    .map(
      (line) =>
        `${line.side === "debit" ? "借方" : "貸方"} ${line.account} ${BigInt(line.amount).toLocaleString("ja-JP")}円`,
    )
    .join(" ／ ");
}

function currentTimestamp() {
  return Date.now();
}

function createMockSeed() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${currentTimestamp()}-${Math.random()}`;
}

export default function LedgerPathApp() {
  const {
    state, setState, hydrated, onboarding, setOnboarding, saveStatus,
    calculationNow, setCalculationNow, importStudyJson, resetStorage,
  } = useStudyStorage(storageDeps);
  const {
    nickname, dailyMinutes, completed, review, bookmarks, attempts,
    completedLessons, g2MockHistory, examDateIso, memo,
  } = state;
  const { activeGrade, scratchpads } = state;
  const [mode, setMode] = useState<Grade1Mode>("今日");
  const [workspaceKey, setWorkspaceKey] = useState(0);
  const [grade2Id, setGrade2Id] = useState(grade2Questions[0].id);
  const [grade1Id, setGrade1Id] = useState("");
  function updateStudy(patch: Partial<SavedStateV4>) {
    setState((current) => ({ ...current, ...patch }));
  }
  function setActiveGrade(activeGrade: ActiveGrade) {
    if (activeGrade === state.activeGrade) return;
    setGrade2Id(grade2Questions[0].id);
    setGrade1Id("");
    setMode("今日");
    updateStudy({ activeGrade });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsTrigger = useRef<HTMLElement | null>(null);
  function openTools() {
    toolsTrigger.current = document.activeElement as HTMLElement | null;
    setToolsOpen(true);
  }
  function closeTools() {
    setToolsOpen(false);
    toolsTrigger.current?.focus({ preventScroll: true });
  }
  const [questionIndex, setQuestionIndex] = useState(0);
  const [lines, setLines] = useState<EntryLine[]>(blankLines);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [mockMode, setMockMode] = useState(false);
  const [mockQuestions, setMockQuestions] = useState<Question[]>([]);
  const [mockResponses, setMockResponses] = useState<MockResponse[]>([]);
  const [mockResults, setMockResults] = useState<MockResult[]>([]);
  const [mockFinished, setMockFinished] = useState(false);
  const [mockStartedAt, setMockStartedAt] = useState<number | null>(null);
  const [mockElapsedSeconds, setMockElapsedSeconds] = useState(0);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const mockResultHeadingRef = useRef<HTMLHeadingElement>(null);

  const question = questions[questionIndex] ?? questions[0];
  const activeQuestionId = activeGrade === "3" ? question.id : activeGrade === "2" ? grade2Id :
    mode === "演習" ? grade1Id : "";
  const completedSet = useMemo(() => new Set(completed), [completed]);
  const filteredQuestions = useMemo(
    () =>
      activeCategory === "all"
        ? questions
        : questionsByCategory.get(activeCategory) ?? [],
    [activeCategory],
  );
  const categoryStats = useMemo(
    () =>
      CATEGORIES.map((category) => {
        const categoryQuestions = questionsByCategory.get(category.key) ?? [];
        const completedCount = categoryQuestions.filter((item) => completedSet.has(item.id)).length;
        return {
          ...category,
          questions: categoryQuestions,
          completedCount,
          progress: Math.round((completedCount / categoryQuestions.length) * 100),
        };
      }),
    [completedSet],
  );
  const grade3CompletedCount = useMemo(
    () => completed.filter((id) => validQuestionIds.has(id)).length,
    [completed],
  );
  const progress = Math.round((grade3CompletedCount / questions.length) * 100);
  const { reviewQueue, scheduledReviewCount } = useMemo(
    () => gradeReviews(attempts, review, validQuestionIds, calculationNow),
    [attempts, review, calculationNow],
  );
  const reviewQueueSet = useMemo(() => new Set(reviewQueue), [reviewQueue]);
  const dailyQuestionTarget = Math.max(1, Math.ceil(dailyMinutes / 5));
  const todayGoal = useMemo(
    () => dailyGoalProgress(
      attempts,
      { unit: "questions", amount: dailyQuestionTarget },
      calculationNow,
    ),
    [attempts, calculationNow, dailyQuestionTarget],
  );
  const currentStreak = useMemo(
    () => streak(attempts, calculationNow),
    [attempts, calculationNow],
  );
  const accuracyRows = useMemo(() => categoryAccuracy(attempts), [attempts]);
  const accuracyByCategory = useMemo(
    () => new Map(accuracyRows.map((row) => [row.category, row])),
    [accuracyRows],
  );
  const weakCategories = useMemo(
    () => accuracyRows
      .filter((row) => row.accuracy === null || row.accuracy < 0.7)
      .sort((left, right) => (left.accuracy ?? -1) - (right.accuracy ?? -1)),
    [accuracyRows],
  );
  const mockSummary = useMemo(
    () => summarizeMock(mockQuestions, mockResults),
    [mockQuestions, mockResults],
  );
  const mockResultById = useMemo(
    () => new Map(mockResults.map((item) => [item.id, item.correct])),
    [mockResults],
  );
  const mockWrongQuestions = useMemo(
    () => mockQuestions.filter((item) => mockResultById.get(item.id) === false),
    [mockQuestions, mockResultById],
  );
  const greetingName = nickname.trim() || "学習者";
  const mockQuestionIndex = mockQuestions.findIndex((item) => item.id === question.id);
  const mockDisplayCount = mockMode
    ? mockQuestions.length
    : Math.min(DEFAULT_MOCK_QUESTION_COUNT, validQuestionIds.size);
  const filteredQuestionIndex = filteredQuestions.findIndex((item) => item.id === question.id);

  useEffect(() => {
    if (!hydrated || !onboarding) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [hydrated, onboarding]);

  useEffect(() => {
    if (!hydrated) return;

    let midnightTimer = 0;
    const refreshNow = () => setCalculationNow(Date.now());
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshNow();
    };
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      midnightTimer = window.setTimeout(() => {
        refreshNow();
        scheduleMidnightRefresh();
      }, nextMidnight.getTime() - now.getTime() + 50);
    };

    scheduleMidnightRefresh();
    window.addEventListener("focus", refreshNow);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", refreshNow);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [hydrated, setCalculationNow]);

  useEffect(() => {
    if (!mockMode || mockFinished || mockStartedAt === null) return;

    const refreshElapsedTime = () => {
      setMockElapsedSeconds(Math.max(0, Math.floor((Date.now() - mockStartedAt) / 1000)));
    };
    refreshElapsedTime();
    const timer = window.setInterval(refreshElapsedTime, 1000);

    return () => window.clearInterval(timer);
  }, [mockFinished, mockMode, mockStartedAt]);

  const recommended = useMemo(() => {
    const reviewQuestion = reviewQueue
      .map((id) => questionById.get(id))
      .find((item): item is Question => Boolean(item));
    const incompleteQuestion = crossCategoryQuestions.find(
      (item) => !completedSet.has(item.id),
    );
    return reviewQuestion ?? incompleteQuestion ?? crossCategoryQuestions[0] ?? questions[0];
  }, [completedSet, reviewQueue]);

  function clearMockSession() {
    setMockMode(false);
    setMockQuestions([]);
    setMockResponses([]);
    setMockResults([]);
    setMockFinished(false);
    setMockStartedAt(null);
    setMockElapsedSeconds(0);
  }

  function selectQuestion(id: string) {
    const selectedQuestion = questionById.get(id);
    if (!selectedQuestion) return;

    setQuestionIndex(questions.indexOf(selectedQuestion));
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
    if (mockMode) {
      clearMockSession();
    }
    focusPracticeQuestion();
  }

  function scrollToPractice() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("practice")
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  function focusPracticeQuestion() {
    requestAnimationFrame(() => {
      questionHeadingRef.current?.focus({ preventScroll: true });
      scrollToPractice();
    });
  }

  function focusMockResult() {
    requestAnimationFrame(() => {
      mockResultHeadingRef.current?.focus({ preventScroll: true });
      scrollToPractice();
    });
  }

  function submitAnswer(event: FormEvent) {
    event.preventDefault();
    if (!mockMode && result) return;

    if (mockMode) {
      const nextResponses = [
        ...mockResponses,
        { id: question.id, lines: lines.map((line) => ({ ...line })) },
      ];
      setMockResponses(nextResponses);

      if (mockQuestionIndex === mockQuestions.length - 1) {
        const responseById = new Map(nextResponses.map((item) => [item.id, item.lines]));
        const nextResults = mockQuestions.map((mockQuestion) => ({
          id: mockQuestion.id,
          correct: scoreJournalEntry(
            responseById.get(mockQuestion.id) ?? [],
            mockQuestion.expected,
          ).correct,
        }));
        const wrongIds = nextResults
          .filter((item) => !item.correct)
          .map((item) => item.id);
        const finishedAt = currentTimestamp();

        setMockResults(nextResults);
        setMockFinished(true);
        setMockElapsedSeconds(
          mockStartedAt === null
            ? 0
            : Math.max(0, Math.floor((finishedAt - mockStartedAt) / 1000)),
        );
        addReviews(wrongIds);
        focusMockResult();
      } else {
        const nextQuestion = mockQuestions[mockQuestionIndex + 1] ?? mockQuestions[0];
        setQuestionIndex(questions.indexOf(nextQuestion));
        setLines(blankLines());
        focusPracticeQuestion();
      }
      return;
    }

    const scored = scoreJournalEntry(lines, question.expected);
    recordAttempt(question.id, scored.correct);
    setResult(scored);
  }

  function addReviews(ids: string[]) {
    setState((current) => ({ ...current, review: [...new Set([...current.review, ...ids])] }));
  }

  function moveNext() {
    const sequence = filteredQuestionIndex >= 0 ? filteredQuestions : questions;
    const currentIndex = sequence.findIndex((item) => item.id === question.id);
    const nextQuestion = sequence[(currentIndex + 1) % sequence.length] ?? questions[0];
    setQuestionIndex(questions.indexOf(nextQuestion));
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
    focusPracticeQuestion();
  }

  function startMock() {
    const selectedQuestions = selectMockQuestions(questions, {
      count: 15,
      seed: createMockSeed(),
    });
    const firstMockQuestion = selectedQuestions[0] ?? questions[0];

    setMockMode(true);
    setMockQuestions(selectedQuestions);
    setMockResponses([]);
    setMockResults([]);
    setMockFinished(false);
    setMockStartedAt(currentTimestamp());
    setMockElapsedSeconds(0);
    setActiveCategory("all");
    setQuestionIndex(questions.indexOf(firstMockQuestion));
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
    focusPracticeQuestion();
  }

  function exitMock() {
    clearMockSession();
    setQuestionIndex(0);
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
    focusPracticeQuestion();
  }

  function reviewMockQuestion(id: string) {
    addReviews([id]);
    selectQuestion(id);
  }

  function recordAttempt(id: string, correct: boolean, details?: Partial<LearningAttempt>) {
    const at = currentTimestamp();
    setState((current) => ({
      ...current,
      attempts: [...current.attempts, { ...details, questionId: id, correct, at }],
      completed: correct && !current.completed.includes(id) ? [...current.completed, id] : current.completed,
      review: correct ? current.review.filter((item) => item !== id) : [...new Set([...current.review, id])],
    }));
    setCalculationNow(at);
  }

  function toggleLessonComplete(lessonId: string) {
    updateStudy({ completedLessons: toggleId(completedLessons, lessonId) });
  }

  function toggleBookmark(id: string) {
    updateStudy({ bookmarks: toggleId(bookmarks, id) });
  }

  function recordGrade2MockResult(score: number, max: number, passed: boolean, examId: string) {
    const entry = { examId, score, max, passed, at: currentTimestamp() };
    setState((current) => ({ ...current, g2MockHistory: [...current.g2MockHistory, entry] }));
  }

  function exportStudyJson() {
    const blob = new Blob([serializeSavedState(state)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `boki-learning-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearWorkspace() {
    setWorkspaceKey(key => key + 1);
    setToolsOpen(false);
    setMode("今日");
    setGrade1Id("");
    setGrade2Id(grade2Questions[0].id);
    setActiveCategory("all");
    clearMockSession();
    setQuestionIndex(0);
    setLines(blankLines());
    setResult(null);
    setHintOpen(false);
  }

  function finishOnboarding(event: FormEvent) {
    event.preventDefault();
    setOnboarding(false);
  }

  function updateLine(index: number, patch: Partial<EntryLine>) {
    setLines((items) =>
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  }

  function addLine() {
    setLines((items) =>
      items.length >= MAX_ENTRY_LINES
        ? items
        : [...items, blankLine(items.length)],
    );
  }

  function removeLine() {
    setLines((items) =>
      items.length <= MIN_ENTRY_LINES ? items : items.slice(0, -1),
    );
  }

  function trapDialogFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'input, select, button, [href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => !element.hasAttribute("disabled"));
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        本文へ移動
      </a>
      <header className="site-header">
        <a className="brand" href="#today" onClick={() => setMode("今日")} aria-label="Ledger Path ホーム">
          <span className="brand-mark" aria-hidden="true">LP</span>
          <span>
            <strong>Ledger Path</strong>
            <small>日商簿記 学習帳</small>
          </span>
        </a>
        <div className="grade-switcher" role="group" aria-label="学習級の切替">
          {(["3", "2", "1"] as const).map(grade =>
            <button key={grade} className={`grade-btn ${activeGrade === grade ? "is-active" : ""}`}
              aria-pressed={activeGrade === grade} aria-label={`簿記${grade}級`}
              onClick={() => setActiveGrade(grade)}>{grade}級</button>)}
        </div>
        <nav className="study-nav" aria-label="メインナビゲーション">
          {activeGrade === "1" ? modes.map(item =>
            <button key={item} aria-pressed={mode === item} onClick={() => {
              setMode(item);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}>{item}</button>) : activeGrade === "2" ? <>
            <a href="#today">今日</a><a href="#grade2-textbook">テキスト</a>
            <a href="#g2-practice">仕訳</a><a href="#grade2-comprehensive">総合計算</a><a href="#grade2-mock">模試</a>
            <a href="#grade2-cheatsheet">総整理</a>
          </> : <>
            <a href="#today">今日</a><a href="#curriculum">分類</a>
            <a href="#practice">演習</a><a href="#mock">模試</a>
            <a href="#review">復習</a>
          </>}
        </nav>
        <div className="header-tools">
          <Link href="/glossary">用語辞典</Link>
          <button
            type="button"
            className="tools-toggle-btn"
            aria-expanded={toolsOpen}
            onClick={toolsOpen ? closeTools : openTools}
          >
            電卓・メモ
          </button>
          <span
            className={`save-status ${saveStatus === "error" || saveStatus === "unsupported-future" ? "is-error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {saveStatus === "saved"
              ? "✓ 保存済み（この端末）"
              : saveStatus === "error"
                ? "! 保存できませんでした"
                : saveStatus === "unsupported-future"
                  ? "新しい形式のデータを保護中（保存停止）"
                  : "この端末に保存"}
          </span>
          <StudySettings onExport={exportStudyJson} onReset={() => { resetStorage(); clearWorkspace(); }}
            onImport={raw => {
              if (!importStudyJson(raw)) return false;
              clearWorkspace();
              return true;
            }} />
        </div>
      </header>

      <main id="main-content" key={workspaceKey}>
        {activeGrade === "1" ? (
          <Suspense fallback={<p className="empty-state" role="status">1級の学習画面を読み込み中…</p>}>
            <Grade1Workspace mode={mode} setMode={setMode} state={state} now={calculationNow} updateStudy={updateStudy}
              onQuestionChange={setGrade1Id} onRecordAttempt={recordAttempt}
              onToggleBookmark={toggleBookmark} onToggleLessonComplete={toggleLessonComplete}
              onOpenTools={openTools} />
          </Suspense>
        ) : activeGrade === "2" ? (
          <Grade2Workspace
            onQuestionChange={setGrade2Id}
            greetingName={greetingName}
            currentStreak={currentStreak}
            completed={completed}
            review={review}
            bookmarks={bookmarks}
            attempts={attempts}
            calculationNow={calculationNow}
            completedLessons={completedLessons.filter(id => grade2LessonIds.has(id))}
            mockHistory={g2MockHistory}
            examDateIso={examDateIso}
            onExamDateChange={(examDateIso) => updateStudy({ examDateIso })}
            onRecordAttempt={recordAttempt}
            onToggleBookmark={toggleBookmark}
            onToggleLessonComplete={toggleLessonComplete}
            onRecordMockResult={recordGrade2MockResult}
            onOpenTools={openTools}
          />
        ) : (
        <>
        <section className="hero ledger-grid" id="today" aria-labelledby="today-title">
          <div className="hero-copy">
            <p className="eyebrow">2026年度版・独自学習スコア</p>
            <h1 id="today-title">
              {greetingName}さん、<br />今日も一仕訳。
            </h1>
            <p className="hero-lead">
              合格までの道筋を、小さな演習に分けて。今日は約{dailyMinutes}分で終わる内容です。
            </p>
            <dl className="hero-metrics" aria-label="今日の学習状況">
              <div>
                <dt>連続学習日数</dt>
                <dd>{currentStreak}<span>日</span></dd>
              </div>
              <div>
                <dt>今日のゴール</dt>
                <dd>{todayGoal.current}<span> / {todayGoal.target}問</span></dd>
              </div>
            </dl>
            <button className="primary-button" type="button" onClick={() => selectQuestion(recommended.id)}>
              今日の学習を始める
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <aside className="today-card" aria-label="今日のおすすめ">
            <div className="card-kicker">
              <span>今日のおすすめ</span>
              <span>約 {Math.min(dailyMinutes, 10)} 分</span>
            </div>
            <p className="task-number">仕訳演習 {recommended.id.slice(1).padStart(2, "0")}</p>
            <span className="category-badge">{categoryLabel(recommended.category)}</span>
            <h2>{recommended.label}</h2>
            <p>
              {reviewQueueSet.has(recommended.id)
                ? "復習期限が来た問題です。優先して解き直し、記憶を定着させましょう。"
                : "基本の型を押さえると、この後の決算整理が理解しやすくなります。"}
            </p>
            <div className="progress-row">
              <span>今日のゴール進捗</span>
              <strong>{todayGoal.current} / {todayGoal.target} 問</strong>
            </div>
            <div
              className="progress-track goal-progress"
              role="progressbar"
              aria-label="今日のゴール進捗"
              aria-valuemin={0}
              aria-valuemax={todayGoal.target}
              aria-valuenow={Math.min(todayGoal.current, todayGoal.target)}
              aria-valuetext={`${todayGoal.current}問 / ${todayGoal.target}問`}
            >
              <span style={{ width: `${todayGoal.ratio * 100}%` }} />
            </div>
            <small>
              {todayGoal.completed
                ? "今日のゴールを達成しました"
                : `あと ${todayGoal.remaining} 問で達成`}
            </small>
            <div className="progress-row">
              <span>パイロット進捗</span>
              <strong>{progress}%</strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="パイロット進捗"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <small>{grade3CompletedCount} / {questions.length} 問完了</small>
          </aside>
        </section>

        <section className="practice-section" id="practice" aria-labelledby="practice-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">PRACTICE</p>
              <h2 id="practice-title">仕訳トレーニング</h2>
            </div>
            <span className={`step-chip ${mockMode ? "mock-step-chip" : ""}`}>
              {mockMode
                ? (
                    <>
                      <span>模試モード　{Math.max(mockQuestionIndex, 0) + 1} / {mockQuestions.length}</span>
                      <span
                        className="mock-timer"
                        role="timer"
                        aria-label={`経過時間 ${formatElapsedTime(mockElapsedSeconds)}`}
                      >
                        経過 <time dateTime={`PT${mockElapsedSeconds}S`}>{formatElapsedTime(mockElapsedSeconds)}</time>
                      </span>
                    </>
                  )
                : `練習モード　${filteredQuestionIndex >= 0 ? filteredQuestionIndex + 1 : questionIndex + 1} / ${filteredQuestionIndex >= 0 ? filteredQuestions.length : questions.length}`}
            </span>
          </div>

          {mockFinished ? (
            <section className="mock-result" aria-labelledby="mock-result-title">
              <p className="eyebrow">模試結果</p>
              <h3 id="mock-result-title" ref={mockResultHeadingRef} tabIndex={-1}>
                {mockSummary.overall.correct} / {mockSummary.overall.total} 問正解
              </h3>
              <dl className="mock-result-meta" aria-label="模試の全体結果">
                <div>
                  <dt>全体スコア</dt>
                  <dd>
                    {mockSummary.overall.total === 0
                      ? 0
                      : Math.round((mockSummary.overall.correct / mockSummary.overall.total) * 100)}%
                  </dd>
                </div>
                <div>
                  <dt>所要時間</dt>
                  <dd><time dateTime={`PT${mockElapsedSeconds}S`}>{formatElapsedTime(mockElapsedSeconds)}</time></dd>
                </div>
              </dl>

              <section className="mock-breakdown" aria-label="模試のカテゴリ別結果">
                <h4>カテゴリ別内訳</h4>
                <ul>
                  {CATEGORIES.map((category) => {
                    const score = mockSummary.byCategory[category.key];
                    if (!score) return null;
                    return (
                      <li key={category.key}>
                        <span>{category.label}</span>
                        <strong>{score.correct} / {score.total} 問</strong>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="mock-review" aria-label="模試の誤答レビュー">
                <h4>誤答を復習</h4>
                {mockWrongQuestions.length > 0 ? (
                  <>
                    <p>誤答{mockWrongQuestions.length}問を復習キューに追加しました。問題を選ぶと練習モードで解き直せます。</p>
                    <div className="mock-review-list">
                      {mockWrongQuestions.map((item) => (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => reviewMockQuestion(item.id)}
                        >
                          <span>
                            <small>{categoryLabel(item.category)}</small>
                            <strong>{item.label}</strong>
                          </span>
                          <span>この問題を復習 <span aria-hidden="true">→</span></span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>全問正解です。別の問題セットでも実力を確認しましょう。</p>
                )}
              </section>

              <p>この結果はLedger Path独自の練習指標です。合格を保証するものではありません。</p>
              <div className="mock-result-actions">
                <button className="primary-button" type="button" onClick={exitMock}>練習モードに戻る</button>
                <button className="secondary-button" type="button" onClick={startMock}>別の{mockDisplayCount}問に挑戦</button>
              </div>
            </section>
          ) : (
            <div className="practice-layout">
              <article className="question-card">
                <div className="question-meta">
                  <p className="question-label">問題 {question.id.slice(1).padStart(2, "0")}</p>
                  <span className="category-badge">{categoryLabel(question.category)}</span>
                </div>
                <h3 ref={questionHeadingRef} tabIndex={-1}>{question.label}</h3>
                <p className="question-prompt">{question.prompt}</p>
                {!mockMode && (
                  <div className="hint-block">
                    <button
                      className="hint-button"
                      type="button"
                      aria-expanded={hintOpen}
                      aria-controls="hint-text"
                      onClick={() => setHintOpen((value) => !value)}
                    >
                      {hintOpen ? "ヒントを閉じる" : "ヒントを見る"}
                    </button>
                    {hintOpen && <p id="hint-text">手がかり：{question.hint}</p>}
                  </div>
                )}
              </article>

              <form
                className="entry-card"
                aria-describedby="entry-instruction"
                onKeyDown={submitShortcut} onSubmit={submitAnswer}
              >
                <p className="entry-instruction" id="entry-instruction">
                  各行の借方・貸方を選び、勘定科目と金額を入力してください。行数は2〜8行で調整できます。
                </p>
                <div className="entry-head" aria-hidden="true">
                  <span>区分</span><span>勘定科目</span><span>金額</span>
                </div>
                <JournalRows lines={lines} groups={ACCOUNT_GROUPS} update={updateLine} disabled={Boolean(result)} />

                <div className="line-controls" aria-label="仕訳行の増減">
                  <button
                    className="line-button"
                    type="button"
                    onClick={removeLine}
                    disabled={!!result || lines.length <= MIN_ENTRY_LINES}
                  >
                    行を削除
                  </button>
                  <span className="line-count" role="status" aria-live="polite">
                    現在 {lines.length} 行
                  </span>
                  <button
                    className="line-button"
                    type="button"
                    onClick={addLine}
                    disabled={!!result || lines.length >= MAX_ENTRY_LINES}
                  >
                    行を追加
                  </button>
                </div>

                {result && !mockMode && (
                  <div className={`feedback ${result.correct ? "is-correct" : "is-wrong"}`} role="status" aria-live="polite">
                    <strong>{result.correct ? "正解" : "要確認"}</strong>
                    <p>{reasonMessages[result.reason]}</p>
                    <p className="answer-line"><b>正答：</b>{formatAnswer(question.expected)}</p>
                    <p>{question.explanation}</p>
                  </div>
                )}

                <div className="form-actions">
                  {!result || mockMode ? (
                    <button className="primary-button" type="submit">
                      {mockMode
                        ? mockQuestionIndex === mockQuestions.length - 1
                          ? "解答を記録して採点"
                          : "解答を記録して次へ"
                        : "答え合わせ"}
                    </button>
                  ) : !result.correct ? (
                    <button className="secondary-button" type="button" onClick={() => setResult(null)}>
                      もう一度解く
                    </button>
                  ) : null}
                  {result?.correct && !mockMode && (
                    <button className="secondary-button" type="button" onClick={moveNext}>
                      次の問題へ
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </section>

        <section className="content-section" id="curriculum" aria-labelledby="curriculum-title">
          <div className="section-heading">
            <div><p className="eyebrow">CURRICULUM</p><h2 id="curriculum-title">カテゴリから選ぶ</h2></div>
            <p>{CATEGORIES.length}カテゴリ・全{questions.length}問から、強化したい論点を選んで練習できます。</p>
          </div>
          <div className="category-grid" role="group" aria-label="問題カテゴリ">
            <button
              className={`category-card ${activeCategory === "all" ? "is-active" : ""}`}
              type="button"
              aria-pressed={activeCategory === "all"}
              aria-controls="question-bank-list"
              onClick={() => setActiveCategory("all")}
            >
              <span className="category-card-head">
                <strong>すべてのカテゴリ</strong>
                <small>{activeCategory === "all" ? "選択中 · " : ""}{grade3CompletedCount} / {questions.length} 問</small>
              </span>
              <span className="category-summary">全範囲をカテゴリ横断で練習</span>
              <span className="category-progress" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </span>
            </button>
            {categoryStats.map((category) => {
              const active = activeCategory === category.key;
              return (
                <button
                  className={`category-card ${active ? "is-active" : ""}`}
                  type="button"
                  key={category.key}
                  aria-pressed={active}
                  aria-controls="question-bank-list"
                  onClick={() => setActiveCategory(category.key)}
                >
                  <span className="category-card-head">
                    <strong>{category.label}</strong>
                    <small>{active ? "選択中 · " : ""}{category.completedCount} / {category.questions.length} 問</small>
                  </span>
                  <span className="category-summary">{category.summary}</span>
                  <span className="category-progress" aria-hidden="true">
                    <span style={{ width: `${category.progress}%` }} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="question-bank">
            <div className="question-bank-heading">
              <div>
                <p className="eyebrow">QUESTION BANK</p>
                <h3 id="question-bank-title">
                  {activeCategory === "all" ? "全カテゴリ" : categoryLabel(activeCategory)}の問題一覧
                </h3>
              </div>
              <span className="count-badge">{filteredQuestions.length} 問</span>
            </div>
            <p className="bank-summary" role="status" aria-live="polite">
              {activeCategory === "all"
                ? `全${questions.length}問を表示中です。`
                : `${categoryLabel(activeCategory)}の${filteredQuestions.length}問を表示中です。`}
              問題を選ぶと練習欄へ移動します。
            </p>
            <div
              className="question-picker"
              id="question-bank-list"
              aria-labelledby="question-bank-title"
            >
              {filteredQuestions.map((item) => {
                const isCompleted = completedSet.has(item.id);
                const needsReview = reviewQueueSet.has(item.id);
                const isCurrent = question.id === item.id && !mockMode;
                return (
                  <button
                    className={`question-picker-card ${isCurrent ? "is-current" : ""}`}
                    type="button"
                    key={item.id}
                    aria-current={isCurrent ? "true" : undefined}
                    onClick={() => selectQuestion(item.id)}
                  >
                    <span className="question-picker-meta">
                      <span className="category-badge">{categoryLabel(item.category)}</span>
                      <span>{difficultyLabels[item.difficulty]}</span>
                    </span>
                    <strong>{item.label}</strong>
                    <small>
                      {needsReview ? "要復習" : isCompleted ? "完了済み" : "未完了"}
                      <span aria-hidden="true">　→</span>
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="content-section review-section" id="review" aria-labelledby="review-title">
          <div className="section-heading">
            <div><p className="eyebrow">REVIEW</p><h2 id="review-title">復習キュー</h2></div>
            <span className="count-badge">{reviewQueue.length} 問</span>
          </div>
          <p className="review-summary">
            復習期限が来た問題を、優先度の高い順に表示しています。
            {scheduledReviewCount > 0 && ` 今後の復習予定は${scheduledReviewCount}問です。`}
          </p>
          {reviewQueue.length ? (
            <div className="review-list">
              {reviewQueue.map((id) => {
                const item = questionById.get(id);
                if (!item) return null;
                return (
                  <button type="button" key={id} onClick={() => selectQuestion(id)}>
                    <span><small>要復習 · {categoryLabel(item.category)}</small><strong>{item.label}</strong></span>
                    <span>解き直す →</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="empty-state">復習待ちの問題はありません。間違えた問題はここに自動で追加されます。</p>
          )}
        </section>

        <section className="content-section stats-section" id="stats" aria-labelledby="stats-title">
          <div className="section-heading">
            <div><p className="eyebrow">PERFORMANCE</p><h2 id="stats-title">成績</h2></div>
            <p>答え合わせの履歴から、カテゴリ別の正答率と次に取り組みたい弱点を確認できます。</p>
          </div>
          <div className="stats-layout">
            <div className="accuracy-grid" role="list" aria-label="カテゴリ別正答率">
              {CATEGORIES.map((category) => {
                const score = accuracyByCategory.get(category.key);
                const accuracy = score?.accuracy ?? null;
                const percentage = accuracy === null ? 0 : Math.round(accuracy * 100);
                const status = accuracy === null ? "未着手" : accuracy < 0.7 ? "弱点" : "定着中";
                const detailId = `accuracy-detail-${category.key}`;
                return (
                  <article
                    className={`accuracy-card accuracy-${status === "未着手" ? "unstarted" : status === "弱点" ? "weak" : "steady"}`}
                    key={category.key}
                    role="listitem"
                  >
                    <div className="accuracy-card-head">
                      <h3>{category.label}</h3>
                      <span className="accuracy-status">{status}</span>
                    </div>
                    <p className="accuracy-value">
                      {accuracy === null ? "未集計" : `${percentage}%`}
                    </p>
                    <div
                      className="accuracy-track"
                      role="progressbar"
                      aria-label={`${category.label}の正答率`}
                      aria-describedby={detailId}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={accuracy === null ? undefined : percentage}
                      aria-valuetext={accuracy === null ? "未着手" : `${percentage}パーセント`}
                    >
                      <span style={{ width: `${percentage}%` }} />
                    </div>
                    <p id={detailId} className="accuracy-detail">
                      {score?.total ? `正答 ${score.correct}回 / 試行 ${score.total}回` : "まだ回答履歴がありません"}
                    </p>
                  </article>
                );
              })}
            </div>

            <aside className="weakness-card" aria-labelledby="weakness-title">
              <p className="eyebrow">NEXT FOCUS</p>
              <h3 id="weakness-title">次に伸ばしたいカテゴリ</h3>
              {weakCategories.length ? (
                <>
                  <p>未着手、または正答率70%未満のカテゴリを優先して復習しましょう。</p>
                  <ul>
                    {weakCategories.map((row) => (
                      <li key={row.category}>
                        <span>{categoryLabel(row.category)}</span>
                        <strong>
                          {row.accuracy === null ? "未着手" : `正答率 ${Math.round(row.accuracy * 100)}%`}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>全カテゴリで正答率70%以上です。この調子で復習を続けましょう。</p>
              )}
            </aside>
          </div>
        </section>

        <section className="mock-section" id="mock" aria-labelledby="mock-title">
          <div>
            <p className="eyebrow light">MOCK EXAM</p>
            <h2 id="mock-title">60分ミニ模試</h2>
            <p>{mockDisplayCount}問をカテゴリ配分で抽選し、ヒントや即時解説に頼らず実力を確認します。</p>
          </div>
          <div className="mock-meta"><span><b>{String(mockDisplayCount).padStart(2, "0")}</b> 問</span><span><b>60</b> 分想定</span></div>
          {mockMode ? (
            <button className="ivory-button" type="button" onClick={exitMock}>模試モードを終了</button>
          ) : (
            <button className="ivory-button" type="button" onClick={startMock}>模試を始める</button>
          )}
        </section>
        <Grade3Supplement completedLessons={completedLessons} completed={completed} review={review}
          onToggleLessonComplete={toggleLessonComplete} onRecordAttempt={recordAttempt} />
        </>
        )}
      </main>

      <StudyToolsDrawer key={`tools-${workspaceKey}`}
        activeQuestionId={activeQuestionId}
        scratchpads={scratchpads}
        onScratchChange={text => updateStudy({ scratchpads: { ...scratchpads, [activeQuestionId]: text } })}
        open={toolsOpen}
        onClose={closeTools}
        memo={memo}
        onMemoChange={(memo) => updateStudy({ memo })}
      />

      <footer>
        <div className="brand footer-brand"><span className="brand-mark" aria-hidden="true">LP</span><strong>Ledger Path</strong></div>
        {activeGrade === "3" && <a href="#stats">成績を見る</a>}
        <p>本サービスは独立した非公式の学習パイロットです。日本商工会議所とは関係がなく、合格を保証するものではありません。問題・解説・学習スコアは独自作成です。</p>
        <small>© 2026 Ledger Path / boki-learning</small>
      </footer>

      {hydrated && onboarding && (
        <div className="modal-backdrop">
          <div
            className="onboarding-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            aria-describedby="welcome-description"
            onKeyDown={trapDialogFocus}
          >
            <p className="eyebrow">WELCOME</p>
            <h2 id="welcome-title">学習のペースを決めましょう</h2>
            <p id="welcome-description">あとからリセットできます。ニックネームは入力しなくても始められます。</p>
            <form onSubmit={finishOnboarding}>
              <label htmlFor="nickname">ニックネーム <small>任意</small></label>
              <input id="nickname" value={nickname} onChange={(event) => updateStudy({ nickname: event.target.value })} placeholder="例：はる" maxLength={20} autoFocus />
              <label htmlFor="target-grade">学習する級</label>
              <select
                id="target-grade"
                value={activeGrade}
                onChange={(event) => setActiveGrade(event.target.value as ActiveGrade)}
              >
                <option value="1">日商簿記1級（4科目）</option>
                <option value="2">日商簿記2級（商業簿記・工業簿記）</option>
                <option value="3">日商簿記3級（基礎・仕訳）</option>
              </select>
              <label htmlFor="daily-minutes">1日の学習時間</label>
              <select id="daily-minutes" value={dailyMinutes} onChange={(event) => updateStudy({ dailyMinutes: Number(event.target.value) })}>
                <option value={5}>5分</option><option value={10}>10分</option><option value={15}>15分</option><option value={30}>30分</option>
              </select>
              <button className="primary-button" type="submit">Ledger Pathを始める</button>
            </form>
            <small className="privacy-note">入力内容と進捗は、このブラウザ内にのみ保存されます。</small>
          </div>
        </div>
      )}
    </div>
  );
}
