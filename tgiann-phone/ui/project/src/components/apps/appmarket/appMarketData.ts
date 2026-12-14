import { useCallback, useMemo } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { selectStoreApps } from "@/store/appsSelectors";
import type { AppMarketStats, PhoneAppEntry } from "@/types/apps";

const NO_STATS: AppMarketStats = { downloads: 0, rating: 0, ratingCount: 0 };

/** Downloads carry the chart; the rating counts in once a few players rated. */
export function chartScore(stats: AppMarketStats | undefined): number {
  const s = stats ?? NO_STATS;
  const confidence = Math.min(1, s.ratingCount / 5);
  return Math.log10(s.downloads + 1) * 2 + s.rating * confidence;
}

export function byChart(apps: PhoneAppEntry[], stats: Record<string, AppMarketStats>): PhoneAppEntry[] {
  return [...apps].sort((a, b) => chartScore(stats[b.id]) - chartScore(stats[a.id]) || a.label.localeCompare(b.label));
}

export function byNewest(apps: PhoneAppEntry[]): PhoneAppEntry[] {
  return [...apps].sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0) || a.label.localeCompare(b.label));
}

/** Store listing of one bottom section: Games = game apps, Apps = the rest. */
export function useSectionApps(game: boolean): PhoneAppEntry[] {
  const apps = useAppSelector(selectStoreApps);
  return useMemo(() => apps.filter((app) => !!app.game === game), [apps, game]);
}

export function useStats(): Record<string, AppMarketStats> {
  return useAppSelector((s) => s.apps.stats);
}

export function useAppStats(id: string): AppMarketStats {
  return useAppSelector((s) => s.apps.stats[id]) ?? NO_STATS;
}

/** Position of the app in its category's Top charts, 1-based; null without a category. */
export function useCategoryRank(app: PhoneAppEntry | undefined): number | null {
  const apps = useAppSelector(selectStoreApps);
  const stats = useStats();
  return useMemo(() => {
    if (!app?.category) return null;
    const chart = byChart(
      apps.filter((x) => x.category === app.category),
      stats
    );
    const index = chart.findIndex((x) => x.id === app.id);
    return index >= 0 ? index + 1 : null;
  }, [app, apps, stats]);
}

/** Category label: `UI_APPMARKET_CAT_<ID>` when the lang file has it, else the raw id title-cased. */
export function useCategoryLabel() {
  const dict = useAppSelector((s) => s.lang.dict);
  return useCallback(
    (category: string | undefined) => {
      if (!category) return "";
      const key = `UI_APPMARKET_CAT_${category.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
      return dict[key] ?? category.charAt(0).toUpperCase() + category.slice(1);
    },
    [dict]
  );
}

/** Store text of an app: built-ins from `UI_APPMARKET_DESC_<ID>`, custom apps from their own description. */
export function useDescription() {
  const dict = useAppSelector((s) => s.lang.dict);
  return useCallback((app: PhoneAppEntry) => (app.source === "builtin" ? dict[`UI_APPMARKET_DESC_${app.id.toUpperCase()}`] : app.description) ?? "", [dict]);
}

/** "45 MB" from a size in kB; empty when the app declares none. */
export function useSizeText() {
  const lang = useLang();
  return useCallback(
    (kb: number | undefined) => {
      if (!kb || kb <= 0) return "";
      const mb = kb / 1000;
      return lang("UI_APPMARKET_MB", mb < 10 ? mb.toFixed(1).replace(/\.0$/, "") : String(Math.round(mb)));
    },
    [lang]
  );
}

export const formatRating = (rating: number) => (rating > 0 ? rating.toFixed(1) : "0.0");
