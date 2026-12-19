"use client";

import type { ReactNode } from "react";
import {
  describeDiagram,
  type ConsolTimetableSpec,
  type CvpChartSpec,
  type DiagramSpec,
  type NpvCashflowSpec,
  type ProcessBoxSpec,
  type PvTimelineSpec,
  type TAccountSpec,
} from "../../../lib/diagram-spec";
import {
  ArrowMarker, DG, PLANNED_DASH, Legend, Rule, StepGroup, SvgFrame, Txt,
  fitHeights, formatAmount, formatOutflow, useSvgIds,
  type LegendItem,
} from "./primitives";

/**
 * 1級向けデータ駆動SVG図解。6種の DiagramSpec を数値からそのまま描く。
 *
 * ステップ連動: 図は「グループ」に分かれ、activeStep(0始まり)番目のグループを強調し、
 * 他は opacity 0.38 に落とす。グループ数が activeStep に足りないときは最後のグループを強調する。
 */

type Ids = (name: string) => string;
type Built = { width: number; height: number; defs?: ReactNode; content: ReactNode };

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const percent = (value: number) => `${formatAmount(Math.round(value * 10) / 10)}%`;

/** 等幅数字の概算幅(二重線の長さ決め用)。 */
const monoWidth = (text: string, size: number) => text.length * size * 0.62;

/* ───────── グループ名(ステップ連動・注目箇所ボタン用) ───────── */

export function diagramGroupLabels(spec: DiagramSpec): string[] {
  switch (spec.kind) {
    case "t-account":
      return ["借方", "貸方", "合計(貸借一致)"];
    case "process-box":
      return ["投入側(月初・投入)", "完成", "月末", ...((spec.spoilage ?? 0) > 0 ? ["減損"] : [])];
    case "cvp-chart":
      return ["固定費", "総原価線", "売上高線", "損益分岐点"];
    case "pv-timeline":
      return ["元本", ...spec.interestAdditions.map((_, i) => `第${i + 1}期の利息`), "最終額"];
    case "consol-timetable":
      return ["取得原価", "子会社純資産と持分", "のれん"];
    case "npv-cashflow":
      return ["初期投資", ...spec.presentValues.map((_, i) => `第${i + 1}期の現在価値`), "正味現在価値"];
  }
}

/* ───────── T勘定 ───────── */

function buildTAccount(spec: TAccountSpec): Built {
  const width = 600;
  const rows = Math.max(spec.debit.length, spec.credit.length, 1);
  const rowH = 34;
  const firstTop = 78;
  const sepY = firstTop + rows * rowH + 6;
  const totalY = sepY + 26;
  const ruleY = totalY + 9;
  const bottom = ruleY + 14;
  const height = bottom + 46;
  const hasHighlight = [...spec.debit, ...spec.credit].some((line) => line.highlight);

  const side = (lines: TAccountSpec["debit"], bandX: number, labelX: number, amountX: number) =>
    lines.map((line, i) => {
      const top = firstTop + i * rowH;
      const baseline = top + 22;
      return (
        <g key={`${line.label}-${i}`}>
          {line.highlight && (
            <>
              <rect x={bandX} y={top + 2} width={264} height={rowH - 4} rx={3} fill={DG.marker} />
              <rect x={bandX} y={top + 2} width={3} height={rowH - 4} fill={DG.ink} />
            </>
          )}
          <Txt x={labelX} y={baseline} size={13} weight={line.highlight ? 700 : 400}>{line.label}</Txt>
          <Txt x={amountX} y={baseline} size={14} weight={700} anchor="end" mono>{formatAmount(line.amount)}</Txt>
        </g>
      );
    });

  const debitTotal = sum(spec.debit.map((line) => line.amount));
  const creditTotal = sum(spec.credit.map((line) => line.amount));
  const legend: LegendItem[] = [{ kind: "confirmed", label: "合計(貸借一致)" }];
  if (hasHighlight) legend.push({ kind: "mark", label: "注目行" });

  return {
    width,
    height,
    content: (
      <>
        <Txt x={300} y={28} size={17} weight={700} anchor="middle" serif>{spec.account}</Txt>
        <Rule x1={24} y1={42} x2={576} y2={42} width={2.4} />
        <Rule x1={300} y1={42} x2={300} y2={bottom} width={2.4} />
        <StepGroup index={0} bounds={{ x: 24, y: 48, width: 272, height: sepY - 48 }}>
          <Txt x={40} y={66} size={12} weight={700} fill={DG.muted}>借方</Txt>
          {side(spec.debit, 28, 40, 288)}
        </StepGroup>
        <StepGroup index={1} bounds={{ x: 304, y: 48, width: 272, height: sepY - 48 }}>
          <Txt x={316} y={66} size={12} weight={700} fill={DG.muted}>貸方</Txt>
          {side(spec.credit, 304, 316, 564)}
        </StepGroup>
        <StepGroup index={2} bounds={{ x: 24, y: sepY + 2, width: 552, height: ruleY - sepY + 10 }}>
          <Rule x1={36} y1={sepY} x2={292} y2={sepY} color={DG.line} width={1.5} />
          <Rule x1={312} y1={sepY} x2={568} y2={sepY} color={DG.line} width={1.5} />
          <Txt x={40} y={totalY} size={12} fill={DG.muted}>合計</Txt>
          <Txt x={288} y={totalY} size={14} weight={700} anchor="end" mono>{formatAmount(debitTotal)}</Txt>
          <Rule x1={180} y1={ruleY} x2={292} y2={ruleY} kind="confirmed" />
          <Txt x={316} y={totalY} size={12} fill={DG.muted}>合計</Txt>
          <Txt x={564} y={totalY} size={14} weight={700} anchor="end" mono>{formatAmount(creditTotal)}</Txt>
          <Rule x1={456} y1={ruleY} x2={568} y2={ruleY} kind="confirmed" />
        </StepGroup>
        <Legend x={28} y={height - 18} items={legend} />
      </>
    ),
  };
}

