import { AppWindow, Calculator, Landmark, ReceiptText, type LucideIcon } from "lucide-react";
import type { PhoneAppEntry } from "@/types/apps";
import callIcon from "@/assets/appicons/call.svg";
import messagesIcon from "@/assets/appicons/messages.svg";
import tdropIcon from "@/assets/appicons/tdrop.svg";
import briefcaseIcon from "@/assets/appicons/briefcase.svg";
import kiwitterIcon from "@/assets/appicons/kiwitter.svg";
import calendarIcon from "@/assets/appicons/calendar.svg";
import mailIcon from "@/assets/appicons/mail.svg";
import { APP_GLYPHS } from "@/lib/appGlyphs";

export interface PhoneAppMeta {
  label: string;
  /** Small glyph for the notification badge. */
  icon?: string;
  /** CSS background for the notification badge. */
  gradient?: string;
  /** Shown on the home grid; the icon itself comes from the icon registry (AppIcon). */
  home?: boolean;
  /** Fallback icon glyph for apps missing from the icon registry, drawn on `gradient`. */
  glyph?: LucideIcon;
  /** Full-bleed image icon (custom apps). */
  iconUrl?: string;
}

/** White notification-badge glyph drawn from the app's icon glyph. */
const glyphIcon = (id: string) => {
  const glyph = APP_GLYPHS[id];
  const paths = glyph ? glyph.paths.map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join("") : "";
  return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${glyph?.viewBox ?? "0 0 100 100"}" fill="#fff">${paths}</svg>`);
};

/** App registry — notification badges, home grid tiles, dock. */
export const APPS: Record<string, PhoneAppMeta> = {
  phone: {
    label: "Phone",
    icon: callIcon,
    gradient: "linear-gradient(180deg, #56F574 0%, #0FC32F 100%)",
    home: true,
  },
  messages: {
    label: "Messages",
    icon: messagesIcon,
    gradient: "linear-gradient(180deg, #20AEFE 0%, #0089FF 100%)",
    home: true,
  },
  voice: { label: "Voice", home: true },
  contacts: { label: "Contacts", home: true },
  appmarket: { label: "App Market", home: true },
  notes: { label: "Notes", home: true },
  gallery: { label: "Gallery", home: true },
  camera: { label: "Camera", home: true },
  settings: { label: "Settings", home: true },
  calendar: {
    label: "Calendar",
    icon: calendarIcon,
    gradient: "linear-gradient(135deg, #53F9CA 0%, #2B4A83 100%)",
    home: true,
  },
  mail: {
    label: "Mail",
    icon: mailIcon,
    gradient: "linear-gradient(180deg, #22B6FF 0%, #0A5CF2 100%)",
    home: true,
  },
  bank: {
    label: "Bank",
    gradient: "linear-gradient(180deg, #36ff9f 0%, #12b76a 100%)",
    glyph: Landmark,
    home: true,
  },
  billing: {
    label: "Billing",
    gradient: "linear-gradient(180deg, #ffb340 0%, #ff7a00 100%)",
    glyph: ReceiptText,
    home: true,
  },
  kiwitter: {
    label: "Kiwitter",
    icon: kiwitterIcon,
    gradient: "linear-gradient(180deg, #353535 0%, #000000 100%)",
    home: true,
  },
  maps: {
    label: "Maps",
    icon: glyphIcon("maps"),
    gradient: "linear-gradient(180deg, #00A4E0 0%, #008FDC 50%, #0077DD 100%)",
    home: true,
  },
  garage: {
    label: "Garage",
    icon: glyphIcon("garage"),
    gradient: "linear-gradient(180deg, #3A7CED 0%, #4764DF 50%, #504BCF 100%)",
    home: true,
  },
  clock: {
    label: "Clock",
    icon: glyphIcon("clock"),
    gradient: "linear-gradient(180deg, #3C3F46 0%, #1F2227 50%, #07080A 100%)",
    home: true,
  },
  weather: {
    label: "Weather",
    icon: glyphIcon("weather"),
    gradient: "linear-gradient(180deg, #4FB4F7 0%, #2E8FEF 50%, #1D6FE0 100%)",
    home: true,
  },
  health: {
    label: "Health",
    icon: glyphIcon("health"),
    gradient: "linear-gradient(180deg, #FF6B88 0%, #FF2D55 100%)",
    home: true,
  },
  calculator: {
    label: "Calculator",
    gradient: "linear-gradient(180deg, #353747 0%, #14151a 100%)",
    glyph: Calculator,
    home: true,
  },
  job: {
    label: "Job",
    icon: briefcaseIcon,
    gradient: "linear-gradient(180deg, #029FC7 0%, #0086A8 100%)",
  },
  // Notification identity only — TDrop has no home screen tile
  tdrop: {
    label: "TDrop",
    icon: tdropIcon,
    gradient: "linear-gradient(180deg, #4FACFE 0%, #0089FF 100%)",
  },
};


