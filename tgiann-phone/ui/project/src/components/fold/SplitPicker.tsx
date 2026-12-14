import { useMemo } from "react";
import { useStore } from "react-redux";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { RootState } from "@/app/store";
import { useLang } from "@/hooks/useLang";
import { u } from "@/components/pulseGeometry";
import { APP_SCREENS } from "@/lib/appScreens";
import { getAppMeta } from "@/lib/apps";
import { selectAppEntry, selectInstalledIds } from "@/store/appsSelectors";
import { maximizePane, openApp } from "@/store/phoneSlice";
import type { PaneRect } from "@/lib/windows";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import VirtualList from "@/components/VirtualList";

const COLUMNS = 4;
const ROW_H = 92;

/** Second half of a new split: picks the app that goes there. */
export default function SplitPicker({ rect, firstApp }: { rect: PaneRect; firstApp: string }) {
  const dispatch = useAppDispatch();
  const t = useLang();
  const store = useStore<RootState>();
  const installed = useAppSelector(selectInstalledIds);
  const rows = useMemo(() => {
    const state = store.getState();
    const ids = installed.filter(
      (id) => id !== firstApp && id !== "camera" && APP_SCREENS[id] !== undefined && selectAppEntry(id)(state)?.landscape !== true,
    );
    const list: string[][] = [];
    for (let i = 0; i < ids.length; i += COLUMNS) list.push(ids.slice(i, i + COLUMNS));
    return list;
  }, [installed, firstApp, store]);

  return (
    <div className="absolute z-[11] overflow-hidden bg-[#161513]" style={{ left: u(rect.x), top: u(rect.y), width: u(rect.w), height: u(rect.h) }}>
      <div className="absolute inset-x-0 z-10 flex items-center justify-between px-[calc(var(--u)*18)]" style={{ top: u(rect.y === 0 ? 52 : 8), height: u(44) }}>
        <span className="text-[calc(var(--u)*18)] font-semibold text-white">{t("UI_WINDOW_PICK")}</span>
        <button
          type="button"
          onClick={() => dispatch(maximizePane(firstApp))}
          className="cursor-pointer text-[calc(var(--u)*15)] font-medium text-[#0a84ff]"
        >
          {t("UI_CANCEL")}
        </button>
      </div>
      <VirtualList
        items={rows}
        estimateSize={ROW_H}
        paddingStart={rect.y === 0 ? 104 : 60}
        paddingEnd={16}
        getItemKey={(row) => row[0]}
        className="absolute inset-0"
        renderItem={(row) => (
          <div className="grid grid-cols-4 px-[calc(var(--u)*10)]" style={{ height: u(ROW_H) }}>
            {row.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => dispatch(openApp(id))}
                className="flex cursor-pointer flex-col items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] pt-[calc(var(--u)*6)] transition-colors duration-150 hover:bg-[#2a2a2c]"
              >
                <AppTileVisual appId={id} className="size-[calc(var(--u)*52)]" />
                <span className="w-full truncate px-[calc(var(--u)*4)] text-center text-[calc(var(--u)*12)] text-white">{getAppMeta(id).label}</span>
              </button>
            ))}
          </div>
        )}
      />
    </div>
  );
}
