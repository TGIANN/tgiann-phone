import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BANK } from "@/components/apps/bank/bankIcons";
import { percentNumber } from "@/components/apps/billing/billingUtils";
import PriceSlider from "@/components/apps/billing/business/PriceSlider";

interface Props {
  value: number;
  onChange: (value: number) => void;
  dim?: boolean;
  /** Highest allowed percent. */
  max?: number;
}

const STEP = 1;
const clean = (text: string) => text.replace(/\D/g, "").slice(0, 3);

/** Whole-percent slider (0..max) with a typed field next to it. */
export default function PercentControl({ value, onChange, dim = false, max = 100 }: Props) {
  const lang = useLang();
  const [text, setText] = useState(percentNumber(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setText(percentNumber(value));
  }

  const typed = Number(text);
  const typedValid = text !== "" && typed >= 0 && typed <= max;
  const commitText = () => {
    if (!typedValid) return setText(percentNumber(value));
    const next = Math.round(typed);
    setText(percentNumber(next));
    if (next !== value) onChange(next);
  };
  const format = (n: number) => lang("UI_BILLING_PERCENT", percentNumber(n));

  return (
    <div className="flex items-center gap-[calc(var(--u)*12)]">
      <div className="min-w-0 flex-1">
        <PriceSlider value={value} min={0} max={max} step={STEP} dim={dim} format={format} onChange={onChange} onCommit={onChange} />
      </div>
      <label
        className={cn(
          "flex h-[calc(var(--u)*34)] w-[calc(var(--u)*72)] cursor-text items-center gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*10)] border px-[calc(var(--u)*10)] transition-colors duration-150",
          typedValid ? "border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.18)] focus-within:border-[rgba(54,255,159,0.6)]" : "border-[rgba(229,35,35,0.8)] bg-[rgba(229,35,35,0.08)]"
        )}
      >
        <input
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(clean(e.target.value))}
          onBlur={commitText}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") setText(percentNumber(value));
          }}
          className="min-w-0 flex-1 bg-transparent text-right text-[calc(var(--u)*15)] leading-none font-semibold text-white tabular-nums outline-none"
        />
        <span className="text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
          %
        </span>
      </label>
    </div>
  );
}
