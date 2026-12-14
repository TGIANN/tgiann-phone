import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";

interface Props {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Pointer released or a key step: the moment to save. */
  onCommit: (value: number) => void;
  dim?: boolean;
  step?: number;
  /** Edge and bubble labels; money by default. */
  format?: (value: number) => string;
}

/** Price slider for a min / max range: drag, click the track, or arrow keys (Shift = 10 steps). The value floats above the thumb while dragging. */
export default function PriceSlider({ value, min, max, onChange, onCommit, dim = false, step = 1, format = formatBankMoney }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const rect = useRef<DOMRect | null>(null);
  const [dragging, setDragging] = useState(false);
  const span = Math.max(step, max - min);
  const snap = (raw: number) => Number((Math.round(raw / step) * step).toFixed(2));
  const ratio = Math.min(1, Math.max(0, (value - min) / span));

  const valueAt = (clientX: number) => {
    const box = rect.current;
    if (!box) return value;
    const t = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    return Math.min(max, snap(min + t * span));
  };

  return (
    <div className="flex items-center gap-[calc(var(--u)*10)]">
      <span className="w-[calc(var(--u)*40)] shrink-0 text-[calc(var(--u)*11)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
        {format(min)}
      </span>
      <div
        ref={trackRef}
        role="slider"
        data-sheet-nodrag
        tabIndex={0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        className="group relative h-[calc(var(--u)*22)] min-w-0 flex-1 cursor-pointer touch-none rounded-full outline-none"
        onPointerDown={(e) => {
          rect.current = trackRef.current?.getBoundingClientRect() ?? null;
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
          setDragging(true);
          onChange(valueAt(e.clientX));
        }}
        onPointerMove={(e) => {
          if (dragging) onChange(valueAt(e.clientX));
        }}
        onPointerUp={(e) => {
          if (!dragging) return;
          setDragging(false);
          onCommit(valueAt(e.clientX));
        }}
        onKeyDown={(e) => {
          const delta = step * (e.shiftKey ? 10 : 1);
          const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? value + delta : e.key === "ArrowLeft" || e.key === "ArrowDown" ? value - delta : e.key === "Home" ? min : e.key === "End" ? max : null;
          if (next === null) return;
          e.preventDefault();
          const clamped = Math.min(max, Math.max(min, snap(next)));
          onChange(clamped);
          onCommit(clamped);
        }}
      >
        <span className="absolute inset-x-0 top-1/2 -mt-[calc(var(--u)*2)] h-[calc(var(--u)*4)] rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} />
        <span className="absolute inset-x-0 top-1/2 -mt-[calc(var(--u)*2)] h-[calc(var(--u)*4)] origin-left rounded-full" style={{ background: dim ? BANK.text50 : BANK.green, transform: `scaleX(${ratio})` }} />
        <span className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${ratio * 100}%)` }}>
          <span
            className={cn(
              "absolute top-1/2 left-0 size-[calc(var(--u)*16)] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.45)] transition-transform duration-150",
              dragging ? "-translate-x-1/2 -translate-y-1/2 scale-125" : "-translate-x-1/2 -translate-y-1/2 group-hover:-translate-x-1/2 group-hover:-translate-y-1/2 group-hover:scale-112"
            )}
          />
          {dragging && (
            <span className="absolute bottom-[calc(100%+var(--u)*4)] left-0 rounded-[calc(var(--u)*6)] bg-[#36ff9f] px-[calc(var(--u)*6)] py-[calc(var(--u)*3)] text-[calc(var(--u)*11)] leading-none font-bold whitespace-nowrap text-[#171717] tabular-nums -translate-x-1/2">
              {format(value)}
            </span>
          )}
        </span>
      </div>
      <span className="w-[calc(var(--u)*40)] shrink-0 text-right text-[calc(var(--u)*11)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
        {format(max)}
      </span>
    </div>
  );
}
