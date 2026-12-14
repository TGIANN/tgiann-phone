import { formatMoney } from "@/lib/money";
import type {
  SocialPlan,
  SocialPlanInfo,
  SocialPlanMode,
} from "@/types/social";

type Lang = (key: string, ...args: (string | number)[]) => string;

const MODE_KEY: Record<SocialPlanMode, string> = {
  once: "ONCE",
  timed: "TIMED",
  subscription: "SUB",
};

/** Lang key prefix of a plan's own texts (title, tagline, confirm, perks). */
export const planPrefix = (plan: SocialPlan) =>
  plan === "premium" ? "UI_SOCIAL_PREMIUM" : "UI_SOCIAL_VERIFIED";

export const planPrice = (
  info: Pick<SocialPlanInfo, "price" | "currencySymbol">,
) => formatMoney(info.price, info.currencySymbol);

/** "C500 one time" / "$2,500 every 30 days" style label of the offer. */
export const planPriceLabel = (lang: Lang, info: SocialPlanInfo) =>
  lang(
    `UI_SOCIAL_PLAN_PRICE_${MODE_KEY[info.mode]}`,
    planPrice(info),
    info.periodDays,
  );

/** Main button text of the offer. */
export const planBuyLabel = (lang: Lang, info: SocialPlanInfo) =>
  lang(
    `UI_SOCIAL_PLAN_BUY_${MODE_KEY[info.mode]}`,
    planPrice(info),
    info.periodDays,
  );

/** Body of the purchase confirmation dialog. */
export const planConfirmMessage = (lang: Lang, info: SocialPlanInfo) =>
  lang(
    `UI_SOCIAL_PLAN_CONFIRM_${MODE_KEY[info.mode]}`,
    planPrice(info),
    info.periodDays,
  );

/** Confirm button of the purchase dialog. */
export const planConfirmAction = (lang: Lang, info: SocialPlanInfo | null) =>
  lang(
    info?.mode === "subscription"
      ? "UI_SOCIAL_PLAN_SUBSCRIBE"
      : "UI_SOCIAL_PLAN_BUY",
  );
