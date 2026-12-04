import { useCallback, useEffect, useState } from "react";
import type { PhoneDevice } from "@/types/maps";
import { useAppDispatch } from "@/app/hooks";
import { setMarkers } from "@/store/mapsSlice";
import { mapsDevicesBoot } from "@/components/apps/maps/mapsApi";

const REFRESH_MS = 15_000;

let devicesCache: PhoneDevice[] | null = null;

/** Account devices for the Find tab; refreshed while mounted, mirrored on the map's devices layer. */
export function useFindDevices() {
  const dispatch = useAppDispatch();
  const [devices, setDevices] = useState<PhoneDevice[] | null>(devicesCache);

  const reload = useCallback(() => {
    mapsDevicesBoot()
      .then((res) => {
        const list = Array.isArray(res) ? res : [];
        devicesCache = list;
        setDevices(list);
      })
      .catch(() => setDevices((d) => d ?? []));
  }, []);

  useEffect(() => {
    reload();
    const timer = window.setInterval(reload, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      dispatch(setMarkers({ layer: "devices", markers: [] }));
    };
  }, [reload, dispatch]);

  useEffect(() => {
    const markers = (devices ?? [])
      .filter((d) => typeof d.x === "number" && typeof d.y === "number")
      .map((d) => ({ id: `device:${d.deviceId}`, x: d.x as number, y: d.y as number, kind: "device" as const, label: d.label, color: d.online ? undefined : "#8e8e93", onClickAction: `find:device:${d.deviceId}` }));
    dispatch(setMarkers({ layer: "devices", markers }));
  }, [devices, dispatch]);

  /** Local patch after a Lost Mode change, before the next refresh confirms it. */
  const patch = (deviceId: string, change: Partial<PhoneDevice>) => {
    setDevices((list) => {
      const next = (list ?? []).map((d) => (d.deviceId === deviceId ? { ...d, ...change } : d));
      devicesCache = next;
      return next;
    });
  };

  return { loaded: devices !== null, devices: devices ?? [], reload, patch };
}
