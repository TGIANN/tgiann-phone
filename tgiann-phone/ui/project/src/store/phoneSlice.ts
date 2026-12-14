import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { applyMeta, initialState, type EmojiTab, type LockEditorStart, type PhoneMeta, type PhoneState } from "@/store/phoneTypes";
import type { WallpaperTone } from "@/lib/wallpaperTone";
import type { ScreenRect } from "@/lib/homeIconRects";
import type { SplitAxis, SplitZone } from "@/lib/windows";

export { type LockState, type PhoneState } from "@/store/phoneTypes";

const remember = (s: PhoneState, appId: string) => {
  s.recentApps = [appId, ...s.recentApps.filter((id) => id !== appId)].slice(0, 8);
};

const slice = createSlice({
  name: "phone",
  initialState,
  reducers: {
    openPhone: (s, a: PayloadAction<{ peek?: boolean } | undefined>) => {
      s.open = true;
      s.peek = a.payload?.peek === true;
    },
    closePhone: (s) => {
      s.open = false;
      s.peek = false;
      s.lockState = "locked";
      s.activeApp = null;
      s.split = null;
      s.appSwitcherOpen = false;
      s.faceUnlockReady = false;
      s.lockEditorOpen = false;
      s.lockEditorStart = null;
      s.lockEditAfterPin = false;
      s.emojiPickerOpen = false;
      s.lookHold = false;
    },
    setEmojiPicker: (s, a: PayloadAction<{ tabs: { emoji: boolean; media: boolean }; tab: EmojiTab } | false>) => {
      s.emojiPickerOpen = a.payload !== false;
      if (a.payload === false) return;
      s.emojiPickerTabs = a.payload.tabs;
      s.emojiPickerTab = a.payload.tab;
    },
    setEmojiPickerTab: (s, a: PayloadAction<EmojiTab>) => {
      s.emojiPickerTab = a.payload;
    },
    setLaunchOrigin: (s, a: PayloadAction<ScreenRect | null>) => {
      s.launchOrigin = a.payload;
    },
    openApp: (s, a: PayloadAction<string>) => {
      const split = s.split;
      // In a split a new app takes the focused window (or the half still choosing)
      if (split && split.first !== a.payload && split.second !== a.payload) {
        if (split.second === null || split.second === s.activeApp) split.second = a.payload;
        else split.first = a.payload;
      }
      s.activeApp = a.payload;
      s.appSwitcherOpen = false;
      remember(s, a.payload);
    },
    startFold: (s, a: PayloadAction<boolean>) => {
      s.foldClosing = a.payload;
    },
    endFold: (s) => {
      s.foldClosing = null;
    },
    /** Phone unfolded or folded back: only an unlocked phone changes shape. The open app carries over; a split ends. */
    toggleUnfolded: (s) => {
      if (s.lockState !== "unlocked") return;
      s.unfolded = !s.unfolded;
      s.split = null;
      if (s.unfolded) s.homeEditMode = false;
    },
    /** App dropped on a half of the screen. */
    splitApp: (s, a: PayloadAction<{ appId: string; zone: SplitZone }>) => {
      const { appId, zone } = a.payload;
      const keep = s.activeApp;
      if (keep === appId) return;
      remember(s, appId);
      s.activeApp = appId;
      if (keep === null) return;
      const before = zone === "left" || zone === "top";
      s.split = {
        first: before ? appId : keep,
        second: before ? keep : appId,
        axis: zone === "left" || zone === "right" ? "row" : "column",
        ratio: s.split?.ratio ?? 0.5,
      };
    },
    /** App dropped on the middle of the screen. */
    maximizeApp: (s, a: PayloadAction<string>) => {
      s.split = null;
      s.activeApp = a.payload;
      remember(s, a.payload);
    },
    maximizePane: (s, a: PayloadAction<string>) => {
      s.split = null;
      s.activeApp = a.payload;
    },
    /** The window handle asked for a split: the open app takes the first half, the other one lists apps. */
    openSplitPicker: (s, a: PayloadAction<SplitAxis>) => {
      if (s.activeApp === null) return;
      s.split = { first: s.activeApp, second: null, axis: a.payload, ratio: 0.5 };
    },
    setSplitAxis: (s, a: PayloadAction<SplitAxis>) => {
      if (s.split) s.split.axis = a.payload;
    },
    setSplitRatio: (s, a: PayloadAction<number>) => {
      if (s.split) s.split.ratio = a.payload;
    },
    swapSplit: (s) => {
      if (!s.split?.second) return;
      const { first, second } = s.split;
      s.split.first = second;
      s.split.second = first;
    },
    focusPane: (s, a: PayloadAction<string>) => {
      s.activeApp = a.payload;
    },
    /** Window handle > Close: the other window takes the screen, or the home screen shows. */
    closePane: (s, a: PayloadAction<string>) => {
      const split = s.split;
      s.split = null;
      s.activeApp = split ? (split.first === a.payload ? split.second : split.first) : null;
    },
    /** Home indicator tap — app goes to the background, stays in recents. */
    goHome: (s) => {
      s.activeApp = null;
      s.split = null;
      s.appSwitcherOpen = false;
      s.homeEditMode = false;
      s.openFolderId = null;
      s.addAppSheetOpen = false;
      s.homeSearchOpen = false;
      s.widgetGalleryOpen = false;
      s.iconCustomizeOpen = false;
    },
    setOpenFolder: (s, a: PayloadAction<string | null>) => {
      s.openFolderId = a.payload;
    },
    setWallpaperTone: (s, a: PayloadAction<WallpaperTone>) => {
      s.wallpaperTone = a.payload;
    },
    setMovingPhone: (s, a: PayloadAction<boolean>) => {
      s.movingPhone = a.payload;
    },
    setLookHold: (s, a: PayloadAction<boolean>) => {
      s.lookHold = a.payload;
    },
    setFlashlight: (s, a: PayloadAction<boolean>) => {
      s.flashlight = a.payload;
    },
    setTgiFaceMatch: (s, a: PayloadAction<boolean>) => {
      s.tgiFaceMatch = a.payload;
    },
    setHideUi: (s, a: PayloadAction<boolean>) => {
      s.hideUi = a.payload;
    },
    setCameraLandscape: (s, a: PayloadAction<boolean>) => {
      s.cameraLandscape = a.payload;
    },
    setPhoneMeta: (s, a: PayloadAction<PhoneMeta>) => {
      applyMeta(s, a.payload);
    },
    setAddAppSheet: (s, a: PayloadAction<boolean>) => {
      s.addAppSheetOpen = a.payload;
    },
    setHomeSearch: (s, a: PayloadAction<boolean>) => {
      s.homeSearchOpen = a.payload;
    },
    setHomePage: (s, a: PayloadAction<number>) => {
      s.homePage = a.payload;
    },
    setWidgetGallery: (s, a: PayloadAction<boolean>) => {
      s.widgetGalleryOpen = a.payload;
    },
    setIconCustomize: (s, a: PayloadAction<boolean>) => {
      s.iconCustomizeOpen = a.payload;
    },
    setAppSwitcher: (s, a: PayloadAction<boolean>) => {
      s.appSwitcherOpen = a.payload;
      if (a.payload) s.homeEditMode = false;
    },
    setHomeEditMode: (s, a: PayloadAction<boolean>) => {
      s.homeEditMode = a.payload;
      if (!a.payload) {
        s.addAppSheetOpen = false;
        s.widgetGalleryOpen = false;
        s.iconCustomizeOpen = false;
      }
    },
    /** Swiped away in the app switcher — killed for good. */
    removeRecentApp: (s, a: PayloadAction<string>) => {
      s.recentApps = s.recentApps.filter((id) => id !== a.payload);
      const split = s.split;
      if (split && (split.first === a.payload || split.second === a.payload)) {
        s.split = null;
        s.activeApp = split.first === a.payload ? split.second : split.first;
        return;
      }
      if (s.activeApp === a.payload) s.activeApp = null;
    },
    requestUnlock: (s) => {
      // A completed face scan lets the swipe skip the pin pad
      s.lockState = s.pin && !s.faceUnlockReady ? "pin" : "unlocked";
    },
    setFaceUnlockReady: (s, a: PayloadAction<boolean>) => {
      s.faceUnlockReady = a.payload;
    },
    showPinScreen: (s) => {
      s.lockState = "pin";
    },
    cancelPin: (s) => {
      s.lockState = "locked";
      s.lockEditAfterPin = false;
    },
    pinSuccess: (s) => {
      // The pin was asked by a long press on the lock screen: back to it, with the editor open
      s.lockState = s.lockEditAfterPin ? "locked" : "unlocked";
      if (s.lockEditAfterPin) s.lockEditorOpen = true;
      s.lockEditAfterPin = false;
    },
    /** Long press on the lock screen (or Settings): the editor, after the pin when the phone has one. */
    requestLockEditor: (s, a: PayloadAction<LockEditorStart | undefined>) => {
      s.lockEditorStart = a.payload ?? null;
      if (s.lockState !== "unlocked" && s.pin && !s.faceUnlockReady) {
        s.lockEditAfterPin = true;
        s.lockState = "pin";
        return;
      }
      s.lockEditorOpen = true;
    },
    closeLockEditor: (s) => {
      s.lockEditorOpen = false;
      s.lockEditorStart = null;
    },
    /** Side button (or the dev panel): back to the lock screen like closing the phone, but it stays out. */
    lockPhone: (s) => {
      s.lockState = "locked";
      s.activeApp = null;
      s.split = null;
      s.appSwitcherOpen = false;
      s.faceUnlockReady = false;
      s.lockEditorOpen = false;
      s.lockEditorStart = null;
      s.lockEditAfterPin = false;
      s.emojiPickerOpen = false;
    },
    setPin: (s, a: PayloadAction<string | null>) => {
      s.pin = a.payload;
    },
    setPhoneNumber: (s, a: PayloadAction<string | null>) => {
      s.phoneNumber = a.payload;
    },
    setSimState: (s, a: PayloadAction<{ number: string; disabled: boolean } | null>) => {
      s.sim = a.payload;
      if (a.payload?.disabled) s.phoneNumber = null;
    },
    setEmailDomain: (s, a: PayloadAction<string>) => {
      s.emailDomain = a.payload;
    },
    setAccountEmail: (s, a: PayloadAction<string | null>) => {
      s.accountEmail = a.payload;
    },
    setDeviceLocked: (s, a: PayloadAction<string | null>) => {
      s.deviceLockedBy = a.payload;
    },
    setLockedHasSim: (s, a: PayloadAction<boolean>) => {
      s.lockedHasSim = a.payload;
    },
    setLostMode: (s, a: PayloadAction<{ message: string; number?: string } | null>) => {
      s.lostMode = a.payload;
    },
  },
});

export const {
  openPhone,
  closePhone,
  openApp,
  startFold,
  endFold,
  toggleUnfolded,
  splitApp,
  maximizeApp,
  maximizePane,
  openSplitPicker,
  setSplitAxis,
  setSplitRatio,
  swapSplit,
  focusPane,
  closePane,
  goHome,
  setLaunchOrigin,
  setAppSwitcher,
  setHomeEditMode,
  setOpenFolder,
  setAddAppSheet,
  setHomeSearch,
  setWidgetGallery,
  setIconCustomize,
  setHomePage,
  setWallpaperTone,
  setPhoneMeta,
  setMovingPhone,
  setLookHold,
  setFlashlight,
  setTgiFaceMatch,
  setHideUi,
  setCameraLandscape,
  setEmojiPicker,
  setEmojiPickerTab,
  removeRecentApp,
  requestUnlock,
  setFaceUnlockReady,
  showPinScreen,
  cancelPin,
  pinSuccess,
  requestLockEditor,
  closeLockEditor,
  lockPhone,
  setPin,
  setPhoneNumber,
  setSimState,
  setEmailDomain,
  setAccountEmail,
  setDeviceLocked,
  setLockedHasSim,
  setLostMode,
} = slice.actions;
export default slice.reducer;
