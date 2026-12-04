import { ChevronRight } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openAppDetail } from "@/store/settingsAppSlice";
import { getAppMeta } from "@/lib/apps";
import { selectInstalledIds } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

export default function AppsPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const hiddenApps = useAppSelector((s) => s.settings.hiddenApps);
  const appIds = useAppSelector(selectInstalledIds);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <div className="flex flex-col">
        {appIds.map((appId, index, list) => (
          <button
            key={appId}
            onClick={() => dispatch(openAppDetail(appId))}
            className="relative flex h-[calc(var(--u)*56)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] outline-none transition duration-150 active:opacity-60"
          >
            {index < list.length - 1 && (
              <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*44)] right-0 h-px" style={{ background: t.divider }} />
            )}
            <AppTileVisual appId={appId} className="size-[calc(var(--u)*32)] shrink-0" />
            <span className="flex min-w-0 flex-1 flex-col items-start">
              <span className="truncate text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
                {getAppMeta(appId).label}
              </span>
              {hiddenApps.includes(appId) && (
                <span className="text-[calc(var(--u)*11)]" style={{ color: t.muted }}>
                  {lang("UI_SET_APP_HIDDEN")}
                </span>
              )}
            </span>
            <ChevronRight className="w-[calc(var(--u)*18)] shrink-0" style={{ color: t.muted }} strokeWidth={2} />
          </button>
        ))}
      </div>
    </div>
  );
}
