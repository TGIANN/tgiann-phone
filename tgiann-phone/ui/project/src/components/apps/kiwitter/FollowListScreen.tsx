import { useState } from "react";
import { UserRoundPlus, UsersRound } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/social/EmptyState";
import FollowRow from "@/components/social/FollowRow";
import SocialSegmented from "@/components/social/Segmented";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import { useKiwitterFollows } from "@/components/apps/kiwitter/useKiwitterFollows";
import type { SocialFollowItem, SocialFollowMode } from "@/types/social";

const SWITCH_H = 46;

/** Followers | Following of one profile; rows open the profile, the pill follows optimistically. */
export default function FollowListScreen({
  id,
  mode: initialMode,
}: {
  id: number;
  mode: SocialFollowMode;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const [mode, setMode] = useState(initialMode);
  const profile = useKiwitterState()?.profiles[id];
  const list = useKiwitterFollows(id, mode);
  const followers = mode === "followers";

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H + SWITCH_H})` }}
      >
        <VirtualList<SocialFollowItem>
          key={mode}
          items={list.items}
          estimateSize={64}
          paddingStart={6}
          paddingEnd={40}
          getItemKey={(item) => item.id}
          onLoadMore={list.loadMore}
          hasMore={list.hasMore}
          loading={list.loading || list.loadingMore}
          renderItem={(item) => (
            <FollowRow
              item={item}
              onOpen={() => kiwitterNav.push({ kind: "profile", ref: item.id })}
            />
          )}
          empty={
            !list.loading && (
              <div className="absolute inset-0">
                <EmptyState
                  icon={followers ? UsersRound : UserRoundPlus}
                  title={lang(
                    followers
                      ? "UI_SOCIAL_FOLLOWERS_EMPTY"
                      : "UI_SOCIAL_FOLLOWING_EMPTY",
                  )}
                />
              </div>
            )
          }
          className="absolute inset-0"
        />
      </div>
      <SocialTopBar
        title={
          profile?.displayName ??
          lang(
            followers
              ? "UI_SOCIAL_FOLLOWERS_TITLE"
              : "UI_SOCIAL_FOLLOWING_TITLE",
          )
        }
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      >
        <SocialSegmented<SocialFollowMode>
          variant="underline"
          className="justify-center"
          value={mode}
          onChange={setMode}
          options={[
            { value: "followers", label: lang("UI_SOCIAL_FOLLOWERS_TITLE") },
            { value: "following", label: lang("UI_SOCIAL_FOLLOWING_TITLE") },
          ]}
        />
      </SocialTopBar>
    </div>
  );
}
