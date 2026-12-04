import type { PhoneNotification } from "@/store/notifSlice";
import { numberOfNotification } from "@/lib/notifPerson";
import { useContactAvatar } from "@/hooks/useContactName";

/** Picture of a person notification: the one it carries, else the photo of the number it is about.
 *  undefined = no person picture, the banner shows the app icon. */
export function useNotifAvatar(notif: PhoneNotification): string | undefined {
  const number = notif.avatarUrl === undefined ? numberOfNotification(notif) : undefined;
  const photo = useContactAvatar(number);
  if (notif.avatarUrl !== undefined) return notif.avatarUrl;
  return photo;
}
