import type { ChatTheme, ChatThemeOverride } from "@/components/chat/chatTheme";

interface DefaultArgs {
  dark: boolean;
  accent: string;
  blurFx: boolean;
  settings: { bg: string; card: string; text: string; muted: string };
}

export function defaultChatTheme({ dark, accent, blurFx, settings: s }: DefaultArgs): ChatTheme {
  return {
    colors: {
      bg: s.bg,
      headerBg: s.bg,
      headerBorder: "transparent",
      inputBarBorder: "transparent",
      headerText: dark ? "#ffffff" : "#111111",
      headerButton: dark ? "#323232" : "#e5e5e5",
      headerButtonText: dark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
      text: s.text,
      muted: s.muted,
      card: s.card,
      ownBubble: accent,
      ownText: "#ffffff",
      otherBubble: dark ? "#1f2228" : "#ffffff",
      otherText: s.text,
      timestamp: "#6b7280",
      divider: "#6b7280",
      inputBar: s.card,
      inputBg: dark ? "#0f1115" : "rgba(245,245,246,0.97)",
      inputText: s.text,
      placeholder: null,
      inputIcon: s.muted,
      inputIconBg: "transparent",
      attachBg: dark ? "#0f1115" : "rgba(245,245,246,0.97)",
      attachIcon: accent,
      accent,
      sendBg: accent,
      sendIcon: "#ffffff",
      unreadBadge: accent,
      unreadText: "#ffffff",
      onlineDot: "#34c759",
      rowName: s.text,
      rowPreview: "rgba(107,114,128,0.9)",
      rowTime: "#9ca3af",
      actionVeilOwn: "rgba(255,255,255,0.22)",
      actionVeilOther: dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
      actionIconOwn: "#ffffff",
      actionIconOther: dark ? "#ffffff" : "#1a1a1a",
      cardMutedOwn: "rgba(255,255,255,0.75)",
      cardMutedOther: s.muted,
      cardActionOwn: "rgba(255,255,255,0.18)",
      cardActionOther: s.bg,
      sheetBg: dark ? `rgba(31,34,40,${blurFx ? 0.85 : 0.97})` : `rgba(255,255,255,${blurFx ? 0.85 : 0.97})`,
      sheetTile: dark ? "#0f1115" : "#ffffff",
    },
    shape: { ownRadius: 20, otherRadius: 20, groupedCorner: 6, bubbleTail: false, bubbleMaxWidth: 280, mediaRadius: 16, cardRadius: 18, inputRadius: 9999 },
    header: { layout: "title", back: "chevron", height: 112 },
    row: {
      height: 80,
      avatarSize: 68,
      avatarInitial: 26,
      gap: 12,
      nameSize: 16,
      nameWeight: 500,
      previewSize: 14,
      previewLines: 1,
      timeSize: 14,
      timeFormat: "clock",
      showUnreadBadge: true,
      showOnlineDot: true,
    },
    bubble: { time: "group", timeSize: 12, showViewed: false, showSenderAvatar: false, fontSize: 16, lineHeight: 22, fontWeight: 400, padX: 16, padY: 8, rowPad: 2, timeGap: 4 },
    input: {
      placeholderKey: "UI_MSG_PLACEHOLDER",
      attachButton: "plus",
      attachPlacement: "inside",
      sendPlacement: "outside",
      sendIcon: "outline",
      sendVisibility: "always",
      barHeight: 100,
      barPadTop: 24,
      barPadX: 16,
      fieldHeight: 52,
      fieldPadX: 16,
      fieldGap: 8,
      fontSize: 14,
      iconBox: 24,
      iconSize: 20,
      sendSize: 52,
    },
  };
}

export function mergeChatTheme(base: ChatTheme, override: ChatThemeOverride | undefined): ChatTheme {
  if (!override) return base;
  return {
    colors: { ...base.colors, ...override.colors },
    shape: { ...base.shape, ...override.shape },
    header: { ...base.header, ...override.header },
    row: { ...base.row, ...override.row },
    bubble: { ...base.bubble, ...override.bubble },
    input: { ...base.input, ...override.input },
  };
}
