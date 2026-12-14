import { useMemo } from "react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { byChart, useSectionApps, useStats } from "@/components/apps/appmarket/appMarketData";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import AppRow from "@/components/apps/appmarket/tiles/AppRow";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import PushedScreen from "@/components/apps/appmarket/screens/PushedScreen";
import Podium from "@/components/apps/appmarket/ranking/Podium";
import type { PhoneAppEntry } from "@/types/apps";

type Row = { kind: "podium"; apps: PhoneAppEntry[] } | { kind: "app"; app: PhoneAppEntry; rank: number };

/** Every app of a section ranked by downloads and rating: the top three on a podium, the rest numbered under it. */
export default function RankingScreen({ game, t, bottomInset }: { game: boolean; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const apps = useSectionApps(game);
  const stats = useStats();
  const rows = useMemo<Row[]>(() => {
    const chart = byChart(apps, stats);
    if (!chart.length) return [];
    return [{ kind: "podium", apps: chart.slice(0, 3) }, ...chart.slice(3).map((app, i) => ({ kind: "app" as const, app, rank: i + 4 }))];
  }, [apps, stats]);

  return (
    <PushedScreen t={t} title={lang("UI_APPMARKET_RANKING")}>
      <VirtualList
        items={rows}
        estimateSize={64}
        gap={16}
        paddingStart={8}
        paddingEnd={bottomInset}
        getItemKey={(row) => (row.kind === "podium" ? "podium" : row.app.id)}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
        empty={<StoreEmpty t={t} game={game} />}
        renderItem={(row) => (row.kind === "podium" ? <Podium apps={row.apps} t={t} /> : <AppRow app={row.app} t={t} rank={row.rank} action />)}
      />
    </PushedScreen>
  );
}
