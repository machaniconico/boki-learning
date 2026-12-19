import type { EntryLine } from "../lib/scoring";

export function formatAnswer(lines: EntryLine[]) {
  return lines
    .map(
      (line) =>
        `${line.side === "debit" ? "借方" : "貸方"} ${line.account} ${BigInt(line.amount).toLocaleString("ja-JP")}円`,
    )
    .join(" ／ ");
}

export function toggleId(items: string[], id: string) {
  return items.includes(id) ? items.filter((item) => item !== id) : [...items, id];
}

export function formatElapsedTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}
