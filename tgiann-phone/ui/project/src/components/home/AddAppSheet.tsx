import { Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { unhideApp } from "@/store/settingsSlice";
import { getAppMeta } from "@/lib/apps";
import { selectLaunchableSet } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import { useAppTheme } from "@/components/appTheme";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import Tooltip from "@/components/Tooltip";

interface AddAppSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Edit menu > Add Apps: brings back apps removed from the Home Screen. */
export default function AddAppSheet({ open, onClose }: AddAppSheetProps) {
  const dispatch = useAppDispatch();
  const sync = useSyncHomeLayout();
  const t = useLang();
  const theme = useAppTheme();
  const launchable = useAppSelector(selectLaunchableSet);
  const hiddenApps = useAppSelector((s) => s.settings.hiddenApps).filter((id) => launchable.has(id));

  const restore = (appId: string) => {
    dispatch(unhideApp(appId));
    sync();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("UI_ADD_APPS")} height={460} zClass="z-40" draggable={false}>
      <VirtualList
        items={hiddenApps}
        estimateSize={60}
        paddingStart={SHEET_TITLE_H + 4}
        paddingEnd={24}
        getItemKey={(id) => id}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
        empty={
          <p className="px-[calc(var(--u)*24)] pt-[calc(var(--u)*140)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: theme.muted }}>
            {t("UI_NO_HIDDEN_APPS")}
          </p>
        }
        renderItem={(appId) => (
          <button
            type="button"
            onClick={() => restore(appId)}
            className="flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*8)] text-left outline-none transition-colors duration-150 hover:bg-[rgba(127,127,127,0.12)] active:bg-[rgba(127,127,127,0.2)]"
          >
            <AppTileVisual appId={appId} className="size-[calc(var(--u)*44)] shrink-0" />
            <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*20)] font-medium" style={{ color: theme.text }}>
              {getAppMeta(appId).label}
            </span>
            <Tooltip label={t("UI_HOME_ADD_TO_HOME")} side="left">
              <span className="flex size-[calc(var(--u)*30)] items-center justify-center rounded-full bg-[#0a84ff] text-[#ffffff]">
                <Plus className="w-[calc(var(--u)*16)]" strokeWidth={2.6} />
              </span>
            </Tooltip>
          </button>
        )}
      />
    </Sheet>
  );
}
