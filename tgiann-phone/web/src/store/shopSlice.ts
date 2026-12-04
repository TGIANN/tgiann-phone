import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ShopData } from "@/types/shop";

export type ShopTab = "store" | "sims";

/** A cart line: the SIM card product or one phone model. */
export interface CartLine {
  key: string;
  kind: "sim" | "phone";
  itemName?: string;
  label: string;
  price: number;
  count: number;
}

export const cartKey = (kind: "sim" | "phone", itemName?: string) => (kind === "sim" ? "sim" : `phone:${itemName}`);

export interface ShopState {
  open: boolean;
  data: ShopData | null;
  tab: ShopTab;
  cart: Record<string, CartLine>;
  /** A purchase is in flight — buttons wait for it. */
  busy: boolean;
  /** SIM number picked for replacement (confirm dialog). */
  replaceNumber: string | null;
}

const initialState: ShopState = {
  open: false,
  data: null,
  tab: "store",
  cart: {},
  busy: false,
  replaceNumber: null,
};

const slice = createSlice({
  name: "shop",
  initialState,
  reducers: {
    openShop: (s, a: PayloadAction<ShopData>) => {
      s.open = true;
      s.data = a.payload;
      s.tab = "store";
      s.cart = {};
      s.busy = false;
      s.replaceNumber = null;
    },
    closeShop: (s) => {
      s.open = false;
      s.busy = false;
      s.replaceNumber = null;
    },
    setShopData: (s, a: PayloadAction<ShopData>) => {
      s.data = a.payload;
    },
    setShopTab: (s, a: PayloadAction<ShopTab>) => {
      s.tab = a.payload;
    },
    setShopBusy: (s, a: PayloadAction<boolean>) => {
      s.busy = a.payload;
    },
    setReplaceNumber: (s, a: PayloadAction<string | null>) => {
      s.replaceNumber = a.payload;
    },
    addToCart: (s, a: PayloadAction<Omit<CartLine, "key">>) => {
      const key = cartKey(a.payload.kind, a.payload.itemName);
      const line = s.cart[key];
      if (line) line.count += a.payload.count;
      else s.cart[key] = { ...a.payload, key };
    },
    /** Zero or less removes the line. */
    setCartCount: (s, a: PayloadAction<{ key: string; count: number }>) => {
      const line = s.cart[a.payload.key];
      if (!line) return;
      if (a.payload.count <= 0) delete s.cart[a.payload.key];
      else line.count = Math.min(50, a.payload.count);
    },
    clearCart: (s) => {
      s.cart = {};
    },
  },
});

export const { openShop, closeShop, setShopData, setShopTab, setShopBusy, setReplaceNumber, addToCart, setCartCount, clearCart } = slice.actions;
export default slice.reducer;
