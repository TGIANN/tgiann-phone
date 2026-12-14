import { useState } from "react";
import { faBan, faBell, faBellSlash, faUserPlus, faUser } from "@fortawesome/free-solid-svg-icons";
import { MoreVertical } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { fetchNui } from "@/lib/nui";
import { openApp } from "@/store/phoneSlice";
import { openContactEditorWith, setContactDetail } from "@/store/contactsSlice";
import { setNumberBlocked } from "@/store/callsSlice";
import { closeChat, removeConversation, setConversationMuted } from "@/store/chatSlice";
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
import GlassButton from "@/components/GlassButton";
import Dialog from "@/components/Dialog";
import { useChatApp } from "@/components/chat/ChatContext";

const APP = "sms";
const HOUR = 60 * 60 * 1000;

/** Open chat's ⋮ menu: the contact card, mute for a while, block the number and drop the chat. */
export default function SmsChatMenu({ address, dark }: { address: string; dark: boolean }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { activeConversationId, conversations } = useChatApp();
  const contact = useAppSelector((s) => s.contacts.contacts.find((c) => c.number === address));
  const conversation = conversations.find((c) => c.id === activeConversationId);
  const muted = conversation?.mutedUntil !== undefined;
  const [confirmBlock, setConfirmBlock] = useState(false);

  const openContact = () => {
    if (contact) dispatch(setContactDetail(contact.id));
    else dispatch(openContactEditorWith({ name: "", number: address }));
    dispatch(openApp("phone"));
  };

  const mute = (mutedUntil: number) => {
    if (activeConversationId === null) return;
    dispatch(setConversationMuted({ app: APP, conversationId: activeConversationId, mutedUntil: mutedUntil === 0 ? undefined : mutedUntil }));
    fetchNui("chatPrefs", { app: APP, conversationId: activeConversationId, mutedUntil }, { mockData: { ok: true } }).catch(() => {});
  };

  const block = () => {
    setConfirmBlock(false);
    dispatch(setNumberBlocked({ number: address, blocked: true }));
    fetchNui("callBlock", { number: address, blocked: true }, { mockData: true }).catch(() => {});
    if (activeConversationId !== null) {
      fetchNui("chatPrefs", { app: APP, conversationId: activeConversationId, clear: true, archived: true }, { mockData: { ok: true } }).catch(() => {});
      dispatch(removeConversation({ app: APP, conversationId: activeConversationId }));
    }
    dispatch(closeChat({ app: APP }));
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <span className="inline-flex">
            <GlassButton variant={dark ? "glass" : "white"}>
              <MoreVertical className="w-[calc(var(--u)*22)]" strokeWidth={2} />
            </GlassButton>
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" animated className="min-w-[calc(var(--u)*210)]">
          <DropdownMenuItem onSelect={openContact}>
            <FaIcon icon={contact ? faUser : faUserPlus} className="size-[calc(var(--u)*15)]" />
            {lang(contact ? "UI_MSG_MENU_VIEW_CONTACT" : "UI_MSG_MENU_ADD_CONTACT")}
          </DropdownMenuItem>
          {activeConversationId !== null &&
            (muted ? (
              <DropdownMenuItem onSelect={() => mute(0)}>
                <FaIcon icon={faBell} className="size-[calc(var(--u)*15)]" />
                {lang("UI_MSG_MENU_UNMUTE")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <FaIcon icon={faBellSlash} className="size-[calc(var(--u)*15)]" />
                  {lang("UI_MSG_MENU_MUTE")}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onSelect={() => mute(Date.now() + HOUR)}>{lang("UI_MSG_MUTE_1H")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => mute(Date.now() + 8 * HOUR)}>{lang("UI_MSG_MUTE_8H")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => mute(-1)}>{lang("UI_MSG_MUTE_ALWAYS")}</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem danger onSelect={() => setConfirmBlock(true)}>
            <FaIcon icon={faBan} className="size-[calc(var(--u)*15)]" />
            {lang("UI_MSG_MENU_BLOCK")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={confirmBlock}
        title={lang("UI_MSG_BLOCK_TITLE")}
        message={lang("UI_MSG_BLOCK_TEXT")}
        onClose={() => setConfirmBlock(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirmBlock(false) },
          { label: lang("UI_MSG_MENU_BLOCK"), onPress: block, bold: true, danger: true },
        ]}
      />
    </>
  );
}
