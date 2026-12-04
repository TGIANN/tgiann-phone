import type { PhoneNotification } from "@/store/notifSlice";
import { numberOfNotification } from "@/lib/notifPerson";
import ContactName from "@/components/ContactName";

/** Notification title: a saved contact's name when the notification is about a number. */
export default function NotifTitle({ notif }: { notif: PhoneNotification }) {
  const number = numberOfNotification(notif);
  if (!number) return <>{notif.title}</>;
  return <ContactName number={number} fallback={notif.title} />;
}
