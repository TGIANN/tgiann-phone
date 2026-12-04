import type { CSSProperties, ReactNode, RefObject } from "react";
import { ChevronLeft } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import GlassButton from "@/components/GlassButton";
import Tooltip from "@/components/Tooltip";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import OnlineDot from "@/components/chat/OnlineDot";
import ChatHeaderBar, { type ChatHeaderTitle } from "@/components/chat/ChatHeaderBar";
import { useChatOnline, useChatTheme } from "@/components/chat/useChatTheme";
import BackChevron from "@/components/BackChevron";

interface ChatHeaderProps {
  address: string;
  name: string;
  avatar?: string;
  /** Thread scrolled: the "title" layout fades its avatar and shows the inline name. */
  scrolled: boolean;
  edge: { dimRef: RefObject<HTMLDivElement | null>; titleRef: RefObject<HTMLParagraphElement | null> };
  onBack: () => void;
  actions?: ReactNode;
  /** "bar" layout only: custom name node and tap target. */
  title?: ChatHeaderTitle;
}

/** Chat header: "title" (back, avatar + name, scroll-edge fade), "avatarCenter" (solid bar, centred avatar with presence, back pill)
 *  or "bar" (solid bar, left-aligned identity with handle). */
export default function ChatHeader({ address, name, avatar, scrolled, edge, onBack, actions, title }: ChatHeaderProps) {
  const lang = useLang();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const { colors, header } = useChatTheme();
  const online = useChatOnline(address);

  const back =
    header.back === "pill" ? (
      <button
        onClick={onBack}
        className="flex h-[calc(var(--u)*33)] shrink-0 cursor-pointer items-center justify-center rounded-full px-[calc(var(--u)*22)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*20)] font-semibold uppercase transition duration-150 hover:brightness-110 active:scale-95"
        style={{ background: colors.headerButton, color: colors.headerButtonText }}
      >
        {lang("UI_MSG_BACK")}
      </button>
    ) : header.back === "plain" ? (
      <Tooltip label={lang("UI_MSG_BACK")} side="bottom">
        <button
          type="button"
          aria-label={lang("UI_MSG_BACK")}
          onClick={onBack}
          className="flex size-[calc(var(--u)*36)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:[background:var(--chat-hover)] active:scale-92"
          style={{ color: colors.headerText, "--chat-hover": colors.headerButton } as CSSProperties}
        >
          <ChevronLeft className="w-[calc(var(--u)*24)]" strokeWidth={2.2} />
        </button>
      </Tooltip>
    ) : (
      <Tooltip label={lang("UI_MSG_BACK")} side="bottom">
        <GlassButton variant={dark ? "glass" : "white"} onPress={onBack}>
          <BackChevron />
        </GlassButton>
      </Tooltip>
    );

  if (header.layout === "bar") return <ChatHeaderBar address={address} name={name} avatar={avatar} back={back} actions={actions} title={title} />;

  if (header.layout === "avatarCenter") {
    return (
      <div className="absolute inset-x-0 top-0 z-20" style={{ height: `calc(var(--u) * ${header.height})`, background: colors.headerBg }}>
        <div className="absolute inset-x-[calc(var(--u)*110)] top-[calc(var(--u)*60)] flex flex-col items-center gap-[calc(var(--u)*4)]">
          <span className="relative size-[calc(var(--u)*33)] shrink-0">
            <Avatar src={avatar} name={name} initialSize={14} className="size-full" />
            {online && <OnlineDot size={8} ring={colors.headerBg} />}
          </span>
          <span className="max-w-full truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*15)] font-semibold" style={{ color: colors.headerText }}>
            {name}
          </span>
        </div>
        {header.back === "chevron" && <div className="absolute left-[calc(var(--u)*16)] top-[calc(var(--u)*60)]">{back}</div>}
        <div className="absolute right-[calc(var(--u)*16)] top-[calc(var(--u)*60)] flex items-center gap-[calc(var(--u)*5)]">
          {header.back === "pill" && back}
          {actions}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Inline name on the buttons' centerline once the avatar fades away */}
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={colors.headerBg} color={colors.text} title={name} titleTop={73} />
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-[calc(var(--u)*8)]">
          {back}
          <div className={cn("flex min-w-0 items-center gap-[calc(var(--u)*8)] transition-opacity duration-200", scrolled && "opacity-0")}>
            <span className="relative size-[calc(var(--u)*40)] shrink-0">
              <Avatar src={avatar} name={name} initialSize={16} className="size-full" />
              {online && <OnlineDot size={10} ring={colors.headerBg} />}
            </span>
            <span className="truncate text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium" style={{ color: colors.headerText }}>
              {name}
            </span>
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-[calc(var(--u)*8)]">{actions}</div>}
      </div>
    </>
  );
}
