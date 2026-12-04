import { fetchNui } from "@/lib/nui";
import { mockGarage } from "@/dev/mockGarage";
import type { GarageListResult, LocateResult, GarageResult, RemoteAction, SharesResult, ValetQuoteResult, ValetResult, VehicleLabel } from "@/components/apps/garage/garageTypes";

type Data = Record<string, unknown>;

/** (S) passthrough; browser mode answers from the stateful dev mock. */
function call<T>(name: string, data: Data = {}, delay = 220): Promise<T> {
  const mockData = __PHONE_MOCK__ ? (mockGarage(name, data) as T) : undefined;
  return fetchNui<T>(name, data, { mockData, mockDelay: delay });
}

const failed = { ok: false, error: "failed" };

export const garageApi = {
  list: () => call<GarageListResult | null>("garageList", {}, 350),
  locate: (plate: string) => call<LocateResult>("garageLocate", { plate }).catch(() => failed as LocateResult),
  valetQuote: (plate: string) => call<ValetQuoteResult>("garageValetQuote", { plate }, 300).catch(() => failed as ValetQuoteResult),
  valet: (plate: string) => call<ValetResult>("garageValet", { plate }, 2600).catch(() => failed as ValetResult),
  remote: (plate: string, action: RemoteAction) => call<GarageResult>("garageRemote", { plate, action }, 300).catch(() => failed),
  setMeta: (plate: string, meta: { nickname?: string; favorite?: boolean }) => call<GarageResult>("garageSetMeta", { plate, ...meta }, 150).catch(() => failed),
  shares: (plate: string) => call<SharesResult>("garageShares", { plate }).catch(() => failed as SharesResult),
  share: (plate: string, number: string) => call<GarageResult>("garageShare", { plate, number }, 400).catch(() => failed),
  unshare: (plate: string, cid: string) => call<GarageResult>("garageUnshare", { plate, cid }, 300).catch(() => failed),
  /** (C) display names the server could not resolve, keyed by model hash. */
  labels: (hashes: number[]) => call<Record<string, VehicleLabel> | null>("garageLabels", { hashes }, 80).catch(() => null),
};
