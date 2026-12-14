import { Bell } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/social/EmptyState";
import NotificationRow from "@/components/social/NotificationRow";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { SOCIAL_TOPBAR_H } from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterNotifications } from "@/components/apps/kiwitter/useKiwitterNotifications";
import type { SocialNotification } from "@/types/social";

/** Likes, replies, reposts, quotes, mentions and follows, newest first. Tap opens the post, follows open the profile. */
export default function NotificationsTab() {
  const lang = useLang();
  const t = useSocialTheme();
  const { items, fetched, hasMore, loadingMore, loadMore, fresh } =
    useKiwitterNotifications();

  const open = (item: SocialNotification) => {
    if (item.post) kiwitterNav.push({ kind: "post", id: item.post.id });
    else kiwitterNav.push({ kind: "profile", ref: item.actor.id });
  };

  if (!fetched) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="size-[calc(var(--u)*22)] animate-spin rounded-full border-[calc(var(--u)*2.5)]"
          style={{ borderColor: t.divider, borderTopColor: t.accent }}
        />
      </div>
    );
  }

  return (
    <VirtualList<SocialNotification>
      items={items}
      estimateSize={96}
      paddingStart={6}
      style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
      paddingEnd={SOCIAL_TABBAR_H + 20}
      getItemKey={(item) => item.id}
      onLoadMore={loadMore}
      hasMore={hasMore}
      loading={loadingMore}
      renderItem={(item, index) => (
        <div className="relative">
          <NotificationRow
            item={fresh.has(item.id) ? { ...item, seen: false } : item}
            onOpen={open}
          />
          {index < items.length - 1 && (
            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
              style={{ background: t.divider }}
            />
          )}
        </div>
      )}
      empty={
        <div className="absolute inset-0 flex items-center justify-center">
          <EmptyState
            icon={Bell}
            title={lang("UI_SOCIAL_NOTIFICATIONS_EMPTY")}
          />
        </div>
      }
      className="absolute inset-x-0 bottom-0"
    />
  );
}
