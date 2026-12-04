import { memo } from "react";
import { Package } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BillingInventoryItem } from "@/components/apps/billing/create/items/inventoryApi";

export const INVENTORY_ROW_H = 60;

interface Props {
  item: BillingInventoryItem;
  last: boolean;
  onPick: (item: BillingInventoryItem) => void;
}

/** One inventory entry: picture, label, count; packages carry a green badge with their content count. */
function InventoryRow({ item, last, onPick }: Props) {
  const lang = useLang();
  const imageUrl = useAppSelector((s) => s.phone.itemImageUrl);
  return (
    <button
      type="button"
      onClick={() => onPick(item)}
      className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-[0.985] active:opacity-80"
      style={{ height: `calc(var(--u) * ${INVENTORY_ROW_H})` }}
    >
      <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center overflow-hidden rounded-[calc(var(--u)*10)]" style={{ background: BANK.bar }}>
        <RemoteImage src={imageUrl && item.image ? `${imageUrl}${item.image}` : null} alt="" className="size-[82%] object-contain" fallback={<Package className="size-[calc(var(--u)*18)]" style={{ color: BANK.text50 }} strokeWidth={2} />} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
        <span className="flex min-w-0 items-baseline gap-[calc(var(--u)*6)]">
          <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white" title={item.label}>
            {item.label}
          </span>
          <span className="shrink-0 text-[calc(var(--u)*13)] leading-none tabular-nums" style={{ color: BANK.text50 }}>{`×${item.count}`}</span>
        </span>
        {item.package && (
          <span className="w-fit rounded-full bg-[rgba(54,255,159,0.12)] px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-semibold" style={{ color: BANK.green }}>
            {lang("UI_BILLING_PACKAGE", item.package.items.length)}
          </span>
        )}
      </span>
      {!last && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*56)] h-px" style={{ background: BANK.line }} />}
    </button>
  );
}

export default memo(InventoryRow);
