import { Signal, Store, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setShopTab, type ShopTab } from "@/store/shopSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import { SHOP_CATEGORY_GAP, SHOP_CATEGORY_HEIGHT, U_PER_VH, shopCardClass, shopPanelClass } from "@/components/shop/shopTuning";

interface RailEntry {
  key: ShopTab;
  langKey: string;
  icon: LucideIcon;
}

const ENTRIES: RailEntry[] = [
  { key: "store", langKey: "UI_SHOP_TAB_STORE", icon: Store },
  { key: "sims", langKey: "UI_SHOP_MY_SIMS", icon: Signal },
];

/** Left rail (inventory shop categories): the store itself and the player's SIM cards. */
export default function ShopCategoryRail() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const active = useAppSelector((s) => s.shop.tab);

  return (
    <div className={cn("flex min-h-0 flex-col", shopPanelClass)}>
      <VirtualList<RailEntry>
        items={ENTRIES}
        getItemKey={(entry) => entry.key}
        estimateSize={SHOP_CATEGORY_HEIGHT * U_PER_VH}
        gap={SHOP_CATEGORY_GAP * U_PER_VH}
        className="h-full"
        renderItem={(entry) => {
          const isActive = entry.key === active;
          const label = lang(entry.langKey);
          return (
            <button
              type="button"
              aria-pressed={isActive}
              title={label}
              className={cn(
                "relative flex w-full cursor-pointer flex-col items-center justify-center gap-[0.8vh] transition-[color,background-color,border-color,transform,translate,scale,rotate] duration-150 active:scale-96",
                shopCardClass,
                isActive ? "border-tgi-green bg-tgi-green-soft text-tgi-green" : "text-tgi-secondary hover:border-[#FFFFFF26] hover:text-white"
              )}
              style={{ height: `${SHOP_CATEGORY_HEIGHT}vh` }}
              onClick={() => dispatch(setShopTab(entry.key))}
            >
              {isActive && <span className="absolute top-[0.8vh] right-[0.8vh] size-[0.7vh] rounded-full bg-tgi-green" />}
              <entry.icon className="size-[2.6vh]" strokeWidth={1.9} />
              <span className="max-w-full truncate px-[0.8vh] font-inter text-[1.2vh] font-semibold tracking-[0.08em] uppercase">{label}</span>
            </button>
          );
        }}
      />
    </div>
  );
}
