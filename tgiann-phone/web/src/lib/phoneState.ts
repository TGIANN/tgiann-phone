import { readStreamer } from "@/lib/streamerModel";
import type { DndAllowCalls } from "@/store/settingsTypes";
import { SHOULD_AUTOBATCH, type UnknownAction } from "@reduxjs/toolkit";
import type { AppDispatch, RootState } from "@/app/store";
import type { PhoneContact, PhoneStatePayload } from "@/types/phone";
import { setAccountEmail, setDeviceLocked, setTgiFaceMatch, setLockedHasSim, setLostMode, setPhoneNumber, setPin, setSimState } from "@/store/phoneSlice";
import { finishSetup, resumeSetup, startSetup } from "@/store/setupSlice";
import { invalidateContacts, setContacts } from "@/store/contactsSlice";
import { invalidateChat } from "@/store/chatSlice";
import { newLockScreen, readLockScreens } from "@/lib/lockScreen";
import { DOCK_APPS } from "@/lib/apps";
import { setNotifications } from "@/store/notifSlice";
import { invalidateBank } from "@/store/bankSlice";
import { invalidateBilling } from "@/store/billingSlice";
import { invalidateSocial } from "@/store/socialSlice";
import { invalidateCalendar, staleCalendarData } from "@/store/calendarSlice";
import { invalidateMail, staleMail } from "@/store/mailSlice";
import { resetAppAccount, setInstalledState } from "@/store/appsSlice";
import { DEFAULT_TGI_KEY, sanitizeTgiKey } from "@/store/tgiKeyTypes";
import {
  applySoundSettings,
  setTgiKey,
  setVolumeButtonsRinger,
  setStreamerMode,
  setFrameColor,
  setPulsePet,
  setDndPrefs,
  setAppOrder,
  setBlurEffects,
  setShowKeyHints,
  setContactStore,
  setDockApps,
  setTgiFaces,
  setHiddenApps,
  setHiddenWidgets,
  setHideNotifContentOnLock,
  setHomeLayout,
  setIconAppearance,
  setMapsPlacesPrefs,
  setMotionLevel,
  setGlassQuality,
  setProfile,
  setTheme,
  setLockScreens,
  DEFAULT_ICON_TINT,
  ICON_STYLES,
} from "@/store/settingsSlice";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const resetLockScreens = () => {
  const lock = newLockScreen();
  return setLockScreens({ list: [lock], id: lock.id });
};
const byName = (a: PhoneContact, b: PhoneContact) => a.name.localeCompare(b.name);

/** Dispatches in order but notifies subscribers once, after the last action. */
export function dispatchBatched(dispatch: AppDispatch, actions: UnknownAction[]) {
  actions.forEach((action, i) => dispatch(i < actions.length - 1 ? { ...action, meta: { ...(action.meta as object | undefined), [SHOULD_AUTOBATCH]: true } } : action));
}

/** Applies a phoneState payload (NUI event or a callback result) in one batched store update. */
export function applyPhoneState(dispatch: AppDispatch, state: RootState, data: PhoneStatePayload) {
  dispatchBatched(dispatch, phoneStateActions(data, state));
}

/** A phone going through setup shows nothing from the account it had before. */
export function clearAccountActions(): UnknownAction[] {
  return [
    setDeviceLocked(null),
    setLockedHasSim(false),
    setLostMode(null),
    setAccountEmail(null),
    setPhoneNumber(null),
    setSimState(null),
    setPin(null),
    setTgiFaceMatch(false),
    setNotifications([]),
    invalidateContacts(),
    invalidateChat(),
    invalidateBank(),
    invalidateBilling(),
    invalidateSocial("kiwitter"),
    invalidateCalendar(),
    invalidateMail(),
    setTheme("dark"),
    resetLockScreens(),
    setHideNotifContentOnLock(false),
    setTgiFaces([]),
    setProfile({ profileName: "", avatarUrl: "", tgiAvatar: "", photoSharing: "everyone" }),
    setContactStore("sim"),
    setMapsPlacesPrefs({ showPlaces: false, hiddenCategories: [] }),
    setTgiKey(DEFAULT_TGI_KEY),
    setVolumeButtonsRinger(false),
    setHomeLayout([]),
    setAppOrder([]),
    setHiddenApps([]),
    setHiddenWidgets([]),
    setDockApps(DOCK_APPS),
    setIconAppearance({ iconStyle: "default", iconVariant: "light", iconTint: DEFAULT_ICON_TINT, showAppLabels: true }),
    resetAppAccount(),
  ];
}

