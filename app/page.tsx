import type { Metadata } from "next";
import LedgerPathApp from "./LedgerPathApp";

export const metadata: Metadata = {
  title: { absolute: "Ledger Path｜日商簿記3級・2級・1級 学習アプリ" },
  description: "日商簿記3級・2級・1級（商業簿記・会計学・工業簿記・原価計算）の要点テキスト・図解解説・演習・本試験形式模試を収録した2026年度版の簿記学習アプリ。",
};

export default function Home() {
  return <LedgerPathApp />;
}
