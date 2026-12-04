import type { SocialBadge, SocialProfileSummary } from "@/types/social";

export interface BadgeInfo {
  /** Seal fill; the glyph inside is always white (see BadgeSeal). */
  color: string;
  langKey: string;
}

export const BADGES: Record<SocialBadge, BadgeInfo> = {
  government: { color: "#8b98a5", langKey: "UI_SOCIAL_BADGE_GOVERNMENT" },
  business: { color: "#f5b400", langKey: "UI_SOCIAL_BADGE_BUSINESS" },
  verified: { color: "#1d9bf0", langKey: "UI_SOCIAL_VERIFIED_BADGE" },
  premium: { color: "#7856ff", langKey: "UI_SOCIAL_PREMIUM_BADGE" },
};

export const BADGE_ORDER: SocialBadge[] = [
  "government",
  "business",
  "verified",
  "premium",
];

type BadgeSource = Pick<
  SocialProfileSummary,
  "verified" | "premium" | "badges" | "badge"
>;

/** Held badges in display order; payloads without `badges` fall back to the verified / premium flags. */
export function badgesOf(profile: BadgeSource): SocialBadge[] {
  if (Array.isArray(profile.badges))
    return BADGE_ORDER.filter((b) => profile.badges!.includes(b));
  const list: SocialBadge[] = [];
  if (profile.verified) list.push("verified");
  if (profile.premium) list.push("premium");
  return list;
}

/** Badge next to the name: the picked one while still held, else the first by order. */
export function primaryBadge(profile: BadgeSource): SocialBadge | null {
  const list = badgesOf(profile);
  if (profile.badge && list.includes(profile.badge)) return profile.badge;
  return list[0] ?? null;
}