/* ───────── ボックス図 ───────── */

type BoxCell = { label: string; value: number; group: number; fill: string; dashed?: boolean };

function buildProcessBox(spec: ProcessBoxSpec, ids: Ids): Built {
  const width = 600;
  const top = 62;
  const boxH = 200;
  const bottom = top + boxH;
  const spoilage = spec.spoilage ?? 0;
  const inCells: BoxCell[] = [
    { label: "月初", value: spec.opening, group: 0, fill: DG.ivory },
    { label: "投入", value: spec.input, group: 0, fill: DG.paper },
  ];
  const outCells: BoxCell[] = [
    { label: "完成", value: spec.completed, group: 1, fill: DG.forestSoft },
    { label: "月末", value: spec.closing, group: 2, fill: DG.paper },
    ...(spoilage > 0 ? [{ label: "減損", value: spoilage, group: 3, fill: DG.vermilionSoft, dashed: true }] : []),
  ];

  const column = (cells: BoxCell[], x: number, w: number) => {
    const heights = fitHeights(cells.map((cell) => cell.value), boxH, 40);
    let y = top;
    return cells.map((cell, i) => {
      const cellY = y;
      const h = heights[i];
      y += h;
      const baseline = cellY + h / 2 + 5;
      return {
        group: cell.group,
        bounds: { x: x - 5, y: cellY - 4, width: w + 10, height: h + 8 },
        node: (
          <g key={cell.label}>
            <rect
              x={x} y={cellY} width={w} height={h}
              fill={cell.fill} stroke={DG.ink} strokeWidth={1.8}
              strokeDasharray={cell.dashed ? PLANNED_DASH : undefined}
            />
            <Txt x={x + 12} y={baseline} size={13} weight={700}>{cell.label}</Txt>
            <Txt x={x + w - 12} y={baseline} size={15} weight={700} anchor="end" mono>
              {formatAmount(cell.value) + spec.unit}
            </Txt>
          </g>
        ),
      };
    });
  };

  const leftX = 40;
  const rightX = 350;
  const boxW = 210;
  const left = column(inCells, leftX, boxW);
  const right = column(outCells, rightX, boxW);
  const inTotal = spec.opening + spec.input;
  const outTotal = spec.completed + spec.closing + spoilage;
  const midY = top + boxH / 2;
  const legend: LegendItem[] = [{ kind: "confirmed", label: "合計(数量一致)" }];
  if (spoilage > 0) legend.push({ kind: "planned", label: "減損(ロス)" });

  return {
    width,
    height: bottom + 78,
    defs: <ArrowMarker id={ids("arrow")} color={DG.ink} />,
    content: (
      <>
        <Txt x={leftX + boxW / 2} y={48} size={13} weight={700} anchor="middle" fill={DG.muted}>投入側</Txt>
        <Txt x={rightX + boxW / 2} y={48} size={13} weight={700} anchor="middle" fill={DG.muted}>産出側</Txt>
        <StepGroup index={0} bounds={left[0].bounds}>
          {left.map((cell) => cell.node)}
        </StepGroup>
        {right.map((cell) => (
          <StepGroup key={cell.group} index={cell.group} bounds={cell.bounds}>{cell.node}</StepGroup>
        ))}
        <Rule x1={258} y1={midY} x2={342} y2={midY} markerEnd={`url(#${ids("arrow")})`} />
        <Txt x={300} y={midY - 10} size={12} anchor="middle" fill={DG.muted}>数量が一致</Txt>
        <Txt x={leftX + boxW / 2} y={bottom + 26} size={14} weight={700} anchor="middle" mono>
          {"計 " + formatAmount(inTotal) + spec.unit}
        </Txt>
        <Rule x1={leftX} y1={bottom + 34} x2={leftX + boxW} y2={bottom + 34} kind="confirmed" />
        <Txt x={rightX + boxW / 2} y={bottom + 26} size={14} weight={700} anchor="middle" mono>
          {"計 " + formatAmount(outTotal) + spec.unit}
        </Txt>
        <Rule x1={rightX} y1={bottom + 34} x2={rightX + boxW} y2={bottom + 34} kind="confirmed" />
        <Legend x={28} y={bottom + 62} items={legend} />
      </>
    ),
  };
}

