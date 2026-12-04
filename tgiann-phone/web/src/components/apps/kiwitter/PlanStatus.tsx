import type { ReactNode } from "react";
import {
  CalendarCheck,
  Clock,
  Infinity as Forever,
  RefreshCw,
  RefreshCwOff,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { SocialPlanInfo } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { planDate, type PlanAction } from "@/components/apps/kiwitter/usePlan";
import { planBuyLabel } from "@/components/apps/kiwitter/planText";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

interface PlanStatusProps {
  info: SocialPlanInfo | null;
  busy: boolean;
  onAction: (action: PlanAction) => void;
  light: boolean;
}

function Line({
  icon: Icon,
  children,
  color,
}: {
  icon: LucideIcon;
  children: ReactNode;
  color: string;
}) {
  return (
    <p
      className="flex items-center gap-[calc(var(--u)*10)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium"
      style={{ color }}
    >
      <Icon className="size-[calc(var(--u)*19)] shrink-0" strokeWidth={2} />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  );
}

/** Plan state under the perks and its one main action: buy, cancel or resume renewal. */
export default function PlanStatus({
  info,
  busy,
  onAction,
  light,
}: PlanStatusProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const status = info?.status;
  const until = status?.until ?? null;
  const paid =
    status?.on === true && !status.admin && !status.lifetime && until !== null;

  let body: ReactNode = null;
  let action: { label: string; key: PlanAction; primary: boolean } | null =
    null;

  if (!info || !status) {
    body = (
      <span
        className="block h-[calc(var(--u)*20)] w-2/3 animate-pulse rounded-full"
        style={{ background: t.chip }}
      />
    );
  } else if (status.admin) {
    body = (
      <Line icon={ShieldCheck} color={t.text}>
        {lang("UI_SOCIAL_PLAN_GRANTED")}
      </Line>
    );
  } else if (status.lifetime) {
    body = (
      <Line icon={Forever} color={t.text}>
        {lang("UI_SOCIAL_PLAN_LIFETIME")}
      </Line>
    );
  } else if (paid) {
    const renewable = info.mode === "subscription";
    body = (
      <>
        <Line icon={CalendarCheck} color={t.text}>
          {lang("UI_SOCIAL_PLAN_ACTIVE_UNTIL", planDate(until))}
        </Line>
        <Line icon={status.auto ? RefreshCw : RefreshCwOff} color={t.muted}>
          {lang(
            status.auto
              ? "UI_SOCIAL_PLAN_RENEWS"
              : renewable
                ? "UI_SOCIAL_PLAN_NO_RENEW"
                : "UI_SOCIAL_PLAN_TIMED_NOTE",
          )}
        </Line>
        {status.inGrace && (
          <div
            className="rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)]"
            style={{ background: "rgba(255,176,32,0.14)" }}
          >
            <Line icon={TriangleAlert} color={light ? "#9a5b00" : "#ffb020"}>
              {lang(
                "UI_SOCIAL_PLAN_GRACE",
                planDate(until + info.graceDays * DAY),
              )}
            </Line>
          </div>
        )}
      </>
    );
    if (status.auto)
      action = {
        label: lang("UI_SOCIAL_PLAN_CANCEL"),
        key: "cancel",
        primary: false,
      };
    else if (renewable)
      action = {
        label: lang("UI_SOCIAL_PLAN_RESUME"),
        key: "resume",
        primary: true,
      };
  } else if (!info.active) {
    body = (
      <Line icon={Clock} color={t.muted}>
        {lang("UI_SOCIAL_PLAN_UNAVAILABLE")}
      </Line>
    );
  } else {
    action = { label: planBuyLabel(lang, info), key: "buy", primary: true };
  }

  return (
    <div
      className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*16)]"
      style={{
        background: action?.key === "buy" ? "transparent" : t.card,
        padding: action?.key === "buy" ? 0 : undefined,
      }}
    >
      {body}
      {action && (
        <button
          type="button"
          onClick={() => onAction(action.key)}
          disabled={busy}
          className={cn(
            "h-[calc(var(--u)*48)] w-full cursor-pointer rounded-full px-[calc(var(--u)*20)] text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:brightness-110 active:scale-97 disabled:cursor-default",
            busy && "opacity-60",
          )}
          style={
            action.primary
              ? { background: t.accent, color: "#ffffff" }
              : { background: t.chip, color: t.danger }
          }
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
