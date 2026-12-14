import { useMemo } from "react";
import VirtualList from "@/components/VirtualList";
import { byChart, byNewest, useSectionApps, useStats } from "@/components/apps/appmarket/appMarketData";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import AppRow from "@/components/apps/appmarket/tiles/AppRow";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";

/** Top charts (ranked by downloads and rating) or New (newest first) of one section. */
export default function ChartPage({ game, kind, t, bottomInset }: { game: boolean; kind: "top" | "new"; t: StoreTheme; bottomInset: number }) {
  const apps = useSectionApps(game);
  const stats = useStats();
  const list = useMemo(() => (kind === "top" ? byChart(apps, stats) : byNewest(apps)), [apps, stats, kind]);

  return (
    <VirtualList
      items={list}
      estimateSize={64}
      gap={16}
      paddingStart={16}
      paddingEnd={bottomInset}
      getItemKey={(app) => app.id}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={<StoreEmpty t={t} game={game} />}
      renderItem={(app, i) => <AppRow app={app} t={t} rank={kind === "top" ? i + 1 : undefined} action />}
    />
  );
}
