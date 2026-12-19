"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { diagramTable, validateDiagram, type DiagramSpec } from "../../lib/diagram-spec";
import { Grade1Diagram, diagramGroupLabels } from "./diagrams/Grade1Diagrams";
import { clampStep } from "./diagrams/primitives";

const ZOOM_LEVELS = [100, 150, 200] as const;
type Zoom = (typeof ZOOM_LEVELS)[number];

export type DiagramRendererProps = {
  spec: DiagramSpec;
  /** 0始まり。null/未指定は全体表示。 */
  activeStep?: number | null;
  /** 図のグループ(または注目箇所ボタン)が選ばれたとき。同じ箇所をもう一度選ぶと null。 */
  onStepSelect?: (step: number | null) => void;
  className?: string;
};

export function DiagramRenderer({ spec, activeStep = null, onStepSelect, className }: DiagramRendererProps) {
  const errors = useMemo(() => validateDiagram(spec), [spec]);
  const table = useMemo(() => diagramTable(spec), [spec]);
  const labels = useMemo(() => diagramGroupLabels(spec), [spec]);
  const [showTable, setShowTable] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const tableId = useId();
  const active = clampStep(activeStep, labels.length);
  const valid = errors.length === 0;

  const select = onStepSelect
    ? (index: number) => onStepSelect(active === index ? null : index)
    : undefined;

  return (
    <figure className={["diagram-renderer", className].filter(Boolean).join(" ")} data-kind={spec.kind}>
      <div className="diagram-toolbar">
        <p className="diagram-title">{spec.title}</p>
        <div className="diagram-actions">
          <button
            type="button"
            className="diagram-action"
            aria-expanded={showTable}
            aria-controls={tableId}
            onClick={() => setShowTable((value) => !value)}
          >
            {showTable ? "表を閉じる" : "表で見る"}
          </button>
          {valid && (
            <button
              type="button"
              className="diagram-action"
              aria-haspopup="dialog"
              onClick={() => setZoomOpen(true)}
            >
              拡大して見る
            </button>
          )}
        </div>
      </div>

      {valid ? (
        <div
          className="diagram-scroll-viewport"
          role="region"
          tabIndex={0}
          aria-label={`${spec.title}(狭い画面では横にスクロールできます)`}
        >
          <Grade1Diagram spec={spec} activeStep={active} onGroupSelect={select} />
        </div>
      ) : (
        <div className="diagram-error" role="alert">
          <strong>この図は表示できません。</strong>
          <ul>{errors.map((message) => <li key={message}>{message}</li>)}</ul>
        </div>
      )}

      {valid && onStepSelect && (
        <div className="diagram-focus" role="group" aria-label="図の注目箇所">
          {labels.map((label, index) => (
            <button
              key={`${index}-${label}`}
              type="button"
              className="diagram-chip"
              aria-pressed={active === index}
              onClick={() => onStepSelect(active === index ? null : index)}
            >
              <span className="diagram-chip-no" aria-hidden="true">{index + 1}</span>
              {label}
            </button>
          ))}
        </div>
      )}

      <figcaption className="diagram-caption">{spec.caption ?? spec.description}</figcaption>

      <div id={tableId} className="diagram-table-wrap" hidden={!showTable}>
        {showTable && (
          <table className="diagram-table">
            <caption>{table.caption}</caption>
            <thead>
              <tr>{table.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={`${row[0]}-${i}`}>
                  {row.map((cell, j) => (
                    j === 0
                      ? <th key={j} scope="row">{cell}</th>
                      : <td key={j} className="tabular-nums">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {zoomOpen && (
        <DiagramLightbox spec={spec} activeStep={active} onClose={() => setZoomOpen(false)} />
      )}
    </figure>
  );
}

function DiagramLightbox({ spec, activeStep, onClose }: { spec: DiagramSpec; activeStep: number | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState<Zoom>(100);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="diagram-lightbox"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="diagram-lightbox-panel">
        <header className="diagram-lightbox-head">
          <h2 id={titleId} className="diagram-lightbox-title">{spec.title}</h2>
          <div className="diagram-zoom" role="group" aria-label="拡大率">
            {ZOOM_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                className="diagram-zoom-button"
                aria-pressed={zoom === level}
                onClick={() => setZoom(level)}
              >
                {level}%
              </button>
            ))}
          </div>
          <button type="button" className="diagram-lightbox-close" onClick={onClose}>
            <span aria-hidden="true">×</span>
            <span className="sr-only">閉じる</span>
          </button>
        </header>
        <div className="diagram-lightbox-body" tabIndex={0} role="region" aria-label={`${spec.title}の拡大表示`}>
          <div className="diagram-lightbox-stage">
            <Grade1Diagram spec={spec} activeStep={activeStep} zoom={zoom} />
          </div>
        </div>
        <p className="diagram-lightbox-hint">2本指で拡大・縮小、ドラッグで移動できます。Escキーで閉じます。</p>
      </div>
    </dialog>
  );
}
