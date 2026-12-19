import type { Metadata } from "next";
import "./globals.css";

const title = "Ledger Path｜日商簿記3級・2級・1級 学習アプリ";
const description =
  "日商簿記3級・2級・1級（商業簿記・会計学・工業簿記・原価計算）を、要点テキスト・図解解説・演習・本試験形式の模試で学べる2026年度版の学習アプリ。";

export const metadata: Metadata = {
  title: {
    default: title,
    template: "%s｜Ledger Path",
  },
  description,
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title,
    description,
    locale: "ja_JP",
    type: "website",
    images: [{ url: "/og.png", width: 1717, height: 916, alt: "Ledger Path" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
