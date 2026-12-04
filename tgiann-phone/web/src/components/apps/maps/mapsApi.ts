import { fetchNui } from "@/lib/nui";
import type { LocationShare, PersonLocation, PhoneDevice, SavedPlace, ShareRequest } from "@/types/maps";
import { mockMapsFind } from "@/dev/mockMapsFind";

export type ShareDuration = "1h" | "eod" | "forever";

export interface MapsResult {
  ok?: boolean;
  error?: string;
}

export interface SavedPlaceResult extends MapsResult {
  place?: SavedPlace;
}

export interface ShareStartResult extends MapsResult {
  share?: LocationShare;
}

export interface PeopleBoot {
  sharingWith: LocationShare[];
  sharedWithMe: LocationShare[];
  requests: ShareRequest[];
}

export interface PeopleUpdate {
  people: PersonLocation[];
}

type Data = Record<string, unknown>;

/** (S) passthrough; browser mode answers from the stateful dev mock. */
function call<T>(name: string, data: Data = {}): Promise<T> {
  const mockData = __PHONE_MOCK__ ? (mockMapsFind(name, data) as T) : undefined;
  return fetchNui<T>(name, data, { mockData, mockDelay: 180 });
}

export type SavedChange = { type: "upsert"; place: SavedPlace } | { type: "delete"; id: number };

const savedListeners = new Set<(change: SavedChange) => void>();

/** Every successful saved-place write goes through here, whoever made it (place card Save, Saved tab). */
export function onSavedChange(listener: (change: SavedChange) => void) {
  savedListeners.add(listener);
  return () => {
    savedListeners.delete(listener);
  };
}

const upserted = (res: SavedPlaceResult | undefined) => {
  if (res?.ok && res.place) savedListeners.forEach((l) => l({ type: "upsert", place: res.place as SavedPlace }));
  return res;
};

export const mapsSavedList = () => call<SavedPlace[] | undefined>("mapsSavedList").then((res) => (Array.isArray(res) ? res : []));
export const mapsSavedAdd = (data: { name: string; x: number; y: number; icon?: string; note?: string }) => call<SavedPlaceResult>("mapsSavedAdd", data).then(upserted);
export const mapsSavedUpdate = (data: { id: number; name?: string; icon?: string; note?: string }) => call<SavedPlaceResult>("mapsSavedUpdate", data).then(upserted);
export const mapsSavedDelete = (id: number) =>
  call<MapsResult>("mapsSavedDelete", { id }).then((res) => {
    if (res?.ok) savedListeners.forEach((l) => l({ type: "delete", id }));
    return res;
  });

/** Lua omits nil fields: a missing expiresAt is an indefinite share. */
const share = (s: LocationShare): LocationShare => ({ ...s, expiresAt: s.expiresAt ?? null });

export const mapsPeopleBoot = () =>
  call<Partial<PeopleBoot> | undefined>("mapsPeopleBoot").then((res): PeopleBoot => ({
    sharingWith: (res?.sharingWith ?? []).map(share),
    sharedWithMe: (res?.sharedWithMe ?? []).map(share),
    requests: res?.requests ?? [],
  }));
export const mapsShareStart = (number: string, duration: ShareDuration) => call<ShareStartResult>("mapsShareStart", { number, duration });
export const mapsShareStop = (id: number) => call<MapsResult>("mapsShareStop", { id });
export const mapsShareRequest = (number: string) => call<MapsResult>("mapsShareRequest", { number });
export const mapsShareRespond = (id: number, accept: boolean, duration?: ShareDuration) => call<MapsResult>("mapsShareRespond", { id, accept, duration });
export const mapsPeopleWatch = (on: boolean) => call<MapsResult>("mapsPeopleWatch", { on });

/** A missing lostMode is off. */
export const mapsDevicesBoot = () =>
  call<PhoneDevice[] | undefined>("mapsDevicesBoot").then((res) => (Array.isArray(res) ? res.map((d) => ({ ...d, lostMode: d.lostMode ?? null })) : []));
export const mapsDevicePlaySound = (deviceId: string) => call<MapsResult>("mapsDevicePlaySound", { deviceId });
export const mapsDeviceLostMode = (data: { deviceId: string; enabled: boolean; message?: string; number?: string }) => call<MapsResult>("mapsDeviceLostMode", data);
