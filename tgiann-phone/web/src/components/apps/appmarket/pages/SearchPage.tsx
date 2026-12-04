import { useMemo } from "react";
import { SearchX } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { selectStoreApps } from "@/store/appsSelectors";
import VirtualList from "@/components/VirtualList";
import SearchField from "@/components/common/SearchField";
import { byChart, useCategoryLabel, useStats } from "@/components/apps/appmarket/appMarketData";
import { storeNav, useStoreNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import AppRow from "@/components/apps/appmarket/tiles/AppRow";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";

/** Search over every store app by name, developer and category; the chart shows while the field is empty. */
export default function SearchPage({ t, bottomInset }: { t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const catLabel = useCategoryLabel();
  const query = useStoreNav().query;
  const apps = useAppSelector(selectStoreApps);
  const stats = useStats();

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const chart = byChart(apps, stats);
    if (!needle) return chart;
    return chart.filter((app) => [app.label, app.developer, catLabel(app.category)].some((field) => field?.toLowerCase().includes(needle)));
  }, [apps, stats, query, catLabel]);

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="shrink-0 px-[calc(var(--u)*16)] pt-[calc(var(--u)*60)] pb-[calc(var(--u)*8)]">
        <p className="pb-[calc(var(--u)*14)] text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-bold" style={{ color: t.text }}>
          {lang("UI_APPMARKET_NAV_SEARCH")}
        </p>
        <SearchField
          value={query}
          onChange={storeNav.query}
          placeholder={lang("UI_APPMARKET_SEARCH_PLACEHOLDER")}
          clearLabel={lang("UI_APPMARKET_CLEAR")}
          theme={{ bg: t.card, text: t.text, muted: t.muted, placeholder: t.muted, focus: "#0089ff", clear: "chip", clearBg: t.dark ? "#2c2f36" : "#e5e7eb" }}
        />
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualList
          items={results}
          estimateSize={64}
          gap={16}
          paddingStart={8}
          paddingEnd={bottomInset}
          getItemKey={(app) => app.id}
          className="absolute inset-0 px-[calc(var(--u)*16)]"
          empty={<StoreEmpty t={t} icon={SearchX} title={lang("UI_APPMARKET_NO_RESULTS")} desc={lang("UI_APPMARKET_NO_RESULTS_HINT")} />}
          renderItem={(app) => <AppRow app={app} t={t} action />}
        />
      </div>
    </div>
  );
}
