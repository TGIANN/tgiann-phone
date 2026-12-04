import type { Tone } from "@/components/apps/garage/garageTheme";
import type { VehicleState } from "@/components/apps/garage/garageTypes";
import { STATE_ICONS } from "@/components/apps/garage/tiles/stateMeta";
import { cn } from "@/lib/utils";

interface StatusChipProps {
  kind: VehicleState | "shared";
  tone: Tone;
  label: string;
  size?: "sm" | "md";
  className?: string;
}

/** Colour + glyph + word: state never relies on colour alone. */
export default function StatusChip({ kind, tone, label, size = "sm", className }: StatusChipProps) {
  const Icon = STATE_ICONS[kind];
  const md = size === "md";
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center rounded-full font-semibold",
        md ? "h-[calc(var(--u)*28)] gap-[calc(var(--u)*6)] px-[calc(var(--u)*11)] text-[calc(var(--u)*13)]" : "h-[calc(var(--u)*24)] gap-[calc(var(--u)*5)] px-[calc(var(--u)*9)] text-[calc(var(--u)*12)]",
        className
      )}
      style={{ background: tone.bg, color: tone.fg }}
    >
      <Icon className={cn("shrink-0", md ? "size-[calc(var(--u)*14)]" : "size-[calc(var(--u)*12)]")} strokeWidth={2.4} />
      <span className="truncate leading-none">{label}</span>
    </span>
  );
}
