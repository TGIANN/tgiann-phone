import { DEFAULT_STREAMER, type StreamerMode } from "@/lib/streamerModel";
import type { HomeItem } from "@/lib/homeLayout";
import { DOCK_APPS } from "@/lib/apps";
import type { ContactStore, PhotoSharing } from "@/types/phone";
import { DEFAULT_TGI_KEY, type TgiKeyConfig } from "@/store/tgiKeyTypes";
import { newLockScreen, type LockScreenConfig } from "@/lib/lockScreen";

export type DndAllowCalls = "everyone" | "favorites" | "nobody";
export const DND_ALLOW_CALLS: DndAllowCalls[] = ["everyone", "favorites", "nobody"];

export const DOCK_MAX = 4;

export interface PhonePos {
  /** Offset from the screen's right edge, vh units. */
  right: number;
  /** Offset from the screen's bottom edge, vh units. */
  bottom: number;
}

export const DEFAULT_PHONE_POS: PhonePos = { right: 7.2, bottom: 6.2 };

export type MotionLevel = "full" | "reduced" | "off";

/** TGI Glass: auto picks by GPU and panel size, high = refraction + color split, low = refraction only, off = plain blur. */
export type GlassQuality = "auto" | "high" | "low" | "off";

export type PhoneTheme = "dark" | "light";

export type VolumeKey = "media" | "ringtone" | "notification" | "alarm";

export type IconStyle = "default" | "dark" | "clear" | "tinted";

export type IconVariant = "light" | "dark";

export const ICON_STYLES: IconStyle[] = ["default", "dark", "clear", "tinted"];

export const DEFAULT_ICON_TINT = "#7B61FF";

export interface TgiFaceEntry {
  /** Character identifier (citizenid) — matched server-side, never shown. */
  id: string;
  /** Character name at enroll time. */
  name: string;
  /** Epoch ms. */
  addedAt: number;
}

export interface SettingsState {
  /** Global animation intensity — every animation preset scales from this. */
  motionLevel: MotionLevel;
  glassQuality: GlassQuality;
  /** Frosted-glass panels; off swaps every blur surface for a solid variant. */
  blurEffects: boolean;
  showKeyHints: boolean;
  /** Hide notification content while the phone is locked. */
  hideNotifContentOnLock: boolean;
  theme: PhoneTheme;
  /** Lock screens (wallpaper, paired home screen, clock, widgets); the active one is lockScreenId. */
  lockScreens: LockScreenConfig[];
  lockScreenId: string;
  /** Legacy flat order — only used to migrate old saves into homeLayout. */
  appOrder: string[];
  /** Home grid content: apps and folders, in order. */
  homeLayout: HomeItem[];
  /** Apps removed from the home grid (minus badge in edit mode). */
  hiddenApps: string[];
  /** Widgets removed from the home grid. */
  hiddenWidgets: string[];
  /** Dock apps (max 4) — dock apps never show in the grid. */
  dockApps: string[];
  /** Phone height as vh percent, 50-95. */
  phoneScale: number;
  phonePos: PhonePos;
  /** Screen dim level, 0.25 (darkest) to 1. */
  brightness: number;
  volumes: Record<VolumeKey, number>;
  vibration: boolean;
  /** Per-app notification permission; missing key = enabled. */
  appNotifPrefs: Record<string, boolean>;
  /** Per-app sound / badge and the muted notification types; missing app = defaults. */
  appNotifOptions: Record<string, AppNotifOptions>;
  /** Calls/messages blocked while enabled. */
  flightMode: boolean;
  /** Notifications arrive silently. */
  doNotDisturb: boolean;
  /** Do Not Disturb: whose calls still ring. */
  dndAllowCalls: DndAllowCalls;
  /** Do Not Disturb: a second call from the same number within 3 minutes rings. */
  dndRepeatedCalls: boolean;
  /** Discoverable by nearby players for TDrop number sharing. */
  tDropEnabled: boolean;
  ringtoneId: string;
  /** Registered faces — server-managed via tgiFaceEnroll/tgiFaceRemove callbacks. */
  tgiFaces: TgiFaceEntry[];
  /** Home screen icon appearance. */
  iconStyle: IconStyle;
  /** Light or dark flavour of the clear and tinted styles. */
  iconVariant: IconVariant;
  /** Tinted style color, #rrggbb. */
  iconTint: string;
  /** App names under the home grid and folder icons. */
  showAppLabels: boolean;
  /** Display name; empty falls back to the email's local part. */
  profileName: string;
  /** Profile picture url; empty/broken falls back to the initial avatar. */
  avatarUrl: string;
  /** Saved TGI Avatar code ("" = none yet). */
  tgiAvatar: string;
  /** Other phones see avatarUrl as this person's photo. */
  photoSharing: PhotoSharing;
  /** Where new contacts are saved. */
  contactStore: ContactStore;
  /** Maps: place markers on the map. */
  mapsShowPlaces: boolean;
  /** Maps: place categories left off the map. */
  mapsHiddenCategories: string[];
  /** What holding the TGI Key does. */
  tgiKey: TgiKeyConfig;
  /** Volume buttons change the ringtone volume instead of the media volume. */
  volumeButtonsRinger: boolean;
  /** Streamer mode: on / off and what it hides. */
  streamerMode: StreamerMode;
  /** Phone frame tint (#RRGGBB), "" = the natural titanium. */
  frameColor: string;
  /** Pet living in the TGI Pulse, id "" = none. */
  pulsePet: PulsePet;
}

