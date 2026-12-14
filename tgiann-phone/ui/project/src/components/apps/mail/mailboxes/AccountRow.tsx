import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, LogOut, MoreHorizontal } from "lucide-react";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import type { MailAccount } from "@/types/mail";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

interface AccountRowProps {
  account: MailAccount;
  active: boolean;
  onSelect: () => void;
  onSignOut: () => void;
  divider: boolean;
}

/** Signed-in address: initial avatar, kind, unread count, check on the active one; extra accounts carry a sign-out menu (hover "…" or right click). */
export default function AccountRow({ account, active, onSelect, onSignOut, divider }: AccountRowProps) {
  const t = useMailTheme();
  const lang = useLang();
  const anim = useAnim();
  const [menuOpen, setMenuOpen] = useState(false);
  const extra = !account.primary;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={active}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      onContextMenu={(e) => {
        if (!extra) return;
        e.preventDefault();
        setMenuOpen(true);
      }}
      className="group relative flex h-[calc(var(--u)*62)] cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*14)] outline-none transition duration-150 hover:bg-[var(--mail-hover)] active:opacity-70"
      style={{ "--mail-hover": t.hover } as CSSProperties}
    >
      <Avatar name={account.address} initialSize={15} className="size-[calc(var(--u)*36)] shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
          {account.address}
        </span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
          {lang(account.primary ? "UI_MAIL_ACCOUNT_PRIMARY" : "UI_MAIL_ACCOUNT_EXTRA")}
        </span>
      </span>
      {account.unread > 0 && (
        <span className="text-[calc(var(--u)*14)] tabular-nums" style={{ color: t.muted }}>
          {account.unread}
        </span>
      )}
      <span className="flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center">
        <AnimatePresence initial={false}>
          {active && (
            <motion.span key="check" {...anim.mailDot} className="flex">
              <Check className="size-[calc(var(--u)*20)]" strokeWidth={2.6} style={{ color: t.accent }} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {extra ? (
        <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
          <Tooltip label={lang("UI_MAIL_MORE")} side="left" className="inline-flex shrink-0">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={lang("UI_MAIL_MORE")}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="flex size-[calc(var(--u)*28)] cursor-pointer items-center justify-center rounded-full opacity-0 outline-none transition duration-150 group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-[var(--mail-hover)] focus-visible:opacity-100 data-[state=open]:opacity-100"
                style={{ color: t.muted }}
              >
                <MoreHorizontal className="size-[calc(var(--u)*18)]" strokeWidth={2} />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent theme="mail" align="end" animated onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem danger onSelect={onSignOut}>
              <LogOut strokeWidth={1.9} />
              {lang("UI_MAIL_SIGN_OUT")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="w-[calc(var(--u)*28)] shrink-0" />
      )}
      {divider && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*62)] h-px" style={{ background: t.divider }} />}
    </div>
  );
}
