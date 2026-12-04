import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { hideApp, unhideApp } from "@/store/settingsSlice";
import { openAppNotifs } from "@/store/settingsAppSlice";
import { getAppMeta } from "@/lib/apps";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";
import { Card, Row } from "@/components/apps/settings/parts";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

export default function AppDetailPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const syncLayout = useSyncHomeLayout();
  const appId = useAppSelector((s) => s.settingsApp.selectedAppId);
  const prefs = useAppSelector((s) => s.settings.appNotifPrefs);
  const hiddenApps = useAppSelector((s) => s.settings.hiddenApps);
  if (!appId) return null;
  const hidden = hiddenApps.includes(appId);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <div className="flex flex-col items-center gap-[calc(var(--u)*10)] py-[calc(var(--u)*10)]">
        <AppTileVisual appId={appId} className="size-[calc(var(--u)*64)]" />
        <p className="text-[calc(var(--u)*17)] font-semibold" style={{ color: t.text }}>
          {getAppMeta(appId).label}
        </p>
      </div>
      <Card>
        <Row
          label={lang("UI_SET_NOTIFICATIONS")}
          value={lang((prefs[appId] ?? true) ? "UI_ACTION_ON" : "UI_ACTION_OFF")}
          onPress={() => dispatch(openAppNotifs(appId))}
        />
        <Row
          label={lang(hidden ? "UI_SET_APP_RESTORE" : "UI_SET_APP_REMOVE")}
          danger={!hidden}
          chevron={false}
          divider={false}
          onPress={() => {
            dispatch(hidden ? unhideApp(appId) : hideApp(appId));
            syncLayout();
          }}
        />
      </Card>
    </div>
  );
}
