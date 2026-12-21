import { Landmark, ShoppingCart, Trash2, Wallet } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { clearCart, type CartLine } from "@/store/shopSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import GreenCircle from "@/components/shop/GreenCircle";
import CartRow from "@/components/shop/CartRow";
import { useShop } from "@/components/shop/useShop";
import { formatMoney } from "@/lib/money";
import type { ShopMoneyType } from "@/components/shop/shopApi";
import { SHOP_CART_ROW_GAP, SHOP_CART_ROW_HEIGHT, U_PER_VH, shopButtonClass, shopPanelClass, shopPrimaryButtonClass } from "@/components/shop/shopTuning";

const PAY: { method: ShopMoneyType; icon: typeof Wallet; langKey: string }[] = [
  { method: "cash", icon: Wallet, langKey: "UI_SHOP_PAY_CASH" },
  { method: "bank", icon: Landmark, langKey: "UI_SHOP_PAY_BANK" },
];

/** Right column: the cart (inventory shop cart panel), paid with cash or bank at checkout. */
export default function CartPanel() {
  const lang = useLang();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((s) => s.shop.cart);
  const money = useAppSelector((s) => s.shop.data?.money ?? { cash: 0, bank: 0 });
  const { busy, checkout } = useShop();

  const lines = Object.values(cart);
  const total = lines.reduce((acc, l) => acc + l.price * l.count, 0);
  const totalCount = lines.reduce((acc, l) => acc + l.count, 0);
  const isEmpty = lines.length === 0;

  return (
    <div className={cn("flex min-h-0 flex-col gap-[1.2vh]", shopPanelClass)}>
      <div className="flex items-end justify-between gap-[1vh] border-b-[0.1vh] border-[#FFFFFF14] pb-[1vh]">
        <div className="flex min-w-0 flex-col gap-[0.4vh]">
          <div className="flex items-center gap-[0.8vh] font-inter text-[1.6vh] font-semibold text-white">
            <GreenCircle />
            {lang("UI_SHOP_CART")}
          </div>
          <div className="truncate font-inter text-[1.2vh] text-tgi-secondary">{lang("UI_SHOP_CART_DESC")}</div>
        </div>
        {totalCount > 0 && (
          <span className="flex h-[2.4vh] shrink-0 items-center gap-[0.4vh] rounded-full bg-tgi-green-soft px-[0.8vh] font-inter text-[1.1vh] font-bold text-tgi-green tabular-nums">
            <ShoppingCart className="size-[1vh]" strokeWidth={2.6} />
            {totalCount}x
          </span>
        )}
      </div>

      <VirtualList<CartLine>
        items={lines}
        getItemKey={(line) => line.key}
        estimateSize={SHOP_CART_ROW_HEIGHT * U_PER_VH}
        gap={SHOP_CART_ROW_GAP * U_PER_VH}
        className="min-h-0 flex-1 pr-[0.8vh]"
        empty={
          <div className="flex h-full flex-col items-center justify-center gap-[0.8vh] px-[2vh] text-center text-tgi-secondary">
            <ShoppingCart className="size-[3.4vh] opacity-40" strokeWidth={1.8} />
            <span className="font-inter text-[1.4vh] font-medium text-white">{lang("UI_SHOP_CART_EMPTY")}</span>
            <span className="font-inter text-[1.2vh]">{lang("UI_SHOP_CART_EMPTY_HINT")}</span>
          </div>
        }
        renderItem={(line) => <CartRow line={line} />}
      />

      <div className="flex flex-col gap-[1vh] border-t-[0.1vh] border-[#FFFFFF14] pt-[1vh]">
        <div className="flex items-center justify-between">
          <span className="font-inter text-[1.6vh] font-semibold text-white">{lang("UI_SHOP_CART_TOTAL")}</span>
          <span className="font-inter text-[2vh] font-bold text-tgi-green tabular-nums">{formatMoney(total)}</span>
        </div>
        <div className="grid grid-cols-3 gap-[0.8vh]">
          <button type="button" className={shopButtonClass} disabled={isEmpty || busy} onClick={() => dispatch(clearCart())}>
            <Trash2 className="size-[1.2vh]" strokeWidth={2.4} />
            {lang("UI_SHOP_CART_CLEAR")}
          </button>
          {PAY.map(({ method, icon: Icon, langKey }) => (
            <button
              key={method}
              type="button"
              className={shopPrimaryButtonClass}
              disabled={isEmpty || busy || money[method] < total}
              title={formatMoney(money[method])}
              onClick={() => checkout(method)}
            >
              <Icon className="size-[1.3vh]" strokeWidth={2.4} />
              {lang(langKey)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
