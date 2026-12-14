import { useState, type Dispatch, type KeyboardEvent, type RefObject, type SetStateAction } from "react";
import { DollarSign, Tag } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { removeDraftItem, upsertDraftItem } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton, PillField } from "@/components/apps/bank/fields";
import { itemLabelInvalid, itemPriceInvalid } from "@/components/apps/billing/billingUtils";
import Stepper from "@/components/apps/billing/create/Stepper";
import type { BillingDraftItem } from "@/types/billing";

const inputClass = "min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]";

interface ItemFormProps {
  /** The draft line being edited; null adds a new one. */
  item: BillingDraftItem | null;
  form: BillingDraftItem;
  setForm: Dispatch<SetStateAction<BillingDraftItem>>;
  labelRef: RefObject<HTMLInputElement | null>;
  priceRef: RefObject<HTMLInputElement | null>;
  onClose: () => void;
}

/** Label, price and quantity of one draft line; list items keep their label and price. */
export default function ItemForm({ item, form, setForm, labelRef, priceRef, onClose }: ItemFormProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const maxQuantity = useAppSelector((s) => s.billing.limits.maxQuantity);
  const locked = item?.fromList === true;
  const [touched, setTouched] = useState({ label: false, price: false });
  const labelBad = itemLabelInvalid(form);
  const priceBad = itemPriceInvalid(form);
  const valid = !labelBad && !priceBad;

  const done = () => {
    if (!valid) {
      setTouched({ label: true, price: true });
      return;
    }
    dispatch(upsertDraftItem({ ...form, label: form.label.trim(), quantity: Math.max(1, Math.min(maxQuantity, form.quantity)) }));
    onClose();
  };

  const remove = () => {
    if (item) dispatch(removeDraftItem(item.key));
    onClose();
  };

  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && done();

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]">
      <PillField icon={Tag} invalid={!locked && touched.label && labelBad}>
        <input
          ref={labelRef}
          value={form.label}
          maxLength={40}
          readOnly={locked}
          onBlur={() => setTouched((t) => ({ ...t, label: true }))}
          onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
          onKeyDown={onEnter}
          placeholder={lang("UI_BILLING_ITEM_PLACEHOLDER")}
          className={cn(inputClass, locked && "text-[rgba(255,255,255,0.7)]")}
        />
      </PillField>
      <PillField icon={DollarSign} invalid={!locked && touched.price && priceBad}>
        <input
          ref={priceRef}
          inputMode="numeric"
          value={form.price}
          readOnly={locked}
          onBlur={() => setTouched((t) => ({ ...t, price: true }))}
          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 9) }))}
          onKeyDown={onEnter}
          placeholder={lang("UI_BILLING_PRICE_PLACEHOLDER")}
          className={cn(inputClass, "tabular-nums", locked && "text-[rgba(255,255,255,0.7)]")}
        />
      </PillField>
      <div className="flex items-center justify-between gap-[calc(var(--u)*12)] pl-[calc(var(--u)*4)]">
        <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BILLING_QUANTITY")}</span>
        <Stepper value={form.quantity} min={1} max={maxQuantity} onChange={(quantity) => setForm((f) => ({ ...f, quantity }))} />
      </div>
      <GreenButton label={lang("UI_DONE")} icon={BANK_ICONS.check} disabled={!valid} onPress={done} className="mt-[calc(var(--u)*6)]" />
      {item && (
        <button
          type="button"
          onClick={remove}
          className="h-[calc(var(--u)*42)] cursor-pointer rounded-full text-[calc(var(--u)*16)] leading-none font-medium transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[rgba(229,35,35,0.08)] active:scale-96"
          style={{ color: BANK.red }}
        >
          {lang("UI_BILLING_ITEM_REMOVE")}
        </button>
      )}
    </div>
  );
}
