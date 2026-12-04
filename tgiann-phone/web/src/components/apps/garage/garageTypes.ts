export type VehicleState = "garaged" | "out" | "impounded";

export interface GaragePlace {
  key: string;
  label: string;
  x: number;
  y: number;
}

/** Display data of one vehicle, normalised server side (server/garage adapters). */
export interface PhoneVehicle {
  plate: string;
  /** Spawn name, also the image file name. */
  model: string;
  hash: number;
  label?: string;
  brand?: string;
  class?: string;
  state: VehicleState;
  garage?: GaragePlace;
  /** 0-100 */
  fuel: number;
  engine: number;
  body: number;
  tank?: number;
  /** km */
  mileage?: number;
  insurance?: { daysLeft: number; towing: number };
  impound?: { reason?: string; fee: number; until?: number; garage?: GaragePlace };
  /** Vehicle shared WITH me: its owner. */
  shared?: { owner: string };
  /** My vehicle shared to others. */
  sharedWith?: { cid: string; name: string }[];
  job?: string;
  nickname?: string;
  favorite: boolean;
  colors?: { primary: number[] };
}

export interface GarageValetConfig {
  enabled: boolean;
  base: number;
  perKm: number;
  /** Seconds until the player may call a valet again. */
  cooldownLeft: number;
}

export interface GarageRemoteConfig {
  enabled: boolean;
  /** Metres. */
  range: number;
  /** Per action switch; `lock` covers lock and unlock. Missing = all on. */
  actions?: { lock?: boolean; lights?: boolean; engine?: boolean };
}

export interface GarageListResult {
  vehicles: PhoneVehicle[];
  valet: GarageValetConfig;
  remote: GarageRemoteConfig;
  /** Sharing exists only with tgiann-realparking. */
  share?: { enabled: boolean };
  /** printf template with the spawn name, e.g. "https://cfx-nui-tgiann-vehicle-images/images/%s.webp". */
  imageUrl?: string;
}

export interface GarageResult {
  ok: boolean;
  error?: string;
}

export interface LocateResult extends GarageResult {
  x?: number;
  y?: number;
  live?: boolean;
  label?: string;
}

export interface ValetQuoteResult extends GarageResult {
  price?: number;
  /** Metres. */
  distance?: number;
}

export interface ValetResult extends GarageResult {
  charged?: number;
}

export interface ShareEntry {
  cid: string;
  name: string;
}

export interface SharesResult extends GarageResult {
  list?: ShareEntry[];
}

export type RemoteAction = "lock" | "unlock" | "lights" | "engine";

export interface VehicleLabel {
  label?: string;
  brand?: string;
  class?: string;
}

export type GarageFilter = "all" | "garaged" | "out" | "impounded" | "shared" | "favorites";
export type GarageSort = "name" | "recent" | "fuel";