/* ───────── CVPグラフ ───────── */

function buildCvp(spec: CvpChartSpec, ids: Ids): Built {
  const width = 600;
  const height = 388;
  const L = 92;
  const R = 560;
  const T = 40;
  const B = 270;
  const bep = spec.breakEvenSales;
  const variableRate = spec.price > 0 ? spec.variableCost / spec.price : 0;
  const xmax = Math.max(bep * 1.6, spec.fixedCost * 1.2, 1);
  const costAt = (sales: number) => spec.fixedCost + variableRate * sales;
  const ymax = Math.max(xmax, costAt(xmax));
  const sx = (value: number) => L + (value / xmax) * (R - L);
  const sy = (value: number) => B - (value / ymax) * (B - T);
  const pattern = ids("loss");
  const costEnd = costAt(xmax);
  const fixedY = sy(spec.fixedCost);
  const costEndY = sy(costEnd);
  const bx = sx(bep);
  const by = sy(bep);
  // 固定費の2行と分岐点の金額は同じ位置で右揃えになるため、近接時は分岐点の金額を上に逃がす。
  const bepAmountY = Math.min(by + 4, fixedY - 24);
  const costLabelY = costEndY + (fixedY - costEndY < 16 ? 24 : 20);
  const bepLabelX = Math.max(L + 72, bx);

  const bracketY = B + 58;

  return {
    width,
    height,
    defs: (
      <>
        <ArrowMarker id={ids("arrow")} color={DG.ink} />
        <pattern id={pattern} patternUnits="userSpaceOnUse" width={7} height={7} patternTransform="rotate(45)">
          <rect width={7} height={7} fill={DG.vermilionSoft} />
          <line x1={0} y1={0} x2={0} y2={7} stroke={DG.vermilion} strokeWidth={1} />
        </pattern>
      </>
    ),
    content: (
      <>
        <Rule x1={L} y1={B} x2={R + 8} y2={B} markerEnd={`url(#${ids("arrow")})`} />
        <Rule x1={L} y1={B} x2={L} y2={T - 8} markerEnd={`url(#${ids("arrow")})`} />
        <Txt x={L} y={T - 14} size={12} fill={DG.muted} anchor="middle">金額</Txt>
        <Txt x={R} y={B + 22} size={12} fill={DG.muted} anchor="end">売上高</Txt>
        <Txt x={L - 8} y={B + 18} size={12} fill={DG.muted} anchor="end">0</Txt>

        <StepGroup index={0} bounds={{ x: 20, y: fixedY - 18, width: R - 12, height: 36 }}>
          <Rule x1={L} y1={fixedY} x2={R} y2={fixedY} kind="planned" color={DG.muted} width={1.6} />
          <Txt x={L - 8} y={fixedY - 4} size={12} fill={DG.muted} anchor="end">固定費</Txt>
          <Txt x={L - 8} y={fixedY + 12} size={12} weight={700} anchor="end" mono>{formatAmount(spec.fixedCost)}</Txt>
        </StepGroup>

        <StepGroup index={1} bounds={{ x: L - 4, y: costEndY - 12, width: R - L + 16, height: Math.max(fixedY, costLabelY) - costEndY + 20 }}>
          <Rule x1={L} y1={fixedY} x2={R} y2={costEndY} color={DG.vermilion} width={2.6} />
          <Txt x={R - 4} y={costLabelY} size={12.5} weight={700} fill={DG.vermilion} anchor="end" halo>
            {"総原価線(変動費率 " + percent(variableRate * 100) + ")"}
          </Txt>
        </StepGroup>

        <StepGroup index={2} bounds={{ x: L - 4, y: T - 12, width: R - L + 16, height: B - T + 24 }}>
          <Rule x1={sx(0)} y1={sy(0)} x2={sx(xmax)} y2={sy(xmax)} width={2.6} />
          <Txt x={R - 4} y={sy(xmax) - 8} size={12.5} weight={700} anchor="end">売上高線</Txt>
        </StepGroup>

        <StepGroup index={3} bounds={{ x: bx - 66, y: by - 24, width: 132, height: bracketY - by + 36 }}>
          <polygon
            points={`${sx(0)},${sy(spec.fixedCost)} ${bx},${by} ${sx(0)},${sy(0)}`}
            fill={`url(#${pattern})`} opacity={0.75}
          />
          <polygon
            points={`${bx},${by} ${sx(xmax)},${sy(xmax)} ${sx(xmax)},${sy(costEnd)}`}
            fill={DG.forestSoft} opacity={0.9}
          />
          <Rule x1={bx} y1={by} x2={bx} y2={B} kind="planned" color={DG.forest} width={1.6} />
          <Rule x1={L} y1={by} x2={bx} y2={by} kind="planned" color={DG.forest} width={1.6} />
          {bepAmountY < by + 4 && (
            <Rule x1={L - 5} y1={bepAmountY - 4} x2={L} y2={by} kind="planned" color={DG.forest} width={1.2} />
          )}
          <Txt x={L - 8} y={bepAmountY} size={12} weight={700} anchor="end" mono fill={DG.forest}>{formatAmount(bep)}</Txt>
          <circle cx={bx} cy={by} r={7} fill={DG.paper} stroke={DG.forest} strokeWidth={2.4} />
          <circle cx={bx} cy={by} r={2.6} fill={DG.forest} />
          <Txt x={bepLabelX} y={B + 22} size={12.5} weight={700} anchor="middle" fill={DG.forest}>損益分岐点売上高</Txt>
          <Txt x={bepLabelX} y={B + 40} size={13} weight={700} anchor="middle" mono fill={DG.forest}>{formatAmount(bep)}</Txt>
          <Rule x1={L + 4} y1={bracketY} x2={bx - 6} y2={bracketY} color={DG.vermilion} width={1.8} />
          <Rule x1={L + 4} y1={bracketY - 5} x2={L + 4} y2={bracketY + 5} color={DG.vermilion} width={1.8} />
          <Rule x1={bx - 6} y1={bracketY - 5} x2={bx - 6} y2={bracketY + 5} color={DG.vermilion} width={1.8} />
          <Txt x={(L + bx) / 2} y={bracketY + 22} size={12.5} weight={700} anchor="middle" fill={DG.vermilion}>△ 損失ゾーン</Txt>
          <Rule x1={bx + 6} y1={bracketY} x2={R} y2={bracketY} color={DG.forest} width={1.8} />
          <Rule x1={bx + 6} y1={bracketY - 5} x2={bx + 6} y2={bracketY + 5} color={DG.forest} width={1.8} />
          <Rule x1={R} y1={bracketY - 5} x2={R} y2={bracketY + 5} color={DG.forest} width={1.8} />
          <Txt x={(bx + R) / 2} y={bracketY + 22} size={12.5} weight={700} anchor="middle" fill={DG.forest}>利益ゾーン</Txt>
        </StepGroup>

        <Legend
          x={28} y={height - 16}
          items={[
            { kind: "actual", label: "売上高線・総原価線" },
            { kind: "planned", label: "固定費・損益分岐点の補助線" },
          ]}
        />
      </>
    ),
  };
}