/** Store actions for a phoneState payload. Lists and objects already in the store are left out: a fresh copy of equal data would re-render everything that reads it. */
export function phoneStateActions(data: PhoneStatePayload, state: RootState): UnknownAction[] {
  if (data.status === "setup") return [...clearAccountActions(), startSetup()];
  const lostMode = data.lostMode?.message ? { message: data.lostMode.message, number: data.lostMode.number || undefined } : null;
  if (data.status === "locked") return [setDeviceLocked(data.lockedBy ?? ""), setLockedHasSim(data.hasSim === true), setLostMode(lostMode), finishSetup()];
  const out: UnknownAction[] = [setDeviceLocked(null), setLockedHasSim(false), setLostMode(lostMode)];
  if (data.setupDone === false) out.push(resumeSetup());
  else if (data.setupDone === true) out.push(finishSetup());
  const add = (changed: boolean, action: UnknownAction) => {
    if (changed) out.push(action);
  };
  if (data.email) out.push(setAccountEmail(data.email));
  // SIM mode: no SIM inserted means no number, null must overwrite a stale one
  out.push(setPhoneNumber(data.phoneNumber ?? null));
  add(!same(state.phone.sim, data.sim ?? null) || data.sim?.disabled === true, setSimState(data.sim ?? null));
  // A different character may be holding the phone now: the bank snapshot belongs to the citizen
  out.push(invalidateBank(), invalidateBilling(), invalidateSocial("kiwitter"), staleCalendarData(), staleMail());
  out.push(setTgiFaceMatch(data.tgiFaceMatch === true));
  if (data.notifications) add(state.notif.banner !== null || !same(state.notif.items, data.notifications), setNotifications(data.notifications));
  // Before the layout: the resolver drops apps that look uninstalled
  if (data.appInstalls) add(!same(state.apps.installedState, data.appInstalls), setInstalledState(data.appInstalls));
  if (data.contacts) add(!state.contacts.loaded || !same(state.contacts.contacts, [...data.contacts].sort(byName)), setContacts(data.contacts));
  const settings = data.settings;
  if (!settings) return out;
  const cur = state.settings;
  out.push(setPin(settings.pin ?? null));
  if (settings.theme) out.push(setTheme(settings.theme));
  const lockScreens = readLockScreens(settings.lockScreens);
  add(!same(cur.lockScreens, lockScreens) || cur.lockScreenId !== settings.lockScreenId, setLockScreens({ list: lockScreens, id: settings.lockScreenId ?? "" }));
  out.push(setHideNotifContentOnLock(settings.hideNotifContentOnLock === true));
  if (settings.motionLevel) out.push(setMotionLevel(settings.motionLevel));
  if (settings.glassQuality) out.push(setGlassQuality(settings.glassQuality));
  if (typeof settings.blurEffects === "boolean") out.push(setBlurEffects(settings.blurEffects));
  if (typeof settings.showKeyHints === "boolean") out.push(setShowKeyHints(settings.showKeyHints));
  if (settings.appOrder) add(!same(cur.appOrder, settings.appOrder), setAppOrder(settings.appOrder));
  if (settings.homeLayout) add(!same(cur.homeLayout, settings.homeLayout), setHomeLayout(settings.homeLayout));
  if (settings.hiddenApps) add(!same(cur.hiddenApps, settings.hiddenApps), setHiddenApps(settings.hiddenApps));
  if (settings.hiddenWidgets) add(!same(cur.hiddenWidgets, settings.hiddenWidgets), setHiddenWidgets(settings.hiddenWidgets));
  if (settings.dockApps) add(!same(cur.dockApps, settings.dockApps), setDockApps(settings.dockApps));
  add(!same(cur.tgiFaces, settings.tgiFaces ?? []), setTgiFaces(settings.tgiFaces ?? []));
  const iconStyle = settings.iconStyle && ICON_STYLES.includes(settings.iconStyle) ? settings.iconStyle : "default";
  const showAppLabels = settings.showAppLabels !== false;
  add(
    iconStyle !== cur.iconStyle ||
      (settings.iconVariant ?? "light") !== cur.iconVariant ||
      (settings.iconTint ?? DEFAULT_ICON_TINT).toUpperCase() !== cur.iconTint ||
      showAppLabels !== cur.showAppLabels,
    setIconAppearance({ iconStyle, iconVariant: settings.iconVariant ?? "light", iconTint: settings.iconTint ?? DEFAULT_ICON_TINT, showAppLabels }),
  );
  out.push(setProfile({ profileName: settings.profileName ?? "", avatarUrl: settings.avatarUrl ?? "", tgiAvatar: settings.tgiAvatar ?? "", photoSharing: settings.photoSharing ?? "everyone" }));
  out.push(setContactStore(settings.contactStore ?? "sim"));
  const tgiKey = sanitizeTgiKey(settings.tgiKey);
  add(!same(tgiKey, cur.tgiKey), setTgiKey(tgiKey));
  out.push(setVolumeButtonsRinger(settings.volumeButtonsRinger === true));
  add(!same(cur.streamerMode, readStreamer(settings.streamerMode)), setStreamerMode(readStreamer(settings.streamerMode)));
  add(cur.frameColor !== (settings.frameColor ?? ""), setFrameColor(settings.frameColor ?? ""));
  const pulsePet = { id: settings.pulsePet?.id ?? "", name: settings.pulsePet?.name ?? "" };
  add(!same(cur.pulsePet, pulsePet), setPulsePet(pulsePet));
  out.push(setDndPrefs({ allowCalls: (settings.dndAllowCalls as DndAllowCalls | undefined) ?? "favorites", repeatedCalls: settings.dndRepeatedCalls !== false }));
  const showPlaces = settings.mapsShowPlaces === true;
  const hiddenCategories = Array.isArray(settings.mapsHiddenCategories) ? settings.mapsHiddenCategories : [];
  add(showPlaces !== cur.mapsShowPlaces || !same(hiddenCategories, cur.mapsHiddenCategories), setMapsPlacesPrefs({ showPlaces, hiddenCategories }));
  out.push(
    applySoundSettings({
      phoneScale: settings.phoneScale,
      phonePos: same(cur.phonePos, settings.phonePos) ? undefined : settings.phonePos,
      brightness: settings.brightness,
      volumes: settings.volumes && same(cur.volumes, { ...cur.volumes, ...settings.volumes }) ? undefined : settings.volumes,
      vibration: settings.vibration,
      appNotifPrefs: same(cur.appNotifPrefs, settings.appNotifPrefs) ? undefined : settings.appNotifPrefs,
      appNotifOptions: same(cur.appNotifOptions, settings.appNotifOptions) ? undefined : settings.appNotifOptions,
      flightMode: settings.flightMode,
      doNotDisturb: settings.doNotDisturb,
      tDropEnabled: settings.tDropEnabled,
      ringtoneId: settings.ringtoneId,
    }),
  );
  return out;
}
