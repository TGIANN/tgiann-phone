import { useMemo } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { selectInstalledIds } from "@/store/appsSelectors";
import VirtualList from "@/components/VirtualList";
import { byChart, useCategoryLabel, useSectionApps, useStats } from "@/components/apps/appmarket/appMarketData";
import type { StoreScreen } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import AppRow from "@/components/apps/appmarket/tiles/AppRow";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import PushedScreen from "@/components/apps/appmarket/screens/PushedScreen";

type ListScreen = Extract<StoreScreen, { kind: "category" } | { kind: "list" }>;

/** "See all" of a For you section or one category, ranked by the chart. */
export default function AppListScreen({ screen, t, bottomInset }: { screen: ListScreen; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const catLabel = useCategoryLabel();
  const apps = useSectionApps(screen.game);
  const stats = useStats();
  const installedIds = useAppSelector(selectInstalledIds);

  const list = useMemo(() => {
    const chart = byChart(apps, stats);
    if (screen.kind === "category") return chart.filter((app) => (app.category ?? "other") === screen.category);
    const installed = new Set(installedIds);
    return chart.filter((app) => !installed.has(app.id));
  }, [apps, stats, screen, installedIds]);

  const title = screen.kind === "category" ? catLabel(screen.category) : lang("UI_APPMARKET_RECOMMENDED");

  return (
    <PushedScreen t={t} title={title}>
      <VirtualList
        items={list}
        estimateSize={64}
        gap={16}
        paddingStart={8}
        paddingEnd={bottomInset}
        getItemKey={(app) => app.id}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
        empty={<StoreEmpty t={t} game={screen.game} />}
        renderItem={(app) => <AppRow app={app} t={t} action />}
      />
    </PushedScreen>
  );
}
