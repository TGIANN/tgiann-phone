import type { CSSProperties } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import FieldRow from "@/components/apps/mail/compose/FieldRow";
import type { MailAccount } from "@/types/mail";

const NONE: MailAccount[] = [];

/** Sender address; a menu of every signed-in address when there is more than one. */
export default function FromField({ from, onChange }: { from: string; onChange: (from: string) => void }) {
  const t = useMailTheme();
  const lang = useLang();
  const accounts = useAppSelector((s) => s.mail.boot?.accounts) ?? NONE;
  const several = accounts.length > 1;

  return (
    <FieldRow label={lang("UI_MAIL_FROM_LABEL")}>
      {several ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={lang("UI_MAIL_CHOOSE_FROM")}
              className="-mx-[calc(var(--u)*8)] flex h-[calc(var(--u)*36)] min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*8)] text-left outline-none transition duration-150 hover:bg-[var(--mail-hover)] data-[state=open]:bg-[var(--mail-hover)]"
              style={{ "--mail-hover": t.hover } as CSSProperties}
            >
              <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)]" style={{ color: t.text }}>
                {from}
              </span>
              <ChevronsUpDown className="size-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent theme="mail" align="end" animated>
            {accounts.map((account) => (
              <DropdownMenuItem key={account.address} onSelect={() => onChange(account.address)} aria-checked={account.address === from} role="menuitemradio">
                <span className="min-w-0 flex-1 truncate">{account.address}</span>
                <Check strokeWidth={2.4} style={{ color: t.accent, opacity: account.address === from ? 1 : 0 }} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)]" style={{ color: t.text }}>
          {from}
        </span>
      )}
    </FieldRow>
  );
}
