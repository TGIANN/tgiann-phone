import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { entryOf } from "@/store/appsSelectors";

export interface NotifCategory {
  id: string;
  label: string;
}

/** Notification types of the phone's own apps (the `category` their server notifications carry). Apps with a
 *  single type have none: the app switch covers it. */
const CORE: Record<string, string[]> = {
  phone: ["missed_call", "voicemail", "call_summary"],
  messages: ["message", "payment"],
  kiwitter: ["post", "reply", "mention", "follow", "message", "account"],
  bank: ["transfer", "account"],
  billing: ["invoice", "business"],
  garage: ["valet", "impound", "share"],
  calendar: ["reminder", "event"],
};

/** Types the player can turn off one by one for an app: the phone's own list, or the one a custom app registered. */
export function useNotifCategories(appId: string): NotifCategory[] {
  const lang = useLang();
  const custom = useAppSelector((s) => entryOf(s.apps, appId)?.notifCategories);
  const core = CORE[appId];
  if (core) return core.map((id) => ({ id, label: lang(`UI_NOTIF_CAT_${appId.toUpperCase()}_${id.toUpperCase()}`) }));
  return custom ?? [];
}
