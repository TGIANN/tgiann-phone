import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useStoreNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import StoreHeader from "@/components/apps/appmarket/StoreHeader";
import StoreTabs from "@/components/apps/appmarket/StoreTabs";
import ForYouPage from "@/components/apps/appmarket/pages/ForYouPage";
import ChartPage from "@/components/apps/appmarket/pages/ChartPage";
import CategoriesPage from "@/components/apps/appmarket/pages/CategoriesPage";

const CONTENT_TOP = 157;

/** Games or Apps section: header, text tabs and the tab's list (Figma 249:2051 / 249:2290). */
export default function StoreHome({ section, t, bottomInset }: { section: "games" | "apps"; t: StoreTheme; bottomInset: number }) {
  const anim = useAnim();
  const tab = useStoreNav().tabs[section];
  const game = section === "games";

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-0 top-[calc(var(--u)*60)] px-[calc(var(--u)*16)]">
        <StoreHeader />
      </div>
      <div className="absolute inset-x-0 top-[calc(var(--u)*124)]">
        <StoreTabs section={section} value={tab} t={t} />
      </div>
      <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: `calc(var(--u) * ${CONTENT_TOP})` }}>
        <AnimatePresence initial={false}>
          <motion.div key={`${section}-${tab}`} {...anim.fade} className="absolute inset-0">
            {tab === "forYou" ? (
              <ForYouPage game={game} t={t} bottomInset={bottomInset} />
            ) : tab === "categories" ? (
              <CategoriesPage game={game} t={t} bottomInset={bottomInset} />
            ) : (
              <ChartPage game={game} kind={tab} t={t} bottomInset={bottomInset} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
