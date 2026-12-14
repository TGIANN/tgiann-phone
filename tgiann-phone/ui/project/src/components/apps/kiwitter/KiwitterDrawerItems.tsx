import {
  BadgeCheck,
  Bookmark,
  Crown,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";
import type { CSSProperties } from "react";
import { useLang } from "@/hooks/useLang";
import SocialDrawer, {
  type SocialDrawerItem,
} from "@/components/social/SocialDrawer";
import { useSocialTheme } from "@/components/social/socialTheme";
import {
  kiwitterNav,
  useKiwitterNav,
} from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";

/** Side menu (Figma 811-10414): own profile summary, Profile / Bookmarks / Premium / Verified / Settings rows, Sign out at the bottom. */
export default function KiwitterDrawer() {
  const lang = useLang();
  const t = useSocialTheme();
  const { drawerOpen } = useKiwitterNav();
  const state = useKiwitterState();
  const profile = state?.profile;
  if (!profile) return null;

  const openProfile = () =>
    kiwitterNav.push({ kind: "profile", ref: profile.id });
  const items: SocialDrawerItem[] = [
    {
      id: "profile",
      icon: UserRound,
      label: lang("UI_SOCIAL_MENU_PROFILE"),
      onPress: openProfile,
    },
    {
      id: "bookmarks",
      icon: Bookmark,
      label: lang("UI_SOCIAL_BOOKMARKS"),
      onPress: () => kiwitterNav.push({ kind: "bookmarks" }),
    },
    ...(state.owned
      ? [
          {
            id: "premium",
            icon: Crown,
            label: lang("UI_SOCIAL_PREMIUM_BADGE"),
            onPress: () => kiwitterNav.push({ kind: "premium" }),
          },
        ]
      : []),
    ...(state.owned && (state.plans?.verified?.active || profile.verified)
      ? [
          {
            id: "verified",
            icon: BadgeCheck,
            label: lang("UI_SOCIAL_VERIFIED_BADGE"),
            onPress: () => kiwitterNav.push({ kind: "verified" }),
          },
        ]
      : []),
    {
      id: "settings",
      icon: Settings,
      label: lang("UI_SOCIAL_MENU_SETTINGS"),
      onPress: () => kiwitterNav.push({ kind: "settings" }),
    },
  ];

  const footer = (
    <div className="-mx-[calc(var(--u)*12)] flex flex-col gap-[calc(var(--u)*6)]">
      <div
        aria-hidden
        className="mx-[calc(var(--u)*12)] h-px"
        style={{ background: t.divider }}
      />
      <button
        type="button"
        onClick={() => kiwitterNav.setSignOut(true)}
        className="flex h-[calc(var(--u)*50)] cursor-pointer items-center gap-[calc(var(--u)*16)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-[calc(var(--u)*18)] font-medium transition-[color,background-color,transform,translate,scale,rotate] duration-150 hover:bg-[var(--social-hover)] active:scale-98"
        style={{ color: t.danger, "--social-hover": t.hover } as CSSProperties}
      >
        <LogOut className="size-[calc(var(--u)*22)]" strokeWidth={2} />
        {lang("UI_SOCIAL_SIGN_OUT")}
      </button>
    </div>
  );

  return (
    <SocialDrawer
      open={drawerOpen}
      onClose={() => kiwitterNav.setDrawer(false)}
      profile={profile}
      items={items}
      footer={footer}
      onProfile={openProfile}
      onFollowers={() =>
        kiwitterNav.push({ kind: "follows", id: profile.id, mode: "followers" })
      }
      onFollowing={() =>
        kiwitterNav.push({ kind: "follows", id: profile.id, mode: "following" })
      }
    />
  );
}
