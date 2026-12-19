"use client";

import { useCallback, useEffect, useState } from "react";

type Operator = "+" | "-" | "*" | "/" | null;

type TapeEntry = {
  expression: string;
  result: string;
};

type StudyToolsDrawerProps = {
  open: boolean;
  activeQuestionId: string;
  scratchpads: Record<string, string>;
  onScratchChange: (text: string) => void;
  onClose: () => void;
  memo: string;
  onMemoChange: (next: string) => void;
};

const opLabel: Record<Exclude<Operator, null>, string> = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

export function StudyToolsDrawer({
  open, activeQuestionId, scratchpads, onScratchChange,
  onClose,
  memo,
  onMemoChange,
}: StudyToolsDrawerProps) {
  const [docked, setDocked] = useState(false);
  const [shared, setShared] = useState(false);
  const [total, setTotal] = useState(0);
  const [notice, notify] = useState("");
  const local = activeQuestionId && !shared;
  const text = local ? scratchpads[activeQuestionId] ?? "" : memo;
  const edit = local ? onScratchChange : onMemoChange;
  const append = (addition: string) => {
    const next = text ? text + "\n" + addition : addition;
    if (!local && next.length > 4000) {
      notify("共通メモは4,000文字までです。");
      return;
    }
    edit(next);
    notify(local ? activeQuestionId + " の下書きに追加しました。" : "共通メモに追加しました。");
  };
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);
  const [resetNext, setResetNext] = useState(false);
  const [memory, setMemory] = useState(0);
  const [tape, setTape] = useState<TapeEntry[]>([]);
  const [tab, setTab] = useState<"calc" | "memo">("calc");

  const currentVal = useCallback(() => {
    const num = Number(display);
    return Number.isFinite(num) ? num : 0;
  }, [display]);

  const formatNum = (num: number) => {
    if (!Number.isFinite(num)) return "Error";
    const rounded = Math.round(num * 1000000) / 1000000;
    return String(rounded);
  };

  const compute = (a: number, b: number, op: Operator): number => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? Number.NaN : a / b;
    return b;
  };

  const inputDigit = useCallback(
    (digit: string) => {
      if (resetNext || display === "0" || display === "Error") {
        setDisplay(digit === "00" ? "0" : digit);
        setResetNext(false);
        return;
      }
      if (display.length >= 14) return;
      setDisplay(display + digit);
    },
    [display, resetNext],
  );

  const inputDot = useCallback(() => {
    if (resetNext || display === "Error") {
      setDisplay("0.");
      setResetNext(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  }, [display, resetNext]);

  const chooseOperator = useCallback(
    (nextOp: Operator) => {
      const val = currentVal();
      if (stored !== null && operator && !resetNext) {
        const next = compute(stored, val, operator);
        const formatted = formatNum(next);
        setDisplay(formatted);
        setStored(next);
        setTape((prev) => [
          {
            expression: `${stored.toLocaleString("ja-JP")} ${opLabel[operator]} ${val.toLocaleString("ja-JP")}`,
            result: formatted,
          },
          ...prev.slice(0, 7),
        ]);
      } else {
        setStored(val);
      }
      setOperator(nextOp);
      setResetNext(true);
    },
    [currentVal, operator, resetNext, stored],
  );

  const evaluate = useCallback(() => {
    if (stored === null || !operator) return;
    const val = currentVal();
    const next = compute(stored, val, operator);
    const formatted = formatNum(next);
    if (Number.isFinite(next)) setTotal(sum => sum + next);
    setDisplay(formatted);
    setTape((prev) => [
      {
        expression: `${stored.toLocaleString("ja-JP")} ${opLabel[operator]} ${val.toLocaleString("ja-JP")}`,
        result: formatted,
      },
      ...prev.slice(0, 7),
    ]);
    setStored(null);
    setOperator(null);
    setResetNext(true);
  }, [currentVal, operator, stored]);

  const clearAll = useCallback(() => {
    setTotal(0);
    setDisplay("0");
    setStored(null);
    setOperator(null);
    setResetNext(false);
  }, []);

  const backspace = useCallback(() => {
    if (resetNext || display === "Error") {
      setDisplay("0");
      setResetNext(false);
      return;
    }
    setDisplay(display.length <= 1 ? "0" : display.slice(0, -1));
  }, [display, resetNext]);

  useEffect(() => {
    if (open) document.querySelector<HTMLElement>(".tools-drawer")?.focus({ preventScroll: true });
  }, [open]);

  // 物理キーボード対応（入力欄にフォーカス中は邪魔しない）
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape" && target?.closest(".tools-drawer")) {
        onClose();
        return;
      }
      if (!target?.closest(".tools-drawer") || tab !== "calc" || (event.key === "Enter" && target?.closest("a,button,summary"))) return;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        inputDigit(event.key);
      } else if (event.key === ".") {
        event.preventDefault();
        inputDot();
      } else if (event.key === "+" || event.key === "-" || event.key === "*" || event.key === "/") {
        event.preventDefault();
        chooseOperator(event.key);
      } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        evaluate();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        backspace();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, tab, inputDigit, inputDot, chooseOperator, evaluate, backspace, onClose]);

  if (!open) return null;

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
      className={`tools-drawer ${docked ? "is-docked" : ""}`}
      tabIndex={-1}
      aria-label="書斎ツール（電卓・計算メモ）"
    >
      <div className="tools-drawer-header">
        <div className="tools-tabs" role="group" aria-label="ツール切替">
          <button
            type="button"
            aria-pressed={tab === "calc"}
            className={tab === "calc" ? "is-active" : ""}
            onClick={() => setTab("calc")}
          >
            簿記電卓
          </button>
          <button
            type="button"
            aria-pressed={tab === "memo"}
            className={tab === "memo" ? "is-active" : ""}
            onClick={() => setTab("memo")}
          >
            計算メモ
          </button>
        </div>
        <button className="dock-toggle" aria-pressed={docked} onClick={() => setDocked(!docked)}>
          {docked ? "解除" : "右に固定"}
        </button>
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
              <span>{memory !== 0 ? `M: ${memory.toLocaleString("ja-JP")}` : "テンキー対応"}</span>
              <span>
                {stored !== null && operator
                  ? `${stored.toLocaleString("ja-JP")} ${opLabel[operator]}`
                  : ""}
              </span>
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

          <button className="line-button gt" onClick={() => { setDisplay(formatNum(total)); setResetNext(true); }}>
            GT　合計 {formatNum(total)}
          </button>
          {tape.length > 0 && (
            <div className="calc-tape" aria-label="計算履歴テープ">
              <div className="calc-tape-head">
                <span>計算履歴（クリックで再利用）</span>
                <button type="button" className="text-button" onClick={() => setTape([])}>
                  消去
                </button>
              </div>
              <ul>
                {tape.map((entry, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => {
                        setDisplay(entry.result);
                        setResetNext(true);
                      }}
                    >
                      <span>{entry.expression} =</span>
                      <strong className="tabular-nums">
                        {Number(entry.result).toLocaleString("ja-JP")}
                      </strong>
                    </button>
                    {entry.result !== "Error" && <>
                      <button onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(entry.result);
                          notify(entry.result + " をコピーしました。");
                        } catch { notify("コピーできません。メモに転記できます。"); }
                      }}>コピー</button>
                      <button onClick={() => append(entry.result)}>転記</button>
                    </>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="memo-body">
          {activeQuestionId && <button className="text-button" onClick={() => setShared(!shared)}>
            {shared ? "問題別の下書きへ" : "共通メモへ"}
          </button>}
          <label htmlFor="study-memo-textarea" className="memo-label">
            {local ? activeQuestionId + " の下書き" : "共通メモ"}
          </label>
          <textarea id="study-memo-textarea" className="memo-textarea" rows={9} value={text}
            maxLength={local ? undefined : 4000} onChange={e => edit(e.target.value)} />
          {Object.entries({
            T勘定: "【勘定科目】\n借方　　　　│貸方\n　　　　　│\n合計　　　　│合計",
            ボックス: "【原価ボックス】\n月初　　　│完成\n当月投入　│月末\n　　　　　│仕損",
            タイムテーブル: "時点　│取得日│期首│期末\n純資産│　　　│　　│\n持分　│　　　│　　│\nのれん│　　　│　　│",
          }).map(([label, template]) => <button key={label} className="line-button"
            onClick={() => append(template)}>{label}</button>)}
        </div>
      )}
      <p role="status">{notice}</p>
    </aside>
  );
}
