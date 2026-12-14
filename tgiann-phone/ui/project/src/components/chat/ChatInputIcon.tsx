import type { ReactNode } from "react";
import Tooltip from "@/components/Tooltip";
import { useChatTheme } from "@/components/chat/useChatTheme";

interface ChatInputIconProps {
  label: string;
  onPress: () => void;
  children: ReactNode;
  /** Highlighted (emoji panel open). */
  active?: boolean;
  emojiTrigger?: boolean;
}

/** Icon button inside the compose field: bare glyph, or a round chip when the theme gives one. */
export default function ChatInputIcon({ label, onPress, children, active, emojiTrigger }: ChatInputIconProps) {
  const { colors, input } = useChatTheme();
  const box = `calc(var(--u) * ${input.iconBox})`;
  return (
    <Tooltip label={label}>
      <button
        data-emoji-trigger={emojiTrigger ? "" : undefined}
        onClick={onPress}
        className="flex shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60 active:scale-90"
        style={{ width: box, height: box, background: colors.inputIconBg, color: active ? colors.accent : colors.inputIcon }}
      >
        {children}
      </button>
    </Tooltip>
  );
}
