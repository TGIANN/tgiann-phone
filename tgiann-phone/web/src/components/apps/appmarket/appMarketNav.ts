import { useSyncExternalStore } from "react";

export type StoreSection = "games" | "apps" | "search" | "profile";
export type StoreTab = "forYou" | "top" | "new" | "categories";
export type ProfileTab = "installed" | "purchases" | "reviews";

export type StoreScreen =
  | { kind: "detail"; id: string }
  | { kind: "reviews"; id: string }
  | { kind: "category"; category: string; game: boolean }
  | { kind: "list"; list: "recommended"; game: boolean }
  | { kind: "ranking"; game: boolean };

interface StoreNavState {
  section: StoreSection;
  tabs: Record<"games" | "apps", StoreTab>;
  stack: StoreScreen[];
  profileTab: ProfileTab;
  query: string;
  reviewSheet: string | null;
}

let state: StoreNavState = { section: "apps", tabs: { games: "forYou", apps: "forYou" }, stack: [], profileTab: "installed", query: "", reviewSheet: null };
const listeners = new Set<() => void>();

function set(patch: Partial<StoreNavState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** App Market navigation lives outside React so the switcher preview and the live window show the same screen. */
export function useStoreNav(): StoreNavState {
  return useSyncExternalStore(subscribe, () => state);
}

export const storeNav = {
  section: (section: StoreSection) => set({ section, stack: [] }),
  tab: (section: "games" | "apps", tab: StoreTab) => set({ tabs: { ...state.tabs, [section]: tab } }),
  push: (screen: StoreScreen) => set({ stack: [...state.stack, screen] }),
  pop: () => set({ stack: state.stack.slice(0, -1) }),
  profileTab: (profileTab: ProfileTab) => set({ profileTab }),
  query: (query: string) => set({ query }),
  reviewSheet: (reviewSheet: string | null) => set({ reviewSheet }),
  openApp: (id: string) => set({ stack: [...state.stack, { kind: "detail", id }] }),
};

export const screenKey = (screen: StoreScreen, index: number) => {
  switch (screen.kind) {
    case "detail":
    case "reviews":
      return `${index}-${screen.kind}-${screen.id}`;
    case "category":
      return `${index}-category-${screen.category}`;
    case "ranking":
      return `${index}-ranking`;
    default:
      return `${index}-list-${screen.list}`;
  }
};
