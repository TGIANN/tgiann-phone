import type { StreamerMode } from "@/lib/streamerModel";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { HomeItem } from "@/lib/homeLayout";
import { applyIconAppearance, applyMapsPlaces, applySound, DOCK_MAX, initialState, type TgiFaceEntry, type IconAppearancePatch, type MapsPlacesPatch, type GlassQuality, type MotionLevel, type PhonePos, type PhoneTheme, type SoundSettingsPatch, type VolumeKey, DND_ALLOW_CALLS, type DndAllowCalls, type PulsePet, DEFAULT_NOTIF_OPTIONS, type AppNotifOptions } from "@/store/settingsTypes";
import { homeReducers } from "@/store/settingsHomeReducers";
import { folderReducers } from "@/store/settingsFolderReducers";
import { lockReducers } from "@/store/settingsLockReducers";
import type { ContactStore, PhotoSharing } from "@/types/phone";
import { sanitizeTgiKey, sanitizeActionSlot, type TgiKeyConfig, type ActionGesture, type ActionSlot } from "@/store/tgiKeyTypes";

export { DEFAULT_ICON_TINT, DEFAULT_PHONE_POS, DOCK_MAX, ICON_STYLES, type TgiFaceEntry, type IconStyle, type IconVariant, type GlassQuality, type MotionLevel, type PhonePos, type PhoneTheme, type SettingsState, type VolumeKey } from "@/store/settingsTypes";

const slice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    resetSettingsState: () => initialState,
    setGlassQuality: (s, a: PayloadAction<GlassQuality>) => {
      s.glassQuality = a.payload;
    },
    setMotionLevel: (s, a: PayloadAction<MotionLevel>) => {
      s.motionLevel = a.payload;
    },
    setBlurEffects: (s, a: PayloadAction<boolean>) => {
      s.blurEffects = a.payload;
    },
    setShowKeyHints: (s, a: PayloadAction<boolean>) => {
      s.showKeyHints = a.payload;
    },
    setHideNotifContentOnLock: (s, a: PayloadAction<boolean>) => {
      s.hideNotifContentOnLock = a.payload;
    },
    setTheme: (s, a: PayloadAction<PhoneTheme>) => {
      s.theme = a.payload;
    },
    ...lockReducers,
    setAppOrder: (s, a: PayloadAction<string[]>) => {
      s.appOrder = Array.isArray(a.payload) ? a.payload : [];
    },
    setHomeLayout: (s, a: PayloadAction<HomeItem[]>) => {
      s.homeLayout = Array.isArray(a.payload) ? a.payload : [];
    },
    setHiddenApps: (s, a: PayloadAction<string[]>) => {
      s.hiddenApps = Array.isArray(a.payload) ? a.payload : [];
    },
    setHiddenWidgets: (s, a: PayloadAction<string[]>) => {
      s.hiddenWidgets = Array.isArray(a.payload) ? a.payload : [];
    },
    setDockApps: (s, a: PayloadAction<string[]>) => {
      if (Array.isArray(a.payload)) s.dockApps = a.payload.slice(0, DOCK_MAX);
    },
    setBrightness: (s, a: PayloadAction<number>) => {
      s.brightness = Math.min(1, Math.max(0.25, a.payload));
    },
    setPhoneScale: (s, a: PayloadAction<number>) => {
      s.phoneScale = Math.round(Math.min(95, Math.max(50, a.payload)));
    },
    setPhonePos: (s, a: PayloadAction<PhonePos>) => {
      s.phonePos = {
        right: Math.max(0, a.payload.right),
        bottom: Math.max(0, a.payload.bottom),
      };
    },
    setVolume: (s, a: PayloadAction<{ key: VolumeKey; value: number }>) => {
      s.volumes[a.payload.key] = Math.min(1, Math.max(0, a.payload.value));
    },
    setVibration: (s, a: PayloadAction<boolean>) => {
      s.vibration = a.payload;
    },
    setAppNotifEnabled: (s, a: PayloadAction<{ appId: string; on: boolean }>) => {
      s.appNotifPrefs[a.payload.appId] = a.payload.on;
    },
    setAppNotifOptions: (s, a: PayloadAction<{ appId: string; patch: Partial<AppNotifOptions> }>) => {
      s.appNotifOptions[a.payload.appId] = { ...DEFAULT_NOTIF_OPTIONS, ...s.appNotifOptions[a.payload.appId], ...a.payload.patch };
    },
    setFlightMode: (s, a: PayloadAction<boolean>) => {
      s.flightMode = a.payload;
    },
    setDoNotDisturb: (s, a: PayloadAction<boolean>) => {
      s.doNotDisturb = a.payload;
    },
    setTDropEnabled: (s, a: PayloadAction<boolean>) => {
      s.tDropEnabled = a.payload;
    },
    setStreamerMode: (s, a: PayloadAction<Partial<StreamerMode>>) => {
      s.streamerMode = { ...s.streamerMode, ...a.payload };
    },
    setFrameColor: (s, a: PayloadAction<string>) => {
      s.frameColor = a.payload;
    },
    setPulsePet: (s, a: PayloadAction<Partial<PulsePet>>) => {
      s.pulsePet = { ...s.pulsePet, ...a.payload };
    },
    setRingtone: (s, a: PayloadAction<string>) => {
      s.ringtoneId = a.payload;
    },
    setTgiFaces: (s, a: PayloadAction<TgiFaceEntry[]>) => {
      s.tgiFaces = Array.isArray(a.payload) ? a.payload : [];
    },
    setProfile: (s, a: PayloadAction<{ profileName?: string; avatarUrl?: string; tgiAvatar?: string; photoSharing?: PhotoSharing }>) => {
      if (typeof a.payload.profileName === "string") s.profileName = a.payload.profileName;
      if (typeof a.payload.avatarUrl === "string") s.avatarUrl = a.payload.avatarUrl;
      if (typeof a.payload.tgiAvatar === "string") s.tgiAvatar = a.payload.tgiAvatar;
      if (a.payload.photoSharing === "everyone" || a.payload.photoSharing === "off") s.photoSharing = a.payload.photoSharing;
    },
    setContactStore: (s, a: PayloadAction<ContactStore>) => {
      if (a.payload === "sim" || a.payload === "phone" || a.payload === "account") s.contactStore = a.payload;
    },
    setIconAppearance: (s, a: PayloadAction<IconAppearancePatch>) => {
      applyIconAppearance(s, a.payload);
    },
    applySoundSettings: (s, a: PayloadAction<SoundSettingsPatch>) => {
      applySound(s, a.payload);
    },
    setMapsPlacesPrefs: (s, a: PayloadAction<MapsPlacesPatch>) => {
      applyMapsPlaces(s, a.payload);
    },
    setTgiKey: (s, a: PayloadAction<TgiKeyConfig>) => {
      s.tgiKey = sanitizeTgiKey(a.payload);
    },
    setActionSlot: (s, a: PayloadAction<{ gesture: ActionGesture; patch: Partial<ActionSlot> }>) => {
      const current = s.tgiKey[a.payload.gesture];
      s.tgiKey[a.payload.gesture] = sanitizeActionSlot({ ...current, ...a.payload.patch }, current);
    },
    setVolumeButtonsRinger: (s, a: PayloadAction<boolean>) => {
      s.volumeButtonsRinger = a.payload;
    },
    setDndPrefs: (s, a: PayloadAction<{ allowCalls?: DndAllowCalls; repeatedCalls?: boolean }>) => {
      if (a.payload.allowCalls && DND_ALLOW_CALLS.includes(a.payload.allowCalls)) s.dndAllowCalls = a.payload.allowCalls;
      if (typeof a.payload.repeatedCalls === "boolean") s.dndRepeatedCalls = a.payload.repeatedCalls;
    },
    ...homeReducers,
    ...folderReducers,
  },
});

