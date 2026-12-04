import { useSyncExternalStore } from "react";
import type {
  SocialFollowMode,
  SocialProfileSummary,
  SocialReportTarget,
} from "@/types/social";

export type KiwitterTab = "home" | "search" | "notifications" | "messages";
export type KiwitterSearchMode = "people" | "posts";
export type KiwitterMessagesMode = "chats" | "requests";
export type KiwitterRoute =
  | { kind: "profile"; ref: number | string }
  | { kind: "post"; id: number }
  | { kind: "settings" }
  | { kind: "bookmarks" }
  | { kind: "hashtag"; tag: string }
  | { kind: "follows"; id: number; mode: SocialFollowMode }
  | { kind: "chat" }
  | { kind: "blocked" }
  | { kind: "premium" }
  | { kind: "verified" }
  | { kind: "badges" }
  | { kind: "create" }
  | { kind: "reset" };

/** Block / unblock confirm; `onDone` runs after the server said ok. */
export interface KiwitterBlockTarget {
  profile: SocialProfileSummary;
  on: boolean;
  onDone?: () => void;
}

interface KiwitterNavState {
  tab: KiwitterTab;
  stack: KiwitterRoute[];
  drawerOpen: boolean;
  searchQuery: string;
  searchMode: KiwitterSearchMode;
  messagesMode: KiwitterMessagesMode;
  /** Route opened from a phone notification before the first snapshot; `reset` keeps it. */
  link: KiwitterRoute | null;
  report: SocialReportTarget | null;
  block: KiwitterBlockTarget | null;
  /** Sign-out confirm from the drawer or Settings. */
  signOut: boolean;
}

const INITIAL: KiwitterNavState = {
  tab: "home",
  stack: [],
  drawerOpen: false,
  searchQuery: "",
  searchMode: "people",
  messagesMode: "chats",
  link: null,
  report: null,
  block: null,
  signOut: false,
};

let state: KiwitterNavState = INITIAL;
const listeners = new Set<() => void>();

function set(patch: Partial<KiwitterNavState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Navigation lives outside React so it survives the app unmounting (camera capture, app switch). */
export function useKiwitterNav(): KiwitterNavState {
  return useSyncExternalStore(subscribe, () => state);
}

const withoutChat = (stack: KiwitterRoute[]) =>
  stack.filter((r) => r.kind !== "chat");
const CHAT: KiwitterRoute = { kind: "chat" };

export const kiwitterNav = {
  get: () => state,
  setTab: (tab: KiwitterTab) => set({ tab, drawerOpen: false, stack: [] }),
  push: (route: KiwitterRoute) =>
    set({
      stack: [
        ...(route.kind === "chat" ? withoutChat(state.stack) : state.stack),
        route,
      ],
      drawerOpen: false,
    }),
  pop: () => set({ stack: state.stack.slice(0, -1) }),
  /** Chat closed (back button, Escape, block): its route leaves the stack wherever it sits. */
  dropChat: () => set({ stack: withoutChat(state.stack) }),
  setDrawer: (drawerOpen: boolean) => set({ drawerOpen }),
  setSearchQuery: (searchQuery: string) => set({ searchQuery }),
  setSearchMode: (searchMode: KiwitterSearchMode) => set({ searchMode }),
  setMessagesMode: (messagesMode: KiwitterMessagesMode) =>
    set({ messagesMode }),
  setReport: (report: SocialReportTarget | null) => set({ report }),
  setBlock: (block: KiwitterBlockTarget | null) => set({ block }),
  setSignOut: (signOut: boolean) => set({ signOut, drawerOpen: false }),
  /** Phone notification tap: pushed now when loaded, else kept through the first load's `reset`. */
  openLink: (route: KiwitterRoute, loaded: boolean) =>
    loaded
      ? set({ stack: [...state.stack, route], drawerOpen: false })
      : set({ ...INITIAL, stack: [route], link: route }),
  /** Chat notification tap: Messages tab with the chat on top. */
  openChat: (loaded: boolean) =>
    set({
      tab: "messages",
      stack: [CHAT],
      drawerOpen: false,
      link: loaded ? null : CHAT,
    }),
  reset: () =>
    set({
      ...INITIAL,
      tab: state.link?.kind === "chat" ? "messages" : "home",
      stack: state.link ? [state.link] : [],
    }),
};

export function routeKey(route: KiwitterRoute, index: number): string {
  if (route.kind === "profile") return `${index}-profile-${route.ref}`;
  if (route.kind === "post") return `${index}-post-${route.id}`;
  if (route.kind === "hashtag") return `${index}-hashtag-${route.tag}`;
  if (route.kind === "follows") return `${index}-follows-${route.id}`;
  return `${index}-${route.kind}`;
}
