import { useSyncExternalStore } from "react";
import { garageApi } from "@/components/apps/garage/garageApi";
import type { GarageFilter, GarageRemoteConfig, GarageSort, GarageValetConfig, PhoneVehicle, VehicleLabel } from "@/components/apps/garage/garageTypes";

export const DEFAULT_IMAGE_URL = "https://cfx-nui-tgiann-vehicle-images/images/%s.webp";

/** Card image rect (u, relative to the app) the detail hero flies out of. */
export interface OriginRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ValetJob {
  plate: string;
  phase: "sending" | "arrived" | "failed";
  error?: string;
  charged?: number;
}

export type GarageSheet = { kind: "valet" | "share" | "rename"; plate: string } | null;

export interface GarageState {
  status: "idle" | "loading" | "ready" | "error";
  vehicles: PhoneVehicle[];
  valet: GarageValetConfig | null;
  remote: GarageRemoteConfig | null;
  shareEnabled: boolean;
  imageUrl: string;
  labels: Record<number, VehicleLabel>;
  /** Epoch ms when the valet cooldown ends. */
  cooldownUntil: number;
  openPlate: string | null;
  origin: OriginRect | null;
  valetJob: ValetJob | null;
  sheet: GarageSheet;
  filter: GarageFilter;
  sort: GarageSort;
}

let state: GarageState = {
  status: "idle",
  vehicles: [],
  valet: null,
  remote: null,
  shareEnabled: false,
  imageUrl: DEFAULT_IMAGE_URL,
  labels: {},
  cooldownUntil: 0,
  openPlate: null,
  origin: null,
  valetJob: null,
  sheet: null,
  filter: "all",
  sort: "recent",
};

const listeners = new Set<() => void>();

function set(patch: Partial<GarageState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export const getGarage = () => state;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useGarage<T>(select: (s: GarageState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

async function resolveLabels(vehicles: PhoneVehicle[]) {
  const missing = [...new Set(vehicles.filter((v) => !v.label && v.hash && !state.labels[v.hash]).map((v) => v.hash))];
  if (missing.length === 0) return;
  const res = await garageApi.labels(missing);
  if (!res) return;
  const labels = { ...state.labels };
  for (const [hash, label] of Object.entries(res)) labels[Number(hash)] = label;
  set({ labels });
}

let loading: Promise<void> | null = null;

/** Fetches the fleet; the previous list stays on screen while a refresh runs. */
export function loadGarage(): Promise<void> {
  if (loading) return loading;
  if (state.status !== "ready") set({ status: "loading" });
  loading = garageApi
    .list()
    .then((res) => {
      if (!res || !Array.isArray(res.vehicles)) throw new Error("garageList");
      set({
        status: "ready",
        vehicles: res.vehicles,
        valet: res.valet ?? null,
        remote: res.remote ?? null,
        shareEnabled: res.share?.enabled === true,
        imageUrl: res.imageUrl || DEFAULT_IMAGE_URL,
        cooldownUntil: Date.now() + Math.max(0, res.valet?.cooldownLeft ?? 0) * 1000,
      });
      void resolveLabels(res.vehicles);
    })
    .catch(() => {
      if (state.status !== "ready") set({ status: "error" });
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

export function patchVehicle(plate: string, patch: Partial<PhoneVehicle>) {
  set({ vehicles: state.vehicles.map((v) => (v.plate === plate ? { ...v, ...patch } : v)) });
}

export function openVehicle(plate: string, origin: OriginRect | null = null) {
  set({ openPlate: plate, origin });
}

export function closeVehicle() {
  set({ openPlate: null });
}

export const setGarageFilter = (filter: GarageFilter) => set({ filter });
export const setGarageSort = (sort: GarageSort) => set({ sort });
export const openGarageSheet = (sheet: GarageSheet) => set({ sheet });
export const setValetJob = (valetJob: ValetJob | null) => set({ valetJob });
export const setValetCooldown = (seconds: number) => set({ cooldownUntil: Date.now() + seconds * 1000 });
