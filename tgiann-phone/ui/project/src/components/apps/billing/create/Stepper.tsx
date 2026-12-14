import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { BANK } from "@/components/apps/bank/bankIcons";

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const BUTTON = "flex size-[calc(var(--u)*32)] items-center justify-center rounded-full text-white transition-[background-color,opacity,transform,translate,scale,rotate] duration-150 hover:bg-[rgba(255,255,255,0.08)] active:scale-92 disabled:opacity-40 disabled:hover:bg-transparent";

interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  className?: string;
}

/** Minus / typed number / plus; the typed value is committed (clamped) on blur or Enter. */
export default function Stepper({ value, min, max, onChange, className }: StepperProps) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null && text !== "") onChange(clamp(Number(text), min, max));
    setText(null);
  };
  return (
    <div className={`flex h-[calc(var(--u)*40)] shrink-0 items-center gap-[calc(var(--u)*4)] rounded-full border px-[calc(var(--u)*4)] ${className ?? ""}`} style={{ borderColor: BANK.line }}>
      <button type="button" disabled={value <= min} onClick={() => onChange(clamp(value - 1, min, max))} className={BUTTON}>
        <Minus className="size-[calc(var(--u)*14)]" strokeWidth={2.6} />
      </button>
      <input
        inputMode="numeric"
        value={text ?? String(value)}
        onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 3))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="w-[calc(var(--u)*26)] bg-transparent text-center text-[calc(var(--u)*15)] leading-none font-semibold text-white tabular-nums outline-none"
      />
      <button type="button" disabled={value >= max} onClick={() => onChange(clamp(value + 1, min, max))} className={BUTTON}>
        <Plus className="size-[calc(var(--u)*14)]" strokeWidth={2.6} />
      </button>
    </div>
  );
}
