import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import AppIcon from "@/components/appIcons/AppIcon";
import { byChart, useCategoryLabel, useSectionApps, useStats } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import type { PhoneAppEntry } from "@/types/apps";

interface CategoryItem {
  id: string;
  apps: PhoneAppEntry[];
}

/** Every category of the section with its app count and top icons; opens the category list. */
export default function CategoriesPage({ game, t, bottomInset }: { game: boolean; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const label = useCategoryLabel();
  const apps = useSectionApps(game);
  const stats = useStats();

  const items = useMemo<CategoryItem[]>(() => {
    const map = new Map<string, PhoneAppEntry[]>();
    for (const app of byChart(apps, stats)) {
      const id = app.category ?? "other";
      map.set(id, [...(map.get(id) ?? []), app]);
    }
    return [...map.entries()].map(([id, list]) => ({ id, apps: list })).sort((a, b) => label(a.id).localeCompare(label(b.id)));
  }, [apps, stats, label]);

  return (
    <VirtualList
      items={items}
      estimateSize={72}
      gap={10}
      paddingStart={16}
      paddingEnd={bottomInset}
      getItemKey={(item) => item.id}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={<StoreEmpty t={t} game={game} />}
      renderItem={(item) => (
        <button
          type="button"
          onClick={() => storeNav.push({ kind: "category", category: item.id, game })}
          className="flex h-[calc(var(--u)*72)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] text-left transition duration-150 hover:opacity-85 active:scale-98"
          style={{ background: t.card }}
        >
          <span className="flex shrink-0">
            {item.apps.slice(0, 3).map((app, i) => (
              <span key={app.id} className={cn("rounded-[calc(var(--u)*11)] p-[calc(var(--u)*2)]", i > 0 && "-ml-[calc(var(--u)*14)]")} style={{ background: t.card }}>
                <AppIcon appId={app.id} className="size-[calc(var(--u)*40)] rounded-[calc(var(--u)*9)]" />
              </span>
            ))}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
              {label(item.id)}
            </span>
            <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
              {item.apps.length === 1 ? lang("UI_APPMARKET_APP_COUNT_ONE") : lang("UI_APPMARKET_APP_COUNT", item.apps.length)}
            </span>
          </span>
          <ChevronRight className="size-[calc(var(--u)*20)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />
        </button>
      )}
    />
  );
}
