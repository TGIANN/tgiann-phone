import { useState, type ReactNode } from "react";
import { useAppDispatch } from "@/app/hooks";
import { openDraft, setStartChatOpen } from "@/store/chatSlice";
import { useChatAdapter, useChatApp } from "@/components/chat/ChatContext";
import { useLang } from "@/hooks/useLang";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";

/** Someone the app can start a chat with (a contact, a follower...). */
export interface StartChatTarget {
  id: number | string;
  address: string;
  name: string;
  avatarUrl?: string;
}

interface StartChatSheetProps {
  title: string;
  targets: StartChatTarget[];
  /** Free address input above the list; omit when the app only chats with known targets. */
  addressInput?: {
    placeholder: string;
    icon: ReactNode;
    /** Typed text → address, or null while it is not sendable yet. */
    parse: (text: string) => string | null;
    /** Restricts what can be typed (digits only etc.). */
    sanitize?: (text: string) => string;
    inputMode?: "tel" | "text" | "email";
  };
  emptyText: string;
}

/** New chat sheet: pick a target or type a raw address. */
export default function StartChatSheet({ title, targets, addressInput, emptyText }: StartChatSheetProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const { app } = useChatAdapter();
  const open = useChatApp().startChatOpen;
  const [text, setText] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const edge = useScrollEdge(open);

  const close = () => dispatch(setStartChatOpen({ app, open: false }));
  const parsed = addressInput ? addressInput.parse(text) : null;
  const start = (address: string) => dispatch(openDraft({ app, address }));

  const onListScroll = (e: React.UIEvent<HTMLElement>) => {
    edge.onScroll(e);
    setScrolled(e.currentTarget.scrollTop > 30);
  };

  return (
    <Sheet open={open} onClose={close} height={520}>
            {/* Shared scroll-edge kit, sheet-sized: soft dim + compact inline title.
                The list scrolls under it from the very top, no hard clipping edge. */}
            <ScrollEdgeHeader
              dimRef={edge.dimRef}
              titleRef={edge.titleRef}
              bg={t.card}
              color={t.text}
              title={title}
              titleTop={22}
              height={addressInput ? 132 : 70}
              maxAlpha={0.969}
              className="rounded-t-[calc(var(--u)*24)]"
            />
            <p
              className={cn(
                "pointer-events-none absolute inset-x-0 top-[calc(var(--u)*20)] z-20 text-center text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold transition-opacity duration-200",
                scrolled && "opacity-0"
              )}
              style={{ color: t.text }}
            >
              {title}
            </p>
            {addressInput && (
              <div
                className={cn(
                  "absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*54)] z-20 flex h-[calc(var(--u)*48)] items-center gap-[calc(var(--u)*8)] rounded-full border px-[calc(var(--u)*16)] transition-opacity duration-200",
                  scrolled && "pointer-events-none opacity-0"
                )}
                style={{ borderColor: t.divider, background: t.card }}
              >
                <span className="flex shrink-0 items-center" style={{ color: t.muted }}>
                  {addressInput.icon}
                </span>
                <input
                  value={text}
                  inputMode={addressInput.inputMode ?? "text"}
                  onChange={(e) => setText(addressInput.sanitize ? addressInput.sanitize(e.target.value) : e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && parsed) start(parsed);
                    e.stopPropagation();
                  }}
                  placeholder={addressInput.placeholder}
                  className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none placeholder:opacity-60"
                  style={{ color: t.text }}
                />
                <button
                  onClick={() => parsed && start(parsed)}
                  disabled={!parsed}
                  className="cursor-pointer text-[calc(var(--u)*14)] font-medium text-[#0089ff] transition duration-150 hover:opacity-70 active:opacity-50 disabled:cursor-default disabled:opacity-40"
                >
                  {lang("UI_MSG_START_CHAT")}
                </button>
              </div>
            )}
            <VirtualList
              items={targets}
              estimateSize={52}
              paddingStart={addressInput ? 118 : 60}
              paddingEnd={20}
              onScroll={onListScroll}
              getItemKey={(target) => target.id}
              renderItem={(target, i) => (
                <div className="relative">
                  <button
                    onClick={() => start(target.address)}
                    className="flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center gap-[calc(var(--u)*8)] transition duration-150 active:opacity-60"
                  >
                    <Avatar src={target.avatarUrl} name={target.name} initialSize={15} className="size-[calc(var(--u)*32)] shrink-0" />
                    <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
                      {target.name}
                    </span>
                  </button>
                  {i < targets.length - 1 && (
                    <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*40)] right-0 h-px" style={{ background: t.divider }} />
                  )}
                </div>
              )}
              empty={
                <p className="pt-[calc(var(--u)*160)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
                  {emptyText}
                </p>
              }
              className="absolute inset-0 px-[calc(var(--u)*16)]"
            />
    </Sheet>
  );
}
