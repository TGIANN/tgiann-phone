import { useDeferredValue } from "react";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import { SocialProvider } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useKiwitterAdapter } from "@/components/apps/kiwitter/kiwitterAdapter";
import { useKiwitterAppTheme } from "@/components/apps/kiwitter/kiwitterTheme";
import {
  kiwitterNav,
  routeKey,
  useKiwitterNav,
  type KiwitterRoute,
} from "@/components/apps/kiwitter/kiwitterNav";
import {
  useKiwitterLoad,
  useKiwitterState,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import { useLaunchHold } from "@/components/launchHold";
import KiwitterTabs from "@/components/apps/kiwitter/KiwitterTabs";
import BannedScreen from "@/components/apps/kiwitter/BannedScreen";
import SignedOutScreen from "@/components/apps/kiwitter/SignedOutScreen";
import OnboardingScreen from "@/components/apps/kiwitter/OnboardingScreen";
import KiwitterResetRoute from "@/components/apps/kiwitter/KiwitterResetRoute";
import ProfileScreen from "@/components/apps/kiwitter/ProfileScreen";
import PostDetailScreen from "@/components/apps/kiwitter/PostDetailScreen";
import SettingsScreen from "@/components/apps/kiwitter/SettingsScreen";
import BookmarksScreen from "@/components/apps/kiwitter/BookmarksScreen";
import { KiwitterComposer } from "@/components/apps/kiwitter/ComposeFab";
import HashtagScreen from "@/components/apps/kiwitter/HashtagScreen";
import FollowListScreen from "@/components/apps/kiwitter/FollowListScreen";
import BlockedScreen from "@/components/apps/kiwitter/BlockedScreen";
import PlanScreen from "@/components/apps/kiwitter/PlanScreen";
import BadgePrefScreen from "@/components/apps/kiwitter/BadgePrefScreen";
import KiwitterChatView from "@/components/apps/kiwitter/KiwitterChatView";
import KiwitterOverlays from "@/components/apps/kiwitter/KiwitterOverlays";
import ChatProvider from "@/components/chat/ChatProvider";
import { KIWITTER_CHAT_ADAPTER } from "@/components/apps/kiwitter/kiwitterChatAdapter";
import { useKiwitterChatSync } from "@/components/apps/kiwitter/useKiwitterChatSync";

/** Kiwitter: X-style social app on the shared social kit. Banned = ban screen; no profile signed in = sign-in screen (log in, switch, create); else tabs + pushed screens. */
export default function KiwitterApp() {
  useKiwitterAppTheme();
  const adapter = useKiwitterAdapter();
  return (
    <SocialProvider adapter={adapter}>
      <ChatProvider adapter={KIWITTER_CHAT_ADAPTER}>
        <KiwitterRoot />
      </ChatProvider>
    </SocialProvider>
  );
}

function renderRoute(route: KiwitterRoute) {
  if (route.kind === "profile") return <ProfileScreen profileRef={route.ref} />;
  if (route.kind === "post") return <PostDetailScreen id={route.id} />;
  if (route.kind === "bookmarks") return <BookmarksScreen />;
  if (route.kind === "hashtag") return <HashtagScreen tag={route.tag} />;
  if (route.kind === "follows")
    return <FollowListScreen id={route.id} mode={route.mode} />;
  if (route.kind === "chat") return <KiwitterChatView />;
  if (route.kind === "blocked") return <BlockedScreen />;
  if (route.kind === "premium" || route.kind === "verified")
    return <PlanScreen key={route.kind} plan={route.kind} />;
  if (route.kind === "badges") return <BadgePrefScreen />;
  if (route.kind === "create")
    return <OnboardingScreen onBack={kiwitterNav.pop} />;
  if (route.kind === "reset") return <KiwitterResetRoute />;
  return <SettingsScreen />;
}

function KiwitterRoot() {
  const t = useSocialTheme();
  // The first load mounts the tabs in a background render instead of inside the store update
  const loaded = useDeferredValue(useKiwitterLoad());
  const state = useKiwitterState();
  const profile = state?.profile;
  const banned = state?.banned;
  // The launch splash already shows the Kiwitter logo; it stays up until the first load lands
  useLaunchHold(!loaded);

  if (!loaded)
    return <div className="absolute inset-0" style={{ background: t.bg }} />;

  if (banned) return <BannedScreen ban={banned} />;
  if (!profile || state?.signedOut) return <SignedOutScreen />;
  return <KiwitterMain />;
}

function KiwitterMain() {
  const t = useSocialTheme();
  const { stack } = useKiwitterNav();
  useKiwitterChatSync();
  const screens: NavScreen[] = stack.map((route, i) => ({
    key: routeKey(route, i),
    node: renderRoute(route),
  }));

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: t.bg }}
    >
      <NavStack screens={screens}>
        <KiwitterTabs />
      </NavStack>
      <KiwitterComposer />
      <KiwitterOverlays />
    </div>
  );
}
