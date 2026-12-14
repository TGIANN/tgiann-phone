import type { ReactNode } from "react";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import OnlineDot from "@/components/chat/OnlineDot";
import { useChatAdapter } from "@/components/chat/ChatContext";
import { useChatOnline, useChatTheme } from "@/components/chat/useChatTheme";

/** App override of the header identity: a richer name node (badges) and a tap target (open profile). */
export interface ChatHeaderTitle {
  name?: ReactNode;
  onPress?: () => void;
  /** Tooltip of the tap target. */
  label?: string;
}

interface ChatHeaderBarProps {
  address: string;
  name: string;
  avatar?: string;
  back: ReactNode;
  actions?: ReactNode;
  title?: ChatHeaderTitle;
}

const u = (n: number) => `calc(var(--u) * ${n})`;
const ROW = 44;

/** "bar" header: solid bar with a hairline; back, avatar + name + handle on the left, actions on the right. */
export default function ChatHeaderBar({ address, name, avatar, back, actions, title }: ChatHeaderBarProps) {
  const { formatAddress } = useChatAdapter();
  const { colors, header } = useChatTheme();
  const online = useChatOnline(address);
  const sub = formatAddress(address);

  const identity = (
    <span className="flex min-w-0 items-center gap-[calc(var(--u)*10)]">
      <span className="relative size-[calc(var(--u)*34)] shrink-0">
        <Avatar src={avatar} name={name} initialSize={14} className="size-full" />
        {online && <OnlineDot size={9} ring={colors.headerBg} />}
      </span>
      <span className="flex min-w-0 flex-col items-start">
        {title?.name ?? (
          <span className="max-w-full truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-bold" style={{ color: colors.headerText }}>
            {name}
          </span>
        )}
        {sub && (
          <span className="max-w-full truncate text-[calc(var(--u)*12.5)] leading-[calc(var(--u)*16)]" style={{ color: colors.muted }}>
            {sub}
          </span>
        )}
      </span>
    </span>
  );

  return (
    <div
      className="absolute inset-x-0 top-0 z-20"
      style={{ height: u(header.height), background: colors.headerBg, boxShadow: `inset 0 -1px 0 ${colors.headerBorder}` }}
    >
      <div
        className="absolute inset-x-[calc(var(--u)*10)] flex items-center gap-[calc(var(--u)*4)]"
        style={{ top: u(header.height - ROW - 5), height: u(ROW) }}
      >
        {back}
        <div className="flex min-w-0 flex-1">
          {title?.onPress ? (
            <Tooltip label={title.label ?? name} side="bottom" className="flex min-w-0">
              <button
                type="button"
                onClick={title.onPress}
                className="flex min-w-0 cursor-pointer items-center rounded-full py-[calc(var(--u)*2)] pr-[calc(var(--u)*10)] text-left transition duration-150 hover:opacity-75 active:scale-98"
              >
                {identity}
              </button>
            </Tooltip>
          ) : (
            identity
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-[calc(var(--u)*4)]">{actions}</div>}
      </div>
    </div>
  );
}
