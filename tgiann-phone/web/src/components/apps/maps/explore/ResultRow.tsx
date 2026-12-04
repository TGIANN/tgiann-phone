import { memo, type CSSProperties } from "react";
import { Hash, Star } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { SearchResult } from "@/lib/maps/search";
import { formatDistance } from "@/lib/maps/format";
import { categoryLangKey } from "@/lib/maps/placeIcons";
import PlaceBadge from "@/components/apps/maps/map/PlaceBadge";
import { usePointInfo } from "@/components/apps/maps/usePlaceText";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";

export const RESULT_ROW_H = 60;

function kindLabel(result: SearchResult, lang: ReturnType<typeof useLang>): string {
  if (result.kind === "saved") return lang("UI_MAPS_KIND_SAVED");
  if (result.kind === "postal") return lang("UI_MAPS_KIND_POSTAL");
  if (result.category) return lang(categoryLangKey(result.category));
  return lang(result.kind === "pin" ? "UI_MAPS_KIND_PIN" : "UI_MAPS_KIND_PLACE");
}

/** One search hit: coloured glyph, name, kind, distance and the street it is on. */
function ResultRow({ result, t, onPick }: { result: SearchResult; t: MapsTheme; onPick: (result: SearchResult) => void }) {
  const lang = useLang();
  const info = usePointInfo(result);
  const name = result.kind === "postal" ? lang("UI_MAPS_POSTAL", result.name) : result.name;
  const meta = [kindLabel(result, lang), result.distance !== undefined ? formatDistance(result.distance, lang) : undefined, info?.street ?? info?.zone].filter(Boolean).join(" · ");

  return (
    <button
      type="button"
      onClick={() => onPick(result)}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*10)] text-left transition duration-150 hover:bg-[var(--row-hover)] active:scale-98"
      style={{ height: `calc(var(--u) * ${RESULT_ROW_H})`, "--row-hover": t.press } as CSSProperties}
    >
      {result.kind === "saved" || result.kind === "postal" ? (
        <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: result.kind === "saved" ? "#ff9f0a" : "#8e8e93" }}>
          {result.kind === "saved" ? (
            <Star className="size-[calc(var(--u)*18)]" color="#ffffff" fill="#ffffff" strokeWidth={2.2} />
          ) : (
            <Hash className="size-[calc(var(--u)*18)]" color="#ffffff" strokeWidth={2.2} />
          )}
        </span>
      ) : (
        <PlaceBadge icon={result.icon} category={result.category} color={result.color} size={36} />
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
          {name}
        </span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {meta}
        </span>
      </span>
    </button>
  );
}

export default memo(ResultRow);
