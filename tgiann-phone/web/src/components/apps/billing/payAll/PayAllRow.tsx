import { useAppDispatch } from "@/app/hooks";
import { openInvoice } from "@/store/billingSlice";
import { formatBankMoney } from "@/lib/bankFormat";
import { dueText } from "@/lib/dueTime";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { BrandMark } from "@/components/apps/billing/billingUi";
import type { BillingPayAllItem } from "@/types/billing";

export const PAY_ALL_ROW_H = 64;

/** One invoice of the pay all list: who sent it, its reference with the installments or due date, what gets paid. */
export default function PayAllRow({ item, divider }: { item: BillingPayAllItem; divider: boolean }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const due = item.dueAt ? dueText(item.dueAt) : null;
  return (
    <button
      type="button"
      onClick={() => dispatch(openInvoice(item.id))}
      className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 active:scale-[0.985] active:opacity-80"
      style={{ height: `calc(var(--u) * ${PAY_ALL_ROW_H})` }}
    >
      <BrandMark label={item.senderLabel} color={item.brandColor} logo={item.brandLogo} size={38} />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{item.senderLabel}</span>
        <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
          {item.ref}
          {item.parts > 0 && ` · ${lang("UI_BILLING_PAY_ALL_PARTS", item.parts)}`}
          {due && (
            <>
              {" · "}
              <span style={due.late ? { color: BANK.red } : undefined}>{lang(due.key, due.value)}</span>
            </>
          )}
        </span>
      </span>
      <span className="shrink-0 text-[calc(var(--u)*15)] leading-none font-semibold text-white tabular-nums">{formatBankMoney(item.amount)}</span>
      {divider && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*50)] h-px" style={{ background: BANK.line }} />}
    </button>
  );
}
