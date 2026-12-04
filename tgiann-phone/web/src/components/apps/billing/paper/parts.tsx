import type { ReactNode } from "react";
import { BANK } from "@/components/apps/bank/bankIcons";

export function Meta({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between gap-[calc(var(--u)*12)] py-[calc(var(--u)*7)] text-[calc(var(--u)*13)] leading-none">
      <span style={{ color: BANK.text50 }}>{label}</span>
      <span className="truncate text-right font-medium text-white tabular-nums" style={color ? { color } : undefined}>
        {value}
      </span>
    </div>
  );
}

export function Dashed() {
  return <div className="my-[calc(var(--u)*10)] h-px w-full" style={{ backgroundImage: `linear-gradient(90deg, ${BANK.line} 50%, rgba(0,0,0,0) 0)`, backgroundSize: "calc(var(--u) * 8) 1px" }} />;
}

/** Bold label + big amount, as the total row. */
export function BigRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[calc(var(--u)*15)] leading-none font-semibold text-white">{label}</span>
      <span className="text-[calc(var(--u)*24)] leading-none font-bold tracking-[-0.01em] text-white tabular-nums">{value}</span>
    </div>
  );
}

/** Small uppercase caption over a paper section. */
export function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="pb-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none font-medium tracking-[0.04em] uppercase" style={{ color: BANK.text50 }}>
      {children}
    </p>
  );
}
