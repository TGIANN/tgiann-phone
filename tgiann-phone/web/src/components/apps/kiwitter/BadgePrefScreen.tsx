import { useState, type CSSProperties, type ReactNode } from "react";
import { Check, Sparkles } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { applySocialDelta } from "@/store/socialSlice";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { BADGES, badgesOf, primaryBadge } from "@/components/social/badges";
import BadgeSeal from "@/components/social/BadgeSeal";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialBadge, SocialProfile } from "@/types/social";

interface OptionRowProps {
  icon: ReactNode;
  label: string;
  selected?: boolean;
  onPick?: () => void;
}

function OptionRow({ icon, label, selected = false, onPick }: OptionRowProps) {
  const t = useSocialTheme();
  return (
    <button
      type="button"
      disabled={!onPick}
      aria-pressed={onPick ? selected : undefined}
      onClick={onPick}
      className="flex h-[calc(var(--u)*52)] w-full items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)] text-left transition-[color,background-color,opacity] duration-150 enabled:cursor-pointer enabled:hover:bg-[var(--kiwitter-hover)] enabled:active:opacity-70"
      style={{ color: t.text, "--kiwitter-hover": t.hover } as CSSProperties}
    >
      <span className="flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="flex-1 truncate text-[calc(var(--u)*15)] font-medium">
        {label}
      </span>
      {selected && (
        <Check
          className="size-[calc(var(--u)*20)] shrink-0"
          style={{ color: t.accent }}
          strokeWidth={2.6}
        />
      )}
    </button>
  );
}

/** Settings → Badge on posts: which held badge posts, replies and chats show; the profile header always shows all. */
export default function BadgePrefScreen() {
  const profile = useKiwitterState()?.profile;
  const lang = useLang();
  const t = useSocialTheme();
  if (!profile) return null;
  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <div
        className="flex flex-col px-[calc(var(--u)*8)]"
        style={{ paddingTop: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
      >
        <p
          className="px-[calc(var(--u)*12)] pb-[calc(var(--u)*14)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]"
          style={{ color: t.muted }}
        >
          {lang("UI_SOCIAL_BADGE_PREF_DESC")}
        </p>
        <BadgeOptions profile={profile} />
      </div>
      <SocialTopBar
        title={lang("UI_SOCIAL_BADGE_PREF")}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
    </div>
  );
}

function BadgeOptions({ profile }: { profile: SocialProfile }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const toast = useKiwitterToast();
  const [busy, setBusy] = useState(false);
  const badges = badgesOf(profile);
  const pref =
    profile.badgePref && badges.includes(profile.badgePref)
      ? profile.badgePref
      : null;
  const choosable = badges.length >= 2;

  const apply = (next: Partial<SocialProfile>) =>
    dispatch(
      applySocialDelta({
        app: KIWITTER_APP,
        delta: { type: "profile", profile: { ...profile, ...next } },
      }),
    );

  const pick = async (badge: SocialBadge | null) => {
    if (busy || badge === pref) return;
    const previous = {
      badgePref: profile.badgePref ?? null,
      badge: profile.badge ?? null,
    };
    apply({ badgePref: badge, badge: primaryBadge({ ...profile, badge }) });
    setBusy(true);
    const res = await kiwitterApi.setBadgePref(badge).catch(() => undefined);
    setBusy(false);
    if (res?.ok && res.profile)
      apply({ ...res.profile, badgePref: res.profile.badgePref || null });
    else apply(previous);
    toast(
      res?.ok
        ? { ok: true, message: "UI_SOCIAL_MSG_BADGE_SAVED" }
        : (res ?? { ok: false }),
    );
  };

  const badgeIcon = (badge: SocialBadge) => (
    <BadgeSeal badge={badge} size="calc(var(--u) * 22)" />
  );

  return (
    <div className="flex flex-col">
      {choosable && (
        <OptionRow
          icon={
            <Sparkles
              className="size-[calc(var(--u)*20)]"
              style={{ color: t.muted }}
              strokeWidth={2}
            />
          }
          label={lang("UI_SOCIAL_BADGE_AUTO")}
          selected={pref === null}
          onPick={() => void pick(null)}
        />
      )}
      {badges.map((badge) => (
        <OptionRow
          key={badge}
          icon={badgeIcon(badge)}
          label={lang(BADGES[badge].langKey)}
          selected={choosable && pref === badge}
          onPick={choosable ? () => void pick(badge) : undefined}
        />
      ))}
    </div>
  );
}
