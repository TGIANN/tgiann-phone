import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { upsertDraftItem } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import Segmented from "@/components/apps/billing/Segmented";
import ItemForm from "@/components/apps/billing/create/items/ItemForm";
import InventoryTab from "@/components/apps/billing/create/items/InventoryTab";
import type { BillingInventoryItem } from "@/components/apps/billing/create/items/inventoryApi";
import type { BillingDraftItem } from "@/types/billing";

type Tab = "custom" | "inventory";

const NEW_SHEET_H = 420;

/** Mounted with the sheet so every open starts from the item as it is now. */
function ItemBody({ item, onClose }: { item: BillingDraftItem | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const maxQuantity = useAppSelector((s) => s.billing.limits.maxQuantity);
  const [tab, setTab] = useState<Tab>("custom");
  const [picked, setPicked] = useState(false);
  const [form, setForm] = useState<BillingDraftItem>(() => item ?? { key: 0, label: "", price: "", quantity: 1 });
  const onCustom = tab === "custom";
  const labelRef = useSheetFocus<HTMLInputElement>(!item && onCustom && !picked);
  const priceRef = useSheetFocus<HTMLInputElement>((picked && onCustom) || item?.price === "");

  const pick = (inv: BillingInventoryItem) => {
    if (inv.package) {
      for (const entry of inv.package.items) {
        dispatch(upsertDraftItem({ key: 0, label: entry.label.slice(0, 40), price: entry.price ? String(entry.price) : "", quantity: Math.max(1, Math.min(maxQuantity, entry.count)), image: entry.image }));
      }
      onClose();
      return;
    }
    setForm({ key: 0, label: inv.label.slice(0, 40), price: "", quantity: 1, image: inv.image });
    setPicked(true);
    setTab("custom");
  };

  const formEl = <ItemForm item={item} form={form} setForm={setForm} labelRef={labelRef} priceRef={priceRef} onClose={onClose} />;
  if (item) return <div style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>{formEl}</div>;

  return (
    <div className="flex h-full flex-col" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*12)]">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "custom", label: lang("UI_BILLING_ITEM_CUSTOM") },
            { value: "inventory", label: lang("UI_BILLING_ITEM_INVENTORY") },
          ]}
        />
      </div>
      {onCustom ? formEl : <InventoryTab onPick={pick} />}
    </div>
  );
}

interface ItemSheetProps {
  open: boolean;
  /** Null adds a new item. */
  item: BillingDraftItem | null;
  onClose: () => void;
}

/** Add a line (typed or picked from the inventory) or edit one. */
export default function ItemSheet({ open, item, onClose }: ItemSheetProps) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang(item ? "UI_BILLING_ITEM_EDIT" : "UI_BILLING_ITEM_NEW")} theme="billing" height={item ? undefined : NEW_SHEET_H} zClass="z-40" draggable={false}>
      <ItemBody item={item} onClose={onClose} />
    </Sheet>
  );
}
