import { memo, useState, type ReactNode } from "react";
import { faThumbtack } from "@fortawesome/free-solid-svg-icons";
import type { ChatConversation } from "@/types/phone";
import { useAppDispatch } from "@/app/hooks";
import { openConversation } from "@/store/chatSlice";
import { useChatAdapter } from "@/components/chat/ChatContext";
import { useLang } from "@/hooks/useLang";
import { formatCallTime } from "@/lib/format";
import Avatar from "@/components/Avatar";
import OnlineDot from "@/components/chat/OnlineDot";
import { useChatOnline, useChatTheme } from "@/components/chat/useChatTheme";
import { formatRowDate, useConversationPreview } from "@/components/chat/conversationPreview";
import { FaIcon } from "@/components/ui/FaIcon";
import ConversationRowMenu from "@/components/chat/ConversationRowMenu";

const u = (n: number) => `calc(var(--u) * ${n})`;
// Time, pin and unread badge step aside while the row's "..." is shown
const META =
  "origin-right transition-[opacity,transform,translate,scale,rotate] duration-200 ease-out group-hover:opacity-0 group-hover:scale-85 group-data-[menu=open]:opacity-0 group-data-[menu=open]:scale-85";

/** One conversation row (Figma 239:5061): avatar, name, preview, time + unread; sizes and colors from the chat theme. */
function ConversationRow({ conversation }: { conversation: ChatConversation }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { colors, row } = useChatTheme();
  const { app, useDisplayName, useAvatar } = useChatAdapter();
  const name = useDisplayName(conversation.address);
  const avatar = useAvatar(conversation.address);
  const online = useChatOnline(conversation.address) && row.showOnlineDot;
  const preview = useConversationPreview(conversation.lastMessage);
  const time = row.timeFormat === "date" ? formatRowDate(conversation.time) : formatCallTime(conversation.time, lang("UI_YESTERDAY"));
  const unread = row.showUnreadBadge && conversation.unread > 0;
  const stacked = row.previewLines === 2;
  const [menuOpen, setMenuOpen] = useState(false);
  const pin = conversation.pinned && <FaIcon icon={faThumbtack} className="size-[calc(var(--u)*11)] shrink-0" style={{ color: colors.rowTime }} />;
  // Hover shows the row's "..." menu; a right click opens the same menu
  const shell = (button: ReactNode) => (
    <div
      className="group relative"
      data-menu={menuOpen ? "open" : undefined}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen(true);
      }}
    >
      {button}
      <ConversationRowMenu conversation={conversation} open={menuOpen} onOpenChange={setMenuOpen} />
    </div>
  );

  const avatarNode = (
    <span className="relative shrink-0" style={{ width: u(row.avatarSize), height: u(row.avatarSize) }}>
      <Avatar src={avatar} name={name} initialSize={row.avatarInitial} className="size-full" />
      {online && <OnlineDot size={row.avatarSize * 0.2} ring={colors.bg} />}
    </span>
  );
  const badge = unread && (
    <span className="rounded-full px-[calc(var(--u)*12)] py-[calc(var(--u)*2)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ background: colors.unreadBadge, color: colors.unreadText }}>
      {conversation.unread}
    </span>
  );

  if (stacked) {
    return shell(
      <button
        data-chat-row
        onClick={() => dispatch(openConversation({ app, conversationId: conversation.id }))}
        className="flex w-full cursor-pointer items-center text-left transition duration-150 active:opacity-60"
        style={{ height: u(row.height), gap: u(row.gap) }}
      >
        {avatarNode}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-[calc(var(--u)*8)]">
            <span className="min-w-0 flex-1 truncate" style={{ color: colors.rowName, fontSize: u(row.nameSize), lineHeight: u(row.nameSize + 5), fontWeight: row.nameWeight }}>
              {name}
            </span>
            <span className={`flex shrink-0 items-center gap-[calc(var(--u)*8)] ${META}`} style={{ color: colors.rowTime, fontSize: u(row.timeSize), lineHeight: u(row.timeSize + 5) }}>
              {pin}
              {time}
            </span>
          </div>
          <div className="flex items-end gap-[calc(var(--u)*8)]">
            <span className="line-clamp-2 min-w-0 flex-1 break-words font-medium" style={{ color: colors.rowPreview, fontSize: u(row.previewSize), lineHeight: u(row.previewSize + 3) }}>
              {preview}
            </span>
            {unread && (
              <span className={`flex h-[calc(var(--u)*18)] min-w-[calc(var(--u)*18)] shrink-0 items-center justify-center rounded-full px-[calc(var(--u)*5)] text-[calc(var(--u)*11)] font-semibold ${META}`} style={{ background: colors.unreadBadge, color: colors.unreadText }}>
                {conversation.unread}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  return shell(
    <button
      data-chat-row
      onClick={() => dispatch(openConversation({ app, conversationId: conversation.id }))}
      className="flex w-full cursor-pointer items-center justify-between transition duration-150 active:opacity-60"
      style={{ height: u(row.height) }}
    >
      <div className="flex min-w-0 items-center" style={{ gap: u(row.gap) }}>
        {avatarNode}
        <div className="flex min-w-0 flex-col items-start">
          <span className="max-w-[calc(var(--u)*184)] truncate" style={{ color: colors.rowName, fontSize: u(row.nameSize), lineHeight: u(row.nameSize + 6), fontWeight: row.nameWeight }}>
            {name}
          </span>
          <span className="max-w-[calc(var(--u)*184)] truncate" style={{ color: colors.rowPreview, fontSize: u(row.previewSize), lineHeight: u(row.previewSize + 6) }}>
            {preview}
          </span>
        </div>
      </div>
      <div className={`flex shrink-0 flex-col items-end gap-[calc(var(--u)*1)] ${META}`}>
        <span className="flex items-center gap-[calc(var(--u)*4)]" style={{ color: colors.rowTime, fontSize: u(row.timeSize), lineHeight: u(row.timeSize + 6) }}>
          {pin}
          {time}
        </span>
        {badge}
      </div>
    </button>
  );
}

export default memo(ConversationRow);
