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
