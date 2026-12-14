import { Check, Send, SendHorizontal } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { useChatTheme } from "@/components/chat/useChatTheme";

interface ChatSendButtonProps {
  editing: boolean;
  disabled: boolean;
  onPress: () => void;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Round send button of the compose bar; a check while an own message is being edited. */
export default function ChatSendButton({ editing, disabled, onPress }: ChatSendButtonProps) {
  const lang = useLang();
  const { colors, input } = useChatTheme();
  return (
    <Tooltip label={lang(editing ? "UI_MSG_EDIT" : "UI_MSG_SEND")}>
      <button
        type="button"
        aria-label={lang(editing ? "UI_MSG_EDIT" : "UI_MSG_SEND")}
        onClick={onPress}
        disabled={disabled}
        className="flex shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-94 disabled:opacity-60"
        style={{ width: u(input.sendSize), height: u(input.sendSize), background: colors.sendBg, color: colors.sendIcon }}
      >
        {editing ? (
          <Check style={{ width: u(Math.min(24, input.sendSize * 0.55)) }} strokeWidth={2.2} />
        ) : input.sendIcon === "solid" ? (
          <SendHorizontal style={{ width: u(input.sendSize * 0.5) }} fill="currentColor" strokeWidth={1.6} />
        ) : (
          <Send className="w-[calc(var(--u)*22)]" strokeWidth={1.8} />
        )}
      </button>
    </Tooltip>
  );
}
