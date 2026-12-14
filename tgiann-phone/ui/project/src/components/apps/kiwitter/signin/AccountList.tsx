import type { CSSProperties } from "react";
import { Check, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import VirtualList from "@/components/VirtualList";
import NameBadge from "@/components/social/NameBadge";
import IconButton from "@/components/common/IconButton";
import { useSocialTheme } from "@/components/social/socialTheme";
import type { SocialLoginAccount } from "@/types/social";

const ROW_H = 68;
const GAP = 8;

interface AccountListProps {
  accounts: SocialLoginAccount[];
  busy: boolean;
  onPick: (account: SocialLoginAccount) => void;
  onForget: (account: SocialLoginAccount) => void;
  /** Rows shown before the list scrolls. */
  maxRows?: number;
  /** Row fill: the card colour on a plain screen, the input colour inside a sheet. */
  rowBg?: string;
}

/** Profiles remembered on this phone: tap to continue as one; the ones logged in with a password can be removed. */
export default function AccountList({
  accounts,
  busy,
  onPick,
  onForget,
  maxRows = 3,
  rowBg,
}: AccountListProps) {
  const t = useSocialTheme();
  const rows = Math.min(
    accounts.length,
    maxRows + (accounts.length > maxRows ? 0.5 : 0),
  );
  const height = rows * ROW_H + Math.max(0, Math.ceil(rows) - 1) * GAP;

  return (
    <div className="w-full" style={{ height: `calc(var(--u) * ${height})` }}>
      <VirtualList
        items={accounts}
        estimateSize={ROW_H}
        gap={GAP}
        getItemKey={(a) => a.id}
        className="ph-scroll h-full"
        renderItem={(account) => (
          <AccountRow
            account={account}
            busy={busy}
            onPick={onPick}
            onForget={onForget}
            bg={rowBg ?? t.card}
          />
        )}
      />
    </div>
  );
}

function AccountRow({
  account,
  busy,
  onPick,
  onForget,
  bg,
}: {
  account: SocialLoginAccount;
  busy: boolean;
  onPick: (a: SocialLoginAccount) => void;
  onForget: (a: SocialLoginAccount) => void;
  bg: string;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const removable = !account.owned && !account.active;

  return (
    <div
      className="relative flex items-center rounded-[calc(var(--u)*18)]"
      style={{ background: bg, height: `calc(var(--u) * ${ROW_H})` }}
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => onPick(account)}
        aria-current={account.active || undefined}
        className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] pr-[calc(var(--u)*8)] pl-[calc(var(--u)*12)] text-left transition duration-150 hover:bg-[var(--kiwitter-row-hover)] active:scale-98 disabled:cursor-default"
        style={
          {
            "--kiwitter-row-hover": t.hover,
            outlineColor: t.accent,
          } as CSSProperties
        }
      >
        <Avatar
          src={account.avatarUrl}
          name={account.displayName}
          initialSize={17}
          className="size-[calc(var(--u)*44)] shrink-0"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <NameBadge profile={account} size={16} />
          <span
            className="flex min-w-0 items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
            style={{ color: t.muted }}
          >
            <span className="truncate">@{account.handle}</span>
            {account.owned && (
              <span
                className="shrink-0 rounded-full px-[calc(var(--u)*7)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*17)] font-semibold"
                style={{ background: `${t.accent}24`, color: t.accent }}
              >
                {lang("UI_KIWITTER_OWNED")}
              </span>
            )}
          </span>
        </span>
        {account.active && (
          <Check
            aria-hidden
            className="mr-[calc(var(--u)*8)] size-[calc(var(--u)*20)] shrink-0"
            style={{ color: t.accent }}
            strokeWidth={2.6}
          />
        )}
      </button>
      {removable && (
        <IconButton
          label={lang("UI_KIWITTER_FORGET_ACCOUNT")}
          size={32}
          color={t.muted}
          side="left"
          disabled={busy}
          onClick={() => onForget(account)}
          className="mr-[calc(var(--u)*10)]"
        >
          <X className="size-[calc(var(--u)*17)]" strokeWidth={2.3} />
        </IconButton>
      )}
    </div>
  );
}
