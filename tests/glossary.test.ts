import assert from "node:assert/strict";
import test from "node:test";
import {
  GLOSSARY_ENTRIES,
  normalizeSearchText,
  searchGlossary,
} from "../lib/glossary.ts";

test("glossary has rich coverage of Grade 3, Grade 2 and Grade 1 terms", () => {
  assert.ok(GLOSSARY_ENTRIES.length >= 120, `expected >= 120 entries, got ${GLOSSARY_ENTRIES.length}`);
  for (const grade of ["3", "2", "1"] as const) {
    const entries = searchGlossary(GLOSSARY_ENTRIES, { grade });
    assert.ok(entries.length > 0, grade);
    assert.ok(entries.every(entry => entry.grade === grade));
  }
  const ids = GLOSSARY_ENTRIES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate glossary id");

  const idSet = new Set(ids);
  for (const entry of GLOSSARY_ENTRIES) {
    assert.ok(entry.term.trim().length > 0);
    assert.ok(entry.reading.trim().length > 0);
    assert.ok(entry.shortDesc.trim().length > 0);
    assert.ok(entry.detail.trim().length > 0);
    for (const rel of entry.relatedTerms) {
      assert.ok(idSet.has(rel), `${entry.id}: relatedTerm "${rel}" does not exist`);
    }
  }
});

test("normalizeSearchText unifies katakana/hiragana and full-width/half-width", () => {
  assert.equal(normalizeSearchText("シュラッター"), normalizeSearchText("しゅらったー"));
  assert.equal(normalizeSearchText("ＣＶＰ分析"), normalizeSearchText("cvp分析"));
});

test("searchGlossary matches by kanji, hiragana, katakana, English abbreviations, and filters", () => {
  const byHiragana = searchGlossary(GLOSSARY_ENTRIES, { query: "しゅらったー" });
  assert.ok(byHiragana.some((e) => e.id === "schlatter"));

  const byAbbrev = searchGlossary(GLOSSARY_ENTRIES, { query: "BEP" });
  assert.ok(byAbbrev.some((e) => e.id === "cvp"));

  const industrialOnly = searchGlossary(GLOSSARY_ENTRIES, {
    grade: "2",
    subject: "industrial",
  });
  assert.ok(industrialOnly.length >= 10);
  assert.ok(industrialOnly.every((e) => e.grade === "2" && e.subject === "industrial"));

  const kanaNa = searchGlossary(GLOSSARY_ENTRIES, { kanaRow: "na" });
  assert.ok(kanaNa.some((e) => e.id === "goodwill"));
});
