export type DiagramBase = {
  title: string;
  description: string;
  caption?: string;
};

export type TAccountSpec = DiagramBase & {
  kind: "t-account";
  account: string;
  debit: { label: string; amount: number; highlight?: boolean }[];
  credit: { label: string; amount: number; highlight?: boolean }[];
};

export type ProcessBoxSpec = DiagramBase & {
  kind: "process-box";
  opening: number;
  input: number;
  completed: number;
  closing: number;
  spoilage?: number;
  unit: string;
};

export type CvpChartSpec = DiagramBase & {
  kind: "cvp-chart";
  price: number;
  variableCost: number;
  fixedCost: number;
  breakEvenSales: number;
};

export type PvTimelineSpec = DiagramBase & {
  kind: "pv-timeline";
  initialPv: number;
  interestAdditions: number[];
  finalAmount: number;
};

export type ConsolTimetableSpec = DiagramBase & {
  kind: "consol-timetable";
  parentRatio: number; // 0..100
  nonControllingRatio: number; // 0..100
  acquisitionCost: number;
  subsidiaryNetAssets: number;
  goodwill: number;
};

export type NpvCashflowSpec = DiagramBase & {
  kind: "npv-cashflow";
  initialOutflow: number; // 正の値で流出額を表す（例: 10000）
  presentValues: number[]; // 各期の割引後CF合計
  npv: number; // sum(presentValues) - initialOutflow
};

export type DiagramSpec =
  | TAccountSpec
  | ProcessBoxSpec
  | CvpChartSpec
  | PvTimelineSpec
  | ConsolTimetableSpec
  | NpvCashflowSpec;

export type DiagramTable = {
  caption: string;
  headers: string[];
  rows: string[][];
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function equal(left: number, right: number) {
  return Number.isFinite(left) && Number.isFinite(right) &&
    Math.abs(left - right) <= Number.EPSILON * 8 * Math.max(1, Math.abs(left), Math.abs(right));
}

export function validateDiagram(spec: DiagramSpec): string[] {
  const errors: string[] = [];
  switch (spec.kind) {
    case "t-account": {
      const debit = spec.debit.map((line) => line.amount);
      const credit = spec.credit.map((line) => line.amount);
      if ([...debit, ...credit].some((n) => n < 0)) errors.push("金額に負の値があります。");
      if (!equal(sum(debit), sum(credit))) errors.push("借方と貸方の合計が一致しません。");
      break;
    }
    case "process-box": {
      const { opening, input, completed, closing, spoilage = 0 } = spec;
      if ([opening, input, completed, closing, spoilage].some((n) => n < 0)) errors.push("数量に負の値があります。");
      if (!equal(opening + input, completed + closing + spoilage)) errors.push("投入側と産出側の数量が一致しません。");
      break;
    }
    case "cvp-chart":
      if (spec.price <= spec.variableCost || spec.variableCost < 0 || spec.fixedCost < 0 ||
          !equal(spec.breakEvenSales, spec.fixedCost * spec.price / (spec.price - spec.variableCost))) {
        errors.push("単価・変動費・固定費と損益分岐点売上高が整合しません。");
      }
      break;
    case "pv-timeline":
      if (!equal(spec.initialPv + sum(spec.interestAdditions), spec.finalAmount)) errors.push("元本と利息の合計が最終額と一致しません。");
      break;
    case "consol-timetable":
      if (spec.parentRatio < 0 || spec.nonControllingRatio < 0 || !equal(spec.parentRatio + spec.nonControllingRatio, 100)) {
        errors.push("持分比率はそれぞれ0〜100%で、合計100%にしてください。");
      }
      if (!equal(spec.goodwill, spec.acquisitionCost - spec.subsidiaryNetAssets * spec.parentRatio / 100)) {
        errors.push("のれんが取得原価と親会社持分の差額に一致しません。");
      }
      break;
    case "npv-cashflow":
      if (spec.initialOutflow <= 0 || !equal(spec.npv, sum(spec.presentValues) - spec.initialOutflow)) {
        errors.push("初期投資額と各期の現在価値から正味現在価値を確認してください。");
      }
  }
  return errors;
}

function diagramValues(spec: DiagramSpec): [string, number][] {
  switch (spec.kind) {
    case "t-account":
      return [
        ...spec.debit.map(({ label, amount }): [string, number] => [`${spec.account} 借方 ${label}`, amount]),
        ...spec.credit.map(({ label, amount }): [string, number] => [`${spec.account} 貸方 ${label}`, amount]),
      ];
    case "process-box":
      return [["月初", spec.opening], ["投入", spec.input], ["完成", spec.completed],
        ["月末", spec.closing], ["減損", spec.spoilage ?? 0]];
    case "cvp-chart":
      return [["単価", spec.price], ["単位変動費", spec.variableCost], ["固定費", spec.fixedCost], ["損益分岐点売上高", spec.breakEvenSales]];
    case "pv-timeline":
      return [
        ["元本", spec.initialPv],
        ...spec.interestAdditions.map((amount, i): [string, number] => [`第${i + 1}期 利息`, amount]),
        ["最終額", spec.finalAmount],
      ];
    case "consol-timetable":
      return [["親会社持分比率（%）", spec.parentRatio], ["非支配株主持分比率（%）", spec.nonControllingRatio],
        ["取得原価", spec.acquisitionCost], ["子会社純資産", spec.subsidiaryNetAssets], ["のれん", spec.goodwill]];
    case "npv-cashflow":
      return [
        ["初期投資額", spec.initialOutflow],
        ...spec.presentValues.map((amount, i): [string, number] => [`第${i + 1}期 現在価値`, amount]),
        ["正味現在価値", spec.npv],
      ];
  }
}

export function diagramTable(spec: DiagramSpec): DiagramTable {
  const unit = spec.kind === "process-box" ? spec.unit : "";
  return {
    caption: spec.caption || spec.title,
    headers: ["項目", "値"],
    rows: diagramValues(spec).map(([label, value]) => [label, String(value) + unit]),
  };
}

export function describeDiagram(spec: DiagramSpec): string {
  const values = diagramTable(spec).rows.map((row) => row.join(" ")).join("、");
  return [spec.title, spec.description, values].join("。");
}
