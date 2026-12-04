import store from "@/app/store";
import { fetchNui } from "@/lib/nui";

/** Pushes the current preference set to the server (partial-merged there). */
export function pushSettings() {
  const s = store.getState().settings;
  fetchNui("updateSettings", {
    theme: s.theme,
    lockScreens: s.lockScreens,
    lockScreenId: s.lockScreenId,
    hideNotifContentOnLock: s.hideNotifContentOnLock,
    motionLevel: s.motionLevel,
    glassQuality: s.glassQuality,
    blurEffects: s.blurEffects,
    showKeyHints: s.showKeyHints,
    brightness: s.brightness,
    phoneScale: s.phoneScale,
    phonePos: s.phonePos,
    volumes: s.volumes,
    vibration: s.vibration,
    appNotifPrefs: s.appNotifPrefs,
    appNotifOptions: s.appNotifOptions,
    flightMode: s.flightMode,
    doNotDisturb: s.doNotDisturb,
    dndAllowCalls: s.dndAllowCalls,
    dndRepeatedCalls: s.dndRepeatedCalls,
    tDropEnabled: s.tDropEnabled,
    ringtoneId: s.ringtoneId,
    iconStyle: s.iconStyle,
    iconVariant: s.iconVariant,
    iconTint: s.iconTint,
    showAppLabels: s.showAppLabels,
    profileName: s.profileName,
    avatarUrl: s.avatarUrl,
    tgiAvatar: s.tgiAvatar,
    photoSharing: s.photoSharing,
    contactStore: s.contactStore,
    mapsShowPlaces: s.mapsShowPlaces,
    mapsHiddenCategories: s.mapsHiddenCategories,
    tgiKey: s.tgiKey,
    volumeButtonsRinger: s.volumeButtonsRinger,
    streamerMode: s.streamerMode,
    frameColor: s.frameColor,
    pulsePet: s.pulsePet,
  }).catch(() => {});
}

export function useSyncSettings() {
  return pushSettings;
}
