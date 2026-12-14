import { ListOrdered, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setPricePickerOpen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { useDraftSender } from "@/components/apps/billing/useBilling";

const BUTTON = "flex h-[calc(var(--u)*40)] cursor-pointer items-center justify-center gap-[calc(var(--u)*6)] rounded-full text-[calc(var(--u)*14)] leading-none font-medium transition-[background-color,transform,translate,scale,rotate] duration-150 active:scale-97";

/** Add a free item (sheet) or pick from the sender's price list; hidden once the draft is full. */
export default function ItemActions({ onAdd }: { onAdd: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const sender = useDraftSender();
  const full = useAppSelector((s) => s.billing.draft.items.length >= s.billing.limits.maxItems);
  const canAdd = !full && !sender?.listOnly;
  const canPick = !full && (sender?.prices?.length ?? 0) > 0;
  if (!canAdd && !canPick) return null;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] pt-[calc(var(--u)*12)]">
      {canAdd && (
        <button type="button" onClick={onAdd} className={`${BUTTON} border border-dashed hover:bg-[rgba(255,255,255,0.03)]`} style={{ borderColor: BANK.line, color: BANK.green }}>
          <Plus className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
          {lang("UI_BILLING_ADD_ITEM")}
        </button>
      )}
      {canPick && (
        <button type="button" onClick={() => dispatch(setPricePickerOpen(true))} className={`${BUTTON} bg-[rgba(54,255,159,0.1)] hover:bg-[rgba(54,255,159,0.16)]`} style={{ color: BANK.green }}>
          <ListOrdered className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
          {lang("UI_BILLING_FROM_LIST")}
        </button>
      )}
    </div>
  );
}
