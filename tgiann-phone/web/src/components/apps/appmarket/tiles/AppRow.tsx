import { memo, type ReactNode } from "react";
import AppIcon from "@/components/appIcons/AppIcon";
import { useAppStats, useSizeText } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { RatingBadge } from "@/components/apps/appmarket/tiles/Stars";
import InstallButton from "@/components/apps/appmarket/tiles/InstallButton";
import type { PhoneAppEntry } from "@/types/apps";

interface AppRowProps {
  app: PhoneAppEntry;
  t: StoreTheme;
  /** Chart position shown before the icon. */
  rank?: number;
  /** Install control on the right (lists); the suggested pager leaves it out like the design. */
  action?: boolean;
  /** Replaces the rating/size line. */
  subtitle?: ReactNode;
}

/** Icon, name, rating chip and size (Figma "Suggested for you" row); opens the app page. */
function AppRow({ app, t, rank, action = false, subtitle }: AppRowProps) {
  const stats = useAppStats(app.id);
  const size = useSizeText()(app.size);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => storeNav.openApp(app.id)}
      onKeyDown={(e) => e.key === "Enter" && storeNav.openApp(app.id)}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] text-left transition duration-150 outline-none hover:opacity-85 active:scale-98"
    >
      {rank !== undefined && (
        <span className="w-[calc(var(--u)*22)] shrink-0 text-center text-[calc(var(--u)*15)] font-medium tabular-nums" style={{ color: t.muted }}>
          {rank}
        </span>
      )}
      <AppIcon appId={app.id} className="size-[calc(var(--u)*64)] shrink-0 rounded-[calc(var(--u)*10)]" />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
        <span className="truncate text-[calc(var(--u)*16)] leading-[1.35] font-medium" style={{ color: t.text }}>
          {app.label}
        </span>
        {subtitle ?? (
          <span className="flex items-center gap-[calc(var(--u)*4)]">
            <RatingBadge rating={stats.rating} text={t.text} muted={t.muted} chip={t.card} />
            {size && (
              <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
                {size}
              </span>
            )}
          </span>
        )}
      </span>
      {action && <InstallButton app={app} />}
    </div>
  );
}

export default memo(AppRow);
