import { useSyncExternalStore } from "react";
import { useAppSelector } from "@/app/hooks";

/** Frame color another resource puts over the player's own pick (tgiann-phone-accessories: the case on the phone).
 *  color "" = none; hideSetting: the Frame Color settings page is hidden while the override is on. */
interface FrameOverride {
  color: string;
  hideSetting: boolean;
}

let current: FrameOverride = { color: "", hideSetting: false };
const listeners = new Set<() => void>();

export function setFrameOverride(raw: unknown) {
  const data = raw && typeof raw === "object" ? (raw as { color?: unknown; hideSetting?: unknown }) : { color: raw };
  const color = typeof data.color === "string" && /^#[0-9a-fA-F]{6}$/.test(data.color) ? data.color.toUpperCase() : "";
  current = { color, hideSetting: color !== "" && data.hideSetting === true };
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** Frame color the phone shows: the override while one is set, otherwise the player's setting */
export function useFrameColor() {
  const override = useSyncExternalStore(subscribe, () => current.color);
  const own = useAppSelector((s) => s.settings.frameColor);
  return override || own;
}

/** True while an override asked to hide the Frame Color setting */
export function useFrameSettingHidden() {
  return useSyncExternalStore(subscribe, () => current.hideSetting);
}
