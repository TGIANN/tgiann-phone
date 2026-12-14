import type { FocusEvent, KeyboardEvent, MouseEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCartCount, type CartLine } from "@/store/shopSlice";
import { cn } from "@/lib/utils";
import SimArt from "@/components/shop/SimArt";
import { PhoneArt } from "@/components/shop/ProductCard";
import { formatMoney } from "@/components/shop/useShop";
import { SHOP_MAX_LINE_COUNT, SHOP_SHIFT_MULTIPLIER, shopCardClass, shopWellClass } from "@/components/shop/shopTuning";

const stepButton =
  "size-[2.8vh] flex items-center justify-center bg-[#222222] text-white cursor-pointer transition-[background-color,color,transform,translate,scale,rotate] duration-150 hover:bg-tgi-green hover:text-tgi-green-text active:scale-94";

/** One cart line (inventory cart row): picture, name, line total, minus / count / plus. */
export default function CartRow({ line }: { line: CartLine }) {
  const dispatch = useAppDispatch();
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const itemImageUrl = useAppSelector((s) => s.phone.itemImageUrl);

  // Typed count commits on blur / Enter (uncontrolled field keyed by the count, so an
  // outside change re-seeds it); an empty field falls back to the current count, zero removes the line
  const commit = (input: HTMLInputElement) => {
    const parsed = parseInt(input.value, 10);
    if (Number.isNaN(parsed)) {
      input.value = String(line.count);
      return;
    }
    dispatch(setCartCount({ key: line.key, count: Math.min(SHOP_MAX_LINE_COUNT, parsed) }));
  };
  const onBlur = (e: FocusEvent<HTMLInputElement>) => commit(e.currentTarget);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commit(e.currentTarget);
  };

  // Shift steps by the multiplier, same as adding from a product card
  const step = (direction: 1 | -1) => (e: MouseEvent<HTMLButtonElement>) => {
    const delta = direction * (e.shiftKey ? SHOP_SHIFT_MULTIPLIER : 1);
    dispatch(setCartCount({ key: line.key, count: line.count + delta }));
  };

  return (
    <div className={cn("flex items-center gap-[1.2vh] p-[0.8vh]", shopCardClass)}>
      <div className={cn("relative flex size-[4.8vh] shrink-0 items-center justify-center overflow-hidden", shopWellClass)}>
        {line.kind === "sim" ? (
          <SimArt className="w-[2.6vh]" operator={simOperator} />
        ) : (
          <PhoneArt src={itemImageUrl && line.itemName ? `${itemImageUrl}${line.itemName}.png` : ""} className="max-h-[70%] w-[70%]" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[0.4vh]">
        <div className="truncate font-inter text-[1.4vh] font-semibold text-white" title={line.label}>
          {line.label}
        </div>
        <div className="font-inter text-[1.2vh] tabular-nums">
          <span className="font-semibold text-tgi-green">{formatMoney(line.price * line.count)}</span>
          <span className="text-tgi-secondary">
            {" "}
            · {line.count} × {formatMoney(line.price)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center overflow-hidden rounded-[0.6vh] border-[0.1vh] border-[#FFFFFF14]">
        <button type="button" className={stepButton} onClick={step(-1)}>
          <Minus className="size-[1vh]" strokeWidth={3} />
        </button>
        <input
          key={line.count}
          type="text"
          inputMode="numeric"
          defaultValue={line.count}
          onInput={(e) => {
            e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "");
          }}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          className="h-[2.8vh] w-[4.4vh] border-x-[0.1vh] border-[#FFFFFF14] bg-[#111111] text-center font-inter text-[1.2vh] font-bold text-white outline-none tabular-nums focus:bg-[#161616]"
        />
        <button type="button" className={stepButton} onClick={step(1)}>
          <Plus className="size-[1vh]" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
