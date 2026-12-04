import type { CSSProperties } from "react";
import { Calendar, EyeOff, Mail, MapPin } from "lucide-react";
import type { SocialProfile } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { formatCount } from "@/lib/format";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import NameBadge from "@/components/social/NameBadge";
import RichText from "@/components/social/RichText";
import FollowButton from "@/components/social/FollowButton";
import BlockedPill from "@/components/social/BlockedPill";
import ProfileMenu from "@/components/social/ProfileMenu";
import EmptyState from "@/components/social/EmptyState";
import ProfileImages from "@/components/social/ProfileImages";
import { useSocial } from "@/components/social/SocialContext";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

export { PROFILE_BANNER_H } from "@/components/social/ProfileImages";

interface ProfileHeaderProps {
  profile: SocialProfile;
  onFollow?: () => void;
  onMessage?: () => void;
  onEdit?: () => void;
  onFollowers?: () => void;
  onFollowing?: () => void;
  /** Follow request in flight. */
  busy?: boolean;
}

/** Profile top: banner, overlapping avatar, follow/edit controls + "..." menu, name, bio, meta row and counts.
 *  Blocked by them: name only + "can't see" state. Blocked by the viewer: red "Blocked" pill that asks to unblock (adapter `onBlock`). */
export default function ProfileHeader({
  profile,
  onFollow,
  onMessage,
  onEdit,
  onFollowers,
  onFollowing,
  busy = false,
}: ProfileHeaderProps) {
  const t = useSocialTheme();
  const lang = useLang();
  const { onBlock } = useSocial();
  const blocked = profile.viewer?.blocked === true;
  const blockedBy = profile.viewer?.blockedBy === true;
  const joined = new Date(profile.createdAt).toLocaleDateString(calendarLocale(), {
    month: "long",
    year: "numeric",
  });
  const count = (value: number, label: string, onPress?: () => void) => (
    <button
      type="button"
      onClick={onPress}
      disabled={!onPress}
      className="flex cursor-pointer items-baseline gap-[calc(var(--u)*5)] text-[calc(var(--u)*17)] leading-[calc(var(--u)*24)] hover:underline disabled:cursor-default disabled:no-underline"
      style={{ color: t.muted }}
    >
      <span className="font-bold tabular-nums" style={{ color: t.text }}>
        {formatCount(value)}
      </span>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col" style={{ background: t.bg }}>
      <ProfileImages
        profile={profile}
        actions={
          <div className="flex items-center gap-[calc(var(--u)*8)] pt-[calc(var(--u)*15)]">
            {!profile.mine && <ProfileMenu profile={profile} />}
            {!profile.mine && onMessage && !blocked && !blockedBy && (
              <IconButton
                label={lang("UI_SOCIAL_MESSAGE")}
                size={34}
                onClick={onMessage}
                style={{ border: `1px solid ${t.divider}`, color: t.text }}
              >
                <Mail className="size-[calc(var(--u)*18)]" strokeWidth={2} />
              </IconButton>
            )}
            {profile.mine
              ? onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="h-[calc(var(--u)*34)] cursor-pointer rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*15)] font-semibold transition duration-150 hover:bg-[var(--social-hover)] active:scale-96"
                    style={
                      {
                        border: `1px solid ${t.divider}`,
                        color: t.text,
                        "--social-hover": t.hover,
                      } as CSSProperties
                    }
                  >
                    {lang("UI_SOCIAL_EDIT_PROFILE")}
                  </button>
                )
              : blocked
                ? onBlock && (
                    <BlockedPill onPress={() => onBlock(profile, false)} />
                  )
                : onFollow &&
                  !blockedBy && (
                    <FollowButton
                      following={profile.viewer?.following ?? false}
                      busy={busy}
                      onPress={onFollow}
                    />
                  )}
          </div>
        }
      />
      <div className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*10)] pb-[calc(var(--u)*14)]">
        <div className="flex flex-col gap-[calc(var(--u)*2)]">
          <NameBadge profile={profile} size={25} all />
          <div className="flex items-center gap-[calc(var(--u)*6)]">
            <span
              className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]"
              style={{ color: t.muted }}
            >
              @{profile.handle}
            </span>
            {profile.viewer?.followedBy && (
              <span
                className="shrink-0 rounded-[calc(var(--u)*5)] px-[calc(var(--u)*6)] py-[calc(var(--u)*2)] text-[calc(var(--u)*12)] font-medium"
                style={{ background: t.chip, color: t.muted }}
              >
                {lang("UI_SOCIAL_FOLLOWS_YOU")}
              </span>
            )}
          </div>
        </div>
        {blockedBy && (
          <EmptyState
            icon={EyeOff}
            title={lang("UI_SOCIAL_PROFILE_BLOCKED_BY")}
            className="pt-[calc(var(--u)*30)]"
          />
        )}
        {blocked && (
          <p
            className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium"
            style={{ color: t.danger }}
          >
            {lang("UI_SOCIAL_PROFILE_BLOCKED")}
          </p>
        )}
        {!blockedBy && profile.bio && (
          <RichText
            text={profile.bio}
            className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]"
            style={{ color: t.text }}
          />
        )}
        {!blockedBy && (
          <>
            <div
              className="flex flex-wrap items-center gap-x-[calc(var(--u)*14)] gap-y-[calc(var(--u)*4)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]"
              style={{ color: t.muted }}
            >
              {profile.location && (
                <span className="flex min-w-0 items-center gap-[calc(var(--u)*5)]">
                  <MapPin
                    className="size-[calc(var(--u)*18)] shrink-0"
                    strokeWidth={1.9}
                  />
                  <span className="truncate">{profile.location}</span>
                </span>
              )}
              <span className="flex items-center gap-[calc(var(--u)*5)]">
                <Calendar
                  className="size-[calc(var(--u)*18)] shrink-0"
                  strokeWidth={1.9}
                />
                {lang("UI_SOCIAL_JOINED", joined)}
              </span>
            </div>
            <div className="flex items-center gap-[calc(var(--u)*18)]">
              {count(
                profile.followingCount,
                lang("UI_SOCIAL_FOLLOWING_COUNT"),
                onFollowing,
              )}
              {count(
                profile.followersCount,
                lang("UI_SOCIAL_FOLLOWERS"),
                onFollowers,
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
