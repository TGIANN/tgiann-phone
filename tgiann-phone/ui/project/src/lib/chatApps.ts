import type { RootState } from "@/app/store";

/** Messenger app id → the phone screen that renders it. Every chat app registers here
 *  so notification taps and the Escape key can reach it. */
export const CHAT_SCREENS: Record<string, string> = {
  sms: "messages",
  smsline: "messages",
  kiwitter: "kiwitter",
};

export function chatAppOfScreen(screenId: string | null): string | undefined {
  if (!screenId) return undefined;
  return Object.keys(CHAT_SCREENS).find((app) => CHAT_SCREENS[app] === screenId);
}

/** Notification clickData shape emitted by Messenger notify hooks. */
export interface ChatClickData {
  app: string;
  conversationId: number;
  address?: string;
  /** In-app tab to show first (Kiwitter: "messages"). */
  tab?: string;
}

/** Is the player looking at this conversation right now (phone open, unlocked, chat screen in front)? */
export function isViewingChat(s: RootState, app: string, conversationId: number): boolean {
  if (!s.phone.open || s.phone.lockState !== "unlocked" || s.phone.activeApp !== CHAT_SCREENS[app]) return false;
  return s.chat.apps[app]?.activeConversationId === conversationId;
}

/** Key of the conversation in front of the player, null when none. */
export function activeChatKey(s: RootState): string | null {
  const app = chatAppOfScreen(s.phone.activeApp);
  if (!app || !s.phone.open || s.phone.lockState !== "unlocked") return null;
  const id = s.chat.apps[app]?.activeConversationId ?? null;
  return id === null ? null : `${app}:${id}`;
}

export function isChatClickData(data: unknown): data is ChatClickData {
  const d = data as ChatClickData | null;
  return typeof d?.app === "string" && typeof d.conversationId === "number" && CHAT_SCREENS[d.app] !== undefined;
}
