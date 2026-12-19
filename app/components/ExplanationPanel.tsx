"use client";

import { useId, useState } from "react";
import type { ErrorTag, Grade1Subject } from "../../lib/learning-types";
import type { G1Explanation } from "../../lib/grade1/types";
import { DiagramRenderer } from "./DiagramRenderer";
import { diagramGroupLabels } from "./diagrams/Grade1Diagrams";
import { clampStep } from "./diagrams/primitives";

/** ひっかけ注意のバッジ表記。色ではなく文言で区別できるようにする。 */
export const ERROR_TAG_LABELS: Readonly<Record<ErrorTag, string>> = {
  account: "勘定科目の取り違え",
  side: "借方・貸方の向き",
  balance: "貸借の不一致",
  calc: "計算ミス",
  unit: "単位・桁",
  concept: "概念の混同",
  memory: "暗記の抜け",
  misread: "問題文の読み違い",
  time: "時間配分",
  guess: "根拠のない推測",
};

export type ExplanationPanelProps = {
  explanation: G1Explanation;
  /** 科目ごとの差し色(4科目セマンティックトークン)を選ぶ。 */
  subject?: Grade1Subject;
  /** 指定すると制御コンポーネントになる。図解グループの0始まりの番号。null は全体表示。 */
  activeStep?: number | null;
  onActiveStepChange?: (step: number | null) => void;
};

/**
 * 解説の組版。順序は固定:
 * 1行結論 → 図解(手順連動) → 計算手順 → 検算 → ひっかけ注意 → 根拠基準。
 */
export function ExplanationPanel({ explanation, subject, activeStep, onActiveStepChange }: ExplanationPanelProps) {
  const [innerStep, setInnerStep] = useState<number | null>(null);
  const uid = useId();
  const controlled = activeStep !== undefined;
  const { conclusion, diagram, steps, check, pitfalls, basis } = explanation;
  const labels = diagram ? diagramGroupLabels(diagram) : [];
  const current = clampStep(controlled ? activeStep : innerStep, labels.length);
  const stepGroups = steps.map(({ title, body, formula }, index) => {
    if (diagram?.kind === "cvp-chart") {
      if (/分岐点|無差別点/.test(`${title} ${body} ${formula ?? ""}`)) {
        return labels.indexOf("損益分岐点");
      }
      if (/総原価|変動費|貢献利益/.test(title)) return labels.indexOf("総原価線");
      if (/固定費/.test(title)) return labels.indexOf("固定費");
      if (/売上高線|売上高の計算/.test(title)) return labels.indexOf("売上高線");
      return null;
    }
    if (diagram?.kind === "consol-timetable" && /純資産|持分/.test(title) && !title.includes("のれん")) {
      return labels.indexOf("子会社純資産と持分");
    }
    const match = labels.findIndex((label) => title.includes(label));
    return match >= 0 ? match : clampStep(index, labels.length);
  });

  const setStep = (step: number | null) => {
    if (!controlled) setInnerStep(step);
    onActiveStepChange?.(step);
  };

  return (
    <article className="explanation-panel" data-subject={subject}>
      <p className="explanation-conclusion">
        <span className="explanation-conclusion-label">結論</span>
        <span className="explanation-conclusion-text">{conclusion}</span>
      </p>

      {diagram && (
        <DiagramRenderer spec={diagram} activeStep={current} onStepSelect={setStep} />
      )}

      {steps.length > 0 && (
        <section className="explanation-section" aria-labelledby={`${uid}-steps`}>
          <h4 id={`${uid}-steps`} className="explanation-heading">計算手順</h4>
          <ol className="explanation-steps">
            {steps.map((step, index) => {
              const group = stepGroups[index];
              const isActive = group !== null && current === group;
              const header = (
                <>
                  <span className="explanation-step-no" aria-hidden="true">{index + 1}</span>
                  <span className="explanation-step-title">{step.title}</span>
                </>
              );
              return (
                <li key={`${index}-${step.title}`} className="explanation-step" data-active={isActive ? "true" : "false"}>
                  {group !== null ? (
                    <button
                      type="button"
                      className="explanation-step-head"
                      aria-pressed={isActive}
                      onClick={() => setStep(isActive ? null : group)}
                    >
                      {header}
                      <span className="sr-only">{isActive ? "(図解で強調中。押すと全体表示に戻ります)" : "(押すと図解で該当箇所を強調します)"}</span>
                    </button>
                  ) : (
                    <div className="explanation-step-head explanation-step-head-static">{header}</div>
                  )}
                  <div className="explanation-step-body">
                    <p>{step.body}</p>
                    {step.formula && <code className="explanation-formula">{step.formula}</code>}
                    {step.result && (
                      <p className="explanation-result">
                        <span>結果</span>
                        <strong className="tabular-nums">{step.result}</strong>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {check && (
        <section className="explanation-section" aria-labelledby={`${uid}-check`}>
          <h4 id={`${uid}-check`} className="explanation-heading">検算</h4>
          <p className="explanation-check tabular-nums">{check}</p>
        </section>
      )}

      {pitfalls.length > 0 && (
        <section className="explanation-section" aria-labelledby={`${uid}-pitfalls`}>
          <h4 id={`${uid}-pitfalls`} className="explanation-heading">ひっかけ注意</h4>
          <ul className="explanation-pitfalls">
            {pitfalls.map((pitfall, index) => (
              <li key={`${pitfall.tag}-${index}`}>
                <span className="error-tag" data-tag={pitfall.tag}>{ERROR_TAG_LABELS[pitfall.tag]}</span>
                <span className="explanation-pitfall-text">{pitfall.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {basis && (
        <p className="explanation-basis">
          <span>根拠基準</span>
          {basis}
        </p>
      )}
    </article>
  );
}
