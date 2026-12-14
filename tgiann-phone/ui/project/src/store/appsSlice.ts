import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { BUILTIN_APP_IDS, CORE_APPS, SYSTEM_APPS, builtinLabel } from "@/lib/apps";
import type { AppConfigPayload, AppMarketBootPayload, AppMarketStats, PhoneAppEntry } from "@/types/apps";

export interface AppsState {
  builtin: Record<string, PhoneAppEntry>;
  custom: Record<string, PhoneAppEntry>;
  installedState: Record<string, boolean>;
  purchased: string[];
  stats: Record<string, AppMarketStats>;
  myReviews: Record<string, { stars: number; text?: string }>;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" && v !== "" ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const bool = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : undefined);

function builtinEntry(id: string, cfg?: AppConfigPayload[string]): PhoneAppEntry {
  const core = CORE_APPS.includes(id);
  const system = cfg?.system ?? SYSTEM_APPS.includes(id);
  return {
    id,
    label: builtinLabel(id),
    source: "builtin",
    developer: cfg?.developer ?? "TGIANN",
    category: cfg?.category,
    ageRating: cfg?.ageRating ?? null,
    size: cfg?.size,
    addedAt: cfg?.addedAt,
    removable: !core && !system,
    enabled: core || cfg?.enabled !== false,
    defaultInstalled: core || system || cfg?.defaultInstalled !== false,
  };
}

function initialBuiltin(config?: AppConfigPayload): Record<string, PhoneAppEntry> {
  const out: Record<string, PhoneAppEntry> = {};
  for (const id of BUILTIN_APP_IDS) out[id] = builtinEntry(id, config?.[id]);
  return out;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function notifCategoriesOf(raw: unknown): PhoneAppEntry["notifCategories"] {
  if (!Array.isArray(raw)) return undefined;
  const list = raw.filter((c): c is { id: string; label: string } => isRecord(c) && typeof c.id === "string" && c.id !== "" && typeof c.label === "string" && c.label !== "");
  return list.length > 0 ? list.map((c) => ({ id: c.id, label: c.label })) : undefined;
}

function iconColorsOf(raw: unknown): PhoneAppEntry["iconColors"] {
  if (!isRecord(raw) || !Array.isArray(raw.background)) return undefined;
  const background = raw.background.filter((c): c is string => typeof c === "string" && HEX.test(c));
  if (background.length === 0) return undefined;
  return { background, accent: typeof raw.accent === "string" && HEX.test(raw.accent) ? raw.accent : undefined };
}

/** Custom app entry from Lua, with the booleans and lists defaulted; null when unusable. */
export function normalizeCustomApp(raw: unknown): PhoneAppEntry | null {
  if (!isRecord(raw)) return null;
  const id = str(raw.id);
  if (!id || id.length > 40 || BUILTIN_APP_IDS.includes(id)) return null;
  const removable = bool(raw.removable) ?? true;
  const images = Array.isArray(raw.images) ? raw.images.filter((u): u is string => typeof u === "string" && u !== "") : undefined;
  return {
    id,
    label: str(raw.label) ?? str(raw.name) ?? id,
    source: raw.source === "config" ? "config" : "custom",
    description: str(raw.description),
    developer: str(raw.developer),
    category: str(raw.category),
    ageRating: num(raw.ageRating) ?? null,
    size: num(raw.size),
    images: images?.length ? images : undefined,
    iconUrl: str(raw.iconUrl) ?? str(raw.icon),
    glyphUrl: str(raw.glyphUrl),
    iconColors: iconColorsOf(raw.iconColors),
    price: num(raw.price),
    game: bool(raw.game),
    parent: str(raw.parent),
    landscape: bool(raw.landscape),
    fixBlur: bool(raw.fixBlur),
    ui: str(raw.ui),
    resourceName: str(raw.resourceName),
    keepOpen: bool(raw.keepOpen),
    removable,
    enabled: bool(raw.enabled) ?? true,
    defaultInstalled: bool(raw.defaultInstalled) ?? !removable,
    addedAt: num(raw.addedAt) ?? Date.now(),
    notifCategories: notifCategoriesOf(raw.notifCategories),
  };
}

function boolMap(raw: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!isRecord(raw)) return out;
  for (const [id, v] of Object.entries(raw)) if (typeof v === "boolean") out[id] = v;
  return out;
}

const initialState: AppsState = {
  builtin: initialBuiltin(),
  custom: {},
  installedState: {},
  purchased: [],
  stats: {},
  myReviews: {},
};

const appsSlice = createSlice({
  name: "apps",
  initialState,
  reducers: {
    setAppConfig: (s, a: PayloadAction<AppConfigPayload | null | undefined>) => {
      s.builtin = initialBuiltin(isRecord(a.payload) ? a.payload : undefined);
    },
    /** Language changed: built-in names follow it (App Market, search). */
    relabelBuiltinApps: (s) => {
      for (const id of Object.keys(s.builtin)) s.builtin[id].label = builtinLabel(id);
    },
    setCustomApps: (s, a: PayloadAction<unknown[] | null | undefined>) => {
      const next: Record<string, PhoneAppEntry> = {};
      for (const raw of Array.isArray(a.payload) ? a.payload : []) {
        const entry = normalizeCustomApp(raw);
        if (entry) next[entry.id] = { ...entry, addedAt: s.custom[entry.id]?.addedAt ?? entry.addedAt };
      }
      s.custom = next;
    },
    upsertCustomApp: (s, a: PayloadAction<unknown>) => {
      const entry = normalizeCustomApp(a.payload);
      if (entry) s.custom[entry.id] = { ...entry, addedAt: s.custom[entry.id]?.addedAt ?? entry.addedAt };
    },
    removeCustomApp: (s, a: PayloadAction<string>) => {
      delete s.custom[a.payload];
    },
    /** Full explicit install map (absent ids follow the default rule). */
    setInstalledState: (s, a: PayloadAction<Record<string, boolean> | null | undefined>) => {
      s.installedState = boolMap(a.payload);
    },
    setStoreBoot: (s, a: PayloadAction<AppMarketBootPayload>) => {
      const p = a.payload;
      if (isRecord(p.stats)) s.stats = p.stats as Record<string, AppMarketStats>;
      if (p.installed !== undefined) s.installedState = boolMap(p.installed);
      if (Array.isArray(p.purchased)) s.purchased = p.purchased.filter((id): id is string => typeof id === "string");
      if (isRecord(p.myReviews)) s.myReviews = p.myReviews as AppsState["myReviews"];
    },
    setAppStats: (s, a: PayloadAction<{ id: string; stats: AppMarketStats }>) => {
      s.stats[a.payload.id] = a.payload.stats;
    },
    setMyReview: (s, a: PayloadAction<{ id: string; review: { stars: number; text?: string } | null }>) => {
      if (a.payload.review) s.myReviews[a.payload.id] = a.payload.review;
      else delete s.myReviews[a.payload.id];
    },
    addPurchase: (s, a: PayloadAction<string>) => {
      if (!s.purchased.includes(a.payload)) s.purchased.push(a.payload);
    },
    /** Account switch: per-account install, purchase and review state goes. */
    resetAppAccount: (s) => {
      s.installedState = {};
      s.purchased = [];
      s.myReviews = {};
    },
  },
});

export const {
  setAppConfig,
  relabelBuiltinApps,
  setCustomApps,
  upsertCustomApp,
  removeCustomApp,
  setInstalledState,
  setStoreBoot,
  setAppStats,
  setMyReview,
  addPurchase,
  resetAppAccount,
} = appsSlice.actions;

export default appsSlice.reducer;