export interface PulsePet {
  id: string;
  name: string;
}

export interface AppNotifOptions {
  sound: boolean;
  badge: boolean;
  /** Notification types turned off. */
  muted: string[];
}

export const DEFAULT_NOTIF_OPTIONS: AppNotifOptions = { sound: true, badge: true, muted: [] };

export type SoundSettingsPatch = Partial<Pick<SettingsState, "brightness" | "volumes" | "vibration" | "appNotifPrefs" | "appNotifOptions" | "flightMode" | "doNotDisturb" | "tDropEnabled" | "ringtoneId" | "phoneScale" | "phonePos">>;

const FIRST_LOCK = newLockScreen();

export const initialState: SettingsState = {
  motionLevel: "full",
  glassQuality: "auto",
  blurEffects: true,
  showKeyHints: true,
  hideNotifContentOnLock: false,
  theme: "dark",
  lockScreens: [FIRST_LOCK],
  lockScreenId: FIRST_LOCK.id,
  appOrder: [],
  homeLayout: [],
  hiddenApps: [],
  hiddenWidgets: [],
  dockApps: [...DOCK_APPS],
  phoneScale: 75,
  phonePos: { ...DEFAULT_PHONE_POS },
  brightness: 1,
  volumes: { media: 0.7, ringtone: 0.8, notification: 1, alarm: 1 },
  vibration: true,
  appNotifPrefs: {},
  appNotifOptions: {},
  flightMode: false,
  doNotDisturb: false,
  dndAllowCalls: "favorites",
  dndRepeatedCalls: true,
  tDropEnabled: false,
  ringtoneId: "ringing",
  tgiFaces: [],
  iconStyle: "default",
  iconVariant: "light",
  iconTint: DEFAULT_ICON_TINT,
  showAppLabels: true,
  profileName: "",
  avatarUrl: "",
  tgiAvatar: "",
  photoSharing: "everyone",
  contactStore: "sim",
  mapsShowPlaces: false,
  mapsHiddenCategories: [],
  tgiKey: { ...DEFAULT_TGI_KEY },
  volumeButtonsRinger: false,
  streamerMode: { ...DEFAULT_STREAMER },
  frameColor: "",
  pulsePet: { id: "", name: "" },
};

export const applySound = (s: SettingsState, p: SoundSettingsPatch) => {
  if (typeof p.phoneScale === "number") s.phoneScale = Math.min(95, Math.max(50, p.phoneScale));
  if (p.phonePos && typeof p.phonePos.right === "number" && typeof p.phonePos.bottom === "number") {
    s.phonePos = p.phonePos;
  }
  if (typeof p.brightness === "number") s.brightness = p.brightness;
  if (p.volumes) s.volumes = { ...s.volumes, ...p.volumes };
  if (typeof p.vibration === "boolean") s.vibration = p.vibration;
  if (p.appNotifPrefs) s.appNotifPrefs = p.appNotifPrefs;
  if (p.appNotifOptions) s.appNotifOptions = p.appNotifOptions;
  if (typeof p.flightMode === "boolean") s.flightMode = p.flightMode;
  if (typeof p.doNotDisturb === "boolean") s.doNotDisturb = p.doNotDisturb;
  if (typeof p.tDropEnabled === "boolean") s.tDropEnabled = p.tDropEnabled;
  if (typeof p.ringtoneId === "string") s.ringtoneId = p.ringtoneId;
};

export interface MapsPlacesPatch {
  showPlaces?: boolean;
  hiddenCategories?: string[];
}

export const applyMapsPlaces = (s: SettingsState, p: MapsPlacesPatch) => {
  if (typeof p.showPlaces === "boolean") s.mapsShowPlaces = p.showPlaces;
  if (Array.isArray(p.hiddenCategories)) s.mapsHiddenCategories = p.hiddenCategories.filter((c): c is string => typeof c === "string");
};

export type IconAppearancePatch = Partial<Pick<SettingsState, "iconStyle" | "iconVariant" | "iconTint" | "showAppLabels">>;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const applyIconAppearance = (s: SettingsState, p: IconAppearancePatch) => {
  if (p.iconStyle && ICON_STYLES.includes(p.iconStyle)) s.iconStyle = p.iconStyle;
  if (p.iconVariant === "light" || p.iconVariant === "dark") s.iconVariant = p.iconVariant;
  if (typeof p.iconTint === "string" && HEX_COLOR.test(p.iconTint)) s.iconTint = p.iconTint.toUpperCase();
  if (typeof p.showAppLabels === "boolean") s.showAppLabels = p.showAppLabels;
};
