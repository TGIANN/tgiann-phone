import type { SocialPlan, SocialPlanConfigs, SocialBadgeFeatures, SocialPlanMode, SocialPlanStatus } from "@/types/social";
import {
  livePost,
  mock,
  own,
  summary,
  toPayload,
  withViewer,
} from "@/dev/mockKiwitterStore";

/** Browser-mode Kiwitter plans (premium, verified badge): offers, own plans and post edits. */
const DAY = 86_400_000;

interface MockPlan {
  active: boolean;
  price: number;
  mode: SocialPlanMode;
  periodDays: number;
  graceDays: number;
  currencySymbol?: string;
  features: SocialBadgeFeatures;
  extraPerks: Record<string, string>[];
  until: number | null;
  since: number | null;
  auto: boolean;
  admin: boolean;
  lifetime: boolean;
}

const plan = (mode: SocialPlanMode, price: number, extra: Partial<MockPlan> = {}): MockPlan => ({
  active: true,
  price,
  mode,
  periodDays: 30,
  graceDays: 3,
  features: { edit: true, editMinutes: 180, longPosts: true, bodyMax: 1000, moreMedia: true, mediaMax: 4, highlight: true },
  extraPerks: [],
  until: null,
  since: null,
  auto: false,
  admin: false,
  lifetime: false,
  ...extra,
});

export const mockPlans: Record<SocialPlan, MockPlan> = {
  premium: plan("subscription", 2500),
  verified: plan("once", 500, {
    currencySymbol: "C",
    features: { edit: false, editMinutes: 60, longPosts: true, bodyMax: 500, moreMedia: false, mediaMax: 4, highlight: false },
    extraPerks: [{ en: "Share ad posts for your business", tr: "İşletmen için reklam gönderisi paylaşabilme" }],
  }),
};

const holds = (p: MockPlan) => p.admin || p.lifetime || (p.until !== null && p.until > Date.now());

function syncOwn() {
  const profile = own();
  if (!profile) return;
  profile.premium = holds(mockPlans.premium);
  profile.verified = holds(mockPlans.verified);
}

export function mockKiwitterPlanStatus(key: SocialPlan): SocialPlanStatus {
  const p = mockPlans[key];
  return { on: holds(p), admin: p.admin, lifetime: p.lifetime, auto: p.auto, until: p.until, since: p.since, inGrace: false };
}

export const mockKiwitterPlanConfigs = (): SocialPlanConfigs => ({
  premium: { active: mockPlans.premium.active, price: mockPlans.premium.price, mode: mockPlans.premium.mode, periodDays: mockPlans.premium.periodDays, features: mockPlans.premium.features },
  verified: { active: mockPlans.verified.active, price: mockPlans.verified.price, mode: mockPlans.verified.mode, periodDays: mockPlans.verified.periodDays, features: mockPlans.verified.features, currencySymbol: mockPlans.verified.currencySymbol },
});

/** Own profile payload with the plan fields the server adds for the owner. */
export function mockKiwitterOwnPlanProfile() {
  const profile = own();
  if (!profile) return undefined;
  const { premium, verified } = mockPlans;
  return {
    ...withViewer(profile),
    premiumUntil: premium.until,
    premiumAdmin: premium.admin,
    premiumAuto: premium.auto,
    premiumSince: premium.since,
    premiumLifetime: premium.lifetime,
    verifiedAdmin: verified.admin,
    verifiedLifetime: verified.lifetime,
    verifiedUntil: verified.until,
  };
}

export function mockKiwitterPlanInfo(key: SocialPlan) {
  const p = mockPlans[key];
  return {
    ok: true,
    plan: key,
    active: p.active,
    price: p.price,
    mode: p.mode,
    periodDays: p.periodDays,
    graceDays: p.graceDays,
    features: p.features,
    currencySymbol: p.currencySymbol,
    extraPerks: p.extraPerks,
    status: mockKiwitterPlanStatus(key),
  };
}

export function mockKiwitterPlanBuy(key: SocialPlan) {
  const p = mockPlans[key];
  const tag = key.toUpperCase();
  if (!p.active) return { ok: false, error: `UI_SOCIAL_MSG_${tag}_OFF` };
  if (holds(p)) return { ok: false, error: `UI_SOCIAL_MSG_${tag}_ALREADY` };
  const now = Date.now();
  p.since = p.since ?? now;
  p.lifetime = p.mode === "once";
  p.until = p.mode === "once" ? null : now + p.periodDays * DAY;
  p.auto = p.mode === "subscription";
  syncOwn();
  return { ok: true, message: `UI_SOCIAL_MSG_${tag}_BOUGHT`, status: mockKiwitterPlanStatus(key), profile: mockKiwitterOwnPlanProfile() };
}

export function mockKiwitterPlanCancel(key: SocialPlan) {
  mockPlans[key].auto = false;
  return { ok: true, message: "UI_SOCIAL_MSG_PLAN_CANCELLED", status: mockKiwitterPlanStatus(key) };
}

export function mockKiwitterPlanResume(key: SocialPlan) {
  const p = mockPlans[key];
  if (p.mode !== "subscription" || p.until === null || p.until <= Date.now()) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
  p.auto = true;
  return { ok: true, message: "UI_SOCIAL_MSG_PLAN_RESUMED", status: mockKiwitterPlanStatus(key) };
}

/** Dev panel: both offers on / off. */
export function mockKiwitterTogglePlanOffers() {
  mockPlans.premium.active = !mockPlans.premium.active;
  mockPlans.verified.active = mockPlans.premium.active;
  return mockKiwitterPlanConfigs();
}

/** Dev panel: the city grants permanent premium (or takes it back). Returns the own summary for the badge delta. */
export function mockKiwitterToggleGrant() {
  mockPlans.premium.admin = !mockPlans.premium.admin;
  syncOwn();
  const profile = own();
  return profile ? { ...mockKiwitterOwnPlanProfile()!, ...summary(profile) } : undefined;
}

export function mockKiwitterEditPost(id: number, body: string) {
  const post = livePost(id);
  if (!post || post.authorId !== mock.ownId || post.kind === "repost") return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  const window = (Object.keys(mockPlans) as SocialPlan[]).reduce((max, key) => {
    const p = mockPlans[key];
    return holds(p) && p.features.edit ? Math.max(max, p.features.editMinutes) : max;
  }, 0);
  if (window <= 0) return { ok: false, error: "UI_SOCIAL_MSG_EDIT_NOT_ALLOWED" };
  if (post.createdAt + window * 60_000 < Date.now()) return { ok: false, error: "UI_SOCIAL_MSG_EDIT_EXPIRED" };
  const text = body.trim();
  if (!text && post.media.length === 0) return { ok: false, error: "UI_SOCIAL_MSG_EMPTY_POST" };
  post.body = text || null;
  post.editedAt = Date.now();
  post.editCount = (post.editCount ?? 0) + 1;
  return { ok: true, post: toPayload(post), message: "UI_SOCIAL_MSG_EDITED" };
}

const NO_FEATURES = { edit: false, editMinutes: 60, longPosts: false, bodyMax: 1000, moreMedia: false, mediaMax: 4, highlight: false };

/** What every badge unlocks, as the snapshot carries it. */
export const mockKiwitterBadgeFeatures = () => ({
  premium: mockPlans.premium.features,
  verified: mockPlans.verified.features,
  government: NO_FEATURES,
  business: { ...NO_FEATURES, longPosts: true },
});
