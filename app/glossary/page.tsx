import type { Metadata } from "next";
import { GlossaryPageClient } from "../components/GlossaryPageClient";

export const metadata: Metadata = {
  title: "日商簿記3級・2級・1級 用語辞典＆検索",
  description:
    "日商簿記3級・2級・1級（商業簿記・会計学・工業簿記・原価計算）の重要用語・勘定科目・公式をキーワード・5要素・五十音で瞬時に検索・解説する学習辞典。",
};

export default function GlossaryPage() {
  return <GlossaryPageClient />;
}
