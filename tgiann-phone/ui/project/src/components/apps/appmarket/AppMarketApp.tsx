import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import { screenKey, useStoreNav, type StoreScreen } from "@/components/apps/appmarket/appMarketNav";
import { useStoreTheme, type StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { useAppMarketBoot } from "@/components/apps/appmarket/useAppMarketBoot";
import BottomNav, { BOTTOM_NAV_H } from "@/components/apps/appmarket/BottomNav";
import StoreHome from "@/components/apps/appmarket/StoreHome";
import StoreDialogs from "@/components/apps/appmarket/StoreDialogs";
import SearchPage from "@/components/apps/appmarket/pages/SearchPage";
import ProfilePage from "@/components/apps/appmarket/pages/ProfilePage";
import AppListScreen from "@/components/apps/appmarket/screens/AppListScreen";
import RankingScreen from "@/components/apps/appmarket/ranking/RankingScreen";
import AppDetailScreen from "@/components/apps/appmarket/detail/AppDetailScreen";
import ReviewsScreen from "@/components/apps/appmarket/detail/ReviewsScreen";
import ReviewSheet from "@/components/apps/appmarket/detail/ReviewSheet";

const BOTTOM_INSET = BOTTOM_NAV_H + 16;

function renderScreen(screen: StoreScreen, t: StoreTheme) {
  switch (screen.kind) {
    case "detail":
      return <AppDetailScreen id={screen.id} t={t} bottomInset={BOTTOM_INSET} />;
    case "reviews":
      return <ReviewsScreen id={screen.id} t={t} bottomInset={BOTTOM_INSET} />;
    case "ranking":
      return <RankingScreen game={screen.game} t={t} bottomInset={BOTTOM_INSET} />;
    default:
      return <AppListScreen screen={screen} t={t} bottomInset={BOTTOM_INSET} />;
  }
}

/** App Market: Games / Apps / Search / Profile sections, pushed app pages, review sheet and purchase dialogs. */
export default function AppMarketApp() {
  const anim = useAnim();
  const t = useStoreTheme();
  useAppMarketBoot();
  const nav = useStoreNav();

  const screens: NavScreen[] = nav.stack.map((screen, i) => ({ key: screenKey(screen, i), node: renderScreen(screen, t) }));

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <NavStack screens={screens}>
        <div className="absolute inset-0" style={{ background: t.bg }}>
          <AnimatePresence initial={false}>
            <motion.div key={nav.section} {...anim.fade} className="absolute inset-0">
              {nav.section === "games" || nav.section === "apps" ? (
                <StoreHome section={nav.section} t={t} bottomInset={BOTTOM_INSET} />
              ) : nav.section === "search" ? (
                <SearchPage t={t} bottomInset={BOTTOM_INSET} />
              ) : (
                <ProfilePage t={t} bottomInset={BOTTOM_INSET} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </NavStack>
      <BottomNav section={nav.section} t={t} />
      <ReviewSheet id={nav.reviewSheet} t={t} />
      <StoreDialogs />
    </div>
  );
}
