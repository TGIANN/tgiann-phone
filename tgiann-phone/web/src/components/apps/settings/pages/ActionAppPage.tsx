import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setActionSlot } from "@/store/settingsSlice";
import { popSettingsPage } from "@/store/settingsAppSlice";
import { selectInstalledIds } from "@/store/appsSelectors";
import { getAppMeta } from "@/lib/apps";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { RadioMark } from "@/components/apps/settings/parts";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

/** App the TGI Key opens: picking one goes straight back. */
export default function ActionAppPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const sync = useSyncSettings();
  const appIds = useAppSelector(selectInstalledIds);
  const gesture = useAppSelector((s) => s.settingsApp.actionGesture);
  const selected = useAppSelector((s) => s.settings.tgiKey[gesture].app);

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      {appIds.map((appId, index, list) => (
        <button
          key={appId}
          type="button"
          onClick={() => {
            dispatch(setActionSlot({ gesture, patch: { app: appId } }));
            sync();
            dispatch(popSettingsPage());
          }}
          className="relative flex h-[calc(var(--u)*56)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] outline-none transition duration-150 active:opacity-60"
        >
          {index < list.length - 1 && (
            <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*44)] right-0 h-px" style={{ background: t.divider }} />
          )}
          <AppTileVisual appId={appId} className="size-[calc(var(--u)*32)] shrink-0" />
          <span className="flex-1 truncate text-left text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
            {getAppMeta(appId).label}
          </span>
          <RadioMark selected={selected === appId} />
        </button>
      ))}
    </div>
  );
}
