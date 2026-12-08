import { useEffect, useMemo, useRef, useState } from "react";
import {
  Phone,
  Search,
  X,
} from "lucide-react";
import { faPenToSquare } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useAppDispatch, useAppSelector, usePhoneNumberCheck } from "@/app/hooks";
import { setStartChatOpen } from "@/store/chatSlice";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import GlassButton from "@/components/GlassButton";
import NavStack from "@/components/nav/NavStack";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import NoSimView from "@/components/apps/phone/NoSimView";
import { useChatApp } from "@/components/chat/ChatContext";
import ChatProvider from "@/components/chat/ChatProvider";
import ConversationList from "@/components/chat/ConversationList";
import ChatView from "@/components/chat/ChatView";
import StartChatSheet from "@/components/chat/StartChatSheet";
import { buildSmsAdapter } from "@/components/apps/messages/smsAdapter";
import { LINE_CHAT_ADAPTER } from "@/components/apps/messages/lineAdapter";
import Segmented, { type SegmentedTheme } from "@/components/common/Segmented";
import { startCall } from "@/lib/call";

import { TgiGlass } from "@/components/glass/TgiGlass";
import SmsChatMenu from "@/components/apps/messages/SmsChatMenu";

/** Native Messages app (Figma 239:5029): the sms Messenger composed from the shared chat kit. */
export default function MessagesApp() {
  const lang = useLang();
  const t = useSettingsTheme();
  const noSim = useAppSelector(
    (s) => s.phone.simEnabled && !s.phone.phoneNumber,
  );
  const adapter = useMemo(() => buildSmsAdapter(lang), [lang]);
  const line = useAppSelector((s) => s.phone.lineInbox);
  // A line notification tap opens its chat: the line tab comes to the front
  const lineChatOpen = useAppSelector((s) => s.chat.apps.smsline?.activeConversationId != null);
  const [tab, setTab] = useState<"personal" | "line">(lineChatOpen ? "line" : "personal");
  const [seenLineChat, setSeenLineChat] = useState(lineChatOpen);
  if (lineChatOpen !== seenLineChat) {
    setSeenLineChat(lineChatOpen);
    if (lineChatOpen) setTab("line");
  }
  const onLine = line !== null && tab === "line";
  const tabs = line ? { value: tab, label: line.label, onChange: setTab } : undefined;

  if (noSim) {
    return (
      <div className="absolute inset-0" style={{ background: t.bg }}>
        <NoSimView />
      </div>
    );
  }

  return (
    <ChatProvider key={onLine ? "line" : "sms"} adapter={onLine ? LINE_CHAT_ADAPTER : adapter}>
      <MessagesHome line={onLine} tabs={tabs} />
    </ChatProvider>
  );
}

interface MessagesTabs {
  value: "personal" | "line";
  /** The job line's name (second tab). */
  label: string;
  onChange: (value: "personal" | "line") => void;
}

