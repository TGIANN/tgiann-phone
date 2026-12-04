import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface PhoneNotification {
  id: number;
  /** App id from the app registry (phone, messages, garage...). */
  app: string;
  title: string;
  message?: string;
  /** Epoch ms of arrival — stamped on add when missing. */
  time: number;
  /** Free-form payload forwarded to Lua when the notification is clicked. */
  clickData?: unknown;
  /** Accept/decline buttons on the pulse banner (TDrop requests etc.) — the choice goes to the notificationAction NUI callback. */
  actions?: boolean;
  /** Person picture for the banner's left slot ("" = initial fallback); the app icon shrinks into a corner badge. */
  avatarUrl?: string;
  /** Right-side preview card on actions banners (what is being shared). */
  detail?: { title: string; subtitle?: string };
  /** Notification type inside the app (message, call...), mutable in Settings > Notifications. */
  category?: string;
}

export interface NotifState {
  items: PhoneNotification[];
  /** Notification currently presented by the TGI Pulse banner (unlocked use). */
  banner: PhoneNotification | null;
}

const initialState: NotifState = {
  items: [],
  banner: null,
};

let fallbackId = 0;

const slice = createSlice({
  name: "notif",
  initialState,
  reducers: {
    addNotification: {
      reducer: (s, a: PayloadAction<PhoneNotification>) => {
        s.items = s.items.filter((n) => n.id !== a.payload.id);
        s.items.unshift(a.payload);
        // A new notification replaces the shown banner (the pulse bubbles on
        // the swap) — EXCEPT an unanswered actions banner (TDrop request
        // etc.): it holds the pulse until answered, plain notifications only
        // land in the list. An actions notification replaces anything.
        // The pulse component clears this instantly when banners aren't
        // allowed (locked, DND, phone closed), so setting it is safe.
        if (a.payload.actions || !s.banner?.actions) s.banner = a.payload;
      },
      prepare: (data: Partial<PhoneNotification> & { app: string; title: string }) => {
        fallbackId -= 1;
        return {
          payload: {
            message: undefined,
            clickData: undefined,
            actions: undefined,
            avatarUrl: undefined,
            detail: undefined,
            ...data,
            id: data.id ?? fallbackId,
            time: data.time ?? Date.now(),
          } as PhoneNotification,
        };
      },
    },
    setNotifications: (s, a: PayloadAction<PhoneNotification[]>) => {
      s.items = Array.isArray(a.payload) ? a.payload : [];
      s.banner = null;
    },
    removeNotification: (s, a: PayloadAction<number>) => {
      s.items = s.items.filter((n) => n.id !== a.payload);
      // A closed request banner hands the pulse to the next unanswered request, if any
      if (s.banner?.id === a.payload) s.banner = s.banner.actions ? (s.items.find((n) => n.actions) ?? null) : null;
    },
    removeNotifications: (s, a: PayloadAction<number[]>) => {
      s.items = s.items.filter((n) => !a.payload.includes(n.id));
      if (s.banner && a.payload.includes(s.banner.id)) s.banner = null;
    },
    markNotificationsRead: (s, a: PayloadAction<number[]>) => {
      s.items = s.items.filter((n) => !a.payload.includes(n.id));
    },
    clearNotifications: (s) => {
      s.items = [];
      s.banner = null;
    },
    /** Collapses the pulse banner (auto-hide, swipe-up, click). The notification stays in the list. */
    hideBanner: (s) => {
      s.banner = null;
    },
  },
});

export const {
  addNotification,
  setNotifications,
  removeNotification,
  removeNotifications,
  markNotificationsRead,
  clearNotifications,
  hideBanner,
} = slice.actions;
export default slice.reducer;
