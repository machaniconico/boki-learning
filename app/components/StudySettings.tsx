"use client";

import { useId, useRef, useState } from "react";

export function StudySettings({
  onExport,
  onImport,
  onReset,
}: {
  onExport: () => void;
  onImport: (data: string) => boolean;
  onReset: () => void;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const revision = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File | "reset" | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function confirmChange() {
    if (!pending) return;
    if (pending === "reset") {
      panel.current?.hidePopover();
      onReset();
      return;
    }
    const request = ++revision.current;
    setBusy(true);
    try {
      const raw = await pending.text();
      if (request !== revision.current || !panel.current?.matches(":popover-open")) return;
      setMessage(onImport(raw) ? "学習データを復元しました。" : "バックアップJSONの形式が正しくありません。");
    } catch {
      if (request === revision.current)
        setMessage("ファイルを読み込めませんでした。もう一度選んでください。");
    } finally {
      if (request === revision.current) {
        setBusy(false);
        setPending(null);
      }
    }
  }
  return (
    <>
      <button className="settings-trigger" aria-label="設定" popoverTarget={id}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M10 2h4l.6 2.6 2 .9 2.4-1 2 3.5-2 1.9v4.2l2 1.9-2 3.5-2.4-1-2 .9L14 22h-4l-.6-2.6-2-.9-2.4 1L3 16l2-1.9V9.9L3 8l2-3.5 2.4 1 2-.9Z" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      </button>
      <div
        id={id}
        popover="auto"
        ref={panel}
        className="settings-panel"
        onToggle={(e) => {
          if (e.newState === "closed") {
            revision.current++;
            setBusy(false);
            setPending(null);
            setMessage("");
          }
        }}
      >
        <strong>学習データの設定</strong>
        {pending ? (
          <>
            <p>
              {pending === "reset"
                ? "全級の学習履歴とメモをこの端末から削除します。元に戻せません。"
                : pending.name + " で全級の学習履歴とメモを上書きします。"}
            </p>
            <button autoFocus className="secondary-button" disabled={busy} onClick={() => setPending(null)}>
              キャンセル
            </button>
            <button className="primary-button" disabled={busy} onClick={confirmChange}>
              {busy ? "読み込み中…" : pending === "reset" ? "削除してリセット" : "上書きして復元"}
            </button>
          </>
        ) : (
          <>
            <button onClick={onExport}>学習データをJSON書き出し</button>
            <button onClick={() => input.current?.click()}>JSONから復元</button>
            <input
              type="file"
              hidden
              ref={input}
              accept="application/json,.json"
              onChange={(e) => {
                setPending(e.target.files?.[0] ?? null);
                setMessage("");
                e.target.value = "";
              }}
            />
            <button
              className="danger"
              onClick={() => {
                setPending("reset");
                setMessage("");
              }}
            >
              学習データをリセット
            </button>
          </>
        )}
        <span role="status">{message}</span>
      </div>
    </>
  );
}