/* ───────── 現在価値の時間軸 ───────── */

function buildPv(spec: PvTimelineSpec, ids: Ids): Built {
  const n = spec.interestAdditions.length;
  const width = Math.max(600, 140 + n * 96);
  const step = n > 0 ? (width - 140) / n : 0;
  const xs = Array.from({ length: n + 1 }, (_, k) => (n > 0 ? 70 + k * step : width / 2));
  const axisY = 150;
  const height = axisY + 118;
  const balances = spec.interestAdditions.reduce<number[]>(
    (acc, amount) => [...acc, acc[acc.length - 1] + amount],
    [spec.initialPv],
  );
  balances[n] = n > 0 ? spec.finalAmount : spec.initialPv;
  const periodLabel = (k: number) => (k === 0 ? "現在" : `第${k}期末`);
  const arrow = `url(#${ids("arrow")})`;

  const node = (k: number, tag?: string, confirmed?: boolean) => {
    const x = xs[k];
    const text = formatAmount(balances[k]);
    const half = monoWidth(text, 14) / 2 + 8;
    return (
      <g key={`node-${k}`}>
        <circle cx={x} cy={axisY} r={6} fill={k === 0 || confirmed ? DG.ink : DG.paper} stroke={DG.ink} strokeWidth={2} />
        <Txt x={x} y={axisY + 28} size={12} fill={DG.muted} anchor="middle">{periodLabel(k)}</Txt>
        <Txt x={x} y={axisY + 52} size={14} weight={700} anchor="middle" mono>{text}</Txt>
        {confirmed && <Rule x1={x - half} y1={axisY + 59} x2={x + half} y2={axisY + 59} kind="confirmed" />}
        {tag && <Txt x={x} y={axisY + 80} size={12} weight={700} anchor="middle" fill={DG.muted}>{tag}</Txt>}
      </g>
    );
  };

  const arcs = spec.interestAdditions.map((amount, i) => {
    const k = i + 1;
    const x0 = xs[k - 1];
    const x1 = xs[k];
    const mid = (x0 + x1) / 2;
    return (
      <StepGroup key={`arc-${k}`} index={k} bounds={{ x: x0 + 8, y: 52, width: Math.max(step - 16, 40), height: axisY - 40 }}>
        <path
          d={`M ${x0 + 8} ${axisY - 12} Q ${mid} ${axisY - 80} ${x1 - 8} ${axisY - 14}`}
          fill="none" stroke={DG.ink} strokeWidth={1.8} strokeDasharray={PLANNED_DASH} markerEnd={arrow}
        />
        <Txt x={mid} y={axisY - 62} size={12} fill={DG.muted} anchor="middle">利息</Txt>
        <Txt x={mid} y={axisY - 78} size={14} weight={700} anchor="middle" mono>{"+" + formatAmount(amount)}</Txt>
      </StepGroup>
    );
  });

  const nodeBounds = (k: number) => ({ x: xs[k] - 50, y: axisY - 14, width: 100, height: 108 });

  return {
    width,
    height,
    defs: <ArrowMarker id={ids("arrow")} color={DG.ink} />,
    content: (
      <>
        <Rule x1={36} y1={axisY} x2={width - 24} y2={axisY} markerEnd={arrow} />
        <StepGroup index={0} bounds={nodeBounds(0)}>{node(0, "元本(現在価値)")}</StepGroup>
        {arcs}
        {spec.interestAdditions.slice(0, -1).map((_, i) => (
          <StepGroup key={`mid-${i + 1}`} index={i + 1} bounds={nodeBounds(i + 1)}>{node(i + 1)}</StepGroup>
        ))}
        <StepGroup index={n + 1} bounds={n > 0 ? nodeBounds(n) : { x: xs[0] - 50, y: axisY + 60, width: 100, height: 50 }}>
          {n > 0 ? node(n, "最終額", true) : (
            <>
              <Txt x={xs[0]} y={axisY + 100} size={12} weight={700} anchor="middle" fill={DG.muted}>最終額</Txt>
              <Rule
                x1={xs[0] - monoWidth(formatAmount(balances[0]), 14) / 2 - 8} y1={axisY + 59}
                x2={xs[0] + monoWidth(formatAmount(balances[0]), 14) / 2 + 8} y2={axisY + 59}
                kind="confirmed"
              />
            </>
          )}
        </StepGroup>
        <Legend
          x={28} y={height - 16}
          items={[
            { kind: "planned", label: "予定の利息加算" },
            { kind: "confirmed", label: "最終額(確定)" },
          ]}
        />
      </>
    ),
  };
}

