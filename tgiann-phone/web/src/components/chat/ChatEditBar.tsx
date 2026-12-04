import { PenLine, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { useChatTheme } from "@/components/chat/useChatTheme";

/** Strip above the compose field while an own message is being rewritten. */
export default function ChatEditBar({ onCancel }: { onCancel?: () => void }) {
  const lang = useLang();
  const { colors } = useChatTheme();
  return (
    <div
      className="absolute inset-x-[calc(var(--u)*16)] -top-[calc(var(--u)*36)] flex h-[calc(var(--u)*32)] items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*12)]"
      style={{ background: colors.card, color: colors.text }}
    >
      <PenLine className="w-[calc(var(--u)*14)] shrink-0" style={{ color: colors.accent }} strokeWidth={2} />
      <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*13)]">{lang("UI_MSG_EDITING")}</span>
      <Tooltip label={lang("UI_CANCEL")}>
        <button
          onClick={onCancel}
          className="flex size-[calc(var(--u)*22)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60"
          style={{ color: colors.muted }}
        >
          <X className="w-[calc(var(--u)*14)]" strokeWidth={2.2} />
        </button>
      </Tooltip>
    </div>
  );
}
