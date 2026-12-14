import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SettingsCard } from "@/components/apps/bank/settingsParts";
import { percentNumber } from "@/components/apps/billing/billingUtils";
import PercentControl from "@/components/apps/billing/business/PercentControl";

interface Props {
  value: number;
  shared: boolean;
  /** Admin cap of the job, 100 without one. */
  max: number;
  onChange: (value: number) => void;
}

/** Business-wide commission rate every member earns unless they have a custom one. */
export default function CommissionCard({ value, shared, max, onChange }: Props) {
  const lang = useLang();
  return (
    <div className="pb-[calc(var(--u)*20)]">
      <p className="px-[calc(var(--u)*4)] pb-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-none font-semibold text-white">{lang("UI_BILLING_BIZ_COMMISSION")}</p>
      <SettingsCard className="gap-[calc(var(--u)*12)] py-[calc(var(--u)*14)]">
        <div className="flex flex-col gap-[calc(var(--u)*4)]">
          <p className="text-[calc(var(--u)*13)] leading-[1.35]" style={{ color: BANK.text50 }}>
            {lang("UI_BILLING_BIZ_COMMISSION_HINT")}
          </p>
          {shared && (
            <p className="text-[calc(var(--u)*12)] leading-[1.35]" style={{ color: BANK.text50 }}>
              {lang("UI_BILLING_BIZ_COMMISSION_SHARED")}
            </p>
          )}
          {max < 100 && (
            <p className="text-[calc(var(--u)*12)] leading-[1.35]" style={{ color: BANK.text50 }}>
              {lang("UI_BILLING_BIZ_COMMISSION_CAP", lang("UI_BILLING_PERCENT", percentNumber(max)))}
            </p>
          )}
        </div>
        <PercentControl value={value} max={max} onChange={onChange} />
      </SettingsCard>
    </div>
  );
}
