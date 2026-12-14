import { useLang } from "@/hooks/useLang";
import type { CalendarCategory } from "@/types/calendar";
import Segmented from "@/components/common/Segmented";
import SearchField from "@/components/common/SearchField";
import { useAnim } from "@/lib/anim";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { setBrowse, useExtraStore } from "@/components/apps/calendar/extra/extraStore";
import TypeFilter from "@/components/apps/calendar/extra/TypeFilter";
import type { BrowseFilter } from "@/components/apps/calendar/extra/statsTypes";

const FILTERS: { value: BrowseFilter; label: string }[] = [
  { value: "today", label: "UI_CAL_BROWSE_TODAY" },
  { value: "upcoming", label: "UI_CAL_BROWSE_UPCOMING" },
  { value: "expired", label: "UI_CAL_BROWSE_EXPIRED" },
  { value: "mine", label: "UI_CAL_BROWSE_MINE" },
];

/** Time segments, title search and the event type filter of the public events list. */
export default function BrowseFilters({ types }: { types: CalendarCategory[] }) {
  const t = useExtraTheme();
  const lang = useLang();
  const anim = useAnim();
  const browse = useExtraStore((s) => s.browse);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      <Segmented<BrowseFilter>
        value={browse.filter}
        options={FILTERS.map((f) => ({ value: f.value, label: lang(f.label) }))}
        onChange={(filter) => setBrowse({ filter })}
        size="sm"
        transition={anim.calSelect.transition}
        theme={{ track: t.raised, thumb: t.dark ? "#3a3f48" : "#ffffff", text: t.muted, activeText: t.text, hoverText: t.text }}
      />
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <SearchField
          value={browse.query}
          onChange={(query) => setBrowse({ query })}
          placeholder={lang("UI_CAL_BROWSE_SEARCH")}
          clearLabel={lang("UI_CAL_SEARCH_CLEAR")}
          className="min-w-0 flex-1"
          theme={{ bg: t.card, text: t.text, muted: t.muted, placeholder: t.faint, focus: t.accent, clear: "chip", clearBg: t.raised }}
        />
        {types.length > 0 && <TypeFilter types={types} />}
      </div>
    </div>
  );
}