export const {
  resetSettingsState,
  setFrameColor,
  setPulsePet,
  setMotionLevel,
  setGlassQuality,
  setBlurEffects,
  setShowKeyHints,
  setHideNotifContentOnLock,
  setTheme,
  setLockScreens,
  setActiveLockScreen,
  addLockScreen,
  removeLockScreen,
  updateLockScreen,
  setLockWallpaper,
  setLockHome,
  setAppOrder,
  setHomeLayout,
  setHiddenApps,
  setHiddenWidgets,
  setDockApps,
  addToDock,
  removeFromDock,
  moveInDock,
  dockToGrid,
  setBrightness,
  setPhoneScale,
  setPhonePos,
  setVolume,
  setVibration,
  setAppNotifEnabled,
  setAppNotifOptions,
  setFlightMode,
  setDoNotDisturb,
  setTDropEnabled,
  setRingtone,
  setTgiFaces,
  setProfile,
  setContactStore,
  applySoundSettings,
  setMapsPlacesPrefs,
  setIconAppearance,
  setTgiKey,
  setActionSlot,
  setVolumeButtonsRinger,
  setDndPrefs,
  hideWidget,
  unhideWidget,
  hideApp,
  unhideApp,
  moveItemToCell,
  applyHomeDrag,
  addWidget,
  resizeWidget,
  cleanupFolders,
  createFolderWith,
  addAppToFolder,
  removeAppFromFolder,
  disbandFolder,
  renameFolder,
  moveInFolder,
  setStreamerMode,
} = slice.actions;
export default slice.reducer;
