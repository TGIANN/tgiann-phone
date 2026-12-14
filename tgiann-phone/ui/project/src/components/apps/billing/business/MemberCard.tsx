import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { SettingsCard, SettingsRow } from "@/components/apps/bank/settingsParts";
import { percentNumber } from "@/components/apps/billing/billingUtils";
import PercentControl from "@/components/apps/billing/business/PercentControl";
import type { BillingBusiness, BillingMember, BillingRoleEntry } from "@/types/billing";

interface Props {
  business: BillingBusiness;
  /** Business-wide rate shown while the member has no custom commission. */
  businessRate: number;
  member: BillingMember;
  entry: BillingRoleEntry | undefined;
  onChange: (entry: BillingRoleEntry) => void;
}

/** Job grades bill unless switched off; business employees only once the owner allows it. */
const effective = (business: BillingBusiness, entry: BillingRoleEntry | undefined) => ({
  create: business.type === "job" ? entry?.create !== false : entry?.create === true,
  cancelAny: entry?.cancelAny === true,
  viewAll: entry?.viewAll === true,
  customCommission: entry?.customCommission === true,
  commission: entry?.commission,
});

/** Permissions of one grade or employee, plus an optional commission that overrides the business rate. */
export default function MemberCard({ business, businessRate, member, entry, onChange }: Props) {
  const lang = useLang();
  const anim = useAnim();
  const role = effective(business, entry);
  const rate = Math.min(role.customCommission ? (role.commission ?? businessRate) : businessRate, business.commissionMax);

  const set = (value: Partial<ReturnType<typeof effective>>) => {
    const next = { ...role, ...value };
    const out: BillingRoleEntry = { create: next.create, cancelAny: next.cancelAny, viewAll: next.viewAll };
    if (next.customCommission) {
      out.customCommission = true;
      out.commission = next.commission ?? businessRate;
    }
    onChange(out);
  };
  const percent = (n: number) => lang("UI_BILLING_PERCENT", percentNumber(n));

  return (
    <div className="pb-[calc(var(--u)*12)]">
      <p className="px-[calc(var(--u)*4)] pb-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-none font-semibold text-white">{member.label}</p>
      <SettingsCard>
        <SettingsRow label={lang("UI_BILLING_ROLE_CREATE")} toggle={{ on: role.create, onChange: (on) => set({ create: on }) }} />
        <SettingsRow label={lang("UI_BILLING_ROLE_VIEW_ALL")} toggle={{ on: role.viewAll, onChange: (on) => set({ viewAll: on }) }} disabled={!role.create} />
        <SettingsRow label={lang("UI_BILLING_ROLE_CANCEL_ANY")} toggle={{ on: role.cancelAny, onChange: (on) => set({ cancelAny: on }) }} disabled={!role.create} />
        <SettingsRow
          label={lang("UI_BILLING_BIZ_CUSTOM_COMMISSION")}
          description={lang("UI_BILLING_BIZ_CUSTOM_COMMISSION_HINT")}
          value={role.customCommission ? undefined : percent(businessRate)}
          toggle={{ on: role.customCommission, onChange: (on) => set({ customCommission: on, commission: on ? businessRate : undefined }) }}
          disabled={!role.create}
          divider={false}
        />
        <AnimatePresence initial={false}>
          {role.customCommission && (
            <motion.div key="custom-commission" {...anim.bankExpand} className="overflow-hidden">
              <div className="pb-[calc(var(--u)*14)]">
                <PercentControl value={rate} max={business.commissionMax} dim={!role.create} onChange={(commission) => set({ commission })} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SettingsCard>
    </div>
  );
}
