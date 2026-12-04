import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import type { SocialPlan } from "@/types/social";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import {
  planDate,
  usePlan,
  type PlanAction,
} from "@/components/apps/kiwitter/usePlan";
import {
  planConfirmAction,
  planConfirmMessage,
  planPrefix,
} from "@/components/apps/kiwitter/planText";
import PlanHero from "@/components/apps/kiwitter/PlanHero";
import PlanPerks from "@/components/apps/kiwitter/PlanPerks";
import { localizedPerks } from "@/components/apps/kiwitter/planPerksText";
import PlanStatus from "@/components/apps/kiwitter/PlanStatus";

/** A paid plan (Premium or the verified badge): accent hero with the price, perks, plan state and its action. Buying and cancelling ask first. */
export default function PlanScreen({ plan }: { plan: SocialPlan }) {
  const lang = useLang();
  const t = useSocialTheme();
  const light = useAppSelector((s) => s.settings.theme) === "light";
  const { info, busy, run } = usePlan(plan);
  const langCode = useAppSelector((s) => s.lang.current);
  const [confirm, setConfirm] = useState<PlanAction | null>(null);
  const prefix = planPrefix(plan);
  const extra = localizedPerks(info?.extraPerks, langCode);

  const onAction = (action: PlanAction) =>
    action === "resume" ? run(action) : setConfirm(action);
  const accept = () => {
    if (confirm) run(confirm);
    setConfirm(null);
  };

  const buying = confirm === "buy";
  const title = lang(
    buying ? `${prefix}_CONFIRM_TITLE` : "UI_SOCIAL_PLAN_CANCEL_TITLE",
  );
  const message = !info
    ? undefined
    : buying
      ? planConfirmMessage(lang, info)
      : lang(
          `${prefix}_CANCEL_MSG`,
          info.status.until ? planDate(info.status.until) : "",
        );

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <div
        className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]"
        style={{ paddingTop: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
      >
        <div className="flex flex-col gap-[calc(var(--u)*16)]">
          <PlanHero plan={plan} info={info} />
          <PlanPerks
            plan={plan}
            features={info?.features ?? null}
            extra={extra}
          />
          <PlanStatus
            info={info}
            busy={busy}
            onAction={onAction}
            light={light}
          />
        </div>
      </div>
      <SocialTopBar
        title={lang(`${prefix}_BADGE`)}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      <Dialog
        open={confirm !== null}
        theme="kiwitter"
        title={title}
        message={message}
        onClose={() => setConfirm(null)}
        actions={[
          { label: lang("UI_SOCIAL_KEEP"), onPress: () => setConfirm(null) },
          {
            label: buying
              ? planConfirmAction(lang, info)
              : lang("UI_SOCIAL_PLAN_CANCEL"),
            onPress: accept,
            bold: true,
            danger: !buying,
          },
        ]}
      />
    </div>
  );
}
