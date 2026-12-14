import SnapCarousel from "@/components/common/SnapCarousel";
import { useLang } from "@/hooks/useLang";
import AppIcon from "@/components/appIcons/AppIcon";
import { useAppStats, useCategoryLabel } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import FeatureCard from "@/components/apps/appmarket/tiles/FeatureCard";
import InstallButton from "@/components/apps/appmarket/tiles/InstallButton";
import { RatingBadge } from "@/components/apps/appmarket/tiles/Stars";
import type { PhoneAppEntry } from "@/types/apps";

/** Big cards with the app line under each (Figma 249:2089); pages one card at a time like the Bank cards. */
export default function FeaturedCarousel({ apps, t }: { apps: PhoneAppEntry[]; t: StoreTheme }) {
  return <SnapCarousel items={apps} getKey={(app) => app.id} slideClassName="w-[calc(var(--u)*332)]" renderItem={(app) => <FeaturedItem app={app} t={t} />} />;
}

function FeaturedItem({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const stats = useAppStats(app.id);
  const category = useCategoryLabel()(app.category);
  return (
    <div className="flex flex-col gap-[calc(var(--u)*14)]">
      <button type="button" onClick={() => storeNav.openApp(app.id)} className="cursor-pointer transition duration-150 hover:opacity-90 active:scale-98">
        <FeatureCard app={app} image={app.images?.[0]} className="h-[calc(var(--u)*147)] w-full" />
      </button>
      <div className="flex items-start justify-between gap-[calc(var(--u)*8)]">
        <button type="button" onClick={() => storeNav.openApp(app.id)} className="flex min-w-0 cursor-pointer items-center gap-[calc(var(--u)*9)] text-left transition duration-150 hover:opacity-85">
          <AppIcon appId={app.id} className="size-[calc(var(--u)*44)] shrink-0 rounded-[calc(var(--u)*10)]" />
          <span className="flex min-w-0 items-end gap-[calc(var(--u)*8)]">
            <span className="flex min-w-0 flex-col gap-[calc(var(--u)*2)]">
              <span className="truncate text-[calc(var(--u)*16)] leading-[1.35] font-medium" style={{ color: t.text }}>
                {app.label}
              </span>
              <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
                {category || app.developer}
              </span>
            </span>
            <span className="pb-[calc(var(--u)*2)]">
              <RatingBadge rating={stats.rating} text={t.text} muted={t.muted} />
            </span>
          </span>
        </button>
        <div className="flex shrink-0 flex-col items-end gap-[calc(var(--u)*2)]">
          <InstallButton app={app} />
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] whitespace-nowrap" style={{ color: t.muted }}>
            {(app.price ?? 0) > 0 ? lang("UI_APPMARKET_PAID") : lang("UI_APPMARKET_FREE")}
          </span>
        </div>
      </div>
    </div>
  );
}
