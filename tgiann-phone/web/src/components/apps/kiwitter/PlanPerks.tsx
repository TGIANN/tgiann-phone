import {
  AlignLeft,
  BadgeCheck,
  Images,
  MessageSquareQuote,
  Pencil,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { SocialPlan, SocialBadgeFeatures } from "@/types/social";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import PerkList, { type Perk } from "@/components/apps/kiwitter/PerkList";

/** What a plan gives: its badge, the features the admin turned on (with the free limit under each) and the config's extra lines. */
export default function PlanPerks({
  plan,
  features,
  extra,
}: {
  plan: SocialPlan;
  features: SocialBadgeFeatures | null;
  extra: string[];
}) {
  const lang = useLang();
  const limits = useKiwitterState()?.limits;
  const free = (value: string) => lang("UI_SOCIAL_PLAN_FREE_NOW", value);
  const badge: Perk[] =
    plan === "premium"
      ? [
          {
            icon: BadgeCheck,
            label: lang("UI_SOCIAL_PREMIUM_PERK_BADGE"),
            sub: free(lang("UI_SOCIAL_PLAN_FREE_NONE")),
          },
        ]
      : [
          { icon: BadgeCheck, label: lang("UI_SOCIAL_VERIFIED_PERK_BADGE") },
          { icon: ShieldCheck, label: lang("UI_SOCIAL_VERIFIED_PERK_TRUST") },
        ];
  const perks: Perk[] = [
    ...badge,
    ...(features?.edit
      ? [
          {
            icon: Pencil,
            label: lang("UI_SOCIAL_PLAN_PERK_EDIT", features.editMinutes),
            sub: free(lang("UI_SOCIAL_PLAN_FREE_NO_EDIT")),
          },
        ]
      : []),
    ...(features?.longPosts
      ? [
          {
            icon: AlignLeft,
            label: lang("UI_SOCIAL_PLAN_PERK_LONG", features.bodyMax),
            sub: free(
              lang("UI_SOCIAL_PLAN_FREE_CHARS", limits?.bodyMax ?? 280),
            ),
          },
        ]
      : []),
    ...(features?.moreMedia
      ? [
          {
            icon: Images,
            label: lang("UI_SOCIAL_PLAN_PERK_MEDIA", features.mediaMax),
            sub: free(
              lang("UI_SOCIAL_PLAN_FREE_IMAGES", limits?.mediaMax ?? 1),
            ),
          },
        ]
      : []),
    ...(features?.highlight
      ? [
          {
            icon: MessageSquareQuote,
            label: lang("UI_SOCIAL_PLAN_PERK_REPLIES"),
            sub: free(lang("UI_SOCIAL_PLAN_FREE_REPLIES")),
          },
        ]
      : []),
    ...extra.map((label) => ({ icon: Sparkles, label })),
  ];
  return <PerkList perks={perks} />;
}
