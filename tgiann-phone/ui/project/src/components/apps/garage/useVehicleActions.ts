import { useState } from "react";
import store from "@/app/store";
import { useAppDispatch } from "@/app/hooks";
import { addNotification } from "@/store/notifSlice";
import { mapsClient } from "@/lib/maps/mapsClient";
import { openMapsAt } from "@/components/apps/maps/saved/openMapsAt";
import { garageApi } from "@/components/apps/garage/garageApi";
import { getGarage, openGarageSheet, patchVehicle } from "@/components/apps/garage/garageStore";
import { displayName, errorText } from "@/components/apps/garage/vehicleText";
import type { PhoneVehicle, RemoteAction } from "@/components/apps/garage/garageTypes";

/** Banner in the phone's notification style (Maps uses the same). */
export function garageToast(message: string) {
  store.dispatch(addNotification({ app: "garage", title: "Garage", message }));
}

export function garageError(code: string | undefined) {
  garageToast(errorText(code, store.getState().lang.dict));
}

export type PrimaryKind = "valet" | "locate" | "garage" | "impound";

/** The one action that matters most in each state. */
export function primaryKind(v: PhoneVehicle, valetEnabled: boolean): PrimaryKind {
  if (v.state === "impounded") return "impound";
  if (v.state === "out") return "locate";
  return valetEnabled ? "valet" : "garage";
}

/** Everything a card or the detail screen can do with a vehicle. `busy` names the action in flight. */
export function useVehicleActions(v: PhoneVehicle | undefined) {
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async <T>(key: string, job: () => Promise<T>): Promise<T | null> => {
    if (busy) return null;
    setBusy(key);
    const res = await job();
    setBusy(null);
    return res;
  };

  /** Maps place card on the live position (out), parked slot, garage or impound lot. */
  const locate = async () => {
    if (!v) return;
    const res = await run("locate", () => garageApi.locate(v.plate));
    if (!res) return;
    if (!res.ok || typeof res.x !== "number" || typeof res.y !== "number") return garageError(res.error ?? "no_location");
    // The pause-menu map gets the spot too, so the car is marked after the phone is put away
    void mapsClient.setWaypoint({ x: res.x, y: res.y });
    openMapsAt(dispatch, { x: res.x, y: res.y, label: res.label || displayName(v, getGarage().labels) });
  };

  /** In-game GPS waypoint without leaving the app. */
  const route = async () => {
    if (!v) return;
    const res = await run("route", async () => {
      const spot = await garageApi.locate(v.plate);
      if (!spot.ok || typeof spot.x !== "number" || typeof spot.y !== "number") return spot;
      const set = await mapsClient.setWaypoint({ x: spot.x, y: spot.y });
      return set?.ok ? spot : { ok: false, error: "no_waypoint" };
    });
    if (!res) return;
    const dict = store.getState().lang.dict;
    if (!res.ok) return garageError(res.error);
    garageToast((dict.UI_GARAGE_GPS_SET ?? "").replace("{0}", res.label || displayName(v, getGarage().labels)));
  };

  const remote = async (action: RemoteAction) => {
    if (!v) return null;
    return run(action, () => garageApi.remote(v.plate, action));
  };

  const toggleFavorite = async () => {
    if (!v) return;
    const next = !v.favorite;
    patchVehicle(v.plate, { favorite: next });
    const res = await garageApi.setMeta(v.plate, { favorite: next });
    if (!res.ok) {
      patchVehicle(v.plate, { favorite: !next });
      garageError(res.error);
    }
  };

  const openSheet = (kind: "valet" | "share" | "rename") => v && openGarageSheet({ kind, plate: v.plate });

  const primary = (kind: PrimaryKind) => {
    if (kind === "valet") openSheet("valet");
    else if (kind === "locate") void locate();
    else void route();
  };

  return { busy, locate, route, remote, toggleFavorite, openSheet, primary };
}
