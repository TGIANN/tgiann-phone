import store from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import type { StreamerHide } from "@/lib/streamerModel";

/** True while streamer mode is on and hides this kind (React components). */
export function useStreamerHides(kind: StreamerHide): boolean {
  return useAppSelector((s) => s.settings.streamerMode.on && s.settings.streamerMode[kind]);
}

/** Same outside React (formatters). */
export function streamerHides(kind: StreamerHide): boolean {
  const mode = store.getState().settings.streamerMode;
  return mode.on && mode[kind];
}

/** "(•••) •••-••90": only the last two digits stay. */
export function maskNumber(number: string): string {
  const digits = number.replace(/\D/g, "");
  return digits.length >= 2 ? `(•••) •••-••${digits.slice(-2)}` : "•••";
}

/** "o•••@domain": the first letter and the domain stay. */
export function maskEmail(address: string): string {
  const [user, domain] = address.split("@");
  if (!domain) return "•••";
  return `${user.charAt(0)}•••@${domain}`;
}
