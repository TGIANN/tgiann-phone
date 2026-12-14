import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { BANK } from "@/components/apps/bank/bankIcons";

interface Props {
  label: string;
  value: ReactNode;
  sub?: string;
  valueColor?: string;
  multiline?: boolean;
  /** Text the copy button puts on the clipboard. */
  copy?: string;
  divider?: boolean;
}

/** Detail line: label on the left, value (+ optional second line and copy button) on the right. */
export default function HistoryDetailRow({ label, value, sub, valueColor, multiline, copy, divider = true }: Props) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <div className="relative flex min-h-[calc(var(--u)*48)] items-center justify-between gap-[calc(var(--u)*14)] py-[calc(var(--u)*12)]">
      <span className="shrink-0 text-[calc(var(--u)*14)] leading-none" style={{ color: BANK.text50 }}>
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-[calc(var(--u)*8)]">
        <span className="flex min-w-0 flex-col items-end gap-[calc(var(--u)*4)]">
          <span className={multiline ? "text-right text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-medium break-words" : "max-w-full truncate text-[calc(var(--u)*14)] leading-[1.3] font-medium"} style={{ color: valueColor ?? "#ffffff" }}>
            {value}
          </span>
          {sub && (
            <span className="max-w-full truncate text-[calc(var(--u)*12)] leading-[1.3] tabular-nums" style={{ color: BANK.text50 }}>
              {sub}
            </span>
          )}
        </span>
        {copy && (
          <button
            type="button"
            onClick={() => {
              copyText(copy);
              setCopied(true);
            }}
            className="flex size-[calc(var(--u)*26)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 active:opacity-60"
            style={{ background: "rgba(255,255,255,0.06)", color: copied ? BANK.green : BANK.text70 }}
          >
            {copied ? <Check className="size-[calc(var(--u)*13)]" strokeWidth={2.4} /> : <Copy className="size-[calc(var(--u)*13)]" strokeWidth={2} />}
          </button>
        )}
      </span>
      {divider && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px" style={{ background: BANK.line }} />}
    </div>
  );
}
