import { Star } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import FilterMenu from "@/components/common/FilterMenu";
import { STATE_ICONS } from "@/components/apps/garage/tiles/stateMeta";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { GarageFilter } from "@/components/apps/garage/garageTypes";

const FILTERS: { key: GarageFilter; label: string }[] = [
  { key: "all", label: "UI_GARAGE_FILTER_ALL" },
  { key: "garaged", label: "UI_GARAGE_FILTER_GARAGED" },
  { key: "out", label: "UI_GARAGE_FILTER_OUT" },
  { key: "impounded", label: "UI_GARAGE_FILTER_IMPOUNDED" },
  { key: "shared", label: "UI_GARAGE_FILTER_SHARED" },
  { key: "favorites", label: "UI_GARAGE_FILTER_FAVORITES" },
];

interface FilterChipsProps {
  value: GarageFilter;
  counts: Record<GarageFilter, number>;
  onChange: (filter: GarageFilter) => void;
  t: GarageTheme;
}

/** Vehicle state filter: one pill with the count, every state in a menu. */
export default function FilterChips({ value, counts, onChange, t }: FilterChipsProps) {
  const lang = useLang();
  return (
    <div className="flex px-[calc(var(--u)*16)]">
      <FilterMenu
        value={value}
        onChange={onChange}
        colors={{ bg: t.dark ? t.control : t.card, text: t.text, muted: t.faint, accent: t.accent }}
        options={FILTERS.map((f) => {
          const Icon = f.key === "favorites" ? Star : f.key === "all" ? null : STATE_ICONS[f.key];
          return { value: f.key, label: lang(f.label), count: counts[f.key], icon: Icon ? <Icon className="size-[calc(var(--u)*14)] shrink-0" strokeWidth={2.3} /> : undefined };
        })}
      />
    </div>
  );
}