/* ───────── 連結タイムテーブル(取得原価とのれん) ───────── */

function Swatch({ x, y, fill, dashed, label }: { x: number; y: number; fill: string; dashed?: boolean; label: string }) {
  return (
    <g>
      <rect
        x={x} y={y - 8} width={18} height={14} fill={fill}
        stroke={dashed ? DG.vermilion : DG.ink} strokeWidth={1.4}
        strokeDasharray={dashed ? "3 2" : undefined}
      />
      <Txt x={x + 26} y={y + 4} size={12.5}>{label}</Txt>
    </g>
  );
}

function buildConsol(spec: ConsolTimetableSpec, ids: Ids): Built {
  const width = 600;
  const barX = 40;
  const barW = 520;
  const parentShare = (spec.subsidiaryNetAssets * spec.parentRatio) / 100;
  const nciShare = spec.subsidiaryNetAssets - parentShare;
  const maxValue = Math.max(1, Math.abs(spec.acquisitionCost), Math.abs(spec.subsidiaryNetAssets),
    Math.abs(parentShare), Math.abs(nciShare), Math.abs(spec.goodwill));
  const hasNegativeBalance = spec.subsidiaryNetAssets < 0 || spec.acquisitionCost < 0;
  const sideWidth = hasNegativeBalance ? barW / 2 : barW;
  const zeroX = hasNegativeBalance ? barX + sideWidth : barX;
  const sx = (value: number) => zeroX + (value / maxValue) * sideWidth;
  const segment = (from: number, to: number) => {
    const start = sx(from);
    const end = sx(to);
    return { x: Math.min(start, end), width: Math.abs(end - start) };
  };
  const barH = 44;
  const rowA = 54;
  const rowB = 148;
  const legendY = rowB + barH + 30;
  const formulaY = legendY + 64;
  const height = formulaY + 62;
  const nci = ids("nci");
  const parentX = sx(parentShare);
  const parentInAcquisition = parentShare < 0 ? parentShare : Math.min(Math.max(0, spec.acquisitionCost), parentShare);
  const parentDash = parentShare < 0 ? PLANNED_DASH : undefined;
  const nciDash = nciShare < 0 ? PLANNED_DASH : undefined;
  const negative = spec.goodwill < 0;
  const goodwillLabel = (negative ? "負ののれん " : "のれん ") + formatAmount(spec.goodwill);
  const formula =
    "のれん ＝ 取得原価 " + formatAmount(spec.acquisitionCost) +
    " − 親会社持分 " + formatAmount(parentShare) + " ＝ " + formatAmount(spec.goodwill) +
    (negative ? "(負ののれん)" : "");

  return {
    width,
    height,
    defs: (
      <pattern id={nci} patternUnits="userSpaceOnUse" width={7} height={7} patternTransform="rotate(45)">
        <rect width={7} height={7} fill={DG.paper} />
        <line x1={0} y1={0} x2={0} y2={7} stroke={DG.muted} strokeWidth={1} />
      </pattern>
    ),
    content: (
      <>
        {hasNegativeBalance && (
          <>
            <Rule x1={zeroX} y1={rowA - 4} x2={zeroX} y2={rowB + barH + 4} color={DG.muted} width={1.2} />
            <Txt x={zeroX} y={rowB + barH + 18} size={12} fill={DG.muted} anchor="middle">0</Txt>
          </>
        )}
        <StepGroup index={1} bounds={{ x: barX - 10, y: rowA - 4, width: barW + 20, height: legendY + 14 - rowA }}>
          <rect {...segment(0, parentInAcquisition)} y={rowA} height={barH} fill={DG.forestSoft} stroke={DG.ink} strokeWidth={1.6} strokeDasharray={parentDash} />
          <Rule x1={parentX} y1={rowA + barH} x2={parentX} y2={rowB} kind="planned" color={DG.muted} width={1.5} />
          <Txt x={barX} y={rowB - 12} size={13} weight={700}>子会社純資産</Txt>
          <Txt x={barX + barW} y={rowB - 12} size={14} weight={700} anchor="end" mono>{formatAmount(spec.subsidiaryNetAssets)}</Txt>
          <rect {...segment(0, parentShare)} y={rowB} height={barH} fill={DG.forestSoft} stroke={DG.ink} strokeWidth={1.6} strokeDasharray={parentDash} />
          <rect {...segment(parentShare, spec.subsidiaryNetAssets)} y={rowB} height={barH} fill={`url(#${nci})`} stroke={DG.ink} strokeWidth={1.6} strokeDasharray={nciDash} />
          <Swatch x={barX} y={legendY} fill={DG.forestSoft} dashed={parentShare < 0} label={`親会社持分 ${percent(spec.parentRatio)} ${formatAmount(parentShare)}`} />
          <Swatch x={barX + 270} y={legendY} fill={`url(#${nci})`} dashed={nciShare < 0} label={`非支配株主持分 ${percent(spec.nonControllingRatio)} ${formatAmount(nciShare)}`} />
        </StepGroup>

        <StepGroup index={2} bounds={{ x: barX - 10, y: legendY + 14, width: barW + 20, height: formulaY + 22 - legendY - 14 }}>
          {!negative && spec.goodwill > 0 && (
            <rect {...segment(parentShare, spec.acquisitionCost)} y={rowA} height={barH} fill={DG.marker} stroke={DG.ink} strokeWidth={1.6} />
          )}
          {negative && (
            <rect {...segment(parentShare, spec.acquisitionCost)} y={rowA} height={barH} fill="none" stroke={DG.vermilion} strokeWidth={1.8} strokeDasharray="4 3" />
          )}
          <Swatch x={barX} y={legendY + 30} fill={negative ? DG.paper : DG.marker} dashed={negative} label={goodwillLabel} />
          <Txt x={barX} y={formulaY} size={14} weight={700}>{formula}</Txt>
          <Rule x1={barX} y1={formulaY + 9} x2={Math.min(barX + barW, barX + formula.length * 14)} y2={formulaY + 9} kind="confirmed" />
        </StepGroup>

        <StepGroup index={0} bounds={{ x: barX - 10, y: rowA - 34, width: barW + 20, height: barH + 40 }}>
          <Txt x={barX} y={rowA - 10} size={13} weight={700}>取得原価</Txt>
          <Txt x={barX + barW} y={rowA - 10} size={14} weight={700} anchor="end" mono>{formatAmount(spec.acquisitionCost)}</Txt>
          <rect {...segment(0, spec.acquisitionCost)} y={rowA} height={barH} fill="none" stroke={DG.ink} strokeWidth={2.6} strokeDasharray={spec.acquisitionCost < 0 ? PLANNED_DASH : undefined} />
        </StepGroup>

        <Legend
          x={28} y={height - 16}
          items={[
            { kind: "planned", label: "持分の対応を示す補助線" },
            { kind: "confirmed", label: "のれん(確定額)" },
          ]}
        />
      </>
    ),
  };
}

