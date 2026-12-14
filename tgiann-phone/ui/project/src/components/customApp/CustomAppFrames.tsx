import { useMemo, useSyncExternalStore } from "react";
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import CustomAppFrame from "@/components/customApp/CustomAppFrame";
import HostSheets from "@/components/customApp/HostSheets";
import { useCustomAppHostEvents } from "@/components/customApp/useCustomAppHostEvents";
import { getFrameKeepAlive, subscribeFrameKeepAlive } from "@/components/customApp/frameKeepAlive";

/** Iframes kept alive: the active app plus the most recent ones, like LB's switcher. */
const MAX_KEPT = 5;

const selectKeptCustomApps = createSelector(
  [
    (s: RootState) => s.phone.recentApps,
    (s: RootState) => s.phone.activeApp,
    (s: RootState) => s.apps.custom,
  ],
  (recent, active, custom): string[] => {
    const ids = active
      ? [active, ...recent.filter((id) => id !== active)]
      : recent;
    // Sorted: a keyed reorder moves DOM nodes, and a moved iframe reloads
    return ids
      .filter((id) => custom[id]?.ui && custom[id].enabled)
      .slice(0, MAX_KEPT)
      .sort();
  },
);

/** Persistent layer over the launch windows holding every kept custom app iframe (never re-parented, so never reloaded). */
export default function CustomAppFrames() {
  const recent = useAppSelector(selectKeptCustomApps);
  const streaming = useSyncExternalStore(subscribeFrameKeepAlive, getFrameKeepAlive);
  // A page running a live stream stays past the cap (sorted like the rest: a moved iframe reloads)
  const ids = useMemo(() => [...new Set([...recent, ...streaming])].sort(), [recent, streaming]);
  useCustomAppHostEvents();

  return (
    <>
      {ids.map((id) => (
        <CustomAppFrame key={id} appId={id} />
      ))}
      <HostSheets />
    </>
  );
}
