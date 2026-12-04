import type { LucideIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import RingGauge from "@/components/apps/garage/tiles/RingGauge";
import { levelColor, type GarageTheme } from "@/components/apps/garage/garageTheme";

interface MiniMeterProps {
  icon: LucideIcon;
  value: number;
  label: string;
  t: GarageTheme;
}

/** Ring + percent for the list cards; the ring colour tells the level at a glance, the tooltip names the meter. */
export default function MiniMeter({ icon: Icon, value, label, t }: MiniMeterProps) {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <Tooltip label={`${label} ${v}%`} className="inline-flex shrink-0 items-center gap-[calc(var(--u)*5)]">
      <RingGauge value={v} size={22} stroke={2.6} color={levelColor(t, v)} track={t.divider}>
        <Icon className="size-[calc(var(--u)*10)]" strokeWidth={2.6} />
      </RingGauge>
      <span className="text-[calc(var(--u)*13)] leading-none font-semibold tabular-nums" style={{ color: t.text }}>
        {v}
        <span className="text-[calc(var(--u)*10)] font-medium" style={{ color: t.muted }}>
          %
        </span>
      </span>
    </Tooltip>
  );
}
