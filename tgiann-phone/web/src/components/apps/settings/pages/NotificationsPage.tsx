import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { setHideNotifContentOnLock } from "@/store/settingsSlice";
import { openAppNotifs } from "@/store/settingsAppSlice";
import { DEFAULT_NOTIF_OPTIONS } from "@/store/settingsTypes";
import { FaIcon } from "@/components/ui/FaIcon";
import { getAppMeta } from "@/lib/apps";
import { selectNotifAppIds } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { Row } from "@/components/apps/settings/parts";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

export default function NotificationsPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const sync = useSyncSettings();
  const prefs = useAppSelector((s) => s.settings.appNotifPrefs);
  const options = useAppSelector((s) => s.settings.appNotifOptions);
  const hideOnLock = useAppSelector((s) => s.settings.hideNotifContentOnLock);
  const appIds = useAppSelector(selectNotifAppIds);

  /** summary under each app: Off, or what its alerts do. */
  const summary = (appId: string) => {
    if (prefs[appId] === false) return lang("UI_ACTION_OFF");
    const o = options[appId] ?? DEFAULT_NOTIF_OPTIONS;
    const parts = [o.sound && lang("UI_SET_NOTIF_SOUNDS"), o.badge && lang("UI_SET_NOTIF_BADGES")].filter(Boolean);
    const base = parts.length > 0 ? parts.join(", ") : lang("UI_SET_NOTIF_SILENT");
    return o.muted.length > 0 ? `${base} · ${lang("UI_SET_NOTIF_SOME_OFF", o.muted.length)}` : base;
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Row
        label={lang("UI_SET_HIDE_ON_LOCK")}
        description={lang("UI_SET_HIDE_ON_LOCK_DESC")}
        toggle={{
          on: hideOnLock,
          onChange: (on) => {
            dispatch(setHideNotifContentOnLock(on));
            sync();
          },
        }}
      />
      <div className="flex flex-col">
        {appIds.map((appId, index, list) => (
          <button
            key={appId}
            onClick={() => dispatch(openAppNotifs(appId))}
            className="relative flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] outline-none transition duration-150 active:opacity-60"
          >
            {index < list.length - 1 && (
              <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*44)] right-0 h-px" style={{ background: t.divider }} />
            )}
            <AppTileVisual appId={appId} className="size-[calc(var(--u)*32)] shrink-0" />
            <span className="flex min-w-0 flex-1 flex-col text-left">
              <span className="truncate text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
                {getAppMeta(appId).label}
              </span>
              <span className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
                {summary(appId)}
              </span>
            </span>
            <FaIcon icon={faChevronRight} className="size-[calc(var(--u)*12)] shrink-0" style={{ color: t.muted }} />
          </button>
        ))}
      </div>
    </div>
  );
}
