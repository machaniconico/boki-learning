import type { Metadata } from "next";
import { GlossaryPageClient } from "../components/GlossaryPageClient";

export const metadata: Metadata = {
  title: "簿記用語辞典・横断検索",
  description:
    "日商簿記3級・2級（商業簿記・工業簿記）の重要用語・勘定科目・公式をキーワード・5要素・五十音で瞬時に検索・解説する学習辞典。",
};

export default function GlossaryPage() {
  return <GlossaryPageClient />;
}
