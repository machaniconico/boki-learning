"use client";

import { useState } from "react";

type Operator = "+" | "-" | "*" | "/" | null;

type StudyToolsDrawerProps = {
  open: boolean;
  onClose: () => void;
  memo: string;
  onMemoChange: (next: string) => void;
};

export function StudyToolsDrawer({
  open,
  onClose,
  memo,
  onMemoChange,
}: StudyToolsDrawerProps) {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);
  const [resetNext, setResetNext] = useState(false);
  const [memory, setMemory] = useState(0);
  const [tab, setTab] = useState<"calc" | "memo">("calc");

  if (!open) return null;

  const currentVal = () => {
    const num = Number(display);
    return Number.isFinite(num) ? num : 0;
  };

  const formatNum = (num: number) => {
    if (!Number.isFinite(num)) return "Error";
    const rounded = Math.round(num * 1000000) / 1000000;
    return String(rounded);
  };

  const inputDigit = (digit: string) => {
    if (resetNext || display === "0" || display === "Error") {
      setDisplay(digit === "00" ? "0" : digit);
      setResetNext(false);
      return;
    }
    if (display.length >= 14) return;
    setDisplay(display + digit);
  };

  const inputDot = () => {
    if (resetNext || display === "Error") {
      setDisplay("0.");
      setResetNext(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  };

  const compute = (a: number, b: number, op: Operator): number => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? Number.NaN : a / b;
    return b;
  };

  const chooseOperator = (nextOp: Operator) => {
    const val = currentVal();
    if (stored !== null && operator && !resetNext) {
      const next = compute(stored, val, operator);
      setDisplay(formatNum(next));
      setStored(next);
    } else {
      setStored(val);
    }
    setOperator(nextOp);
    setResetNext(true);
  };

  const evaluate = () => {
    if (stored === null || !operator) return;
    const next = compute(stored, currentVal(), operator);
    setDisplay(formatNum(next));
    setStored(null);
    setOperator(null);
    setResetNext(true);
  };

  const clearAll = () => {
    setDisplay("0");
    setStored(null);
    setOperator(null);
    setResetNext(false);
  };

  const backspace = () => {
    if (resetNext || display === "Error") {
      setDisplay("0");
      setResetNext(false);
      return;
    }
    setDisplay(display.length <= 1 ? "0" : display.slice(0, -1));
  };

  const formattedDisplay = (() => {
    if (display === "Error") return "エラー";
    if (display.endsWith(".")) {
      const n = Number(display.slice(0, -1));
      return Number.isFinite(n) ? `${n.toLocaleString("ja-JP")}.` : display;
    }
    const parts = display.split(".");
    const intNum = Number(parts[0]);
    if (!Number.isFinite(intNum)) return display;
    return parts.length > 1
      ? `${intNum.toLocaleString("ja-JP")}.${parts[1]}`
      : intNum.toLocaleString("ja-JP");
  })();

  return (
    <aside
      className="tools-drawer"
      role="dialog"
      aria-label="書斎ツール（電卓・計算メモ）"
    >
      <div className="tools-drawer-header">
        <div className="tools-tabs" role="tablist" aria-label="ツール切替">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "calc"}
            className={tab === "calc" ? "is-active" : ""}
            onClick={() => setTab("calc")}
          >
            簿記電卓
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "memo"}
            className={tab === "memo" ? "is-active" : ""}
            onClick={() => setTab("memo")}
          >
            計算メモ
          </button>
        </div>
        <button
          type="button"
          className="tools-close"
          onClick={onClose}
          aria-label="ツールを閉じる"
        >
          ×
        </button>
      </div>

      {tab === "calc" ? (
        <div className="calc-body">
          <div className="calc-screen" aria-live="polite">
            <div className="calc-meta">
              <span>{memory !== 0 ? `M: ${memory.toLocaleString("ja-JP")}` : ""}</span>
              <span>{operator ?? ""}</span>
            </div>
            <output className="calc-value">{formattedDisplay}</output>
          </div>
          <div className="calc-grid">
            <button type="button" className="calc-fn" onClick={() => setMemory(0)}>MC</button>
            <button type="button" className="calc-fn" onClick={() => { setDisplay(formatNum(memory)); setResetNext(true); }}>MR</button>
            <button type="button" className="calc-fn" onClick={() => { setMemory((m) => m + currentVal()); setResetNext(true); }}>M+</button>
            <button type="button" className="calc-fn" onClick={() => { setMemory((m) => m - currentVal()); setResetNext(true); }}>M-</button>

            <button type="button" className="calc-fn" onClick={clearAll}>AC</button>
            <button type="button" className="calc-fn" onClick={backspace}>⌫</button>
            <button type="button" className="calc-fn" onClick={() => setDisplay(formatNum(currentVal() / 100))}>%</button>
            <button type="button" className="calc-op" onClick={() => chooseOperator("/")}>÷</button>

            <button type="button" onClick={() => inputDigit("7")}>7</button>
            <button type="button" onClick={() => inputDigit("8")}>8</button>
            <button type="button" onClick={() => inputDigit("9")}>9</button>
            <button type="button" className="calc-op" onClick={() => chooseOperator("*")}>×</button>

            <button type="button" onClick={() => inputDigit("4")}>4</button>
            <button type="button" onClick={() => inputDigit("5")}>5</button>
            <button type="button" onClick={() => inputDigit("6")}>6</button>
            <button type="button" className="calc-op" onClick={() => chooseOperator("-")}>−</button>

            <button type="button" onClick={() => inputDigit("1")}>1</button>
            <button type="button" onClick={() => inputDigit("2")}>2</button>
            <button type="button" onClick={() => inputDigit("3")}>3</button>
            <button type="button" className="calc-op" onClick={() => chooseOperator("+")}>＋</button>

            <button type="button" onClick={() => inputDigit("0")}>0</button>
            <button type="button" onClick={() => inputDigit("00")}>00</button>
            <button type="button" onClick={inputDot}>.</button>
            <button type="button" className="calc-eq" onClick={evaluate}>＝</button>
          </div>
        </div>
      ) : (
        <div className="memo-body">
          <label htmlFor="study-memo-textarea" className="memo-label">
            T勘定やボックス図のメモ（端末に自動保存）
          </label>
          <textarea
            id="study-memo-textarea"
            className="memo-textarea"
            rows={10}
            value={memo}
            onChange={(event) => onMemoChange(event.target.value)}
            placeholder={"例：\n借）仕掛品  月初 80,000 / 完成 380,000\n    当月材料 120,000"}
          />
          <button
            type="button"
            className="text-button"
            onClick={() => onMemoChange("")}
          >
            メモをクリア
          </button>
        </div>
      )}
    </aside>
  );
}
