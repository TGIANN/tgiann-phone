import { useMemo } from "react";
import { Download, MessageSquareText, ShoppingBag } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { selectAllApps, selectInstalledIds } from "@/store/appsSelectors";
import Avatar from "@/components/Avatar";
import VirtualList from "@/components/VirtualList";
import Segmented from "@/components/common/Segmented";
import { storeNav, useStoreNav, type ProfileTab } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import AppRow from "@/components/apps/appmarket/tiles/AppRow";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import { StarRow } from "@/components/apps/appmarket/tiles/Stars";
import type { PhoneAppEntry } from "@/types/apps";

const EMPTY = {
  installed: { icon: Download, title: "UI_APPMARKET_NO_INSTALLED", desc: "UI_APPMARKET_NO_INSTALLED_HINT" },
  purchases: { icon: ShoppingBag, title: "UI_APPMARKET_NO_PURCHASES", desc: "UI_APPMARKET_NO_PURCHASES_HINT" },
  reviews: { icon: MessageSquareText, title: "UI_APPMARKET_NO_MY_REVIEWS", desc: "UI_APPMARKET_NO_MY_REVIEWS_HINT" },
};

/** Player card and their installed apps, purchases and own reviews. */
export default function ProfilePage({ t, bottomInset }: { t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const tab = useStoreNav().profileTab;
  const name = useAppSelector((s) => s.settings.profileName);
  const avatar = useAppSelector((s) => s.settings.avatarUrl);
  const all = useAppSelector(selectAllApps);
  const installedIds = useAppSelector(selectInstalledIds);
  const purchased = useAppSelector((s) => s.apps.purchased);
  const myReviews = useAppSelector((s) => s.apps.myReviews);

  const lists = useMemo(() => {
    const byId = new Map(all.map((app) => [app.id, app]));
    const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((app): app is PhoneAppEntry => !!app);
    return {
      installed: pick(installedIds).filter((app) => app.removable || app.source !== "builtin"),
      purchases: pick(purchased),
      reviews: pick(Object.keys(myReviews)),
    };
  }, [all, installedIds, purchased, myReviews]);
  const list = lists[tab];

  const empty = EMPTY[tab];
  const options: { value: ProfileTab; label: string }[] = [
    { value: "installed", label: lang("UI_APPMARKET_PROFILE_INSTALLED") },
    { value: "purchases", label: lang("UI_APPMARKET_PROFILE_PURCHASES") },
    { value: "reviews", label: lang("UI_APPMARKET_PROFILE_REVIEWS") },
  ];

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex shrink-0 flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*60)] pb-[calc(var(--u)*8)]">
        <div className="flex items-center gap-[calc(var(--u)*14)]">
          <Avatar src={avatar} name={name} initialSize={24} className="size-[calc(var(--u)*60)] shrink-0" />
          <div className="flex min-w-0 flex-col">
            <p className="truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-bold" style={{ color: t.text }}>
              {name || lang("UI_APPMARKET_PROFILE")}
            </p>
            <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
              {lang("UI_APPMARKET_PROFILE_SUMMARY", lists.installed.length, lists.purchases.length)}
            </p>
          </div>
        </div>
        <Segmented value={tab} options={options} onChange={storeNav.profileTab} theme={{ track: t.card, thumb: "#0089ff", text: t.muted, activeText: "#ffffff", hoverText: t.text }} size="sm" />
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualList
          key={tab}
          items={list}
          estimateSize={64}
          gap={16}
          paddingStart={12}
          paddingEnd={bottomInset}
          getItemKey={(app) => app.id}
          className="absolute inset-0 px-[calc(var(--u)*16)]"
          empty={<StoreEmpty t={t} icon={empty.icon} title={lang(empty.title)} desc={lang(empty.desc)} />}
          renderItem={(app) => <AppRow app={app} t={t} action={tab !== "reviews"} subtitle={<ProfileSubtitle app={app} tab={tab} t={t} review={myReviews[app.id]} />} />}
        />
      </div>
    </div>
  );
}

function ProfileSubtitle({ app, tab, t, review }: { app: PhoneAppEntry; tab: ProfileTab; t: StoreTheme; review?: { stars: number; text?: string } }) {
  const lang = useLang();
  if (tab === "reviews" && review) {
    return (
      <span className="flex min-w-0 flex-col gap-[calc(var(--u)*2)]">
        <StarRow value={review.stars} size={13} color={t.muted} />
        {review.text && (
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {review.text}
          </span>
        )}
      </span>
    );
  }
  const text = tab === "purchases" ? ((app.price ?? 0) > 0 ? formatMoney(app.price) : lang("UI_APPMARKET_FREE")) : (app.developer ?? "");
  return (
    <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
      {text}
    </span>
  );
}
