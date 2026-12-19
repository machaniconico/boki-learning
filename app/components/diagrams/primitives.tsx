"use client";

import { createContext, useContext, useId, type ReactNode } from "react";

/**
 * データ駆動SVG図解の共通部品。
 *
 * 色だけに頼らない記号ルール:
 *   実線 = 実績 / 破線 = 予定・割引・補助線 / 二重線 = 確定残高・合計
 *   不利・流出・マイナスは金額の前に「△」を付ける(例: △10,000)
 * SVG内の文字は viewBox 単位で 11.5 以上にそろえる(MIN_SVG_FONT)。
 */

export const MIN_SVG_FONT = 11.5;

/** globals.css のトークンと同じ値。SVG属性にはhexで渡す。 */
export const DG = {
  ink: "#102a43",
  forest: "#24563f",
  forestSoft: "#eef5f1",
  vermilion: "#c94c35",
  vermilionSoft: "#fdf1ed",
  muted: "#5f6f78",
  line: "#d8cfbe",
  paper: "#fffdf7",
  ivory: "#f7f2e8",
  marker: "#f6e7bd",
} as const;

export const PLANNED_DASH = "6 4";

/* ───────── 金額の整形 ───────── */

function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 3桁カンマ区切り。負数は簿記の慣例に従い「△」を前置する。小数は最大2桁。 */
export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return "不明";
  const abs = Math.abs(value);
  const fixed = abs.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
  const [integer, fraction] = fixed.split(".");
  const body = groupDigits(integer) + (fraction ? "." + fraction : "");
  return value < 0 && abs >= 0.005 ? "△" + body : body;
}

/** 流出・不利を表す額。符号に関わらず絶対値に「△」を付ける。 */
export function formatOutflow(value: number): string {
  return "△" + formatAmount(Math.abs(value));
}

/* ───────── ステップ連動 ───────── */

/** 0 始まりの activeStep を 0..count-1 に収める。null/不正値は null(全体表示)。 */
export function clampStep(step: number | null | undefined, count: number): number | null {
  if (step === null || step === undefined || !Number.isFinite(step) || count <= 0) return null;
  return Math.min(Math.max(Math.trunc(step), 0), count - 1);
}

type StepContextValue = { active: number | null; onSelect?: (index: number) => void };
const StepContext = createContext<StepContextValue>({ active: null });

export type Bounds = { x: number; y: number; width: number; height: number };

/**
 * ステップに対応する図の部分。対象は強調し、他は opacity 0.38 に落とす(CSS側)。
 * 色の変化だけに頼らないよう、強調中は縁取り付きの下地(halo)も描く。
 */
export function StepGroup({ index, bounds, children }: { index: number; bounds?: Bounds; children: ReactNode }) {
  const { active, onSelect } = useContext(StepContext);
  const isActive = active === index;
  const isDim = active !== null && !isActive;
  return (
    <g
      className="dg-group"
      data-step={index}
      data-active={isActive ? "true" : "false"}
      data-dim={isDim ? "true" : "false"}
      data-selectable={onSelect ? "true" : undefined}
      onClick={onSelect ? () => onSelect(index) : undefined}
    >
      {bounds && (
        <rect
          className="dg-halo"
          x={bounds.x}
          y={bounds.y}
          width={bounds.width}
          height={bounds.height}
          rx={4}
          fill={DG.marker}
          stroke={DG.ink}
          strokeWidth={1}
          strokeDasharray="2 3"
        />
      )}
      {children}
    </g>
  );
}

/* ───────── ID の一意化 ───────── */

/** useId() 由来で、同一ページに同じ図が複数あっても <marker>/<pattern>/title の id が衝突しない。 */
export function useSvgIds(): (name: string) => string {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (name) => `dg-${raw}-${name}`;
}

export function ArrowMarker({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill={color} />
    </marker>
  );
}

/* ───────── SVGフレーム ───────── */

export type SvgFrameProps = {
  titleId: string;
  descId: string;
  title: string;
  description: string;
  width: number;
  height: number;
  groupCount: number;
  zoom?: number;
  activeStep?: number | null;
  onSelect?: (index: number) => void;
  defs?: ReactNode;
  children: ReactNode;
};

/** 横長の図は .diagram-scroll-viewport 内で min-width を保って横スクロールさせる。 */
export function SvgFrame({
  titleId, descId, title, description, width, height, groupCount, zoom = 100, activeStep, onSelect, defs, children,
}: SvgFrameProps) {
  const active = clampStep(activeStep, groupCount);
  return (
    <svg
      className="dg-svg"
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      focusable="false"
      style={{ width: `${zoom}%`, minWidth: Math.max(540, Math.round(width * 0.9)) * (zoom / 100) }}
    >
      <title id={titleId}>{title}</title>
      <desc id={descId}>{description}</desc>
      {defs && <defs>{defs}</defs>}
      <StepContext.Provider value={{ active, onSelect }}>{children}</StepContext.Provider>
    </svg>
  );
}

