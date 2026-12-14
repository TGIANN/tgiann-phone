import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import SocialSegmented from "@/components/social/Segmented";
import FeedList from "@/components/social/FeedList";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { SOCIAL_TOPBAR_H } from "@/components/social/SocialTopBar";
import { useSocialFeed } from "@/components/social/useSocialFeed";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";
import type { SocialFeedMode } from "@/types/social";

const SWITCH_H = 46;
/** Air between the switch and the first post at the top of the feed. */
const FEED_GAP = 8;

/** For you / Following switch pinned under the top bar; the feed scrolls in its own box below the switch (nothing passes under it). */
export default function HomeTab() {
  const lang = useLang();
  const t = useSocialTheme();
  const [mode, setMode] = useState<SocialFeedMode>("foryou");
  const feed = useSocialFeed(mode);
  const del = useKiwitterDeletePost();
  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H + SWITCH_H})` }}
      >
        <FeedList
          mode={mode}
          items={feed.items}
          hasMore={feed.hasMore}
          loading={feed.loading}
          loadingMore={feed.loadingMore}
          onLoadMore={feed.loadMore}
          pendingCount={feed.pendingCount}
          onShowPending={feed.showPending}
          paddingStart={FEED_GAP}
          paddingEnd={SOCIAL_TABBAR_H + 80}
          onDelete={del.request}
          canDelete={del.canDelete}
          className="absolute inset-0"
        />
      </div>
      <div
        className="absolute inset-x-0 z-10 flex flex-col justify-end overflow-hidden"
        style={{
          top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})`,
          height: `calc(var(--u) * ${SWITCH_H})`,
          background: t.bg,
        }}
      >
        <SocialSegmented
          variant="underline"
          className="justify-center"
          value={mode}
          onChange={setMode}
          options={[
            { value: "foryou", label: lang("UI_SOCIAL_FEED_FORYOU") },
            { value: "following", label: lang("UI_SOCIAL_FEED_FOLLOWING") },
          ]}
        />
      </div>
      {del.dialog}
    </div>
  );
}
