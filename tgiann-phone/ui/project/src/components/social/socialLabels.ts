import type { SocialReportReason } from "@/types/social";

type Lang = (key: string, ...args: (string | number)[]) => string;

/** Fallback report reasons when the server limits carry none. */
export const SOCIAL_REPORT_REASONS: SocialReportReason[] = ["spam", "harassment", "hate", "violence", "nudity", "scam", "other"];

/** "1 post" / "{n} posts" for trends and hashtag headers. */
export const trendCountLabel = (lang: Lang, count: number, format: (n: number) => string) => (count === 1 ? lang("UI_SOCIAL_TREND_POST_ONE") : lang("UI_SOCIAL_TREND_POSTS", format(count)));
