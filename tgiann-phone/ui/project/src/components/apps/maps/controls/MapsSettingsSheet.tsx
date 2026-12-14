import { useCallback, useMemo } from "react";
import { Moon, SunMedium, SunMoon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setMapStyle } from "@/store/mapsSlice";
import { setMapsPlacesPrefs } from "@/store/settingsSlice";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import Segmented from "@/components/common/Segmented";
import VirtualList from "@/components/VirtualList";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { categoryLangKey, categoryStyle, presentCategories } from "@/lib/maps/placeIcons";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import SwitchRow from "@/components/apps/maps/controls/SwitchRow";

const SHEET_H = 640;
const ROW_H = 52;

type StyleChoice = "auto" | "day" | "night";

function CategoryBadge({ category }: { category: string }) {
  const { icon: Icon, color } = categoryStyle(category);
  return (
    <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full" style={{ background: color }}>
      <Icon className="size-[calc(var(--u)*17)]" color="#ffffff" strokeWidth={2.2} />
    </span>
  );
}

/** Maps settings behind the sliders button: map style, place markers on or off, and which place categories the map shows. */
export default function MapsSettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const style = useAppSelector((s) => s.maps.style);
  const places = useAppSelector((s) => s.maps.places);
  const showPlaces = useAppSelector((s) => s.settings.mapsShowPlaces);
  const hidden = useAppSelector((s) => s.settings.mapsHiddenCategories);

  useHomeEscape(() => {
    if (!open) return false;
    onClose();
    return true;
  });

  const categories = useMemo(() => presentCategories(places.filter((p) => p.source !== "pin")), [places]);

  const label = useCallback((c: string) => {
    const text = lang(categoryLangKey(c));
    return text.startsWith("[") ? c : text;
  }, [lang]);

  const save = useCallback(
    (patch: { showPlaces?: boolean; hiddenCategories?: string[] }) => {
      dispatch(setMapsPlacesPrefs(patch));
      sync();
    },
    [dispatch, sync]
  );

  const toggleCategory = useCallback(
    (category: string, on: boolean) => save({ hiddenCategories: on ? hidden.filter((c) => c !== category) : [...hidden.filter((c) => c !== category), category] }),
    [hidden, save]
  );

  const renderItem = useCallback(
    (category: string) => (
      <SwitchRow label={label(category)} on={!hidden.includes(category)} onToggle={(on) => toggleCategory(category, on)} disabled={!showPlaces} leading={<CategoryBadge category={category} />} />
    ),
    [hidden, label, showPlaces, toggleCategory]
  );

  const choice: StyleChoice = style ?? "auto";

  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_MAPS_SETTINGS")} background={t.sheet} height={SHEET_H} zClass="z-40">
      <div className="absolute inset-x-0 bottom-0 flex flex-col px-[calc(var(--u)*12)]" style={{ top: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <p className="px-[calc(var(--u)*12)] pb-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.muted }}>
          {lang("UI_MAPS_MAP_STYLE")}
        </p>
        <div className="px-[calc(var(--u)*4)]">
          <Segmented<StyleChoice>
            value={choice}
            onChange={(value) => dispatch(setMapStyle(value === "auto" ? null : value))}
            theme={t.segmented}
            options={[
              { value: "auto", label: lang("UI_MAPS_STYLE_AUTO"), icon: SunMoon },
              { value: "day", label: lang("UI_MAPS_STYLE_DAY"), icon: SunMedium },
              { value: "night", label: lang("UI_MAPS_STYLE_NIGHT"), icon: Moon },
            ]}
          />
        </div>
        <p className="px-[calc(var(--u)*12)] pt-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
          {lang(choice === "auto" ? "UI_MAPS_STYLE_AUTO_HINT" : choice === "day" ? "UI_MAPS_STYLE_DAY_HINT" : "UI_MAPS_STYLE_NIGHT_HINT")}
        </p>
        <div className="mt-[calc(var(--u)*14)] h-px shrink-0" style={{ background: t.divider }} />
        <SwitchRow className="mt-[calc(var(--u)*6)]" label={lang("UI_MAPS_SHOW_PLACES")} hint={lang("UI_MAPS_SHOW_PLACES_HINT")} on={showPlaces} onToggle={(on) => save({ showPlaces: on })} />
        <p className="px-[calc(var(--u)*12)] pt-[calc(var(--u)*14)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.muted }}>
          {lang("UI_MAPS_CATEGORIES_ON_MAP")}
        </p>
        <VirtualList items={categories} renderItem={renderItem} estimateSize={ROW_H} getItemKey={(c) => c} paddingEnd={30} className="min-h-0 flex-1" />
      </div>
    </Sheet>
  );
}
