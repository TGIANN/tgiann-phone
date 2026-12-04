import { useCallback, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CirclePlus, Image as ImageIcon, Images, Plus, Smile } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useEmojiPicker, type EmojiMediaKind } from "@/lib/emojiPicker";
import { cn } from "@/lib/utils";
import { useAnim } from "@/lib/anim";
import Tooltip from "@/components/Tooltip";
import AttachSheet, { type AttachActions } from "@/components/chat/AttachSheet";
import ChatVoiceRecorder from "@/components/chat/ChatVoiceRecorder";
import ChatEditBar from "@/components/chat/ChatEditBar";
import ChatInputIcon from "@/components/chat/ChatInputIcon";
import ChatSendButton from "@/components/chat/ChatSendButton";
import type { ChatVoiceRecorder as Recorder } from "@/components/chat/useChatVoiceRecorder";
import { useChatTheme } from "@/components/chat/useChatTheme";

interface ChatInputBarProps {
  /** Resolving false puts the text back into the input (send refused). */
  onSend: (body: string) => void | Promise<boolean>;
  /** Default: the theme's placeholder key. */
  placeholder?: string;
  /** Rewriting an own message: prefilled text, the send button confirms the edit. */
  editing?: { messageId: number; body: string } | null;
  onCancelEdit?: () => void;
  /** Gallery picker (also the plus panel's first tile). */
  onOpenPicker: () => void;
  attach: Omit<AttachActions, "onGallery" | "onGif" | "onSticker">;
  /** Sends a GIF, sticker or TGI Avatar card: adds those tabs to the emoji panel and the plus panel's GIF / sticker tiles. */
  onMediaCard?: (kind: EmojiMediaKind, url: string) => void;
  /** Voice message capture; while it runs the recorder row replaces the pill. */
  voice: Recorder;
  busy: boolean;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Bottom compose bar (Figma 239:4353): pill input, attach panel, send button; layout from the chat theme. */
export default function ChatInputBar({ onSend, editing, onCancelEdit, onOpenPicker, attach, onMediaCard, voice, busy, placeholder }: ChatInputBarProps) {
  const lang = useLang();
  const anim = useAnim();
  const { colors, shape, input } = useChatTheme();
  // Remounted by the parent (key) when an edit starts, so the initial text is the message
  const [text, setText] = useState(editing?.body ?? "");
  const [attachOpen, setAttachOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Emoji lands at the caret and the caret moves past it
  const insertEmoji = useCallback(
    (emoji: string) => {
      const el = inputRef.current;
      const start = el?.selectionStart ?? text.length;
      const end = el?.selectionEnd ?? start;
      setText((prev) => prev.slice(0, start) + emoji + prev.slice(end));
      requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        el.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    },
    [text.length]
  );
  const emojiPicker = useEmojiPicker(insertEmoji, onMediaCard);

  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setText("");
    const ok = await onSend(body);
    if (ok === false) setText((prev) => prev || body);
  };

  const sendInside = input.sendPlacement === "inside";
  const iconClass = { width: u(input.iconSize) };
  const emojiButton = (
    <ChatInputIcon key="emoji" label={lang("UI_MSG_EMOJI")} onPress={emojiPicker.toggle} active={emojiPicker.open} emojiTrigger>
      <Smile style={iconClass} strokeWidth={1.8} />
    </ChatInputIcon>
  );
  const galleryButton = (
    <ChatInputIcon key="gallery" label={lang("UI_ATT_GALLERY")} onPress={onOpenPicker}>
      {sendInside ? <ImageIcon style={iconClass} strokeWidth={1.8} /> : <Images style={iconClass} strokeWidth={1.8} />}
    </ChatInputIcon>
  );

  const sendButton = <ChatSendButton editing={Boolean(editing)} disabled={busy} onPress={() => void send()} />;
  const attachOutside = input.attachButton === "plus" && input.attachPlacement === "outside";
  const attachInside = input.attachButton === "plus" && !attachOutside;
  const showSend = input.sendVisibility === "always" || Boolean(editing) || text.trim() !== "";
  const insideTail = input.sendVisibility === "typing" ? (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={showSend ? "send" : "gallery"} {...anim.popIn} className="flex shrink-0">
        {showSend ? sendButton : galleryButton}
      </motion.span>
    </AnimatePresence>
  ) : (
    sendButton
  );

  const fieldInset = sendInside ? (input.fieldHeight - input.sendSize) / 2 : input.fieldPadX;
  const fieldStyle: CSSProperties = {
    height: u(input.fieldHeight),
    borderRadius: u(shape.inputRadius),
    paddingLeft: u(input.fieldPadX),
    paddingRight: u(fieldInset),
    gap: u(input.fieldGap),
    background: colors.inputBg,
  };

  return (
    <>
      {input.attachButton === "plus" && <AttachSheet
          open={attachOpen}
          onClose={() => setAttachOpen(false)}
          onGallery={onOpenPicker}
          onGif={onMediaCard ? () => emojiPicker.openAt("gif") : undefined}
          onSticker={onMediaCard ? () => emojiPicker.openAt("sticker") : undefined}
          {...attach}
        />}
      <div className="absolute inset-x-0 bottom-0 z-10" style={{ height: u(input.barHeight), background: colors.inputBar, boxShadow: `inset 0 1px 0 ${colors.inputBarBorder}` }}>
        {editing && <ChatEditBar onCancel={onCancelEdit} />}
        {voice.since !== null || voice.sending ? (
          <ChatVoiceRecorder recorder={voice} />
        ) : (
          <div className="flex items-center" style={{ paddingLeft: u(input.barPadX), paddingRight: u(input.barPadX), paddingTop: u(input.barPadTop), gap: u(attachOutside ? 8 : 16) }}>
            {attachOutside && (
              <Tooltip label={lang("UI_MSG_ATTACH")}>
                <button
                  type="button"
                  aria-label={lang("UI_MSG_ATTACH")}
                  onClick={() => setAttachOpen(true)}
                  className="flex shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92"
                  style={{ width: u(input.fieldHeight), height: u(input.fieldHeight), background: colors.attachBg, color: colors.attachIcon }}
                >
                  <Plus style={{ width: u(input.iconSize + 3) }} strokeWidth={2.2} />
                </button>
              </Tooltip>
            )}
            <div data-emoji-keep className="flex min-w-0 flex-1 items-center" style={fieldStyle}>
              {attachInside && (
                <ChatInputIcon label={lang("UI_MSG_ATTACH")} onPress={() => setAttachOpen(true)}>
                  <CirclePlus style={iconClass} strokeWidth={1.8} />
                </ChatInputIcon>
              )}
              <input
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void send();
                  e.stopPropagation();
                }}
                placeholder={placeholder ?? lang(input.placeholderKey)}
                className={cn("min-w-0 flex-1 bg-transparent outline-none", colors.placeholder === null ? "placeholder:opacity-60" : "placeholder:[color:var(--chat-ph)]")}
                style={{ color: colors.inputText, fontSize: u(input.fontSize), lineHeight: u(input.fontSize + 6), "--chat-ph": colors.placeholder ?? undefined } as CSSProperties}
              />
              {!sendInside ? [emojiButton, galleryButton] : input.sendVisibility === "typing" ? emojiButton : [galleryButton, emojiButton]}
              {sendInside && insideTail}
            </div>
            {!sendInside && sendButton}
          </div>
        )}
      </div>
    </>
  );
}
