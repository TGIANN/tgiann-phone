import { Signal } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import GreenCircle from "@/components/shop/GreenCircle";
import SimRow from "@/components/shop/SimRow";
import { SHOP_SIM_ROW_GAP, SHOP_SIM_ROW_HEIGHT, U_PER_VH, shopPanelClass } from "@/components/shop/shopTuning";
import type { ShopSim } from "@/types/shop";

/** "My SIM Cards" rail tab: every SIM registered to the player, each with a Replace action. */
export default function MySimsPanel() {
  const lang = useLang();
  const sims = useAppSelector((s) => s.shop.data?.sims ?? []);
  const simEnabled = useAppSelector((s) => s.shop.data?.simEnabled ?? true);

  return (
    <div className={cn("flex min-h-0 flex-col gap-[1.2vh]", shopPanelClass)}>
      <div className="flex items-end justify-between gap-[1vh] border-b-[0.1vh] border-[#FFFFFF14] pb-[1vh]">
        <div className="flex min-w-0 flex-col gap-[0.4vh]">
          <div className="flex items-center gap-[0.8vh] font-inter text-[1.6vh] font-semibold text-white">
            <GreenCircle />
            {lang("UI_SHOP_MY_SIMS")}
          </div>
          <div className="truncate font-inter text-[1.2vh] text-tgi-secondary">{lang("UI_SHOP_MY_SIMS_DESC")}</div>
        </div>
        {sims.length > 0 && (
          <span className="flex h-[2.4vh] shrink-0 items-center gap-[0.4vh] rounded-full bg-tgi-green-soft px-[0.8vh] font-inter text-[1.1vh] font-bold text-tgi-green tabular-nums">
            <Signal className="size-[1vh]" strokeWidth={2.6} />
            {sims.length}x
          </span>
        )}
      </div>

      <VirtualList<ShopSim>
        items={sims}
        getItemKey={(sim) => sim.number}
        estimateSize={SHOP_SIM_ROW_HEIGHT * U_PER_VH}
        gap={SHOP_SIM_ROW_GAP * U_PER_VH}
        className="min-h-0 flex-1 pr-[0.8vh]"
        empty={
          <div className="flex h-full flex-col items-center justify-center gap-[0.8vh] px-[2vh] text-center text-tgi-secondary">
            <Signal className="size-[3.4vh] opacity-40" strokeWidth={1.8} />
            <span className="font-inter text-[1.4vh] font-medium text-white">{lang(simEnabled ? "UI_SHOP_NO_SIMS" : "UI_SHOP_SIM_DISABLED")}</span>
            {simEnabled && <span className="font-inter text-[1.2vh]">{lang("UI_SHOP_NO_SIMS_DESC")}</span>}
          </div>
        }
        renderItem={(sim) => <SimRow sim={sim} />}
      />
    </div>
  );
}
