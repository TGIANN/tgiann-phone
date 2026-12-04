import { CarFront, Droplet, Fuel, Wrench, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import RingGauge from "@/components/apps/garage/tiles/RingGauge";
import Section from "@/components/apps/garage/tiles/Section";
import { levelColor, type GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface Meter {
  key: string;
  icon: LucideIcon;
  label: string;
  value: number;
}

/** Condition at a glance: one ring per meter, coloured by level (good / worn / critical), the number inside. */
export default function MetersCard({ v, t }: { v: PhoneVehicle; t: GarageTheme }) {
  const lang = useLang();
  const meters: Meter[] = [
    { key: "fuel", icon: Fuel, label: lang("UI_GARAGE_FUEL"), value: v.fuel },
    { key: "engine", icon: Wrench, label: lang("UI_GARAGE_ENGINE"), value: v.engine },
    { key: "body", icon: CarFront, label: lang("UI_GARAGE_BODY"), value: v.body },
    ...(typeof v.tank === "number" ? [{ key: "tank", icon: Droplet, label: lang("UI_GARAGE_TANK"), value: v.tank }] : []),
  ];

  return (
    <Section title={lang("UI_GARAGE_CONDITION")} t={t} pad={0}>
      <div className="flex items-start justify-around px-[calc(var(--u)*8)] py-[calc(var(--u)*16)]">
        {meters.map((m) => {
          const value = Math.round(Math.max(0, Math.min(100, m.value)));
          const color = levelColor(t, value);
          const Icon = m.icon;
          return (
            <Tooltip key={m.key} label={lang(value >= 50 ? "UI_GARAGE_LEVEL_GOOD" : value >= 25 ? "UI_GARAGE_LEVEL_WORN" : "UI_GARAGE_LEVEL_LOW", m.label)} className="flex flex-col items-center gap-[calc(var(--u)*8)]">
              <RingGauge value={value} size={62} stroke={6} color={color} track={t.divider}>
                <span className="flex items-baseline text-[calc(var(--u)*17)] leading-none font-bold tabular-nums" style={{ color: t.text }}>
                  {value}
                  <span className="text-[calc(var(--u)*10)] font-semibold" style={{ color: t.muted }}>
                    %
                  </span>
                </span>
              </RingGauge>
              <span className="flex items-center gap-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-none font-medium" style={{ color: t.muted }}>
                <Icon className="size-[calc(var(--u)*12)]" strokeWidth={2.2} style={{ color }} />
                {m.label}
              </span>
            </Tooltip>
          );
        })}
      </div>
    </Section>
  );
}