/* ───────── 正味現在価値のキャッシュフロー ───────── */

function buildNpv(spec: NpvCashflowSpec, ids: Ids): Built {
  const n = spec.presentValues.length;
  const width = Math.max(600, 140 + n * 88);
  const step = n > 0 ? (width - 140) / n : 0;
  const xs = Array.from({ length: n + 1 }, (_, k) => (n > 0 ? 70 + k * step : width / 2));
  const barMax = 100;
  const barHalf = 20;
  const maxAbs = Math.max(spec.initialOutflow, ...spec.presentValues.map((v) => Math.abs(v)), 1);
  const heightOf = (value: number) => (Math.abs(value) / maxAbs) * barMax;
  const arrow = `url(#${ids("arrow")})`;
  const presentSum = sum(spec.presentValues);
  const initH = heightOf(spec.initialOutflow);
  // 上向き(収入)・下向き(支出)の実際の高さに合わせて軸の位置を決め、無駄な余白を作らない
  const upExtent = Math.max(0, ...spec.presentValues.filter((v) => v > 0).map(heightOf));
  const downExtent = Math.max(initH, ...spec.presentValues.filter((v) => v < 0).map(heightOf));
  const axisY = Math.max(76, 44 + upExtent + 8);
  const summaryY = axisY + downExtent + 74;
  const npvNegative = spec.npv < 0;
  const npvText = "正味現在価値 " + formatAmount(spec.npv);
  const height = summaryY + (npvNegative ? 112 : 88);
  const columnBounds = (k: number) => ({
    x: xs[k] - 38, y: axisY - upExtent - 32, width: 76, height: upExtent + downExtent + 80,
  });

  return {
    width,
    height,
    defs: <ArrowMarker id={ids("arrow")} color={DG.ink} />,
    content: (
      <>
        <Rule x1={32} y1={axisY} x2={width - 20} y2={axisY} markerEnd={arrow} />

        <StepGroup index={0} bounds={columnBounds(0)}>
          <Txt x={xs[0]} y={axisY - 10} size={12} fill={DG.muted} anchor="middle">0期(現在)</Txt>
          <rect x={xs[0] - barHalf} y={axisY} width={barHalf * 2} height={initH} fill={DG.vermilionSoft} stroke={DG.vermilion} strokeWidth={2} />
          <Txt x={xs[0]} y={axisY + initH + 20} size={14} weight={700} anchor="middle" mono fill={DG.vermilion}>
            {formatOutflow(spec.initialOutflow)}
          </Txt>
          <Txt x={xs[0]} y={axisY + initH + 38} size={12} anchor="middle" fill={DG.muted}>初期投資</Txt>
        </StepGroup>

        {spec.presentValues.map((value, i) => {
          const k = i + 1;
          const h = heightOf(value);
          const down = value < 0;
          return (
            <StepGroup key={`pv-${k}`} index={k} bounds={columnBounds(k)}>
              <rect
                x={xs[k] - barHalf} y={down ? axisY : axisY - h} width={barHalf * 2} height={h}
                fill={down ? DG.vermilionSoft : DG.forestSoft}
                stroke={down ? DG.vermilion : DG.ink} strokeWidth={1.8} strokeDasharray={PLANNED_DASH}
              />
              <Txt
                x={xs[k]} y={down ? axisY + h + 20 : axisY - h - 8} size={14} weight={700} anchor="middle" mono
                fill={down ? DG.vermilion : DG.ink}
              >
                {formatAmount(value)}
              </Txt>
              <Txt x={xs[k]} y={down ? axisY - 10 : axisY + 22} size={12} fill={DG.muted} anchor="middle">{`第${k}期`}</Txt>
            </StepGroup>
          );
        })}

        <StepGroup index={n + 1} bounds={{ x: 24, y: summaryY - 24, width: width - 48, height: npvNegative ? 108 : 84 }}>
          <Txt x={40} y={summaryY} size={13}>
            {"現在価値の合計 " + formatAmount(presentSum) + " − 初期投資 " + formatAmount(spec.initialOutflow)}
          </Txt>
          <Txt x={40} y={summaryY + 30} size={17} weight={700} fill={npvNegative ? DG.vermilion : DG.ink}>{npvText}</Txt>
          <Rule x1={40} y1={summaryY + 40} x2={40 + Math.max(150, npvText.length * 17 * 0.8)} y2={summaryY + 40} kind="confirmed" color={npvNegative ? DG.vermilion : DG.ink} />
          {npvNegative && (
            <Txt x={40} y={summaryY + 64} size={12.5} weight={700} fill={DG.vermilion}>△ マイナスのため投資は不利</Txt>
          )}
        </StepGroup>

        <Legend
          x={28} y={height - 16}
          items={[
            { kind: "actual", label: "実際の支出" },
            { kind: "planned", label: "割引後の現在価値" },
            { kind: "confirmed", label: "確定した結果" },
          ]}
        />
      </>
    ),
  };
}

