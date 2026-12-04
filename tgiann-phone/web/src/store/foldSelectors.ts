import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import { selectAppEntry } from "@/store/appsSelectors";
import { WORK_AREA, splitRects, type PaneRect } from "@/lib/windows";

export interface AppWindow {
  appId: string;
  /** null = the folded phone's whole screen. */
  rect: PaneRect | null;
}

/** Screens made for the folded phone: the phone stays folded while one of them is up. */
export function foldBlocked(s: RootState) {
  const { activeApp, cameraLandscape, deviceLockedBy, lockEditorOpen, lockState } = s.phone;
  return (
    lockState !== "unlocked" ||
    activeApp === "camera" ||
    cameraLandscape ||
    lockEditorOpen ||
    deviceLockedBy !== null ||
    s.setup.active ||
    s.screenShare.sharing ||
    s.activeCall.videoOn ||
    (activeApp !== null && selectAppEntry(activeApp)(s)?.landscape === true)
  );
}

/** The large screen is showing right now. */
export const selectUnfolded = (s: RootState) => s.phone.unfolded && !foldBlocked(s);

const selectActiveSplit = (s: RootState) => (selectUnfolded(s) ? s.phone.split : null);

export const selectWindows = createSelector(
  [selectUnfolded, selectActiveSplit, (s: RootState) => s.phone.activeApp, (s: RootState) => s.phone.lockState],
  (unfolded, split, activeApp, lockState): AppWindow[] => {
    if (lockState !== "unlocked") return [];
    if (split) {
      const [first, second] = splitRects(split.axis, split.ratio);
      const windows: AppWindow[] = [{ appId: split.first, rect: first }];
      if (split.second !== null) windows.push({ appId: split.second, rect: second });
      return windows;
    }
    return activeApp === null ? [] : [{ appId: activeApp, rect: unfolded ? WORK_AREA : null }];
  },
);

export { selectActiveSplit };

export const selectPaneRect = (appId: string) => (s: RootState) =>
  selectWindows(s).find((w) => w.appId === appId)?.rect ?? null;

export const selectOnPane = (appId: string) => (s: RootState) => selectWindows(s).some((w) => w.appId === appId);
