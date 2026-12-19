"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { normalizeAccount, normalizeAmount, type EntryLine } from "../../lib/scoring";

export const blankLine = (index: number): EntryLine => ({
  side: index % 2 === 0 ? "debit" : "credit",
  account: "",
  amount: "",
});

export function balance(lines: EntryLine[]) {
  let debit = 0n;
  let credit = 0n;
  for (const line of lines) {
    const value = BigInt(normalizeAmount(line.amount) ?? "0");
    if (line.side === "debit") debit += value;
    else credit += value;
  }
  return { debit, credit, diff: debit - credit };
}

export function submitShortcut(event: KeyboardEvent<HTMLFormElement>) {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
    event.preventDefault();
    if (!event.repeat) event.currentTarget.requestSubmit();
  }
}

type AccountProps = {
  accounts: string[];
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function AccountCombobox({ accounts, label, value, onChange, disabled }: AccountProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const query = normalizeAccount(value);
  const options = accounts.filter((name) => normalizeAccount(name).includes(query));
  function choose(name: string) {
    onChange(name);
    setOpen(false);
    setIndex(-1);
  }
  return (
    <div className="account-combo">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={open && options[index] ? id + index : undefined}
        placeholder="科目を検索"
        autoComplete="off"
        disabled={disabled}
        value={value}
        onFocus={(e) => {
          e.target.select();
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setIndex(-1);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setIndex(-1);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.key === "Escape") {
            setOpen(false);
            setIndex(-1);
          }
          if (e.key === "Enter" && open) {
            e.preventDefault();
            const name = options[Math.max(0, index)];
            if (name) choose(name);
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            if (!options.length) return;
            const next =
              e.key === "ArrowDown"
                ? (index + 1) % options.length
                : index <= 0
                  ? options.length - 1
                  : index - 1;
            setIndex(next);
            requestAnimationFrame(() =>
              document.getElementById(id + next)?.scrollIntoView({ block: "nearest", behavior: "instant" }),
            );
          }
        }}
      />
      <ul id={id} role="listbox" aria-label={label} hidden={!open}>
        {open &&
          options.map((name, i) => (
            <li
              key={name}
              id={id + i}
              role="option"
              aria-selected={i === index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(name)}
            >
              {name}
            </li>
          ))}
        {open && !options.length && <li role="presentation">該当する科目がありません</li>}
      </ul>
    </div>
  );
}

export function JournalRows({
  lines,
  groups,
  update,
  disabled,
  prefix = "",
}: {
  lines: EntryLine[];
  groups: readonly { accounts: readonly string[] }[];
  update: (index: number, patch: Partial<EntryLine>) => void;
  disabled?: boolean;
  prefix?: string;
}) {
  const accounts = [...new Set(groups.flatMap((group) => group.accounts))];
  return (
    <>
      {!prefix && (
        <p className="entry-instruction shortcuts">
          D 借方 / C 貸方　金額欄で K 末尾に000 / ＝ 差額　Ctrl・⌘ + Enter 採点
        </p>
      )}
      {lines.map((line, index) => {
        const label = prefix + "仕訳行" + (index + 1) + "の";
        return (
          <div
            className="entry-row"
            key={index}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
              if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
              const key = event.key.toLowerCase();
              if (key === "d" || key === "c") {
                event.preventDefault();
                update(index, { side: key === "d" ? "debit" : "credit" });
              }
            }}
          >
            <label className="side-field">
              <span className="sr-only">{label}区分</span>
              <select
                className={`side-select ${line.side}`}
                value={line.side}
                disabled={disabled}
                onChange={(e) => update(index, { side: e.target.value === "credit" ? "credit" : "debit" })}
              >
                <option value="debit">借方</option>
                <option value="credit">貸方</option>
              </select>
            </label>
            <AccountCombobox
              label={label + "勘定科目"}
              value={line.account}
              accounts={accounts}
              disabled={disabled}
              onChange={(account) => update(index, { account })}
            />
            <label className="amount-field">
              <span className="sr-only">{label}金額</span>
              <span aria-hidden="true">¥</span>
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={line.amount}
                disabled={disabled}
                onChange={(e) => update(index, { amount: e.target.value })}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
                  if (e.key.toLowerCase() === "k") {
                    e.preventDefault();
                    if (/[0-9０-９]/.test(line.amount)) {
                      update(index, { amount: line.amount + "000" });
                    }
                  } else if (e.key === "=" && !line.amount.trim()) {
                    e.preventDefault();
                    const { diff } = balance(lines);
                    update(index, { amount: String(diff < 0n ? -diff : diff) });
                  }
                }}
              />
            </label>
          </div>
        );
      })}
    </>
  );
}
