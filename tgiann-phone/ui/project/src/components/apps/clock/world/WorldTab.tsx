import { useMemo } from "react";
import { Globe, Plus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { Fab, LIST_END_PAD } from "@/components/apps/clock/common/ClockControls";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { CITY_BY_ID, type WorldCity } from "@/components/apps/clock/world/cities";
import WorldHeader from "@/components/apps/clock/world/WorldHeader";
import CityCard from "@/components/apps/clock/world/CityCard";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

/** Local time on top, the saved cities under it, + to add one. */
export default function WorldTab({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const now = useNowMinute();
  const ids = useClockStore((s) => s.cities);
  const editing = useClockStore((s) => s.editing);
  const max = useClockStore((s) => s.config.maxCities);
  const cities = useMemo(() => ids.map((id) => CITY_BY_ID.get(id)).filter((c): c is WorldCity => c !== undefined), [ids]);
  const full = ids.length >= max;

  return (
    <>
      <WorldHeader t={t} />
      <VirtualList<WorldCity>
        items={cities}
        estimateSize={70}
        gap={12}
        paddingEnd={LIST_END_PAD}
        getItemKey={(c) => c.id}
        renderItem={(c, i) => <CityCard city={c} now={now} t={t} editing={editing} first={i === 0} last={i === cities.length - 1} />}
        empty={<EmptyState icon={Globe} theme={{ chip: t.card, text: t.text, muted: t.muted }} title={lang("UI_CLOCK_EMPTY_CITIES")} desc={lang("UI_CLOCK_EMPTY_CITIES_HINT")} className="pt-[calc(var(--u)*30)]" />}
        className="absolute inset-x-0 top-[calc(var(--u)*300)] bottom-[calc(var(--u)*84)]"
      />
      <Fab label={lang(full ? "UI_CLOCK_CITY_LIMIT" : "UI_CLOCK_MENU_ADD_CITY")} onPress={() => openClockSheet({ kind: "city" })} t={t} disabled={full}>
        <Plus className="size-[calc(var(--u)*32)]" strokeWidth={2.4} />
      </Fab>
    </>
  );
}
