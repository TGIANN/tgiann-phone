import { X } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import Tooltip from "@/components/Tooltip";
import { BANK } from "@/components/apps/bank/bankIcons";
import RecipientGlyph, { type RecipientKind } from "@/components/apps/billing/create/recipient/RecipientGlyph";
import type { BillingRecipient } from "@/types/billing";

/** The picked recipient: glyph, name and number / server id, X clears it. */
export default function RecipientChip({ recipient, onClear }: { recipient: BillingRecipient; onClear: () => void }) {
  const lang = useLang();
  const contact = useAppSelector((s) => (recipient.kind === "number" && recipient.picked ? s.contacts.contacts.find((c) => c.number === recipient.value) : undefined));
  const kind: RecipientKind = recipient.kind === "source" ? "nearby" : recipient.picked ? "contact" : "number";
  const secondary = recipient.kind === "source" ? `#${recipient.value}` : formatPhoneNumber(recipient.value);

  return (
    <div className="flex h-[calc(var(--u)*60)] items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] pr-[calc(var(--u)*10)] pl-[calc(var(--u)*11)]" style={{ background: BANK.bar }}>
      <RecipientGlyph kind={kind} name={recipient.label} avatarUrl={contact?.avatarUrl} selected />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{recipient.label}</span>
        {secondary !== recipient.label && (
          <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] tabular-nums" style={{ color: BANK.text50 }}>
            {secondary}
          </span>
        )}
      </span>
      <Tooltip label={lang("UI_BILLING_RECIPIENT_CLEAR")} side="left">
        <button
          type="button"
          aria-label={lang("UI_BILLING_RECIPIENT_CLEAR")}
          onClick={onClear}
          className="flex size-[calc(var(--u)*32)] cursor-pointer items-center justify-center rounded-full bg-[#2c2c2c] text-white transition duration-150 hover:bg-[#363636] active:scale-92"
        >
          <X className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />
        </button>
      </Tooltip>
    </div>
  );
}
