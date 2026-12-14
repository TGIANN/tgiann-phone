import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useAppDispatch } from "@/app/hooks";
import { closeChat } from "@/store/chatSlice";
import { useChatAdapter } from "@/components/chat/ChatContext";
import type { ChatRow } from "@/components/chat/chatRows";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { formatChatDivider } from "@/lib/format";
import Dialog from "@/components/Dialog";
import VirtualList from "@/components/VirtualList";
import { useScrollEdge } from "@/components/useScrollEdge";
import ChatHeader from "@/components/chat/ChatHeader";
import type { ChatHeaderTitle } from "@/components/chat/ChatHeaderBar";
import ChatNewPill from "@/components/chat/ChatNewPill";
import ChatInputBar from "@/components/chat/ChatInputBar";
import MessageBubble from "@/components/chat/MessageBubble";
import ChatPickSheets, { type ChatPickState } from "@/components/chat/ChatPickSheets";
import { useChatThread } from "@/components/chat/useChatThread";
import { useChatTheme } from "@/components/chat/useChatTheme";
import { useChatVoiceRecorder } from "@/components/chat/useChatVoiceRecorder";
import { useResolveAddresses } from "@/components/chat/useResolveAddresses";
import { useBannerInset } from "@/components/chat/useBannerInset";
import type { ChatMessage } from "@/types/phone";
import { chatLocationOf } from "@/components/chat/chatLocation";
import MoneySheet from "@/components/chat/MoneySheet";
import { sendMoneyCard } from "@/lib/chatMoney";
import { openEmojiPicker, type EmojiMediaKind } from "@/lib/emojiPicker";