/** `line`: the job line inbox, answered as the line (no new chats, no calls, no contact menu). */
function MessagesHome({ line, tabs }: { line: boolean; tabs?: MessagesTabs }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const blurFx = useBlurFx();
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const isNumber = usePhoneNumberCheck();
  const { activeConversationId, draftAddress, conversations } = useChatApp();
  const chatOpen = activeConversationId !== null || draftAddress !== null;
  const chatAddress =
    conversations.find((c) => c.id === activeConversationId)?.address ??
    draftAddress;
  const profileName = useAppSelector((s) => s.settings.profileName);
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const accountEmail = useAppSelector((s) => s.phone.accountEmail);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, { wait: 250 });
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const query = debouncedSearch.trim().toLowerCase();
  const edge = useScrollEdge(`${searchOpen}|${query}`);

  useEffect(() => {
    if (scrollElRef.current) scrollElRef.current.scrollTop = 0;
  }, [searchOpen, query]);

  const displayNames = useMemo(
    () => Object.fromEntries(contacts.map((c) => [c.number, c.name])),
    [contacts],
  );
  const targets = useMemo(
    () =>
      contacts.map((c) => ({
        id: c.id,
        address: c.number,
        name: c.name,
        avatarUrl: c.avatarUrl,
      })),
    [contacts],
  );

  const onListScroll = (e: React.UIEvent<HTMLElement>) => {
    edge.onScroll(e);
    setScrolled(e.currentTarget.scrollTop > 40);
  };

  const segmentedTheme: SegmentedTheme = {
    track: dark ? "#1f2228" : "#e9e9eb",
    thumb: dark ? "#3a3d44" : "#ffffff",
    text: t.muted,
    activeText: t.text,
  };
  const listTop = tabs ? 176 : 132;

  const chatScreen = chatOpen
    ? [
        {
          key: "chatview",
          node: (
            <ChatView
              headerActions={
                line ? undefined : <>
                  <GlassButton
                    variant={dark ? "glass" : "white"}
                    onPress={() => chatAddress && void startCall(chatAddress)}
                  >
                    <Phone
                      className="w-[calc(var(--u)*20)]"
                      strokeWidth={1.8}
                    />
                  </GlassButton>
                  {chatAddress && <SmsChatMenu address={chatAddress} dark={dark} />}
                </>
              }
            />
          ),
        },
      ]
    : [];

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: t.bg }}
    >
      <NavStack screens={chatScreen}>
        {searchOpen ? (
          <div
            className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*62)] z-20 flex h-[calc(var(--u)*44)] items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*14)]"
            style={{ background: dark ? "#1f2228" : "#ffffff" }}
          >
            <Search
              className="w-[calc(var(--u)*18)] shrink-0"
              style={{ color: t.muted }}
              strokeWidth={2}
            />
            <input
              autoFocus
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setScrolled(false);
              }}
              placeholder={lang("UI_CT_SEARCH")}
              className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none placeholder:opacity-50"
              style={{ color: t.text }}
            />
            <button
              onClick={() => {
                setSearchOpen(false);
                setSearch("");
                setScrolled(false);
              }}
              className="flex size-[calc(var(--u)*24)] shrink-0 cursor-pointer items-center justify-center transition duration-150 hover:opacity-60 active:scale-90"
              style={{ color: t.muted }}
            >
              <X className="w-[calc(var(--u)*18)]" strokeWidth={2.2} />
            </button>
          </div>
        ) : (
          <>
          {tabs && (
            <Segmented
              value={tabs.value}
              options={[
                { value: "personal", label: lang("UI_MSG_TAB_PERSONAL") },
                { value: "line", label: tabs.label },
              ]}
              onChange={tabs.onChange}
              theme={segmentedTheme}
              size="sm"
              className={cn(
                "absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*114)] z-20 transition-opacity duration-200",
                scrolled && "pointer-events-none opacity-0",
              )}
            />
          )}
          <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center justify-between">
            {/* Title sits left at rest, crossfades to centered while scrolled */}
            <p
              className={cn(
                "text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium transition-opacity duration-200",
                scrolled && "opacity-0",
              )}
              style={{ color: dark ? "#ffffff" : "#111111" }}
            >
              {line && tabs ? tabs.label : lang("UI_MSG_TITLE")}
            </p>
            <p
              className={cn(
                "pointer-events-none absolute left-1/2 text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium -translate-x-1/2 transition-opacity duration-200",
                !scrolled && "opacity-0",
              )}
              style={{ color: dark ? "#ffffff" : "#111111" }}
            >
              {line && tabs ? tabs.label : lang("UI_MSG_TITLE")}
            </p>
            <div className="flex items-center">
              <div
                className="transition-transform duration-200"
                style={{
                  transform: scrolled
                    ? "translateX(calc(var(--u) * 48))"
                    : "none",
                }}
              >
                <GlassButton
                  variant={dark ? "glass" : "white"}
                  onPress={() => {
                    setSearchOpen(true);
                    setScrolled(false);
                  }}
                >
                  <Search className="w-[calc(var(--u)*20)]" strokeWidth={2} />
                </GlassButton>
              </div>
              {/* Own avatar steps aside once the list scrolls, search slides to the edge (transform only).
                40u: a solid colored disc reads bigger than the glass button at equal size */}
              <div
                className={cn(
                  "ml-[calc(var(--u)*8)] flex size-[calc(var(--u)*40)] items-center justify-center transition-[opacity,transform,translate,scale,rotate] duration-200",
                  scrolled && "pointer-events-none",
                )}
                style={{
                  opacity: scrolled ? 0 : 1,
                  transform: scrolled ? "scale(0.6)" : "none",
                }}
              >
                <Avatar
                  src={avatarUrl}
                  name={profileName || accountEmail}
                  initialSize={16}
                  className="size-[calc(var(--u)*40)]"
                />
              </div>
            </div>
          </div>
          </>
        )}

        <ScrollEdgeHeader
          dimRef={edge.dimRef}
          titleRef={edge.titleRef}
          bg={t.bg}
          color={t.text}
        />
        <ConversationList
          query={query}
          displayNames={displayNames}
          paddingStart={listTop}
          paddingEnd={120}
          onScroll={onListScroll}
          scrollElRef={scrollElRef}
          className="absolute inset-x-0 top-0 bottom-0 px-[calc(var(--u)*16)]"
        />

        {!line && (<>
        <TgiGlass
          as="button"
          blur={6}
          rim
          onClick={() => dispatch(setStartChatOpen({ app: "sms", open: true }))}
          className={cn(
            "absolute bottom-[calc(var(--u)*44)] right-[calc(var(--u)*16)] z-10 flex h-[calc(var(--u)*50)] cursor-pointer items-center gap-[calc(var(--u)*8)] rounded-full pr-[calc(var(--u)*20)] pl-[calc(var(--u)*17)] shadow-[0_calc(var(--u)*8)_calc(var(--u)*24)_rgba(0,0,0,0.18)] transition duration-150 hover:brightness-110 active:scale-96",
          )}
          style={{
            ["--bb-r" as string]: "9999px",
            background: dark
              ? `rgba(31,34,40,${blurFx ? 0.75 : 0.97})`
              : `rgba(255,255,255,${blurFx ? 0.75 : 0.97})`,
            color: t.text,
          }}
        >
          <FaIcon icon={faPenToSquare} className="size-[calc(var(--u)*17)]" />
          <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold">
            {lang("UI_MSG_START_CHAT")}
          </span>
        </TgiGlass>

        <StartChatSheet
          title={lang("UI_MSG_NEW_TITLE")}
          targets={targets}
          emptyText={lang("UI_CT_EMPTY")}
          addressInput={{
            placeholder: lang("UI_MSG_TO_NUMBER"),
            icon: <Phone className="w-[calc(var(--u)*18)]" strokeWidth={1.8} />,
            inputMode: "tel",
            sanitize: (text) => text.replace(/[^\d\s()+-]/g, ""),
            parse: (text) => {
              const digits = text.replace(/\D/g, "");
              return isNumber(digits) ? digits : null;
            },
          }}
        />
        </>)}
      </NavStack>
    </div>
  );
}
