import type { SocialBadge, SocialProfileSummary } from "@/types/social";
import Tooltip from "@/components/Tooltip";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { BADGES, badgesOf, primaryBadge } from "@/components/social/badges";
import BadgeSeal from "@/components/social/BadgeSeal";
import { cn } from "@/lib/utils";

interface NameBadgeProps {
  profile: Pick<
    SocialProfileSummary,
    "displayName" | "verified" | "premium" | "badges" | "badge"
  >;
  /** Name size in u; the badge follows it. */
  size?: number;
  /** Every held badge (profile header) instead of the primary one. */
  all?: boolean;
  className?: string;
}

/** One badge seal with its name as the tooltip. */
export function BadgeIcon({
  badge,
  size,
}: {
  badge: SocialBadge;
  size: string;
}) {
  const lang = useLang();
  const label = lang(BADGES[badge].langKey);
  return (
    <Tooltip label={label} side="top" className="inline-flex shrink-0">
      <BadgeSeal badge={badge} size={size} label={label} />
    </Tooltip>
  );
}

/** Display name with its badge; `all` lists every badge the account holds. */
export default function NameBadge({
  profile,
  size = 18,
  all = false,
  className,
}: NameBadgeProps) {
  const t = useSocialTheme();
  const iconSize = `calc(var(--u) * ${Math.round(size * 1.05)})`;
  const primary = primaryBadge(profile);
  const shown = all ? badgesOf(profile) : primary ? [primary] : [];
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-[calc(var(--u)*4)]",
        className,
      )}
    >
      <span
        className="truncate font-bold"
        style={{
          color: t.text,
          fontSize: `calc(var(--u) * ${size})`,
          lineHeight: 1.25,
        }}
      >
        {profile.displayName}
      </span>
      {shown.map((badge) => (
        <BadgeIcon key={badge} badge={badge} size={iconSize} />
      ))}
    </span>
  );
}
