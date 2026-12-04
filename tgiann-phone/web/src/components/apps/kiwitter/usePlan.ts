import { useCallback, useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { applySocialDelta, setSocialPlan } from "@/store/socialSlice";
import type {
  SocialPlan,
  SocialPlanActionResponse,
  SocialPlanInfo,
  SocialPlanInfoResponse,
} from "@/types/social";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

export type PlanAction = "buy" | "cancel" | "resume";

export const planDate = (ts: number) =>
  new Date(ts).toLocaleDateString(calendarLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const toInfo = (
  plan: SocialPlan,
  res: SocialPlanInfoResponse,
): SocialPlanInfo | null =>
  res.ok && res.status
    ? {
        plan,
        active: res.active === true,
        price: res.price ?? 0,
        mode: res.mode ?? "subscription",
        periodDays: res.periodDays ?? 30,
        graceDays: res.graceDays ?? 0,
        features: res.features ?? {
          edit: false,
          editMinutes: 60,
          longPosts: false,
          bodyMax: 1000,
          moreMedia: false,
          mediaMax: 4,
          highlight: false,
        },
        extraPerks: Array.isArray(res.extraPerks)
          ? res.extraPerks.filter((e) => e && typeof e === "object")
          : [],
        currencySymbol: res.currencySymbol || undefined,
        status: res.status,
      }
    : null;

const offerKeyOf = (
  o: Pick<
    SocialPlanInfo,
    "active" | "price" | "mode" | "periodDays" | "currencySymbol" | "features"
  >,
) =>
  JSON.stringify([
    o.active,
    o.price,
    o.mode,
    o.periodDays,
    o.currencySymbol ?? "",
    o.features,
  ]);

/** Plan offer + the viewer's plan state, fetched on open and again when the offer changes (snapshot or planConfig delta). */
export function usePlan(plan: SocialPlan) {
  const dispatch = useAppDispatch();
  const toast = useKiwitterToast();
  const offer = useKiwitterState()?.plans?.[plan];
  const offerKey = offer ? offerKeyOf(offer) : "";
  const [info, setInfo] = useState<SocialPlanInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    kiwitterApi
      .planInfo(plan)
      .then((res) => {
        const next = res ? toInfo(plan, res) : null;
        if (!next) return;
        setInfo(next);
        if (offerKeyOf(next) !== offerKey)
          dispatch(
            setSocialPlan({
              app: KIWITTER_APP,
              plan,
              config: {
                active: next.active,
                price: next.price,
                mode: next.mode,
                periodDays: next.periodDays,
                features: next.features,
                currencySymbol: next.currencySymbol,
              },
            }),
          );
      })
      .catch(() => {});
  }, [plan, offerKey, dispatch]);

  const run = useCallback(
    (action: PlanAction) => {
      if (busy) return;
      setBusy(true);
      const call: Promise<SocialPlanActionResponse> =
        action === "buy"
          ? kiwitterApi.planBuy(plan)
          : action === "cancel"
            ? kiwitterApi.planCancel(plan)
            : kiwitterApi.planResume(plan);
      call
        .then((res) => {
          if (!toast(res)) return;
          const status = res.status;
          if (status) setInfo((prev) => (prev ? { ...prev, status } : prev));
          if (res.profile)
            dispatch(
              applySocialDelta({
                app: KIWITTER_APP,
                delta: {
                  type: "profile",
                  profile: { ...res.profile, mine: true },
                },
              }),
            );
        })
        .catch(() => toast(undefined))
        .finally(() => setBusy(false));
    },
    [plan, busy, toast, dispatch],
  );

  return { info, busy, run };
}
