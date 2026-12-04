import type { SocialBadge, SocialBadgeFeatureMap, SocialProfileSummary } from "@/types/social";

export interface SocialPerks {
  /** Edit window in minutes, undefined = no editing. */
  edit?: number;
  /** Raised post length, undefined = the normal limit. */
  bodyMax?: number;
  /** Raised images per post, undefined = the normal limit. */
  mediaMax?: number;
  highlight: boolean;
}

type PerkProfile = Pick<SocialProfileSummary, "premium" | "verified" | "badges">;

/** Held badges; summaries from older snapshots may lack the list, then premium / verified still count. */
function badgesOf(profile: PerkProfile): SocialBadge[] {
  if (Array.isArray(profile.badges)) return profile.badges;
  return [...(profile.verified ? (["verified"] as const) : []), ...(profile.premium ? (["premium"] as const) : [])];
}

/** What a profile's badges unlock (the widest of each), mirroring SocialProfiles.perksOf on the server. */
export function perksOf(profile: PerkProfile | null | undefined, features: SocialBadgeFeatureMap | null | undefined): SocialPerks {
  const perks: SocialPerks = { highlight: false };
  if (!profile || !features) return perks;
  for (const badge of badgesOf(profile)) {
    const f = features[badge];
    if (!f) continue;
    if (f.edit) perks.edit = Math.max(perks.edit ?? 0, f.editMinutes);
    if (f.longPosts) perks.bodyMax = Math.max(perks.bodyMax ?? 0, f.bodyMax);
    if (f.moreMedia) perks.mediaMax = Math.max(perks.mediaMax ?? 0, f.mediaMax);
    perks.highlight ||= f.highlight;
  }
  return perks;
}
