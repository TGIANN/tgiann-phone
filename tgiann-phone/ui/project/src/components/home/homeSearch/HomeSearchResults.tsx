import { SearchX } from "lucide-react";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import type { HomeSearchApp } from "@/components/home/homeSearch/useHomeSearchApps";
import { HOME_SEARCH_EMPTY, HOME_SEARCH_GLASS, HOME_SEARCH_INK } from "@/components/home/homeSearch/homeSearchTheme";
import { useLang } from "@/hooks/useLang";

interface HomeSearchResultsProps {
  apps: HomeSearchApp[];
  /** Query typed: the first row is the Enter target and reads highlighted. */
  searching: boolean;
  onOpen: (appId: string) => void;
}

const ROW_H = 52;

/** App list in a glass card; every app while idle, matches while typing. */
export default function HomeSearchResults({ apps, searching, onOpen }: HomeSearchResultsProps) {
  const t = useLang();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[calc(var(--u)*10)]">
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: HOME_SEARCH_INK.text }}>
        {t(searching ? "UI_HOME_SEARCH_RESULTS" : "UI_HOME_SEARCH_APPS")}
      </p>
      <div className="pointer-events-auto flex min-h-0 flex-col overflow-hidden rounded-[calc(var(--u)*22)]" style={HOME_SEARCH_GLASS}>
        <VirtualList
          items={apps}
          estimateSize={ROW_H}
          paddingStart={4}
          paddingEnd={4}
          getItemKey={(app) => app.id}
          className="min-h-0"
          empty={
            <EmptyState
              size="md"
              icon={SearchX}
              theme={HOME_SEARCH_EMPTY}
              title={t("UI_HOME_SEARCH_NO_RESULTS")}
              desc={t("UI_HOME_SEARCH_NO_RESULTS_DESC")}
              className="py-[calc(var(--u)*24)]"
            />
          }
          renderItem={(app, index) => (
            <button
              type="button"
              onClick={() => onOpen(app.id)}
              className="flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-left transition-colors duration-150 hover:bg-[var(--row-hover)] active:opacity-70"
              style={{ "--row-hover": HOME_SEARCH_INK.hover, background: searching && index === 0 ? HOME_SEARCH_INK.topHit : undefined } as React.CSSProperties}
            >
              <AppTileVisual appId={app.id} className="size-[calc(var(--u)*36)] shrink-0 rounded-[calc(var(--u)*8)]" />
              <span
                className="flex h-full min-w-0 flex-1 items-center truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*20)]"
                style={{ color: HOME_SEARCH_INK.text, borderBottom: index < apps.length - 1 ? `1px solid ${HOME_SEARCH_INK.divider}` : undefined }}
              >
                {app.label}
              </span>
            </button>
          )}
        />
      </div>
    </div>
  );
}
