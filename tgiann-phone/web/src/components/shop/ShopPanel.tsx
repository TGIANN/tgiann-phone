import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useKeys } from "@/hooks/useKeys";
import { useShop } from "@/components/shop/useShop";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopCategoryRail from "@/components/shop/ShopCategoryRail";
import ProductPanel from "@/components/shop/ProductPanel";
import MySimsPanel from "@/components/shop/MySimsPanel";
import CartPanel from "@/components/shop/CartPanel";
import ShopFooter from "@/components/shop/ShopFooter";
import ReplaceDialog from "@/components/shop/ReplaceDialog";
import ShopNotifBox from "@/components/shop/ShopNotifBox";

/** Radial dim over the game, same as the inventory shop page. */
const SHADOW = "radial-gradient(circle, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.4) 8%, rgba(0,0,0,0.55) 19%, rgba(0,0,0,0.7) 29%, rgba(0,0,0,0.75) 40%, rgba(0,0,0,0.8) 60%)";

/** Phone store — the tgiann-inventory shop page: rail on the left, products (or the SIM list) in the middle, cart on the right. */
export default function ShopPanel() {
  const anim = useAnim();
  const open = useAppSelector((s) => s.shop.open);
  const data = useAppSelector((s) => s.shop.data);
  const tab = useAppSelector((s) => s.shop.tab);
  const { close } = useShop();

  useKeys({ keys: { Escape: close } }, open);

  return (
    <AnimatePresence>
      {open && data && (
        <div key="shop" className="pointer-events-auto absolute inset-0 z-[60] overflow-hidden font-inter text-white antialiased select-none">
          <motion.div {...anim.shopScrim} className="absolute inset-0" style={{ background: SHADOW }} />
          <motion.div {...anim.shopPanel} className="absolute inset-0 flex flex-col gap-[1.6vh] px-[3vh] py-[2.4vh]">
            <ShopHeader />
            <div className="grid min-h-0 flex-1 gap-[1.6vh]" style={{ gridTemplateColumns: "13vh minmax(0, 1fr) 44vh" }}>
              <ShopCategoryRail />
              {tab === "store" ? <ProductPanel /> : <MySimsPanel />}
              <CartPanel />
            </div>
            <ShopFooter />
          </motion.div>
          <ReplaceDialog />
          <ShopNotifBox />
        </div>
      )}
    </AnimatePresence>
  );
}
