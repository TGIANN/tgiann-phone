import { useState, type MouseEvent, type ReactNode } from "react";
import { ImageOff, ShoppingCart } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { addToCart, cartKey } from "@/store/shopSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/components/shop/useShop";
import { SHOP_SHIFT_MULTIPLIER, shopButtonClass, shopCardClass, shopWellClass } from "@/components/shop/shopTuning";

interface ProductCardProps {
  kind: "sim" | "phone";
  itemName?: string;
  art: ReactNode;
  name: string;
  description?: string;
  price: number;
}

/** One store item, inventory shop card recipe: picture well, name + price pill, full-width Add to cart. */
export default function ProductCard({ kind, itemName, art, name, description, price }: ProductCardProps) {
  const lang = useLang();
  const dispatch = useAppDispatch();
  const inCart = useAppSelector((s) => s.shop.cart[cartKey(kind, itemName)]?.count ?? 0);

  const add = (e: MouseEvent<HTMLButtonElement>) => {
    dispatch(addToCart({ kind, itemName, label: name, price, count: e.shiftKey ? SHOP_SHIFT_MULTIPLIER : 1 }));
  };

  return (
    <div
      className={cn(
        "flex h-full flex-col gap-[0.8vh] p-[1vh] transition-[border-color] duration-150 hover:border-[#FFFFFF26]",
        shopCardClass,
        inCart > 0 && "border-tgi-green-line hover:border-tgi-green"
      )}
    >
      <div className={cn("relative flex h-[10vh] items-center justify-center overflow-hidden", shopWellClass)}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.07),rgba(0,0,0,0)_62%)]" />
        <div className="relative flex items-center justify-center" style={{ filter: "drop-shadow(0 0.6vh 1.2vh rgba(0,0,0,0.6))" }}>
          {art}
        </div>
        {inCart > 0 && (
          <span className="absolute top-[0.8vh] right-[0.8vh] flex h-[2.4vh] items-center rounded-full bg-tgi-green px-[0.8vh] font-inter text-[1.1vh] font-bold text-tgi-green-text tabular-nums">
            {lang("UI_SHOP_IN_CART", inCart)}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-[0.4vh]">
        <div className="flex items-start justify-between gap-[0.8vh]">
          <div className="line-clamp-2 font-inter text-[1.4vh] leading-[1.3] font-semibold text-white" title={name}>
            {name}
          </div>
          <span className="flex h-[2.4vh] shrink-0 items-center rounded-full bg-tgi-green-soft px-[0.8vh] font-inter text-[1.2vh] font-bold text-tgi-green tabular-nums">
            {formatMoney(price)}
          </span>
        </div>
        {description && (
          <div className="truncate font-inter text-[1.1vh] text-tgi-secondary" title={description}>
            {description}
          </div>
        )}
      </div>

      <button type="button" onClick={add} className={cn(shopButtonClass, "mt-auto w-full hover:border-tgi-green hover:bg-tgi-green hover:text-tgi-green-text")}>
        <ShoppingCart className="size-[1.3vh]" strokeWidth={2.4} />
        {lang("UI_SHOP_ADD_TO_CART")}
      </button>
    </div>
  );
}

/** Phone picture from the inventory image folder, a glyph when the picture is missing. */
export function PhoneArt({ src, className = "max-h-[8vh] w-[7vh]" }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <ImageOff className="size-[3.4vh] text-white opacity-30" strokeWidth={1.6} />;
  }
  return <img src={src} alt="" draggable={false} onError={() => setFailed(true)} className={cn("object-contain", className)} />;
}
