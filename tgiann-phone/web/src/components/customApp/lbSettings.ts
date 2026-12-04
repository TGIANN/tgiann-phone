import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import { GRID_CELLS, type HomeItem } from "@/lib/homeLayout";
import { CUSTOM_WALLPAPER } from "@/lib/wallpapers";
import { activeLockOf, type LockScreenConfig } from "@/lib/lockScreen";

/** Home wallpaper of the active lock screen in LB's shape (a photo url or the wallpaper id). */
function wallpaperOf(lock: LockScreenConfig) {
  const own = lock.home.mode === "own" && lock.home.id ? { id: lock.home.id, custom: lock.home.custom } : lock.wallpaper;
  return { background: own.id === CUSTOM_WALLPAPER ? (own.custom ?? "") : own.id, blur: lock.home.blur };
}
import { avatarSrc } from "@lib-shared/tgiAvatar/tgiAvatarRender";

/** Settings object in the shape LB custom apps read (globalThis.settings, getSettings, settingsUpdated). */
export interface LbSettings {
  airplaneMode: boolean;
  streamerMode: boolean;
  doNotDisturb: boolean;
  locale: string;
  name: string;
  /** Drawn picture (a TGI Avatar avatar arrives as its image, apps outside tgiann cannot read the code). */
  avatar?: string;
  /** tgiann: the saved TGI Avatar code, offered as a profile picture by the apps. */
  tgiAvatar?: string;
  /** tgiann: what streamer mode hides right now (photos blur, numbers mask). */
  streamerHide: { photos: boolean; numbers: boolean };
  display: {
    brightness: number;
    size: number;
    theme: "dark" | "light";
    automatic: boolean;
  };
  security: { pinCode: boolean; tgiFace: boolean };
  wallpaper: { background: string; blur: boolean };
  time: { twelveHourClock: boolean };
  sound: {
    volume: number;
    ringtone: string;
    texttone: string;
    silent: boolean;
  };
  weather: { celcius: boolean };
  storage: { used: number; total: number };
  phone: { showCallerId: boolean };
  notifications: Record<string, { enabled: boolean; sound: boolean }>;
  lockscreen: { color: string; fontStyle: number; layout: number };
  apps: string[][];
  version: string;
}

const STORAGE_TOTAL_KB = 128_000_000;

/** Page 0 is the dock, then one list per home page (folders flattened, widgets skipped). */
function appPages(dock: string[], layout: HomeItem[]): string[][] {
  const pages: string[][] = [[...dock]];
  for (const item of layout) {
    if (item.type === "widget") continue;
    const page = Math.floor(item.cell / GRID_CELLS) + 1;
    while (pages.length <= page) pages.push([]);
    if (item.type === "app") pages[page].push(item.id);
    else pages[page].push(...item.apps);
  }
  return pages;
}

export const selectLbSettings = createSelector(
  [
    (s: RootState) => s.settings,
    (s: RootState) => s.lang.current,
    (s: RootState) => s.phone.pin !== null,
  ],
  (settings, locale, pinCode): LbSettings => ({
    airplaneMode: settings.flightMode,
    streamerMode: settings.streamerMode.on,
    streamerHide: { photos: settings.streamerMode.on && settings.streamerMode.photos, numbers: settings.streamerMode.on && settings.streamerMode.numbers },
    doNotDisturb: settings.doNotDisturb,
    locale: locale ?? "en",
    name: settings.profileName,
    avatar: avatarSrc(settings.avatarUrl) || undefined,
    tgiAvatar: settings.tgiAvatar || undefined,
    display: {
      brightness: settings.brightness,
      size: settings.phoneScale / 100,
      theme: settings.theme,
      automatic: false,
    },
    security: { pinCode, tgiFace: settings.tgiFaces.length > 0 },
    wallpaper: wallpaperOf(activeLockOf(settings.lockScreens, settings.lockScreenId)),
    time: { twelveHourClock: false },
    sound: {
      volume: settings.volumes.media,
      ringtone: settings.ringtoneId,
      texttone: "default",
      silent: settings.doNotDisturb,
    },
    weather: { celcius: true },
    storage: { used: 0, total: STORAGE_TOTAL_KB },
    phone: { showCallerId: true },
    notifications: Object.fromEntries(
      Object.entries(settings.appNotifPrefs).map(([id, enabled]) => [
        id,
        { enabled, sound: enabled },
      ]),
    ),
    lockscreen: { color: "#ffffff", fontStyle: 1, layout: 1 },
    apps: appPages(settings.dockApps, settings.homeLayout),
    version: "tgiann-phone",
  }),
);
