"use client";

import { GRADE1_SUBJECTS } from "../../lib/learning-types";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ELEMENT_LABELS,
  GLOSSARY_ENTRIES,
  KANA_ROWS,
  SUBJECT_LABELS,
  searchGlossary,
  type GlossaryElement,
  type GlossaryEntry,
  type GlossaryGrade,
  type GlossarySubject,
} from "../../lib/glossary";

const POPULAR_QUERIES = [
  "のれん",
  "税効果",
  "有価証券",
  "シュラッター図",
  "CVP",
  "貸倒引当金",
  "仕掛品",
  "圧縮記帳",
];

const entryById = new Map(GLOSSARY_ENTRIES.map((e) => [e.id, e]));

export function GlossaryPageClient() {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState<"all" | GlossaryGrade>("all");
  const [subject, setSubject] = useState<"all" | GlossarySubject>("all");
  const [element, setElement] = useState<"all" | GlossaryElement>("all");
  const [kanaRow, setKanaRow] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(GLOSSARY_ENTRIES[0].id);

  const filtered = useMemo(
    () =>
      searchGlossary(GLOSSARY_ENTRIES, {
        query,
        grade,
        subject,
        element,
        kanaRow,
      }),
    [query, grade, subject, element, kanaRow],
  );

  const activeEntry: GlossaryEntry | null = useMemo(() => {
    const found = filtered.find((item) => item.id === selectedId);
    return found ?? filtered[0] ?? null;
  }, [filtered, selectedId]);

  const jumpToTerm = (id: string) => {
    const target = entryById.get(id);
    if (!target) return;
    setQuery("");
    setGrade("all");
    setSubject("all");
    setElement("all");
    setKanaRow(null);
    setSelectedId(id);
    document.getElementById("glossary-detail")?.scrollIntoView({ behavior: "smooth" });
  };

  const resetFilters = () => {
    setQuery("");
    setGrade("all");
    setSubject("all");
    setElement("all");
    setKanaRow(null);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#glossary-main">
        本文へ移動
      </a>

      <header className="site-header">
        <Link className="brand" href="/" aria-label="Ledger Path ホームへ戻る">
          <span className="brand-mark" aria-hidden="true">LP</span>
          <span>
            <strong>Ledger Path</strong>
            <small>簿記用語辞典・横断検索</small>
          </span>
        </Link>
        <nav aria-label="辞典ナビゲーション">
          <Link href="/">← 学習画面へ戻る</Link>
          <a href="#glossary-search">検索</a>
          <a href="#glossary-list">用語一覧</a>
        </nav>
      </header>

      <main id="glossary-main" className="glossary-main">
        <section className="glossary-hero ledger-grid" id="glossary-search" aria-labelledby="glossary-title">
          <div className="glossary-hero-inner">
            <p className="eyebrow">BOKI GLOSSARY &amp; SEARCH</p>
            <h1 id="glossary-title">日商簿記3級・2級 用語辞典＆検索（1級対応）</h1>
            <p className="glossary-lead">
              勘定科目・5要素のホームポジション（借方増／貸方増）・計算公式・本試験のひっかけポイントを、漢字・ひらがな・略称（CVP / BEP / FIFO / BS / PL 等）で横断検索できます。
            </p>

            <div className="glossary-search-box">
              <label htmlFor="glossary-search-input" className="sr-only">
                簿記用語・勘定科目・公式を検索
              </label>
              <input
                id="glossary-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例：のれん、繰延税金資産、しゅらったー、BEP、未渡小切手..."
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  className="secondary-button glossary-clear-btn"
                  onClick={() => setQuery("")}
                >
                  クリア
                </button>
              )}
            </div>

            <div className="popular-queries" aria-label="よく検索される用語">
              <span>よく検索される語：</span>
              {POPULAR_QUERIES.map((word) => (
                <button
                  type="button"
                  key={word}
                  className="popular-chip"
                  onClick={() => {
                    setQuery(word);
                    setKanaRow(null);
                  }}
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="content-section glossary-filters-section" aria-label="絞り込みフィルタ">
          <div className="glossary-filter-groups">
            <div className="glossary-filter-row" role="group" aria-label="級で絞り込み">
              <span className="filter-label">級：</span>
              {(
                [
                  ["all", "すべて"],
                  ["1", "1級"],
                  ["2", "2級"],
                  ["3", "3級"],
                ] as ["all" | GlossaryGrade, string][]
              ).map(([val, label]) => (
                <button
                  type="button"
                  key={val}
                  className={`status-chip ${grade === val ? "is-active" : ""}`}
                  aria-pressed={grade === val}
                  onClick={() => setGrade(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="glossary-filter-row" role="group" aria-label="科目で絞り込み">
              <span className="filter-label">科目：</span>
              {(
                [
                  ["all", "すべて"],
                  ...GRADE1_SUBJECTS.map((key) => [key, SUBJECT_LABELS[key]]),
                  ["common", "共通基礎"],
                ] as ["all" | GlossarySubject, string][]
              ).map(([val, label]) => (
                <button
                  type="button"
                  key={val}
                  className={`status-chip ${subject === val ? "is-active" : ""}`}
                  aria-pressed={subject === val}
                  onClick={() => setSubject(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="glossary-filter-row" role="group" aria-label="要素で絞り込み">
              <span className="filter-label">区分：</span>
              <button
                type="button"
                className={`status-chip ${element === "all" ? "is-active" : ""}`}
                aria-pressed={element === "all"}
                onClick={() => setElement("all")}
              >
                すべて
              </button>
              {(Object.keys(ELEMENT_LABELS) as GlossaryElement[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={`status-chip ${element === key ? "is-active" : ""}`}
                  aria-pressed={element === key}
                  onClick={() => setElement(key)}
                >
                  {ELEMENT_LABELS[key]}
                </button>
              ))}
            </div>

            <div className="glossary-filter-row kana-row" role="group" aria-label="五十音インデックス">
              <span className="filter-label">五十音：</span>
              <button
                type="button"
                className={`kana-btn ${kanaRow === null ? "is-active" : ""}`}
                onClick={() => setKanaRow(null)}
              >
                全
              </button>
              {KANA_ROWS.map((row) => (
                <button
                  type="button"
                  key={row.key}
                  className={`kana-btn ${kanaRow === row.key ? "is-active" : ""}`}
                  aria-pressed={kanaRow === row.key}
                  onClick={() => setKanaRow(kanaRow === row.key ? null : row.key)}
                >
                  {row.label}
                </button>
              ))}
            </div>
          </div>

          <div className="glossary-result-bar" role="status" aria-live="polite">
            <strong>{filtered.length} 件</strong>
            <span> / 全 {GLOSSARY_ENTRIES.length} 用語を表示中</span>
            {(query || grade !== "all" || subject !== "all" || element !== "all" || kanaRow) && (
              <button type="button" className="text-button" onClick={resetFilters}>
                条件をすべてリセット
              </button>
            )}
          </div>
        </section>

        <section className="content-section glossary-workspace" id="glossary-list" aria-label="検索結果と用語解説">
          {filtered.length === 0 ? (
            <div className="glossary-empty">
              <p>「{query}」に一致する用語が見つかりませんでした。</p>
              <button type="button" className="secondary-button" onClick={resetFilters}>
                フィルタをリセットして全用語を表示
              </button>
            </div>
          ) : (
            <div className="glossary-grid">
              <div className="glossary-list-col" role="list" aria-label="用語一覧">
                {filtered.map((item) => {
                  const isSelected = activeEntry?.id === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      role="listitem"
                      className={`glossary-card ${isSelected ? "is-active" : ""}`}
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <div className="glossary-card-badges">
                        <span className={`subject-tag ${item.subject === "industrial" || item.subject === "costing" ? "industrial" : "commercial"}`}>
                          {item.grade}級・{SUBJECT_LABELS[item.subject]}
                        </span>
                        <span className="element-badge">{ELEMENT_LABELS[item.element]}</span>
                        {item.normalSide !== "none" && (
                          <span className={`side-badge ${item.normalSide}`}>
                            {item.normalSide === "debit" ? "借方増" : "貸方増"}
                          </span>
                        )}
                      </div>
                      <strong className="glossary-card-term">{item.term}</strong>
                      <small className="glossary-card-reading">{item.reading}</small>
                      <p className="glossary-card-desc">{item.shortDesc}</p>
                    </button>
                  );
                })}
              </div>

              {activeEntry && (
                <article
                  className="glossary-detail-card"
                  id="glossary-detail"
                  aria-live="polite"
                >
                  <div className="glossary-card-badges">
                    <span className={`subject-tag ${activeEntry.subject === "industrial" || activeEntry.subject === "costing" ? "industrial" : "commercial"}`}>
                      日商簿記{activeEntry.grade}級・{SUBJECT_LABELS[activeEntry.subject]}
                    </span>
                    <span className="element-badge">{ELEMENT_LABELS[activeEntry.element]}</span>
                    {activeEntry.normalSide !== "none" && (
                      <span className={`side-badge ${activeEntry.normalSide}`}>
                        ホームポジション：{activeEntry.normalSide === "debit" ? "借方（左）で増加" : "貸方（右）で増加"}
                      </span>
                    )}
                  </div>

                  <h2>{activeEntry.term}</h2>
                  <p className="glossary-detail-reading">{activeEntry.reading}</p>

                  <div className="glossary-detail-block">
                    <h3>要点</h3>
                    <p>{activeEntry.shortDesc}</p>
                  </div>

                  <div className="glossary-detail-block">
                    <h3>詳しい解説・試験対策</h3>
                    <p>{activeEntry.detail}</p>
                  </div>

                  <div className="glossary-detail-block">
                    <h3>代表仕訳・公式</h3>
                    <p className="glossary-example-box tabular-nums">{activeEntry.example}</p>
                  </div>

                  {activeEntry.tags.length > 0 && (
                    <div className="glossary-tags">
                      {activeEntry.tags.map((tag) => (
                        <button
                          type="button"
                          key={tag}
                          className="popular-chip"
                          onClick={() => setQuery(tag)}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {activeEntry.relatedTerms.length > 0 && (
                    <div className="glossary-detail-block">
                      <h3>関連用語</h3>
                      <div className="related-terms">
                        {activeEntry.relatedTerms.map((relId) => {
                          const rel = entryById.get(relId);
                          if (!rel) return null;
                          return (
                            <button
                              type="button"
                              key={relId}
                              className="related-term-btn"
                              onClick={() => jumpToTerm(relId)}
                            >
                              {rel.term} →
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="glossary-detail-footer">
                    <Link className="primary-button" href="/">
                      学習画面で問題を解く →
                    </Link>
                  </div>
                </article>
              )}
            </div>
          )}
        </section>
      </main>

      <footer>
        <div className="brand footer-brand">
          <span className="brand-mark" aria-hidden="true">LP</span>
          <strong>Ledger Path</strong>
        </div>
        <p>本サービスは独立した非公式の学習ツールです。日本商工会議所とは関係がなく、合格を保証するものではありません。</p>
        <small>© 2026 Ledger Path / boki-learning</small>
      </footer>
    </div>
  );
}
