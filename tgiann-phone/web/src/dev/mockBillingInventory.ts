import type { BillingInventoryItem } from "@/components/apps/billing/create/items/inventoryApi";

export const MOCK_BILLING_INVENTORY: BillingInventoryItem[] = [
  { name: "burger", label: "Burger", count: 4, image: "burger.webp" },
  { name: "water", label: "Water", count: 6, image: "water.webp" },
  { name: "bandage", label: "Bandage", count: 3, image: "bandage.webp" },
  { name: "phone", label: "Phone", count: 1, image: "phone.webp" },
  { name: "sandwich", label: "Sandwich", count: 2, image: "sandwich.webp" },
  { name: "coffee", label: "Coffee", count: 5, image: "coffee.webp" },
  { name: "lockpick", label: "Lockpick", count: 1, image: "lockpick.webp" },
  {
    name: "packetpearls",
    label: "Pearls Menu",
    count: 1,
    image: "packetpearls.webp",
    package: {
      items: [
        { name: "fishburger", label: "Fish Burger", count: 1, price: 85, image: "fishburger.webp" },
        { name: "fries", label: "Fries", count: 2, price: 30, image: "fries.webp" },
        { name: "lemonade", label: "Lemonade", count: 1, image: "lemonade.webp" },
      ],
    },
  },
];

export function mockBillingInventory(): Promise<BillingInventoryItem[]> {
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_BILLING_INVENTORY), 300));
}
