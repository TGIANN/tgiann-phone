import { memo } from "react";
import { ChevronRight, ListOrdered, Tag } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney, parseAmount } from "@/lib/bankFormat";
import RemoteImage from "@/components/RemoteImage";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BillingDraftItem } from "@/types/billing";

export const ITEM_ROW_H = 64;

interface Props {
  item: BillingDraftItem;
  last: boolean;
  onEdit: (item: BillingDraftItem) => void;
}

/** One draft line: picture or glyph, label, `qty × price` (red prompt when unpriced), line total; tap opens the item sheet. */
function ItemRow({ item, last, onEdit }: Props) {
  const lang = useLang();
  const imageUrl = useAppSelector((s) => s.phone.itemImageUrl);
  const price = parseAmount(item.price);
  const noPrice = item.price === "";
  const Icon = item.fromList ? ListOrdered : Tag;
  const glyph = <Icon className="size-[calc(var(--u)*17)]" strokeWidth={2} />;
  return (
    <button
      type="button"
      onClick={() => onEdit(item)}
      className="group relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*6)] text-left transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[rgba(255,255,255,0.04)] active:scale-[0.985]"
      style={{ height: `calc(var(--u) * ${ITEM_ROW_H})` }}
    >
      <span className="flex size-[calc(var(--u)*38)] shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ background: BANK.bar, color: item.fromList ? BANK.green : BANK.text70 }}>
        {item.image ? <RemoteImage src={imageUrl ? `${imageUrl}${item.image}` : null} alt="" className="size-[72%] object-contain" fallback={glyph} /> : glyph}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-medium text-white" title={item.label}>
          {item.label}
        </span>
        {noPrice ? (
          <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] font-medium" style={{ color: BANK.red }}>
            {lang("UI_BILLING_ITEM_NO_PRICE")}
          </span>
        ) : (
          item.quantity > 1 && (
            <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] tabular-nums" style={{ color: BANK.text50 }}>
              {`${item.quantity} × ${formatBankMoney(price)}`}
            </span>
          )
        )}
      </span>
      <span className="shrink-0 text-[calc(var(--u)*15)] leading-none font-semibold text-white tabular-nums">{formatBankMoney(price * item.quantity)}</span>
      <ChevronRight className="size-[calc(var(--u)*16)] shrink-0 transition-colors duration-150 group-hover:text-white" style={{ color: BANK.text50 }} strokeWidth={2.2} />
      {!last && <span className="pointer-events-none absolute right-[calc(var(--u)*6)] bottom-0 left-[calc(var(--u)*56)] h-px" style={{ background: BANK.line }} />}
    </button>
  );
}

export default memo(ItemRow);
