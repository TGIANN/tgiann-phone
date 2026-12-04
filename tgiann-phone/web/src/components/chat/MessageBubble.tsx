import { memo, useEffect, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import type { ChatMessage } from "@/types/phone";
import { useAnim } from "@/lib/anim";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLang } from "@/hooks/useLang";
import ChatMediaGrid from "@/components/chat/ChatMediaGrid";
import AttachmentCard from "@/components/chat/AttachmentCard";
import MoneyCard from "@/components/chat/MoneyCard";
import RemoteImage from "@/components/RemoteImage";
import MessageActions, { type MessageActionHandlers } from "@/components/chat/MessageActions";
import SenderAvatar from "@/components/chat/SenderAvatar";
import { useChatTheme } from "@/components/chat/useChatTheme";
import type { ChatTheme } from "@/components/chat/chatTheme";
import { bigEmojiSize } from "@lib-shared/text/bigEmoji";

interface MessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  /** First bubble of a sender streak, fully round; the rest get a clipped top corner. */
  firstOfGroup: boolean;
  /** Streak end: the time label (group mode), the tail and the sender avatar sit here. */
  showTime: boolean;
  /** Message arrived after the chat was opened, plays the pop-in enter. */
  animateIn: boolean;
  /** Latest own message the other side has seen ("Viewed" when the theme shows it). */
  viewed?: boolean;
  actions: MessageActionHandlers;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Bubbles that already played their pop-in; the virtual list remounts rows on scroll and they must not pop again. */
const popped = new Set<string>();

function bubbleRadius(theme: ChatTheme, own: boolean, firstOfGroup: boolean, lastOfGroup: boolean): CSSProperties {
  const { ownRadius, otherRadius, groupedCorner, bubbleTail } = theme.shape;
  const r = own ? ownRadius : otherRadius;
  const top = firstOfGroup ? r : groupedCorner;
  const bottom = bubbleTail && lastOfGroup ? groupedCorner : r;
  return own
    ? { borderRadius: u(r), borderTopRightRadius: u(top), borderBottomRightRadius: u(bottom) }
    : { borderRadius: u(r), borderTopLeftRadius: u(top), borderBottomLeftRadius: u(bottom) };
}

/** One chat bubble (Figma 239:4313): incoming left, outgoing right; colors and shapes come from the chat theme. */
function MessageBubble({ message, own, firstOfGroup, showTime, animateIn, viewed, actions }: MessageBubbleProps) {
  const anim = useAnim();
  const lang = useLang();
  const theme = useChatTheme();
  const popKey = `${message.id}:${message.time}`;
  const [pop] = useState(() => animateIn && !popped.has(popKey));
  useEffect(() => {
    if (!pop) return;
    if (popped.size > 500) popped.clear();
    popped.add(popKey);
  }, [pop, popKey]);
  const { colors, shape, bubble } = theme;
  const textStyle: CSSProperties = {
    ...(own ? { background: colors.ownBubble, color: colors.ownText } : { background: colors.otherBubble, color: colors.otherText }),
    maxWidth: u(shape.bubbleMaxWidth),
    paddingTop: u(bubble.padY),
    paddingBottom: u(bubble.padY),
    paddingLeft: u(bubble.padX),
    fontSize: u(bubble.fontSize),
    lineHeight: u(bubble.lineHeight),
    fontWeight: bubble.fontWeight,
  };
  const timeVisible = bubble.time === "each" || showTime;
  const showViewed = own && viewed === true && bubble.showViewed && !message.deleted;
  const avatarSlot = !own && bubble.showSenderAvatar;
  const emojiSize = bigEmojiSize(message.body);

  const column = (
    <div className={cn("flex min-w-0 flex-col", own ? "items-end" : "items-start")} style={{ gap: u(bubble.timeGap) }}>
      {message.deleted ? (
        <span className="italic opacity-70" style={{ ...textStyle, paddingRight: u(bubble.padX), borderRadius: u(own ? shape.ownRadius : shape.otherRadius) }}>
          {lang("UI_MSG_DELETED")}
        </span>
      ) : (
        <>
          {/* The menu button lives inside the topmost piece of the message (photo grid, card or text bubble) */}
          {message.media && message.media.length > 0 && (
            <div className="relative">
              <ChatMediaGrid urls={message.media} messageId={message.id} time={message.time} />
              {!message.attachment && !message.body && <MessageActions message={message} own={own} {...actions} />}
            </div>
          )}
          {message.attachment && (
            <div className="relative">
              {message.attachment.type === "money" ? (
                <MoneyCard message={message} card={message.attachment} own={own} />
              ) : message.attachment.type === "gif" || message.attachment.type === "sticker" ? (
                <RemoteImage
                  src={message.attachment.url}
                  className={message.attachment.type === "sticker" ? "block size-[calc(var(--u)*140)] object-contain" : "block w-[calc(var(--u)*220)] rounded-[calc(var(--u)*16)] object-cover"}
                />
              ) : (
                <AttachmentCard attachment={message.attachment} own={own} />
              )}
              {!message.body && <MessageActions message={message} own={own} {...actions} />}
            </div>
          )}
          {message.body && emojiSize > 0 ? (
            <span className="relative block select-text" style={{ fontSize: u(emojiSize), lineHeight: 1.15, paddingRight: u(30) }}>
              {message.body}
              <MessageActions message={message} own={own} {...actions} />
            </span>
          ) : message.body && (
            <span className="relative block break-words" style={{ ...textStyle, ...bubbleRadius(theme, own, firstOfGroup, showTime), paddingRight: u(bubble.padX + 18) }}>
              {message.body}
              <MessageActions message={message} own={own} {...actions} />
            </span>
          )}
        </>
      )}
      {(timeVisible || message.editedAt || showViewed) && (
        <span className="flex items-center gap-[calc(var(--u)*4)] px-[calc(var(--u)*4)]" style={{ color: colors.timestamp, fontSize: u(bubble.timeSize), lineHeight: u(bubble.timeSize + 4) }}>
          <span>
            {message.editedAt && !message.deleted ? `${lang("UI_MSG_EDITED")} · ` : ""}
            {formatClock(message.time)}
          </span>
          {showViewed && (
            <>
              <span className="size-[calc(var(--u)*2.5)] rounded-full" style={{ background: colors.timestamp }} />
              <span className="font-semibold">{lang("UI_MSG_VIEWED")}</span>
            </>
          )}
        </span>
      )}
    </div>
  );

  return (
    <motion.div
      {...(pop ? anim.bubbleIn : {})}
      className={cn("group relative flex", avatarSlot ? "flex-row items-end gap-[calc(var(--u)*8)]" : "flex-col", !avatarSlot && (own ? "items-end" : "items-start"))}
      style={{ paddingTop: u(bubble.rowPad), paddingBottom: u(bubble.rowPad) }}
    >
      {avatarSlot && <SenderAvatar address={message.sender} visible={showTime} />}
      {column}
    </motion.div>
  );
}

export default memo(MessageBubble);