/** Home-screen apps shipped with the phone, in registry order. */
export const BUILTIN_APP_IDS = Object.keys(APPS).filter((id) => APPS[id].home === true);

/** Always enabled and installed, whatever the server config says. */
export const CORE_APPS = ["phone", "settings", "appmarket", "mail"];

/** Always installed and never listed in the App Market; the server sends the same set as appConfig.system. */
export const SYSTEM_APPS = [...CORE_APPS, "messages", "contacts", "camera", "gallery"];

export const CUSTOM_APP_GRADIENT = "linear-gradient(180deg, #5b6472 0%, #2c323b 100%)";

/** 2x2 grid glyph for apps without art of their own. */
const CUSTOM_GLYPH_ICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#fff"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>');

const FALLBACK_APP: Required<Pick<PhoneAppMeta, "label" | "icon" | "gradient">> = {
  label: "App",
  icon: CUSTOM_GLYPH_ICON,
  gradient: CUSTOM_APP_GRADIENT,
};

/** Readable name for an id nothing registered ("dev_racing" -> "Dev racing"). */
function labelOfId(appId: string): string {
  const text = appId.replace(/[_-]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : FALLBACK_APP.label;
}

let labelDict: Record<string, string> = {};

/** Language file names of the built-in apps (UI_APP_<ID>, spaces allowed); the registry label is the fallback. */
export function syncAppLabels(dict: Record<string, string>) {
  labelDict = dict;
}

/** Display name of a built-in app in the current language. */
export function builtinLabel(appId: string): string {
  return labelDict[`UI_APP_${appId.toUpperCase()}`] || APPS[appId]?.label || labelOfId(appId);
}

let customRegistry: Record<string, PhoneAppEntry> = {};
const customMetaCache = new Map<PhoneAppEntry, PhoneAppMeta & typeof FALLBACK_APP>();

/** Mirrors the store's custom app registry for non-React callers (kept in sync by lib/customApps). */
export function syncCustomAppRegistry(custom: Record<string, PhoneAppEntry>) {
  customRegistry = custom;
  customMetaCache.clear();
}

export function getCustomApp(appId: string): PhoneAppEntry | undefined {
  return Object.prototype.hasOwnProperty.call(customRegistry, appId) ? customRegistry[appId] : undefined;
}

/** Built-in home app or a registered custom app. */
export function isKnownApp(appId: string): boolean {
  return APPS[appId]?.home === true || getCustomApp(appId) !== undefined;
}

/** Notification badge background of a glyph icon app (its icon colors). */
function customGradient(entry: PhoneAppEntry): string | undefined {
  const stops = entry.glyphUrl ? entry.iconColors?.background : undefined;
  if (!stops?.length) return undefined;
  return stops.length === 1 ? stops[0] : `linear-gradient(180deg, ${stops.join(", ")})`;
}

/** Registry entry of an app; ids nobody registered get a neutral app icon and a label made from the id. */
export function getAppMeta(appId: string): PhoneAppMeta & typeof FALLBACK_APP {
  const builtin = Object.prototype.hasOwnProperty.call(APPS, appId) ? APPS[appId] : undefined;
  const custom = builtin?.home ? undefined : getCustomApp(appId);
  if (!custom) return builtin ? { ...FALLBACK_APP, ...builtin, label: builtinLabel(appId) } : { ...FALLBACK_APP, label: labelOfId(appId), glyph: AppWindow };
  let meta = customMetaCache.get(custom);
  if (!meta) {
    meta = {
      label: custom.label,
      icon: custom.glyphUrl ?? CUSTOM_GLYPH_ICON,
      gradient: customGradient(custom) ?? CUSTOM_APP_GRADIENT,
      glyph: custom.iconUrl || custom.glyphUrl ? undefined : AppWindow,
      iconUrl: custom.iconUrl,
      home: true,
    };
    customMetaCache.set(custom, meta);
  }
  return meta;
}

/** Default home grid order (design order) — user rearrangements override via settings.appOrder. */
export const DEFAULT_APP_ORDER = [
  "voice",
  "contacts",
  "phone",
  "appmarket",
  "notes",
  "gallery",
  "messages",
  "camera",
  "settings",
  "calendar",
  "mail",
  "calculator",
  "bank",
  "billing",
  "kiwitter",
  "maps",
  "garage",
  "clock",
  "weather",
  "health",
];

/** Fixed dock apps (bottom bar). */
export const DOCK_APPS = ["phone", "messages", "settings", "camera"];

/** Sanitizes a stored order: known home apps only, missing ones appended, hidden ones dropped. */
export function resolveAppOrder(stored: string[] | undefined, hidden: string[] = []): string[] {
  const valid = (stored ?? []).filter(
    (id) => APPS[id]?.home && !hidden.includes(id)
  );
  for (const id of DEFAULT_APP_ORDER) {
    if (!valid.includes(id) && !hidden.includes(id)) valid.push(id);
  }
  return valid;
}
