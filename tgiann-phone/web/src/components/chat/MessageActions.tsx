import { useState } from "react";
import { Copy, MoreHorizontal, PenLine, RefreshCw, Trash2, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ChatMessage } from "@/types/phone";
import { useChatTheme } from "@/components/chat/useChatTheme";

export interface MessageActionHandlers {
  onEdit: (message: ChatMessage) => void;
  onReplace: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
}

interface MessageActionsProps extends MessageActionHandlers {
  message: ChatMessage;
  own: boolean;
}

/** Small "…" button inside the bubble's top-right corner (hover) opening the
 *  message menu: own text → Edit / Delete, own card → Replace / Delete, any
 *  text → Copy. The menu is a portaled dropdown, so it floats above later
 *  rows and the input bar and flips up when the bubble is near the bottom. */
export default function MessageActions({ message, own, onEdit, onReplace, onDelete }: MessageActionsProps) {
  const lang = useLang();
  const { colors } = useChatTheme();
  const [open, setOpen] = useState(false);

  const items: { icon: LucideIcon; label: string; onPress: () => void; danger?: boolean }[] = [];
  if (message.body) items.push({ icon: Copy, label: lang("UI_MSG_COPY"), onPress: () => copyText(message.body ?? "") });
  if (own && message.body) items.push({ icon: PenLine, label: lang("UI_MSG_EDIT"), onPress: () => onEdit(message) });
  // Money cards are payment records: no swapping, no removing
  const money = message.attachment?.type === "money";
  if (own && message.attachment && !money) items.push({ icon: RefreshCw, label: lang("UI_MSG_REPLACE"), onPress: () => onReplace(message) });
  if (own && !money) items.push({ icon: Trash2, label: lang("UI_MSG_DELETE"), onPress: () => onDelete(message), danger: true });
  if (items.length === 0) return null;

  const veil = own ? colors.actionVeilOwn : colors.actionVeilOther;
  const veilText = own ? colors.actionIconOwn : colors.actionIconOther;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "absolute right-[calc(var(--u)*6)] top-[calc(var(--u)*6)] z-10 flex size-[calc(var(--u)*22)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-125 active:scale-90",
            open ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}
          style={{ background: veil, color: veilText }}
        >
          <MoreHorizontal className="w-[calc(var(--u)*13)]" strokeWidth={2.2} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onKeyDown={(e) => e.stopPropagation()}>
        {items.map(({ icon: Icon, label, onPress, danger }) => (
          <DropdownMenuItem key={label} danger={danger} onSelect={onPress}>
            <Icon strokeWidth={1.9} />
            <span className="whitespace-nowrap">{label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
