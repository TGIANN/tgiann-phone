import { cn } from "@/lib/utils";

/** San Andreas plate look: navy lettering on a white plate with a thin frame. The same in both themes, it is a physical object. */
export default function PlateBadge({ plate, size = "sm", className }: { plate: string; size?: "sm" | "md"; className?: string }) {
  const md = size === "md";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[calc(var(--u)*5)] border border-[rgba(15,23,42,0.22)] bg-[#fbfbf7] font-bold tracking-[0.08em] text-[#1c3aa9] tabular-nums uppercase shadow-[inset_0_calc(var(--u)*-1)_0_rgba(15,23,42,0.08)]",
        md ? "h-[calc(var(--u)*26)] px-[calc(var(--u)*9)] text-[calc(var(--u)*13)]" : "h-[calc(var(--u)*20)] px-[calc(var(--u)*6)] text-[calc(var(--u)*11)]",
        className
      )}
    >
      {plate}
    </span>
  );
}