/* ───────── テキスト・線 ───────── */

export type TxtProps = {
  x: number;
  y: number;
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  mono?: boolean;
  serif?: boolean;
  /** 斜線などの上に載せる文字用。紙色の縁取りで可読性を確保する。 */
  halo?: boolean;
  children: ReactNode;
};

/** 最小 11.5 を下回らない文字。数字は常に等幅数字(tabular-nums)。 */
export function Txt({ x, y, size = 13, weight = 400, fill = DG.ink, anchor = "start", mono, serif, halo, children }: TxtProps) {
  return (
    <text
      x={x}
      y={y}
      fontSize={Math.max(size, MIN_SVG_FONT)}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      {...(halo ? { stroke: DG.paper, strokeWidth: 4, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})}
      style={{
        fontVariantNumeric: "tabular-nums",
        fontFamily: mono ? "var(--font-mono)" : serif ? "var(--font-serif)" : "var(--font-sans)",
      }}
    >
      {children}
    </text>
  );
}

export type RuleKind = "actual" | "planned" | "confirmed";

export type RuleProps = {
  x1: number; y1: number; x2: number; y2: number;
  kind?: RuleKind;
  color?: string;
  width?: number;
  markerEnd?: string;
};

/** 実線=実績 / 破線=予定・割引 / 二重線=確定残高。 */
export function Rule({ x1, y1, x2, y2, kind = "actual", color = DG.ink, width = 1.8, markerEnd }: RuleProps) {
  if (kind === "confirmed") {
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ox = (-(y2 - y1) / length) * 1.8;
    const oy = ((x2 - x1) / length) * 1.8;
    const thin = Math.max(1, width * 0.7);
    return (
      <g>
        <line x1={x1 + ox} y1={y1 + oy} x2={x2 + ox} y2={y2 + oy} stroke={color} strokeWidth={thin} />
        <line x1={x1 - ox} y1={y1 - oy} x2={x2 - ox} y2={y2 - oy} stroke={color} strokeWidth={thin} />
      </g>
    );
  }
  return (
    <line
      x1={x1} y1={y1} x2={x2} y2={y2}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={kind === "planned" ? PLANNED_DASH : undefined}
      markerEnd={markerEnd}
    />
  );
}

/* ───────── 凡例 ───────── */

export type LegendItem = { kind: RuleKind | "mark"; label: string };

const LEGEND_SAMPLE = 26;

function legendWidth(item: LegendItem) {
  return LEGEND_SAMPLE + 8 + item.label.length * 12.5;
}

/** 図で実際に使った線種だけを並べる。 */
export function Legend({ x, y, items }: { x: number; y: number; items: LegendItem[] }) {
  const offsets = items.reduce<number[]>(
    (acc, item, i) => [...acc, acc[i] + legendWidth(item) + 22],
    [x],
  );
  return (
    <g>
      {items.map((item, i) => {
        const left = offsets[i];
        return (
          <g key={item.label}>
            {item.kind === "mark" ? (
              <rect x={left} y={y - 7} width={LEGEND_SAMPLE} height={14} rx={2} fill={DG.marker} stroke={DG.ink} strokeWidth={1} strokeDasharray="2 3" />
            ) : (
              <Rule x1={left} y1={y} x2={left + LEGEND_SAMPLE} y2={y} kind={item.kind} width={1.8} />
            )}
            <Txt x={left + LEGEND_SAMPLE + 8} y={y + 4.5} size={12} fill={DG.muted}>{item.label}</Txt>
          </g>
        );
      })}
    </g>
  );
}

/* ───────── 寸法配分 ───────── */

/** 量に比例した高さを total に収める。小さい値でも文字が入る min を保証する。 */
export function fitHeights(values: number[], total: number, min: number): number[] {
  const count = values.length;
  if (count === 0) return [];
  const safe = values.map((value) => (Number.isFinite(value) && value > 0 ? value : 0));
  if (count * min >= total) return safe.map(() => total / count);
  const pinned = new Set<number>();
  for (let round = 0; round <= count; round += 1) {
    const free = safe.map((_, i) => i).filter((i) => !pinned.has(i));
    const remaining = total - pinned.size * min;
    const freeSum = free.reduce((acc, i) => acc + safe[i], 0);
    const heights = safe.map((value, i) => {
      if (pinned.has(i)) return min;
      return freeSum > 0 ? (value / freeSum) * remaining : remaining / free.length;
    });
    const small = free.filter((i) => heights[i] < min);
    if (small.length === 0) return heights;
    small.forEach((i) => pinned.add(i));
  }
  return safe.map(() => total / count);
}
