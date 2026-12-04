import { RefreshCw, UserRound } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import SimArt from "@/components/shop/SimArt";
import { useShop } from "@/components/shop/useShop";
import { shopButtonClass, shopCardClass, shopWellClass } from "@/components/shop/shopTuning";
import type { ShopSim } from "@/types/shop";

/** One registered SIM: number, status, who used it last, and Replace (cart-row recipe). */
export default function SimRow({ sim }: { sim: ShopSim }) {
  const lang = useLang();
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const { busy, askReplace } = useShop();

  return (
    <div className={cn("flex items-center gap-[1.2vh] p-[0.8vh]", shopCardClass)}>
      <div className={cn("relative flex size-[5.6vh] shrink-0 items-center justify-center overflow-hidden", shopWellClass)}>
        <SimArt className="w-[3vh]" operator={simOperator} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[0.3vh]">
        <div className="truncate font-inter text-[1.4vh] font-semibold text-white tabular-nums">{formatPhoneNumber(sim.number)}</div>
        <div className="flex items-center gap-[0.8vh] font-inter text-[1.15vh] leading-none">
          <span className={cn("flex items-center gap-[0.5vh]", sim.inUse ? "text-tgi-green" : "text-tgi-secondary")}>
            <span className={cn("size-[0.7vh] rounded-full", sim.inUse ? "bg-tgi-green" : "bg-[#FFFFFF4D]")} />
            {lang(sim.inUse ? "UI_SHOP_IN_USE" : "UI_SHOP_IDLE")}
          </span>
          {sim.generation > 1 && <span className="text-tgi-secondary tabular-nums">· {lang("UI_SHOP_GENERATION", sim.generation)}</span>}
        </div>
        {sim.holderName && (
          <div className="flex items-center gap-[0.5vh] truncate font-inter text-[1.15vh] leading-[1.3] text-tgi-secondary">
            <UserRound className="size-[1.1vh] shrink-0" strokeWidth={2.2} />
            <span className="truncate">{lang("UI_SHOP_LAST_USED", sim.holderName)}</span>
          </div>
        )}
      </div>
      <button type="button" disabled={busy} onClick={() => askReplace(sim.number)} className={cn(shopButtonClass, "shrink-0 px-[1.2vh]")}>
        <RefreshCw className="size-[1.2vh]" strokeWidth={2.4} />
        {lang("UI_SHOP_REPLACE")}
      </button>
    </div>
  );
}
