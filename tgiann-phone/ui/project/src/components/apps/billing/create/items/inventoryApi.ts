import { fetchNui } from "@/lib/nui";
import { MOCK_BILLING_INVENTORY } from "@/dev/mockBillingInventory";

export interface BillingInventoryPackageItem {
  name: string;
  label: string;
  count: number;
  price?: number;
  image?: string;
}

export interface BillingInventoryItem {
  name: string;
  label: string;
  count: number;
  /** File name with extension, prefixed with `phone.itemImageUrl`. */
  image?: string;
  package?: { items: BillingInventoryPackageItem[] };
}

export const fetchBillingInventory = () => fetchNui<BillingInventoryItem[]>("billingInventory", {}, { mockData: MOCK_BILLING_INVENTORY, mockDelay: 300 });
