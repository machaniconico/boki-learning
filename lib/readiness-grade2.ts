import { GRADE2_LESSONS } from "./lessons-grade2.ts";
import { grade2Questions } from "./questions-grade2.ts";

export type ReadinessRank = "S" | "A" | "B" | "C" | "D";

export type Grade2ReadinessInput = {
  completedQuestionIds: readonly string[];
  completedLessonIds: readonly string[];
  mockScores: readonly number[];
  examDateIso: string | null;
  nowMs: number;
};

export type Grade2ReadinessReport = {
  predictedScore: number;
  rank: ReadinessRank;
  rankLabel: string;
  commercialScore: number; // 0..60
  industrialScore: number; // 0..40
  commercialLessonRate: number; // 0..100
  industrialLessonRate: number; // 0..100
  commercialDrillRate: number; // 0..100
  industrialDrillRate: number; // 0..100
  bestMockScore: number | null;
  daysUntilExam: number | null;
  recommendedDailyQuestions: number;
  nextActionAdvice: string;
};

const commercialLessons = GRADE2_LESSONS.filter((l) => l.subject === "commercial");
const industrialLessons = GRADE2_LESSONS.filter((l) => l.subject === "industrial");
const commercialQuestions = grade2Questions.filter((q) => q.subject === "commercial");
const industrialQuestions = grade2Questions.filter((q) => q.subject === "industrial");

function pct(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export function calculateDaysUntilExam(examDateIso: string | null, nowMs: number): number | null {
  if (!nowMs || !examDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(examDateIso)) return null;
  const [y, m, d] = examDateIso.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  return diffDays;
}

export function calculateGrade2Readiness(input: Grade2ReadinessInput): Grade2ReadinessReport {
  const completedQ = new Set(input.completedQuestionIds);
  const completedL = new Set(input.completedLessonIds);

  const comLDone = commercialLessons.filter((l) => completedL.has(l.id)).length;
  const indLDone = industrialLessons.filter((l) => completedL.has(l.id)).length;
  const comQDone = commercialQuestions.filter((q) => completedQ.has(q.id)).length;
  const indQDone = industrialQuestions.filter((q) => completedQ.has(q.id)).length;

  const commercialLessonRate = pct(comLDone, commercialLessons.length);
  const industrialLessonRate = pct(indLDone, industrialLessons.length);
  const commercialDrillRate = pct(comQDone, commercialQuestions.length);
  const industrialDrillRate = pct(indQDone, industrialQuestions.length);

  // 商業60点・工業40点の本試験配点に基づく基礎到達点（テキスト35% + 仕訳65%）
  const baseCommercial = Math.round(((commercialLessonRate * 0.35 + commercialDrillRate * 0.65) / 100) * 60);
  const baseIndustrial = Math.round(((industrialLessonRate * 0.35 + industrialDrillRate * 0.65) / 100) * 40);
  const baseTotal = baseCommercial + baseIndustrial;

  const bestMockScore =
    input.mockScores.length > 0 ? Math.max(...input.mockScores) : null;

  // 模試受験済みなら、模試実績（45%）＋日常習得度（55%）で予測スコアを算出
  const predictedScore =
    bestMockScore !== null
      ? Math.min(100, Math.round(baseTotal * 0.55 + bestMockScore * 0.45))
      : baseTotal;

  let rank: ReadinessRank = "D";
  let rankLabel = "基礎着手期";
  if (predictedScore >= 88) {
    rank = "S";
    rankLabel = "合格確実圏";
  } else if (predictedScore >= 72) {
    rank = "A";
    rankLabel = "合格到達圏";
  } else if (predictedScore >= 55) {
    rank = "B";
    rankLabel = "合格まであと一歩";
  } else if (predictedScore >= 30) {
    rank = "C";
    rankLabel = "基礎固め中";
  }

  const daysUntilExam = calculateDaysUntilExam(input.examDateIso, input.nowMs);
  const remainingQuestions = Math.max(
    0,
    grade2Questions.length - (comQDone + indQDone),
  );
  const recommendedDailyQuestions =
    daysUntilExam !== null && daysUntilExam > 0
      ? Math.max(3, Math.ceil((remainingQuestions * 2) / daysUntilExam))
      : 5;

  let nextActionAdvice = "";
  if (industrialDrillRate < 50 && industrialDrillRate <= commercialDrillRate) {
    nextActionAdvice =
      "得点源になりやすい工業簿記（40点）を優先しましょう。まず勘定連絡図・予定配賦・ボックス図を固めると合格が一気に近づきます。";
  } else if (commercialDrillRate < 60) {
    nextActionAdvice =
      "商業簿記の頻出論点（有価証券・固定資産・税効果・連結会計）の仕訳を重点的に反復し、第1問20点の満点を目指しましょう。";
  } else if (bestMockScore === null || bestMockScore < 70) {
    nextActionAdvice =
      "基礎知識は十分に整っています。本試験形式の90分模擬試験（全3回）に挑戦し、時間配分と70点突破の感覚を仕上げましょう。";
  } else {
    nextActionAdvice =
      "合格圏に到達しています！付箋を付けた問題と復習キューを毎日少しずつ回し、本番まで正答率を維持しましょう。";
  }

  return {
    predictedScore,
    rank,
    rankLabel,
    commercialScore: baseCommercial,
    industrialScore: baseIndustrial,
    commercialLessonRate,
    industrialLessonRate,
    commercialDrillRate,
    industrialDrillRate,
    bestMockScore,
    daysUntilExam,
    recommendedDailyQuestions,
    nextActionAdvice,
  };
}
