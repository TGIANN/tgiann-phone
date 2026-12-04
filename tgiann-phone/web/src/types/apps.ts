export type AppSource = "builtin" | "custom" | "config";

export interface PhoneAppEntry {
  id: string;
  label: string;
  source: AppSource;
  /** Notification types the app sends (Settings > Notifications lists them). */
  notifCategories?: { id: string; label: string }[];
  description?: string;
  developer?: string;
  category?: string;
  ageRating?: number | null;
  size?: number;
  images?: string[];
  iconUrl?: string;
  /** White glyph on a transparent square: the phone draws the icon in every look like its own apps. */
  glyphUrl?: string;
  /** Glyph icons: background stops top to bottom and the Dark look glyph color. */
  iconColors?: { background: string[]; accent?: string };
  price?: number;
  game?: boolean;
  /** Store item that lives inside another app (an Arcade game): no home icon, opening it opens the parent. */
  parent?: string;
  landscape?: boolean;
  fixBlur?: boolean;
  ui?: string;
  resourceName?: string;
  keepOpen?: boolean;
  removable: boolean;
  enabled: boolean;
  defaultInstalled: boolean;
  addedAt?: number;
}

export interface AppMarketStats {
  downloads: number;
  rating: number;
  ratingCount: number;
}

export interface AppReview {
  name: string;
  avatarUrl?: string;
  stars: number;
  text?: string;
  time: number;
  mine: boolean;
}

/** Built-in app config row from loadUiData.appConfig (server config.apps + store metadata). */
export interface BuiltinAppConfig {
  enabled?: boolean;
  defaultInstalled?: boolean;
  core?: boolean;
  /** Always installed, not listed in the App Market (Messages, Contacts...). */
  system?: boolean;
  category?: string;
  ageRating?: number | null;
  size?: number;
  developer?: string;
  addedAt?: number;
}

export type AppConfigPayload = Record<string, BuiltinAppConfig>;

/** appMarketBoot callback result. */
export interface AppMarketBootPayload {
  stats?: Record<string, AppMarketStats>;
  installed?: Record<string, boolean>;
  purchased?: string[];
  myReviews?: Record<string, { stars: number; text?: string }>;
}

export type CustomAppLifecycleAction = "open" | "close" | "install" | "uninstall";
