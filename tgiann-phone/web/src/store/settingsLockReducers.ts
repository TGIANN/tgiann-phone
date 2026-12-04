import type { PayloadAction } from "@reduxjs/toolkit";
import { activeLockOf, MAX_LOCK_SCREENS, type LockHome, type LockScreenConfig, type LockWallpaper } from "@/lib/lockScreen";
import type { SettingsState } from "@/store/settingsTypes";

const active = (s: SettingsState) => activeLockOf(s.lockScreens, s.lockScreenId);

/** Lock screen list, the active one and edits of a lock screen (wallpaper, home pairing, clock, widgets). */
export const lockReducers = {
  setLockScreens: (s: SettingsState, a: PayloadAction<{ list: LockScreenConfig[]; id: string }>) => {
    s.lockScreens = a.payload.list;
    s.lockScreenId = activeLockOf(a.payload.list, a.payload.id).id;
  },
  setActiveLockScreen: (s: SettingsState, a: PayloadAction<string>) => {
    if (s.lockScreens.some((l) => l.id === a.payload)) s.lockScreenId = a.payload;
  },
  addLockScreen: (s: SettingsState, a: PayloadAction<LockScreenConfig>) => {
    if (s.lockScreens.length >= MAX_LOCK_SCREENS) return;
    s.lockScreens.push(a.payload);
    s.lockScreenId = a.payload.id;
  },
  removeLockScreen: (s: SettingsState, a: PayloadAction<string>) => {
    if (s.lockScreens.length <= 1) return;
    const index = s.lockScreens.findIndex((l) => l.id === a.payload);
    if (index < 0) return;
    s.lockScreens.splice(index, 1);
    if (s.lockScreenId === a.payload) s.lockScreenId = s.lockScreens[Math.max(0, index - 1)].id;
  },
  updateLockScreen: (s: SettingsState, a: PayloadAction<{ id: string; patch: Partial<Omit<LockScreenConfig, "id">> }>) => {
    const lock = s.lockScreens.find((l) => l.id === a.payload.id);
    if (lock) Object.assign(lock, a.payload.patch);
  },
  /** Wallpaper of the active lock screen (Settings, setup, gallery "use as wallpaper"). */
  setLockWallpaper: (s: SettingsState, a: PayloadAction<LockWallpaper>) => {
    active(s).wallpaper = a.payload;
  },
  setLockHome: (s: SettingsState, a: PayloadAction<LockHome>) => {
    active(s).home = a.payload;
  },
};
