import { AnimatePresence, motion } from "motion/react";
import { Landmark, TriangleAlert, Wallet } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useShop } from "@/components/shop/useShop";
import { formatMoney } from "@/lib/money";
import type { ShopMoneyType } from "@/components/shop/shopApi";
import { shopButtonClass, shopPanelClass, shopPrimaryButtonClass } from "@/components/shop/shopTuning";

const PAY: { method: ShopMoneyType; icon: typeof Wallet; langKey: string }[] = [
  { method: "cash", icon: Wallet, langKey: "UI_SHOP_PAY_CASH" },
  { method: "bank", icon: Landmark, langKey: "UI_SHOP_PAY_BANK" },
];

/** Confirms replacing a lost SIM: same number on a new card, older copies die. Paid with cash or bank. */
export default function ReplaceDialog() {
  const anim = useAnim();
  const lang = useLang();
  const number = useAppSelector((s) => s.shop.replaceNumber);
  const price = useAppSelector((s) => s.shop.data?.simReplacePrice ?? 0);
  const money = useAppSelector((s) => s.shop.data?.money ?? { cash: 0, bank: 0 });
  const { cancelReplace, confirmReplace } = useShop();

  return (
    <AnimatePresence>
      {number !== null && (
        <div key="replace" className="absolute inset-0 z-10 flex items-center justify-center">
          <motion.button {...anim.shopScrim} className="absolute inset-0 cursor-default bg-[rgba(0,0,0,0.6)]" onClick={cancelReplace} />
          <motion.div {...anim.shopDialog} className={cn("relative flex w-[48vh] flex-col gap-[1.4vh] p-[2vh]", shopPanelClass)}>
            <div className="flex items-start gap-[1.2vh]">
              <span className="flex size-[3.6vh] shrink-0 items-center justify-center rounded-full bg-[#EF444426] text-[#F87171]">
                <TriangleAlert className="size-[1.8vh]" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="font-inter text-[1.7vh] leading-[2.2vh] font-bold text-white">{lang("UI_SHOP_REPLACE_TITLE")}</p>
                <p className="mt-[0.6vh] font-inter text-[1.3vh] leading-[1.9vh] text-tgi-light">{lang("UI_SHOP_REPLACE_DESC", formatPhoneNumber(number))}</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t-[0.1vh] border-[#FFFFFF14] pt-[1vh]">
              <span className="font-inter text-[1.4vh] font-semibold text-white">{lang("UI_SHOP_CART_TOTAL")}</span>
              <span className="font-inter text-[1.8vh] font-bold text-tgi-green tabular-nums">{formatMoney(price)}</span>
            </div>
            <div className="grid grid-cols-3 gap-[0.8vh]">
              <button type="button" onClick={cancelReplace} className={shopButtonClass}>
                {lang("UI_CANCEL")}
              </button>
              {PAY.map(({ method, icon: Icon, langKey }) => (
                <button
                  key={method}
                  type="button"
                  disabled={money[method] < price}
                  title={formatMoney(money[method])}
                  onClick={() => confirmReplace(number, method)}
                  className={shopPrimaryButtonClass}
                >
                  <Icon className="size-[1.3vh]" strokeWidth={2.4} />
                  {lang(langKey)}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
