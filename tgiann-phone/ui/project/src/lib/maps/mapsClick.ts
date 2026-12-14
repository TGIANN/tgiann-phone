import type { AppDispatch } from "@/app/store";
import { setMapsTab, setSelected } from "@/store/mapsSlice";
import { openApp } from "@/store/phoneSlice";
import { setFindIntent } from "@/lib/maps/findIntent";
import { openMapsAt } from "@/components/apps/maps/saved/openMapsAt";

export interface MapsClickData {
  app: "maps";
  tab?: string;
  number?: string;
  request?: number;
  x?: number;
  y?: number;
  label?: string;
}

export function isMapsClickData(data: unknown): data is MapsClickData {
  return (data as MapsClickData | null)?.app === "maps";
}

/** Maps notification tap: the Find tab (share / request) or the place card of a point. */
export function openMapsFromClick(data: MapsClickData, dispatch: AppDispatch) {
  const x = Number(data.x);
  const y = Number(data.y);
  if (data.tab !== "find" && Number.isFinite(x) && Number.isFinite(y)) {
    openMapsAt(dispatch, { x, y, label: typeof data.label === "string" ? data.label : undefined });
    return;
  }
  if (data.tab === "find") {
    setFindIntent({ number: typeof data.number === "string" ? data.number : undefined, request: typeof data.request === "number" ? data.request : undefined });
    dispatch(setSelected(null));
    dispatch(setMapsTab("find"));
  }
  dispatch(openApp("maps"));
}