interface ChatViewProps {
  /** App-specific buttons on the right of the header (call, more...). */
  headerActions?: ReactNode;
  /** "bar" header: custom name node and tap target (Kiwitter: badges, open profile). */
  headerTitle?: ChatHeaderTitle;
  /** Pinned under the header, above the messages (Kiwitter: message request bar). */
  banner?: ReactNode;
  /** Default: the theme's placeholder key. */
  inputPlaceholder?: string;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Open chat screen (Figma 239:4286): bubbles, day dividers, compose bar.
 *  Shared by every messaging app through the ChatProvider adapter; the look comes
 *  from the adapter's chat theme. The thread is a bottom-anchored virtual list:
 *  the newest page loads first, older pages stream in above as the player scrolls up. */
export default function ChatView({ headerActions, headerTitle, banner, inputPlaceholder }: ChatViewProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const anim = useAnim();
  const { app, useDisplayName, useAvatar, texts } = useChatAdapter();
  const { colors, header, input } = useChatTheme();
  const chat = useChatThread();
  const name = useDisplayName(chat.address);
  const avatar = useAvatar(chat.address);
  const [pick, setPick] = useState<ChatPickState | null>(null);
  const [moneyOpen, setMoneyOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const edge = useScrollEdge(chat.conversationId ?? chat.draftAddress);
  const { rootRef: chatRootRef, bannerRef, inset: bannerInset } = useBannerInset(Boolean(banner));
  useResolveAddresses(useMemo(() => (chat.address ? [chat.address] : []), [chat.address]));

  const messageActions = {
    onEdit: chat.startEdit,
    onReplace: (message: ChatMessage) => {
      const type = message.attachment?.type;
      if (type === "gif" || type === "sticker") {
        openEmojiPicker(null, { onMedia: (kind, url) => chat.replaceCard(message.id, { type: kind, url }), tab: type });
        return;
      }
      const kind = chatLocationOf(message.attachment) ? "location" : type === "note" || type === "voice" ? type : "contact";
      setPick({ kind, replace: message.id });
    },
    onDelete: chat.remove,
  };

  const voiceRecorder = useChatVoiceRecorder((attachment) => void chat.send({ attachment }));

  const onScroll = (e: React.UIEvent<HTMLElement>) => {
    edge.onScroll(e);
    setScrolled(e.currentTarget.scrollTop > 40);
  };

  const renderRow = (row: ChatRow) => {
    if (row.kind === "intro") {
      return (
        <p className="pt-[calc(var(--u)*14)] text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)]" style={{ color: colors.divider }}>
          {texts.textingWith?.(row.address)}
        </p>
      );
    }
    if (row.kind === "divider") {
      return (
        <p className="py-[calc(var(--u)*10)] text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)]" style={{ color: colors.divider }}>
          {formatChatDivider(row.time)}
        </p>
      );
    }
    return (
      <MessageBubble
        message={row.message}
        own={row.own}
        firstOfGroup={row.firstOfGroup}
        showTime={row.showTime}
        animateIn={row.animateIn}
        viewed={row.message.id === chat.viewedId}
        actions={messageActions}
      />
    );
  };

  const open = (kind: ChatPickState["kind"]) => () => setPick({ kind, replace: null });
  const sendMediaCard = useCallback((kind: EmojiMediaKind, url: string) => void chat.send({ attachment: { type: kind, url } }), [chat]);

  return (
    <div ref={chatRootRef} className="absolute inset-0" style={{ background: colors.bg }}>
      <ChatHeader address={chat.address} name={name} avatar={avatar} scrolled={scrolled} edge={edge} onBack={() => dispatch(closeChat({ app }))} actions={headerActions} title={headerTitle} />
      {banner && (
        <div ref={bannerRef} className="absolute inset-x-[calc(var(--u)*16)] z-10" style={{ top: u(header.height) }}>
          {banner}
        </div>
      )}

      <div className="absolute inset-x-0 top-0" style={{ bottom: u(input.barHeight) }}>
        <VirtualList
          items={chat.rows}
          estimateSize={44}
          paddingStart={header.height + (bannerInset > 0 ? bannerInset + 12 : 0)}
          paddingEnd={12}
          overscan={6}
          anchor="end"
          getItemKey={(row) => row.key}
          onLoadMore={chat.loadOlder}
          loadMoreAt="start"
          hasMore={chat.thread?.hasMore === true}
          loading={chat.loadingMore || !chat.thread?.loaded}
          scrollToEndRef={chat.scrollToEndRef}
          onAtEndChange={chat.onAtEndChange}
          onScroll={onScroll}
          renderItem={renderRow}
          empty={
            <p className="pt-[calc(var(--u)*230)] text-center text-[calc(var(--u)*14)]" style={{ color: colors.muted }}>
              {lang("UI_MSG_EMPTY")}
            </p>
          }
          className="absolute inset-0 px-[calc(var(--u)*16)]"
        />
      </div>

      <ChatNewPill visible={!chat.atEnd} unseen={chat.unseen} onPress={() => chat.scrollToEndRef.current?.(anim.dur(1) > 0 ? "smooth" : "auto")} />

      <ChatInputBar
        key={chat.editing?.messageId ?? "compose"}
        editing={chat.editing}
        onCancelEdit={chat.cancelEdit}
        onSend={(body) => (chat.editing ? chat.submitEdit(body) : chat.send({ body }))}
        placeholder={inputPlaceholder}
        onOpenPicker={open("media")}
        attach={{ onCamera: chat.shootPhoto, onContact: open("contact"), onNote: open("note"), onVoice: open("voice"), onRecord: voiceRecorder.start, onLocation: open("location"), onMoney: () => setMoneyOpen(true) }}
        onMediaCard={sendMediaCard}
        voice={voiceRecorder}
        busy={chat.busy}
      />
      <ChatPickSheets
        pick={pick}
        onClose={() => setPick(null)}
        onMedia={(media) => void chat.send({ media })}
        onCard={(attachment, replace) => (replace !== null ? chat.replaceCard(replace, attachment) : void chat.send({ attachment }))}
      />

      <MoneySheet
        open={moneyOpen}
        onClose={() => setMoneyOpen(false)}
        onSubmit={(mode, amount, note) =>
          sendMoneyCard(app, { conversationId: chat.conversationId ?? undefined, to: chat.conversationId === null ? (chat.draftAddress ?? undefined) : undefined, mode, amount, note: note || undefined })
        }
      />

      <Dialog
        open={chat.error !== null}
        title={name}
        message={chat.error ?? ""}
        onClose={() => chat.setError(null)}
        actions={[{ label: lang("UI_OK"), onPress: () => chat.setError(null), bold: true }]}
      />
    </div>
  );
}
