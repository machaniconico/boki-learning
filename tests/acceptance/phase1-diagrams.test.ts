import test from "node:test";
import assert from "node:assert/strict";
import { describeDiagram, diagramTable, validateDiagram } from "../../lib/diagram-spec.ts";
import type {
  ConsolTimetableSpec,
  CvpChartSpec,
  DiagramSpec,
  NpvCashflowSpec,
  ProcessBoxSpec,
  PvTimelineSpec,
  TAccountSpec,
} from "../../lib/diagram-spec.ts";

const tAccount: TAccountSpec = {
  kind: "t-account",
  title: "現金勘定のT勘定",
  description: "借方と貸方が一致する現金勘定",
  account: "現金",
  debit: [
    { label: "前期繰越", amount: 100 },
    { label: "売上", amount: 50, highlight: true },
  ],
  credit: [{ label: "仕入", amount: 150 }],
};

const processBox: ProcessBoxSpec = {
  kind: "process-box",
  title: "総合原価計算のボックス図",
  description: "月初仕掛品と当月投入が完成品・月末仕掛品・減損に配分される",
  opening: 100,
  input: 900,
  completed: 800,
  closing: 150,
  spoilage: 50,
  unit: "個",
};

const cvp: CvpChartSpec = {
  kind: "cvp-chart",
  title: "CVP図",
  description: "損益分岐点売上高を示す",
  price: 100,
  variableCost: 60,
  fixedCost: 400000,
  breakEvenSales: 1000000,
};

const pv: PvTimelineSpec = {
  kind: "pv-timeline",
  title: "現在価値の時間軸",
  description: "元本に利息が加算されて最終額になる",
  initialPv: 10000,
  interestAdditions: [500, 525],
  finalAmount: 11025,
};

const consol: ConsolTimetableSpec = {
  kind: "consol-timetable",
  title: "連結タイムテーブル",
  description: "取得時ののれん計算",
  parentRatio: 80,
  nonControllingRatio: 20,
  acquisitionCost: 9000,
  subsidiaryNetAssets: 10000,
  goodwill: 1000,
};

const npv: NpvCashflowSpec = {
  kind: "npv-cashflow",
  title: "正味現在価値のキャッシュフロー",
  description: "各期の現在価値合計から初期投資を引く",
  initialOutflow: 10000,
  presentValues: [5000, 4000, 3000],
  npv: 2000,
};

const validSpecs: DiagramSpec[] = [tAccount, processBox, cvp, pv, consol, npv];

/** 区切りの有無・形式差を許容して数値の出現を確認する */
function mentions(text: string, value: number): boolean {
  const plain = String(value);
  const grouped = value.toLocaleString("en-US");
  return text.includes(plain) || text.includes(grouped);
}

const keyNumbers: Record<DiagramSpec["kind"], number[]> = {
  "t-account": [100, 50, 150],
  "process-box": [100, 900, 800, 150, 50],
  "cvp-chart": [400000, 1000000],
  "pv-timeline": [10000, 500, 525, 11025],
  "consol-timetable": [80, 20, 9000, 10000, 1000],
  "npv-cashflow": [10000, 5000, 4000, 3000, 2000],
};

test("validateDiagram returns empty errors for valid specs of all 6 diagram kinds", () => {
  assert.deepEqual(
    validSpecs.map((spec) => spec.kind),
    ["t-account", "process-box", "cvp-chart", "pv-timeline", "consol-timetable", "npv-cashflow"],
  );
  for (const spec of validSpecs) {
    assert.deepEqual(validateDiagram(spec), [], `${spec.kind} should be valid`);
  }
});

test("validateDiagram detects broken numeric invariants for each of the 6 diagram kinds", () => {
  const broken: DiagramSpec[] = [
    // T勘定: 負の金額
    { ...tAccount, debit: [{ label: "前期繰越", amount: -100 }, { label: "売上", amount: 50 }] },
    // 製造ボックス: 月初+投入 ≠ 完成+月末+減損
    { ...processBox, completed: 700 },
    // CVP: 損益分岐点売上高が固定費/貢献利益率と一致しない
    { ...cvp, breakEvenSales: 900000 },
    // 現在価値: 最終額が 元本+利息 と不一致
    { ...pv, finalAmount: 11000 },
    // 連結: のれんが 取得原価 − 純資産×持分比率 と不一致
    { ...consol, goodwill: 500 },
    // 連結: 持分比率の合計が100%でない
    { ...consol, parentRatio: 80, nonControllingRatio: 10 },
    // NPV: npv が 現在価値合計 − 初期投資 と不一致
    { ...npv, npv: 1000 },
  ];

  const kindsSeen = new Set<string>();
  for (const spec of broken) {
    const errors = validateDiagram(spec);
    assert.ok(Array.isArray(errors));
    assert.ok(errors.length > 0, `${spec.kind} should report at least one error`);
    assert.ok(errors.every((message) => typeof message === "string" && message.length > 0));
    kindsSeen.add(spec.kind);
  }
  assert.equal(kindsSeen.size, 6, "all 6 kinds must be covered by broken specs");

  // 壊した元の spec は不変（純関数）
  for (const spec of validSpecs) {
    assert.deepEqual(validateDiagram(spec), []);
  }
});

test("describeDiagram includes title and key numeric values for each diagram kind", () => {
  for (const spec of validSpecs) {
    const text = describeDiagram(spec);
    assert.equal(typeof text, "string");
    assert.ok(text.includes(spec.title), `${spec.kind}: title missing`);
    for (const value of keyNumbers[spec.kind]) {
      assert.ok(mentions(text, value), `${spec.kind}: description must mention ${value}\n${text}`);
    }
  }
  assert.ok(describeDiagram(tAccount).includes("現金"));
});

test("diagramTable returns rectangular rows with caption and matching numeric values", () => {
  for (const spec of validSpecs) {
    const table = diagramTable(spec);
    assert.equal(typeof table.caption, "string");
    assert.ok(table.caption.length > 0, `${spec.kind}: caption must not be empty`);
    assert.ok(Array.isArray(table.headers) && table.headers.length > 0, `${spec.kind}: headers required`);
    assert.ok(Array.isArray(table.rows) && table.rows.length > 0, `${spec.kind}: rows required`);
    assert.ok(table.headers.every((header) => typeof header === "string"));

    for (const row of table.rows) {
      assert.ok(Array.isArray(row));
      assert.equal(row.length, table.headers.length, `${spec.kind}: row must be rectangular`);
      assert.ok(row.every((cell) => typeof cell === "string"));
    }

    const flattened = table.rows.map((row) => row.join(" ")).join("\n");
    for (const value of keyNumbers[spec.kind]) {
      assert.ok(mentions(flattened, value), `${spec.kind}: table must contain ${value}\n${flattened}`);
    }
  }
});
