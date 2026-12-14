import { useMemo, type ReactNode } from "react";
import { useAppSelector } from "@/app/hooks";
import { selectInstalledIds } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { byChart, byNewest, useCategoryLabel, useSectionApps, useStats } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import FeaturedCarousel from "@/components/apps/appmarket/sections/FeaturedCarousel";
import AllAppsCard from "@/components/apps/appmarket/sections/AllAppsCard";
import AppTileStrip from "@/components/apps/appmarket/tiles/AppTileStrip";
import SectionHeader from "@/components/apps/appmarket/tiles/SectionHeader";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import type { PhoneAppEntry } from "@/types/apps";

interface Block {
  key: string;
  node: ReactNode;
  /** Space above in u. */
  top: number;
}

const FEATURED_MAX = 5;
const STRIP_MAX = 10;

/** Featured carousel, the ranking card, recommended strip and one strip per category, in one virtual list. */
export default function ForYouPage({ game, t, bottomInset }: { game: boolean; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const catLabel = useCategoryLabel();
  const apps = useSectionApps(game);
  const stats = useStats();
  const installedIds = useAppSelector(selectInstalledIds);

  const blocks = useMemo<Block[]>(() => {
    if (!apps.length) return [];
    const chart = byChart(apps, stats);
    const withImages = byNewest(apps.filter((app) => app.images?.length));
    const featured = (withImages.length ? withImages : chart).slice(0, FEATURED_MAX);
    const installed = new Set(installedIds);
    const recommended = chart.filter((app) => !installed.has(app.id)).slice(0, STRIP_MAX);
    const out: Block[] = [{ key: "featured", top: 0, node: <FeaturedCarousel apps={featured} t={t} /> }];
    const list = (key: string, title: string, items: PhoneAppEntry[], open: () => void) => {
      out.push({ key: `${key}-head`, top: 24, node: <SectionHeader title={title} t={t} seeAll={{ label: lang("UI_APPMARKET_SEE_ALL"), onPress: open }} /> });
      out.push({ key, top: 12, node: <AppTileStrip apps={items} t={t} /> });
    };
    out.push({ key: "all", top: 16, node: <AllAppsCard apps={chart} game={game} t={t} /> });
    if (recommended.length) list("recommended", lang("UI_APPMARKET_RECOMMENDED"), recommended, () => storeNav.push({ kind: "list", list: "recommended", game }));
    const categories = new Map<string, PhoneAppEntry[]>();
    for (const app of chart) if (app.category) categories.set(app.category, [...(categories.get(app.category) ?? []), app]);
    [...categories.entries()]
      .filter(([, items]) => items.length >= 2)
      .sort((a, b) => b[1].length - a[1].length)
      .forEach(([category, items]) => list(`cat-${category}`, catLabel(category), items.slice(0, STRIP_MAX), () => storeNav.push({ kind: "category", category, game })));
    return out;
  }, [apps, stats, installedIds, t, lang, catLabel, game]);

  return (
    <VirtualList
      items={blocks}
      estimateSize={140}
      paddingStart={12}
      paddingEnd={bottomInset}
      getItemKey={(block) => block.key}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={<StoreEmpty t={t} game={game} />}
      renderItem={(block) => <div style={{ paddingTop: `calc(var(--u) * ${block.top})` }}>{block.node}</div>}
    />
  );
}
