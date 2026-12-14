import { useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { openDraft } from "@/store/chatSlice";
import { Image as ImageIcon, MessageCircle, UserRoundX } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import SocialSegmented from "@/components/social/Segmented";
import ProfileHeader from "@/components/social/ProfileHeader";
import FeedList from "@/components/social/FeedList";
import EmptyState from "@/components/social/EmptyState";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterProfile } from "@/components/apps/kiwitter/useKiwitterProfile";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";
import { kiwitterAddress } from "@/components/apps/kiwitter/useKiwitterAddressNames";

type ProfileTab = "posts" | "replies" | "media";

/** Own or someone else's profile: header, Posts / Replies / Media over the fetched posts. */
export default function ProfileScreen({
  profileRef,
}: {
  profileRef: number | string;
}) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const [tab, setTab] = useState<ProfileTab>("posts");
  const {
    profile,
    missing,
    posts,
    hasMore,
    loadMore,
    toggleFollow,
    followBusy,
  } = useKiwitterProfile(profileRef);
  const del = useKiwitterDeletePost();

  const hidden =
    profile?.viewer?.blocked === true || profile?.viewer?.blockedBy === true;
  const items = hidden
    ? []
    : posts.filter((p) =>
        tab === "replies"
          ? p.kind === "reply"
          : tab === "media"
            ? p.media.length > 0
            : p.kind !== "reply",
      );
  const empty =
    tab === "replies"
      ? { icon: MessageCircle, title: lang("UI_SOCIAL_REPLIES") }
      : tab === "media"
        ? { icon: ImageIcon, title: lang("UI_SOCIAL_MEDIA") }
        : { icon: undefined, title: lang("UI_SOCIAL_PROFILE_EMPTY") };

  const header = profile && (
    <div>
      <ProfileHeader
        profile={profile}
        busy={followBusy}
        onFollow={toggleFollow}
        onEdit={() => kiwitterNav.push({ kind: "settings" })}
        onMessage={() => {
          dispatch(
            openDraft({
              app: "kiwitter",
              address: kiwitterAddress(profile.id),
            }),
          );
          kiwitterNav.setTab("messages");
          kiwitterNav.push({ kind: "chat" });
        }}
        onFollowers={() =>
          kiwitterNav.push({
            kind: "follows",
            id: profile.id,
            mode: "followers",
          })
        }
        onFollowing={() =>
          kiwitterNav.push({
            kind: "follows",
            id: profile.id,
            mode: "following",
          })
        }
      />
      {!hidden && (
        <SocialSegmented
          variant="underline"
          value={tab}
          onChange={setTab}
          options={[
            { value: "posts", label: lang("UI_SOCIAL_POSTS") },
            { value: "replies", label: lang("UI_SOCIAL_REPLIES") },
            { value: "media", label: lang("UI_SOCIAL_MEDIA") },
          ]}
        />
      )}
    </div>
  );

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      {missing && !profile ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <EmptyState
            icon={UserRoundX}
            title={lang("UI_SOCIAL_MSG_NOT_FOUND")}
          />
        </div>
      ) : hidden ? (
        <div
          className="ph-scroll absolute inset-x-0 bottom-0 overflow-y-auto"
          style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
        >
          {header}
        </div>
      ) : (
        <FeedList
          mode={`profile-${profile?.id ?? profileRef}-${tab}`}
          items={items}
          hasMore={hasMore}
          loading={!profile}
          onLoadMore={loadMore}
          header={header || undefined}
          paddingStart={6}
          top={SOCIAL_TOPBAR_H}
          paddingEnd={40}
          emptyIcon={hidden ? UserRoundX : empty.icon}
          emptyTitle={
            hidden
              ? lang(
                  profile?.viewer?.blockedBy
                    ? "UI_SOCIAL_PROFILE_BLOCKED_BY"
                    : "UI_SOCIAL_PROFILE_BLOCKED",
                )
              : empty.title
          }
          emptyDesc={hidden ? undefined : lang("UI_SOCIAL_FEED_EMPTY")}
          onDelete={del.request}
          canDelete={del.canDelete}
          className="absolute inset-x-0 bottom-0"
        />
      )}
      <SocialTopBar
        title={profile?.displayName ?? ""}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      {del.dialog}
    </div>
  );
}
