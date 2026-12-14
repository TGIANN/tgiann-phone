import { fetchNui } from "@/lib/nui";
import type { ShopActionResult, ShopData } from "@/types/shop";
import type { CartLine } from "@/store/shopSlice";
import { MOCK_SHOP_DATA } from "@/dev/mockNui";

const DEV = __PHONE_MOCK__;

export type ShopMoneyType = "cash" | "bank";

export interface CartPayloadLine {
  kind: "sim" | "phone";
  itemName?: string;
  count: number;
}

/** Browser mock: the purchase lands in the list right away. */
function mockAfterBuy(lines: CartPayloadLine[], moneyType: ShopMoneyType): ShopActionResult | undefined {
  if (!DEV || !MOCK_SHOP_DATA) return undefined;
  let total = 0;
  const numbers: string[] = [];
  for (const line of lines) {
    if (line.kind === "sim") {
      total += MOCK_SHOP_DATA.simPrice * line.count;
      for (let i = 0; i < line.count; i += 1) numbers.push(`555${Math.floor(1000000 + Math.random() * 8999999)}`);
    } else {
      total += (MOCK_SHOP_DATA.phones.find((p) => p.itemName === line.itemName)?.price ?? 0) * line.count;
    }
  }
  const data: ShopData = {
    ...MOCK_SHOP_DATA,
    money: { ...MOCK_SHOP_DATA.money, [moneyType]: MOCK_SHOP_DATA.money[moneyType] - total },
    sims: [...MOCK_SHOP_DATA.sims, ...numbers.map((number) => ({ number, generation: 1, inUse: false }))],
  };
  return { ok: true, bought: lines.reduce((n, l) => n + l.count, 0), numbers, data };
}

function mockAfterReplace(number: string, moneyType: ShopMoneyType): ShopActionResult | undefined {
  if (!DEV || !MOCK_SHOP_DATA) return undefined;
  const data: ShopData = {
    ...MOCK_SHOP_DATA,
    money: { ...MOCK_SHOP_DATA.money, [moneyType]: MOCK_SHOP_DATA.money[moneyType] - MOCK_SHOP_DATA.simReplacePrice },
    sims: MOCK_SHOP_DATA.sims.map((sim) => (sim.number === number ? { ...sim, generation: sim.generation + 1, inUse: false } : sim)),
  };
  return { ok: true, data };
}

export const toPayload = (lines: CartLine[]): CartPayloadLine[] => lines.map((l) => ({ kind: l.kind, itemName: l.itemName, count: l.count }));

export const buyCart = (items: CartPayloadLine[], moneyType: ShopMoneyType) =>
  fetchNui<ShopActionResult>("shopBuy", { items, moneyType }, { mockData: mockAfterBuy(items, moneyType), mockDelay: 400 });

export const replaceSim = (number: string, moneyType: ShopMoneyType) =>
  fetchNui<ShopActionResult>("shopReplace", { number, moneyType }, { mockData: mockAfterReplace(number, moneyType), mockDelay: 400 });

export const closeShopNui = () => fetchNui("shopClose", {}, { mockData: "ok", mockDelay: 0 }).catch(() => {});
