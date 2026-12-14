import type { AppDispatch, RootState } from "@/app/store";
import { addNotification, clearNotifications, hideBanner } from "@/store/notifSlice";
import { setHideNotifContentOnLock } from "@/store/settingsSlice";

const SAMPLE_NOTIFS = [
  { app: "phone", title: "Lumi", message: "2 Missed call" },
  { app: "messages", title: "New message from Lumi" },
  { app: "tiktak", title: "Started following you" },
  { app: "garage", title: "Your Zentorno has arrived", clickData: { app: "garage", plate: "46EEK572" } },
  { app: "job", title: "New job task available" },
];
let sampleIndex = 0;

const HOUR = 3_600_000;

/** One notification per app identity: built-ins, notification-only ids, custom apps (image and glyph icons), an unknown id. */
const EVERY_APP_NOTIFS: { app: string; title: string; message?: string; avatarUrl?: string; clickData?: unknown }[] = [
  { app: "phone", title: "Missed call", message: "Lumi" },
  { app: "messages", title: "Lumi", message: "See you at the pier", avatarUrl: "" },
  { app: "voice", title: "Recording saved", message: "Memo 12" },
  { app: "contacts", title: "Contact shared", message: "Ayla Kaya" },
  { app: "appmarket", title: "Update available", message: "Racing 2.1 is ready" },
  { app: "notes", title: "Shared note", message: "Groceries" },
  { app: "gallery", title: "Upload finished", message: "3 photos" },
  { app: "camera", title: "Photo saved" },
  { app: "settings", title: "Software update", message: "A new version is available" },
  { app: "calendar", title: "Team meeting", clickData: { type: "calendar", key: "p:1", start: Date.now() + HOUR, end: Date.now() + 2 * HOUR, location: "Legion Square" } },
  { app: "mail", title: "Maze Bank", message: "Your statement is ready" },
  { app: "bank", title: "Transfer received", message: "$2,500 from Ayla" },
  { app: "billing", title: "New invoice", message: "LSPD fine $500" },
  { app: "kiwitter", title: "Kiwitter", message: "Ayla liked your post" },
  { app: "maps", title: "Location shared", message: "Finn shared a place" },
  { app: "calculator", title: "Calculator" },
  { app: "tiktak", title: "Started following you" },
  { app: "job", title: "New job task available" },
  { app: "garage", title: "Garage", message: "Your Buffalo was impounded", clickData: { app: "garage", plate: "07BUF330" } },
  { app: "tdrop", title: "TDrop", message: "Ayla sent you a photo" },
  { app: "dev_racing", title: "Race starts soon", message: "Vinewood loop in 5 min" },
  { app: "dev_citymap", title: "Nearest ATM", message: "120 m away" },
  { app: "mystery_app", title: "Hello from an unknown app" },
];
let everyIndex = 0;

/** Dev panel buttons that push sample notifications (pulse banners and the list). */
export const NOTIF_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch, state: RootState) => void }[] = [
  {
    label: "Add notif",
    run: (dispatch) => {
      const sample = SAMPLE_NOTIFS[sampleIndex % SAMPLE_NOTIFS.length];
      sampleIndex += 1;
      dispatch(addNotification(sample));
    },
  },
  {
    label: "Add long notif",
    run: (dispatch) =>
      dispatch(
        addNotification({
          app: "messages",
          title: "Lumi",
          message: "Are you up for going to the open event later today at Legion Square? Everyone will be there!",
        })
      ),
  },
  {
    label: "Add avatar notif",
    run: (dispatch) =>
      dispatch(
        addNotification({
          app: "messages",
          title: "Marlo Keats",
          message: "Hello messages in TGI Pulse!",
          avatarUrl: "",
        })
      ),
  },
  {
    label: "Add TDrop request",
    run: (dispatch) =>
      dispatch(
        addNotification({
          app: "tdrop",
          title: "Marlo Keats",
          message: "wants to share Nia Brooks with you",
          actions: true,
          avatarUrl: "",
          detail: { title: "Nia Brooks", subtitle: "2125550142" },
          clickData: { type: "tdrop", requestId: 1 },
        })
      ),
  },
  {
    label: "Notif: badge test",
    run: (dispatch) => {
      const batches: [string, string, number][] = [
        ["kiwitter", "Kiwitter", 150],
        ["messages", "Lumi", 12],
        ["calendar", "Team meeting", 1],
      ];
      for (const [app, title, count] of batches) {
        for (let i = 0; i < count; i++) dispatch(addNotification({ app, title, message: `Badge test ${i + 1}` }));
      }
      dispatch(hideBanner());
    },
  },
  {
    label: "Notif: every app",
    run: (dispatch) => {
      for (const sample of EVERY_APP_NOTIFS) dispatch(addNotification(sample));
      dispatch(hideBanner());
    },
  },
  {
    label: "Banner: next app",
    run: (dispatch) => {
      const sample = EVERY_APP_NOTIFS[everyIndex % EVERY_APP_NOTIFS.length];
      everyIndex += 1;
      dispatch(addNotification(sample));
    },
  },
  { label: "Clear notifs", run: (dispatch) => dispatch(clearNotifications()) },
  {
    label: "Toggle hide content on lock",
    run: (dispatch, state) =>
      dispatch(setHideNotifContentOnLock(!state.settings.hideNotifContentOnLock)),
  },
];
