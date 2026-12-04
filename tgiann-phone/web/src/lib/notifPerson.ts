import type { PhoneNotification } from "@/store/notifSlice";

/** The number a person-notification is about (call / message), if any. */
export function numberOfNotification(notif: PhoneNotification): string | undefined {
  const data = notif.clickData as { app?: unknown; address?: unknown; number?: unknown } | null | undefined;
  if (!data || typeof data !== "object" || data.app === "mail") return undefined;
  if (typeof data.address === "string") return data.address;
  if (typeof data.number === "string") return data.number;
  return undefined;
}
