import { AnimatePresence, motion } from "motion/react";
import { Bell, House, Mail, Search } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import SocialTopBar from "@/components/social/SocialTopBar";
import SocialTabBar, {
  type SocialTabItem,
} from "@/components/social/SocialTabBar";
import {
  kiwitterNav,
  useKiwitterNav,
  type KiwitterTab,
} from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import HomeTab from "@/components/apps/kiwitter/HomeTab";
import SearchTab from "@/components/apps/kiwitter/SearchTab";
import NotificationsTab from "@/components/apps/kiwitter/NotificationsTab";
import MessagesTab from "@/components/apps/kiwitter/MessagesTab";
import ComposeFab from "@/components/apps/kiwitter/ComposeFab";
import NewMessageFab from "@/components/apps/kiwitter/NewMessageFab";
import KiwitterDrawer from "@/components/apps/kiwitter/KiwitterDrawerItems";

const TABS = {
  home: HomeTab,
  search: SearchTab,
  notifications: NotificationsTab,
  messages: MessagesTab,
};

/** Tab root: top bar (menu, title, own avatar), crossfading tab content, compose / new message FAB, bottom tab bar, drawer. */
export default function KiwitterTabs() {
  const anim = useAnim();
  const lang = useLang();
  const { tab } = useKiwitterNav();
  const state = useKiwitterState();
  const profile = state?.profile;
  const Content = TABS[tab];
  const dmUnread = useAppSelector((s) =>
    (s.chat.apps.kiwitter?.conversations ?? []).reduce(
      (sum, c) => (c.request ? sum : sum + c.unread),
      0,
    ),
  );

  const items: SocialTabItem<KiwitterTab>[] = [
    { id: "home", icon: House, label: lang("UI_SOCIAL_TAB_HOME") },
    { id: "search", icon: Search, label: lang("UI_SOCIAL_TAB_SEARCH") },
    {
      id: "notifications",
      icon: Bell,
      label: lang("UI_SOCIAL_TAB_NOTIFICATIONS"),
      badge: tab === "notifications" ? 0 : (state?.notifications.unread ?? 0),
    },
    {
      id: "messages",
      icon: Mail,
      label: lang("UI_SOCIAL_TAB_MESSAGES"),
      badge: dmUnread,
    },
  ];

  const avatar = profile && (
    <Tooltip label={lang("UI_SOCIAL_MENU_PROFILE")} side="bottom">
      <button
        type="button"
        aria-label={lang("UI_SOCIAL_MENU_PROFILE")}
        onClick={() => kiwitterNav.push({ kind: "profile", ref: profile.id })}
        className="cursor-pointer rounded-full transition duration-150 hover:opacity-85 active:scale-94"
      >
        <Avatar
          src={profile.avatarUrl}
          name={profile.displayName}
          initialSize={13}
          className="size-[calc(var(--u)*33)]"
        />
      </button>
    </Tooltip>
  );

  return (
    <div className="absolute inset-0">
      <AnimatePresence initial={false}>
        <motion.div key={tab} {...anim.socialTab} className="absolute inset-0">
          <Content />
        </motion.div>
      </AnimatePresence>
      <SocialTopBar
        title={lang(
          tab === "messages" ? "UI_SOCIAL_MESSAGES" : "UI_KIWITTER_TITLE",
        )}
        onMenu={() => kiwitterNav.setDrawer(true)}
        menuLabel={lang("UI_SOCIAL_MENU")}
        right={avatar}
      />
      <ComposeFab visible={tab === "home" || tab === "search"} />
      <NewMessageFab visible={tab === "messages"} />
      <SocialTabBar items={items} active={tab} onChange={kiwitterNav.setTab} />
      <KiwitterDrawer />
    </div>
  );
}