/* ───────── 公開コンポーネント ───────── */

function build(spec: DiagramSpec, ids: Ids): Built {
  switch (spec.kind) {
    case "t-account": return buildTAccount(spec);
    case "process-box": return buildProcessBox(spec, ids);
    case "cvp-chart": return buildCvp(spec, ids);
    case "pv-timeline": return buildPv(spec, ids);
    case "consol-timetable": return buildConsol(spec, ids);
    case "npv-cashflow": return buildNpv(spec, ids);
  }
}

export type Grade1DiagramProps = {
  spec: DiagramSpec;
  /** SVGの表示幅と最小幅に適用する拡大率(%)。 */
  zoom?: number;
  /** 0始まり。null/未指定は全体表示。 */
  activeStep?: number | null;
  /** 図の部分をクリックしたときに、そのグループの番号を通知する。 */
  onGroupSelect?: (index: number) => void;
};

export function Grade1Diagram({ spec, zoom, activeStep = null, onGroupSelect }: Grade1DiagramProps) {
  const ids = useSvgIds();
  const built = build(spec, ids);
  return (
    <SvgFrame
      titleId={ids("title")}
      descId={ids("desc")}
      title={spec.title}
      description={describeDiagram(spec)}
      width={built.width}
      height={built.height}
      groupCount={diagramGroupLabels(spec).length}
      zoom={zoom}
      activeStep={activeStep}
      onSelect={onGroupSelect}
      defs={built.defs}
    >
      {built.content}
    </SvgFrame>
  );
}
