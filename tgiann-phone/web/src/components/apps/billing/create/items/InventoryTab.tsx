import { useEffect, useState } from "react";
import { PackageOpen } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import InventoryRow, { INVENTORY_ROW_H } from "@/components/apps/billing/create/items/InventoryRow";
import { fetchBillingInventory, type BillingInventoryItem } from "@/components/apps/billing/create/items/inventoryApi";
import EmptyState from "@/components/common/EmptyState";

let lastInventory: BillingInventoryItem[] | null = null;

/** Player's inventory, fetched every time the tab is shown; the last answer shows until the new one lands, null only before the first. */
function useInventory() {
  const [items, setItems] = useState<BillingInventoryItem[] | null>(lastInventory);
  useEffect(() => {
    let alive = true;
    const keep = (next: BillingInventoryItem[]) => {
      lastInventory = next;
      if (alive) setItems(next);
    };
    fetchBillingInventory()
      .then((res) => keep(Array.isArray(res) ? res : []))
      .catch(() => keep([]));
    return () => {
      alive = false;
    };
  }, []);
  return items;
}

/** Inventory tab of the item sheet: a tap hands the item (or package) back to the sheet. */
export default function InventoryTab({ onPick }: { onPick: (item: BillingInventoryItem) => void }) {
  const lang = useLang();
  const items = useInventory();
  const rows = items ?? [];
  return (
    <VirtualList<BillingInventoryItem>
      items={rows}
      loading={items === null}
      getItemKey={(item, i) => `${item.name}:${i}`}
      estimateSize={INVENTORY_ROW_H}
      paddingStart={4}
      paddingEnd={24}
      className="min-h-0 flex-1 px-[calc(var(--u)*16)]"
      empty={
        <EmptyState icon={PackageOpen} theme={BANK_EMPTY} size="md" desc={lang("UI_BILLING_INVENTORY_EMPTY")} className="pt-[calc(var(--u)*40)]" />
      }
      renderItem={(item, index) => <InventoryRow item={item} last={index === rows.length - 1} onPick={onPick} />}
    />
  );
}
