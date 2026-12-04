import { Bell, Command, Grid3x3, Image, Lock, Moon, Palette, PawPrint, Plane, Radar, Settings, Smartphone, RotateCcw, Sun, UserRound, VenetianMask, Volume2, type LucideIcon } from "lucide-react";
import type { SettingsPage } from "@/store/settingsAppSlice";

export type QuickToggle = "flight" | "dnd" | "tDrop";

export interface SettingsEntry {
  /** Lang key of the row. */
  label: string;
  /** Lang key of the page the row lives on (shown under the result). */
  parent?: string;
  /** Page a press opens; toggles flip in place instead. */
  page?: SettingsPage;
  toggle?: QuickToggle;
  icon: LucideIcon;
  iconBg: string;
}

const GENERAL = { icon: Settings, iconBg: "gray" };
const SECURITY = { icon: Lock, iconBg: "gray" };
const DISPLAY = { icon: Sun, iconBg: "#007aff" };
const SOUNDS = { icon: Volume2, iconBg: "#ff2d55" };
const NOTIFS = { icon: Bell, iconBg: "#ff3b30" };
const SIM = { icon: Smartphone, iconBg: "#5856d6" };

/** Everything the Settings search finds: the pages and the rows inside them. */
export const SETTINGS_INDEX: SettingsEntry[] = [
  { label: "UI_SET_FLIGHT", toggle: "flight", icon: Plane, iconBg: "#ff9500" },
  { label: "UI_SET_DND", toggle: "dnd", icon: Moon, iconBg: "#5e5ce6" },
  { label: "UI_SET_TDROP", toggle: "tDrop", icon: Radar, iconBg: "#32ade6" },
  { label: "UI_STREAMER_MODE", page: "streamer", icon: VenetianMask, iconBg: "#8e44ff" },
  { label: "UI_RESET_TITLE", page: "reset", icon: RotateCcw, iconBg: "#8e8e93" },
  { label: "UI_FRAME_TITLE", page: "frame", icon: Palette, iconBg: "#af52de" },
  { label: "UI_PET_TITLE", page: "pet", icon: PawPrint, iconBg: "#ff9f0a" },
  { label: "UI_SET_PROFILE", page: "profile", icon: UserRound, iconBg: "#0a84ff" },
  { label: "UI_SET_PROFILE_NAME", parent: "UI_SET_PROFILE", page: "profile", icon: UserRound, iconBg: "#0a84ff" },
  { label: "UI_SET_GENERAL", page: "general", ...GENERAL },
  { label: "UI_SET_LANGUAGE", parent: "UI_SET_GENERAL", page: "language", ...GENERAL },
  { label: "UI_SET_CONTACTS", parent: "UI_SET_GENERAL", page: "contacts", ...GENERAL },
  { label: "UI_SET_STORAGE", parent: "UI_SET_GENERAL", page: "general", ...GENERAL },
  { label: "UI_SET_VERSION", parent: "UI_SET_GENERAL", page: "general", ...GENERAL },
  { label: "UI_SET_SECURITY", page: "security", ...SECURITY },
  { label: "UI_SET_PIN_CODE", parent: "UI_SET_SECURITY", page: "pinSettings", ...SECURITY },
  { label: "UI_SET_TGIFACE", parent: "UI_SET_SECURITY", page: "tgiFace", ...SECURITY },
  { label: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_DARK_MODE", parent: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_LIGHT_MODE", parent: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_PHONE_SIZE", parent: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_MOVE_TITLE", parent: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_BLUR_TITLE", parent: "UI_SET_DISPLAY", page: "display", ...DISPLAY },
  { label: "UI_SET_GLASS_TITLE", parent: "UI_SET_DISPLAY", page: "glass", ...DISPLAY },
  { label: "UI_SETUP_MOTION", parent: "UI_SET_DISPLAY", page: "animations", ...DISPLAY },
  { label: "UI_SET_WALLPAPERS", page: "wallpapers", icon: Image, iconBg: "#35a9dc" },
  { label: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_RINGTONE", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VIBRATION", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VOL_RINGTONE", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VOL_NOTIF", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VOL_MEDIA", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VOL_ALARM", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_VOLUME_BUTTONS", parent: "UI_SET_SOUNDS", page: "sounds", ...SOUNDS },
  { label: "UI_SET_TGI_KEY", page: "tgiKey", icon: Command, iconBg: "#0a84ff" },
  { label: "UI_SET_NOTIFICATIONS", page: "notifications", ...NOTIFS },
  { label: "UI_SET_HIDE_ON_LOCK", parent: "UI_SET_NOTIFICATIONS", page: "notifications", ...NOTIFS },
  { label: "UI_SET_SIM", page: "sim", ...SIM },
  { label: "UI_SET_INFO_NUMBER", parent: "UI_SET_SIM", page: "sim", ...SIM },
  { label: "UI_SET_APPS", page: "apps", icon: Grid3x3, iconBg: "#0040dc" },
];

/** Case and accent free form for matching ("Görünüm" finds "gorunum" and "GÖR"). */
export const searchForm = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
