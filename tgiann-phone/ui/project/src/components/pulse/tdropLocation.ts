import type { MapPoint } from "@/types/maps";
import type { AppDispatch } from "@/app/store";
import { openApp } from "@/store/phoneSlice";
import { postWhenReady } from "@/components/customApp/frameRegistry";
import { getHostState } from "@/components/customApp/hostStore";

/** Map point carried by an TDrop request banner (`clickData.location`), if it shares one. */
export function tdropLocationOf(clickData: unknown): (MapPoint & { label?: string }) | null {
  const data = clickData as { type?: unknown; location?: { x?: unknown; y?: unknown; label?: unknown } } | null | undefined;
  const loc = data?.type === "tdrop" ? data.location : undefined;
  if (!loc || typeof loc.x !== "number" || typeof loc.y !== "number" || !Number.isFinite(loc.x) || !Number.isFinite(loc.y)) return null;
  return { x: loc.x, y: loc.y, label: typeof loc.label === "string" && loc.label ? loc.label : undefined };
}

/** Custom app content carried by an TDrop request banner (`clickData.app`): accepting opens the app with its message. */
export function openTDropApp(clickData: unknown, dispatch: AppDispatch): boolean {
  const data = clickData as { type?: unknown; app?: { id?: unknown; message?: unknown } } | null | undefined;
  const id = data?.type === "tdrop" ? data.app?.id : undefined;
  if (typeof id !== "string" || !id) return false;
  if (data?.app?.message !== undefined && data.app.message !== null) postWhenReady(id, data.app.message, getHostState().loaded[id] === true);
  dispatch(openApp(id));
  return true;
}
