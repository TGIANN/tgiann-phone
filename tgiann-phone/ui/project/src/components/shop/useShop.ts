import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { clearCart, closeShop, setReplaceNumber, setShopBusy, setShopData } from "@/store/shopSlice";
import { buyCart, closeShopNui, replaceSim, toPayload, type ShopMoneyType } from "@/components/shop/shopApi";
import type { ShopActionResult } from "@/types/shop";

/** Store actions: every purchase swaps in the fresh snapshot the server returns. */
export function useShop() {
  const dispatch = useAppDispatch();
  const busy = useAppSelector((s) => s.shop.busy);
  const cart = useAppSelector((s) => s.shop.cart);

  const run = useCallback(
    async (action: () => Promise<ShopActionResult>) => {
      if (busy) return undefined;
      dispatch(setShopBusy(true));
      try {
        const res = await action();
        if (res?.data) dispatch(setShopData(res.data));
        return res;
      } finally {
        dispatch(setShopBusy(false));
      }
    },
    [busy, dispatch]
  );

  const close = useCallback(() => {
    dispatch(closeShop());
    void closeShopNui();
  }, [dispatch]);

  const checkout = useCallback(
    async (moneyType: ShopMoneyType) => {
      const lines = Object.values(cart);
      if (lines.length === 0) return;
      const res = await run(() => buyCart(toPayload(lines), moneyType));
      // Delivered units leave the cart; a partial delivery keeps nothing either (the server said what failed)
      if (res?.ok || (res?.bought ?? 0) > 0) dispatch(clearCart());
    },
    [cart, dispatch, run]
  );

  return {
    busy,
    close,
    checkout,
    askReplace: (number: string) => dispatch(setReplaceNumber(number)),
    cancelReplace: () => dispatch(setReplaceNumber(null)),
    confirmReplace: (number: string, moneyType: ShopMoneyType) => {
      dispatch(setReplaceNumber(null));
      return run(() => replaceSim(number, moneyType));
    },
  };
}

/** Whole dollars, US grouping (the store has no locale data of its own). */
export function formatMoney(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}
