import { fetchNui } from "@/lib/nui";
import type { AppDispatch, RootState } from "@/app/store";
import type { PhoneNotification } from "@/store/notifSlice";
import { openApp, requestUnlock } from "@/store/phoneSlice";
import { openConversation } from "@/store/chatSlice";
import { invalidateVoicemails, setCallDetailNumber, setCallsFilter, setPhoneTab } from "@/store/callsSlice";
import { CHAT_SCREENS, isChatClickData } from "@/lib/chatApps";
import { selectAccount, setBankTab } from "@/store/bankSlice";
import { openInvoice } from "@/store/billingSlice";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import type { SocialNotification } from "@/types/social";
import { pushCalendarView, resetCalendarNav, selectCalendarDate, setCalendarMonth } from "@/store/calendarSlice";
import { openMailFromNotification } from "@/store/mailSlice";
import { isMapsClickData, openMapsFromClick } from "@/lib/maps/mapsClick";
import { openVehicle } from "@/components/apps/garage/garageStore";
import { postWhenReady } from "@/components/customApp/frameRegistry";
import { openHealthAward } from "@/components/apps/health/healthNav";
import { getHostState } from "@/components/customApp/hostStore";

type PhoneClickData = { app: "phone"; kind: "missedCall" | "voicemail" | "callSummary"; number?: string };
type BankClickData = { app: "bank"; iban?: string };
type BillingClickData = { app: "billing"; id?: number };
type KiwitterClickData = { app: "kiwitter"; kind: SocialNotification["kind"] | "premium" | "verified"; postId?: number; profileId?: number };

type CalendarClickData = { type: "calendar"; key?: string; start?: number };
type MailClickData = { app: "mail"; id?: number | string; address?: string };
type GarageClickData = { app: "garage"; plate?: string };
type HealthClickData = { app: "health"; award?: string };

function isHealthClickData(data: unknown): data is HealthClickData {
  return (data as HealthClickData | null)?.app === "health";
}
/** Custom app notification: opens the app and hands `message` to its page once it is ready. */
type CustomAppClickData = { customApp: { id: string; message?: unknown } };

function isCustomAppClickData(data: unknown): data is CustomAppClickData {
  return typeof (data as CustomAppClickData | null)?.customApp?.id === "string";
}

function isGarageClickData(data: unknown): data is GarageClickData {
  return (data as GarageClickData | null)?.app === "garage";
}

function isMailClickData(data: unknown): data is MailClickData {
  return (data as MailClickData | null)?.app === "mail";
}

function isCalendarClickData(data: unknown): data is CalendarClickData {
  return (data as CalendarClickData | null)?.type === "calendar";
}

function isKiwitterClickData(data: unknown): data is KiwitterClickData {
  return (data as KiwitterClickData | null)?.app === "kiwitter";
}

function isBillingClickData(data: unknown): data is BillingClickData {
  return (data as BillingClickData | null)?.app === "billing";
}

function isBankClickData(data: unknown): data is BankClickData {
  return (data as BankClickData | null)?.app === "bank";
}

function isPhoneClickData(data: unknown): data is PhoneClickData {
  const d = data as PhoneClickData | null;
  return d?.app === "phone" && typeof d.kind === "string";
}

/** Notification tap: Lua always hears about it; chat notifications jump into
 *  their conversation, call notifications into the matching list (through the
 *  pin pad when the phone is locked). */
export function openNotification(notif: PhoneNotification, dispatch: AppDispatch, locked: boolean) {
  fetchNui("notificationClicked", notif).catch(() => {});
  if (isChatClickData(notif.clickData)) {
    dispatch(openConversation({ app: notif.clickData.app, conversationId: notif.clickData.conversationId }));
    if (notif.clickData.app === "kiwitter") dispatch((_: AppDispatch, getState: () => RootState) => kiwitterNav.openChat(getState().social.apps.kiwitter?.loaded === true));
    dispatch(openApp(CHAT_SCREENS[notif.clickData.app]));
  } else if (isPhoneClickData(notif.clickData)) {
    const { kind, number } = notif.clickData;
    dispatch(setPhoneTab("calls"));
    if (kind === "voicemail") {
      dispatch(setCallsFilter("voicemail"));
      dispatch(invalidateVoicemails());
    } else if (kind === "missedCall") {
      dispatch(setCallsFilter("missed"));
    } else if (number) {
      dispatch(setCallDetailNumber(number));
    }
    dispatch(openApp("phone"));
  } else if (isBankClickData(notif.clickData)) {
    if (notif.clickData.iban) dispatch(selectAccount(notif.clickData.iban));
    dispatch(setBankTab("billings"));
    dispatch(openApp("bank"));
  } else if (isBillingClickData(notif.clickData)) {
    if (typeof notif.clickData.id === "number") dispatch(openInvoice(notif.clickData.id));
    dispatch(openApp("billing"));
  } else if (isKiwitterClickData(notif.clickData)) {
    const { kind, postId, profileId } = notif.clickData;
    const route = kind === "premium" || kind === "verified" ? ({ kind } as const) : typeof postId === "number" ? ({ kind: "post", id: postId } as const) : typeof profileId === "number" ? ({ kind: "profile", ref: profileId } as const) : null;
    if (route) dispatch((_: AppDispatch, getState: () => RootState) => kiwitterNav.openLink(route, getState().social.apps.kiwitter?.loaded === true));
    dispatch(openApp("kiwitter"));
  } else if (isCalendarClickData(notif.clickData)) {
    const { key, start } = notif.clickData;
    dispatch(resetCalendarNav());
    if (typeof start === "number") {
      dispatch(selectCalendarDate(start));
      dispatch(setCalendarMonth(start));
    }
    if (typeof key === "string") dispatch(pushCalendarView({ name: "event", key }));
    dispatch(openApp("calendar"));
  } else if (isMailClickData(notif.clickData)) {
    const { id, address } = notif.clickData;
    const mailId = Number(id);
    if (typeof address === "string" && address && Number.isFinite(mailId)) dispatch(openMailFromNotification({ address, id: mailId }));
    dispatch(openApp("mail"));
  } else if (isMapsClickData(notif.clickData)) {
    openMapsFromClick(notif.clickData, dispatch);
  } else if (isCustomAppClickData(notif.clickData)) {
    const { id, message } = notif.clickData.customApp;
    if (message !== undefined && message !== null) postWhenReady(id, message, getHostState().loaded[id] === true);
    dispatch(openApp(id));
  } else if (isGarageClickData(notif.clickData)) {
    if (typeof notif.clickData.plate === "string" && notif.clickData.plate) openVehicle(notif.clickData.plate.trim().toUpperCase());
    dispatch(openApp("garage"));
  } else if (isHealthClickData(notif.clickData)) {
    openHealthAward(typeof notif.clickData.award === "string" ? notif.clickData.award : undefined);
    dispatch(openApp("health"));
  } else {
    return;
  }
  if (locked) dispatch(requestUnlock());
}
