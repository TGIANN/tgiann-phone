import RollingNumber from "@/components/common/RollingNumber";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney, parseAmount } from "@/lib/bankFormat";
import { formatPhoneNumber } from "@/lib/format";
import { moneyNumberProps } from "@/lib/money";
import { BANK } from "@/components/apps/bank/bankIcons";
import { BrandMark } from "@/components/apps/billing/billingUi";
import { SENDER_ICON, percentNumber } from "@/components/apps/billing/billingUtils";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import { draftItems, draftMoney } from "@/components/apps/billing/create/wizard";
import { Caption, Dashed, Meta } from "@/components/apps/billing/paper/parts";
import ReviewTerms from "@/components/apps/billing/create/review/ReviewTerms";

/** Read-only receipt of the draft, laid out like InvoicePaper. */
export default function ReviewCard() {
  const anim = useAnim();
  const lang = useLang();
  const sender = useDraftSender();
  const draft = useAppSelector((s) => s.billing.draft);
  const limits = useAppSelector((s) => s.billing.limits);
  const items = draftItems(draft, sender);
  const money = draftMoney(draft, sender, limits);
  const brand = sender && sender.type !== "player" && (sender.logo || sender.color) ? sender : null;
  const SenderIcon = SENDER_ICON[sender?.type ?? "player"];
  const senderLabel = sender?.label ?? lang("UI_BILLING_AS_PERSONAL");
  const recipient = draft.recipient;
  const recipientSub = recipient ? (recipient.kind === "source" ? `#${recipient.value}` : formatPhoneNumber(recipient.value)) : "";

  return (
    <div className="relative flex flex-col overflow-hidden rounded-[calc(var(--u)*18)] p-[calc(var(--u)*16)]" style={{ background: BANK.bar }}>
      {brand?.color && <span className="pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--u)*4)]" style={{ background: brand.color }} />}
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        {brand ? (
          <BrandMark label={brand.label} color={brand.color} logo={brand.logo} size={44} />
        ) : (
          <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,0.1)] text-white">
            <SenderIcon className="size-[calc(var(--u)*20)]" strokeWidth={2.1} />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
          <p className="text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
            {lang("UI_BILLING_FROM")}
          </p>
          <p className="truncate text-[calc(var(--u)*17)] leading-[1.3] font-semibold text-white">{senderLabel}</p>
        </div>
      </div>

      <Dashed />
      <div className="flex items-center justify-between gap-[calc(var(--u)*12)] py-[calc(var(--u)*7)] text-[calc(var(--u)*13)] leading-none">
        <span style={{ color: BANK.text50 }}>{lang("UI_BILLING_TO")}</span>
        <span className="flex min-w-0 flex-col items-end gap-[calc(var(--u)*5)]">
          <span className="max-w-full truncate font-medium text-white">{recipient?.label ?? "-"}</span>
          {recipientSub && recipientSub !== recipient?.label && (
            <span className="max-w-full truncate text-[calc(var(--u)*12)] tabular-nums" style={{ color: BANK.text50 }}>
              {recipientSub}
            </span>
          )}
        </span>
      </div>
      <Dashed />

      <Caption>{lang("UI_BILLING_ITEMS")}</Caption>
      {items.map((item) => {
        const price = parseAmount(item.price);
        return (
          <div key={item.key} className="flex items-baseline gap-[calc(var(--u)*8)] py-[calc(var(--u)*6)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)]">
            <span className="min-w-0 flex-1 truncate text-white">{item.label}</span>
            {item.quantity > 1 && (
              <span className="shrink-0 tabular-nums" style={{ color: BANK.text50 }}>
                {item.quantity} × {formatBankMoney(price)}
              </span>
            )}
            <span className="shrink-0 font-medium text-white tabular-nums">{formatBankMoney(price * item.quantity)}</span>
          </div>
        );
      })}
      <Dashed />

      {money.vat > 0 && (
        <>
          <Meta label={lang("UI_BILLING_SUBTOTAL")} value={formatBankMoney(money.subtotal)} />
          <Meta label={lang("UI_BILLING_VAT", lang("UI_BILLING_PERCENT", percentNumber(sender?.vatRate ?? 0)))} value={formatBankMoney(money.vat)} />
          <div className="h-[calc(var(--u)*8)]" />
        </>
      )}
      <div className="flex items-baseline justify-between">
        <span className="text-[calc(var(--u)*15)] leading-none font-semibold text-white">{lang("UI_BILLING_TOTAL")}</span>
        <span className="text-[calc(var(--u)*24)] leading-none font-bold tracking-[-0.01em] tabular-nums transition-colors duration-150" style={{ color: money.overLimit ? BANK.red : "#ffffff" }}>
          <RollingNumber value={money.total} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
        </span>
      </div>
      {money.overLimit && (
        <p className="pt-[calc(var(--u)*10)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.red }}>
          {lang("UI_BILLING_OVER_LIMIT", formatBankMoney(limits.maxAmount))}
        </p>
      )}
      {money.commission > 0 && (
        <p className="pt-[calc(var(--u)*10)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.green }}>
          {lang("UI_BILLING_YOUR_COMMISSION", formatBankMoney(money.commission), lang("UI_BILLING_PERCENT", percentNumber(sender?.commission ?? 0)))}
        </p>
      )}

      <ReviewTerms draft={draft} />
    </div>
  );
}
