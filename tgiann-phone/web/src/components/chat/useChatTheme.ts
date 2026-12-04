import { useContext } from "react";
import { useAppSelector } from "@/app/hooks";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { CHAT_DEFAULT_ACCENT, ChatAdapterContext } from "@/components/chat/ChatContext";
import type { ChatTheme } from "@/components/chat/chatTheme";
import { defaultChatTheme, mergeChatTheme } from "@/components/chat/chatThemeDefaults";

/** Resolved chat look for the current phone theme: the adapter's override over the defaults (defaults outside a ChatProvider too). */
export function useChatTheme(): ChatTheme {
  const adapter = useContext(ChatAdapterContext);
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const blurFx = useBlurFx();
  const settings = useSettingsTheme();
  const override = typeof adapter?.theme === "function" ? adapter.theme(dark) : adapter?.theme;
  const accent = override?.colors?.accent ?? adapter?.accent ?? CHAT_DEFAULT_ACCENT;
  return mergeChatTheme(defaultChatTheme({ dark, accent, blurFx, settings }), override);
}

const NEVER_ONLINE = () => false;

/** Online state of an address through the adapter (false when the app does not track it). */
export function useChatOnline(address: string): boolean {
  const adapter = useContext(ChatAdapterContext);
  return (adapter?.useOnline ?? NEVER_ONLINE)(address);
}
