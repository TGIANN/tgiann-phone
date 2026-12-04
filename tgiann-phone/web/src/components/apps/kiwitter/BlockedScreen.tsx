import { useEffect, useState, type CSSProperties } from "react";
import { UserRoundCheck } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setBlocked } from "@/store/socialSlice";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/social/EmptyState";
import ProfileRow from "@/components/social/ProfileRow";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialProfileSummary } from "@/types/social";

/** Viewer's block list (Settings → Blocked accounts); Unblock asks first through the shared block dialog. */
export default function BlockedScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const blocked = useKiwitterState()?.blocked ?? null;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    kiwitterApi
      .blocked()
      .then((res) => {
        if (res?.ok)
          dispatch(setBlocked({ app: KIWITTER_APP, items: res.items ?? [] }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dispatch]);

  const unblock = (profile: SocialProfileSummary) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        kiwitterNav.setBlock({ profile, on: false });
      }}
      className="h-[calc(var(--u)*32)] shrink-0 cursor-pointer rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:bg-[var(--kiwitter-hover)] active:scale-96"
      style={
        {
          border: `1px solid ${t.divider}`,
          color: t.text,
          "--kiwitter-hover": t.hover,
        } as CSSProperties
      }
    >
      {lang("UI_SOCIAL_UNBLOCK")}
    </button>
  );

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <VirtualList<SocialProfileSummary>
        items={blocked ?? []}
        estimateSize={64}
        paddingStart={6}
        style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
        paddingEnd={40}
        getItemKey={(p) => p.id}
        loading={loading && blocked === null}
        renderItem={(p) => (
          <ProfileRow
            profile={p}
            onOpen={() => kiwitterNav.push({ kind: "profile", ref: p.id })}
            right={unblock(p)}
          />
        )}
        empty={
          !(loading && blocked === null) && (
            <div className="absolute inset-0">
              <EmptyState
                icon={UserRoundCheck}
                title={lang("UI_SOCIAL_BLOCKED_EMPTY")}
              />
            </div>
          )
        }
        className="absolute inset-x-0 bottom-0"
      />
      <SocialTopBar
        title={lang("UI_SOCIAL_BLOCKED_ACCOUNTS")}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
    </div>
  );
}
