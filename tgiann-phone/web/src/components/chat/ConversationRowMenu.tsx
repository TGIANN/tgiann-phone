import { useState } from "react";
import { createPortal } from "react-dom";
import { faBell, faBellSlash, faCheckDouble, faEllipsis, faThumbtack, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import type { ChatConversation } from "@/types/phone";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { fetchNui } from "@/lib/nui";
import { markConversationRead, removeConversation, setConversationMuted, setConversationPinned } from "@/store/chatSlice";
import { FaIcon } from "@/components/ui/FaIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Dialog from "@/components/Dialog";
import { useChatAdapter } from "@/components/chat/ChatContext";
import { useChatApi } from "@/components/chat/useChatApi";
import { useChatTheme } from "@/components/chat/useChatTheme";

const HOUR = 60 * 60 * 1000;
const ICON = "size-[calc(var(--u)*15)]";

interface ConversationRowMenuProps {
  conversation: ChatConversation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A conversation row's menu (the "..." that shows on hover, or a right click on the row): pin, mark read, mute, delete. */
export default function ConversationRowMenu({ conversation, open, onOpenChange }: ConversationRowMenuProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { colors } = useChatTheme();
  const { app } = useChatAdapter();
  const api = useChatApi();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const conversationId = conversation.id;
  const muted = conversation.mutedUntil !== undefined;
  const prefs = (data: Record<string, unknown>) => fetchNui("chatPrefs", { app, conversationId, ...data }, { mockData: { ok: true } }).catch(() => {});

  const pin = () => {
    const pinned = !conversation.pinned;
    dispatch(setConversationPinned({ app, conversationId, pinned }));
    void prefs({ pinned });
  };
  const mute = (mutedUntil: number) => {
    dispatch(setConversationMuted({ app, conversationId, mutedUntil: mutedUntil === 0 ? undefined : mutedUntil }));
    void prefs({ mutedUntil });
  };
  const remove = () => {
    setConfirmDelete(false);
    dispatch(removeConversation({ app, conversationId }));
    void prefs({ clear: true, archived: true });
  };

  const screen = document.querySelector<HTMLElement>(".phone-screen");

  return (
    <>
      <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={lang("UI_MSG_ROW_MORE")}
            className="absolute top-1/2 right-0 flex size-[calc(var(--u)*30)] cursor-pointer -translate-y-1/2 scale-60 items-center justify-center rounded-full opacity-0 transition-[opacity,transform,translate,scale,rotate] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1/2 group-hover:scale-100 group-hover:opacity-100 data-[state=open]:-translate-y-1/2 data-[state=open]:scale-100 data-[state=open]:opacity-100"
            style={{ color: colors.rowName }}
          >
            <FaIcon icon={faEllipsis} className="size-[calc(var(--u)*18)]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" animated className="min-w-[calc(var(--u)*200)]">
          <DropdownMenuItem onSelect={pin}>
            <FaIcon icon={faThumbtack} className={ICON} />
            {lang(conversation.pinned ? "UI_MSG_UNPIN" : "UI_MSG_PIN")}
          </DropdownMenuItem>
          {conversation.unread > 0 && (
            <DropdownMenuItem
              onSelect={() => {
                dispatch(markConversationRead({ app, conversationId }));
                api.markRead(conversationId);
              }}
            >
              <FaIcon icon={faCheckDouble} className={ICON} />
              {lang("UI_MSG_MARK_READ")}
            </DropdownMenuItem>
          )}
          {muted ? (
            <DropdownMenuItem onSelect={() => mute(0)}>
              <FaIcon icon={faBell} className={ICON} />
              {lang("UI_MSG_MENU_UNMUTE")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FaIcon icon={faBellSlash} className={ICON} />
                {lang("UI_MSG_MENU_MUTE")}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={() => mute(Date.now() + HOUR)}>{lang("UI_MSG_MUTE_1H")}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => mute(Date.now() + 8 * HOUR)}>{lang("UI_MSG_MUTE_8H")}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => mute(-1)}>{lang("UI_MSG_MUTE_ALWAYS")}</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem danger onSelect={() => setConfirmDelete(true)}>
            <FaIcon icon={faTrashCan} className={ICON} />
            {lang("UI_MSG_DELETE_CHAT")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* The row lives in a moving virtual list: the alert renders on the phone screen */}
      {screen &&
        createPortal(
          <Dialog
            open={confirmDelete}
            title={lang("UI_MSG_DELETE_CHAT_TITLE")}
            message={lang("UI_MSG_DELETE_CHAT_TEXT")}
            onClose={() => setConfirmDelete(false)}
            actions={[
              { label: lang("UI_CANCEL"), onPress: () => setConfirmDelete(false) },
              { label: lang("UI_MSG_DELETE_CHAT"), onPress: remove, bold: true, danger: true },
            ]}
          />,
          screen
        )}
    </>
  );
}
