import { ListOrdered, Palette, ReceiptText, Store, Users } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectBusiness, senderKey, setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { SettingsCard, SettingsGroup, SettingsRow } from "@/components/apps/bank/settingsParts";
import { BrandMark } from "@/components/apps/billing/billingUi";
import { percentNumber } from "@/components/apps/billing/billingUtils";
import ChipPicker from "@/components/apps/billing/ChipPicker";
import BusinessStats from "@/components/apps/billing/business/BusinessStats";
import { useBusinessLoad, useSelectedBusiness } from "@/components/apps/billing/business/useBusiness";
import EmptyState from "@/components/common/EmptyState";

/** Business tab for bosses and owners: which business, its numbers, then price list, staff and brand. */
export default function BusinessPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  useBusinessLoad();
  const businesses = useAppSelector((s) => s.billing.businesses);
  const selectedKey = useAppSelector((s) => s.billing.businessKey);
  const business = useSelectedBusiness();

  if (!businesses || !business) {
    return (
      <EmptyState icon={Store} theme={BANK_EMPTY} size="md" desc={lang(businesses ? "UI_BILLING_BIZ_NONE" : "UI_BILLING_LOADING")} className="pt-[calc(var(--u)*80)]" />
    );
  }

  const staffCount = business.members.length;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*12)] pb-[calc(var(--u)*8)]">
      {businesses.length > 1 && <ChipPicker options={businesses.map((b) => ({ key: senderKey(b), label: b.label }))} value={selectedKey} onChange={(key) => dispatch(selectBusiness(key))} />}

      <div className="flex items-center gap-[calc(var(--u)*14)] px-[calc(var(--u)*4)]">
        <BrandMark label={business.label} color={business.color} logo={business.logo} size={56} />
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
          <p className="truncate text-[calc(var(--u)*20)] leading-[1.3] font-bold text-white">{business.label}</p>
          <p className="truncate text-[calc(var(--u)*13)] leading-[1.3]" style={{ color: BANK.text50 }}>
            {business.vatRate > 0 ? lang("UI_BILLING_BIZ_VAT_LINE", lang("UI_BILLING_PERCENT", percentNumber(business.vatRate))) : lang("UI_BILLING_BIZ_NO_VAT")}
          </p>
        </div>
      </div>

      <SettingsGroup title={lang("UI_BILLING_BIZ_STATS")}>
        <BusinessStats key={senderKey(business)} business={business} />
      </SettingsGroup>

      <SettingsGroup title={lang("UI_BILLING_BIZ_MANAGE")}>
        <SettingsCard>
          <SettingsRow icon={ReceiptText} tone="green" label={lang("UI_BILLING_BIZ_INVOICES")} description={lang("UI_BILLING_BIZ_INVOICES_DESC")} onPress={() => dispatch(setBusinessScreen("invoices"))} />
          <SettingsRow icon={ListOrdered} label={lang("UI_BILLING_BIZ_PRICES")} description={lang(business.fromMenu ? "UI_BILLING_BIZ_PRICES_MENU" : business.listOnly ? "UI_BILLING_BIZ_PRICES_LOCKED" : "UI_BILLING_BIZ_PRICES_DESC")} value={String(business.prices.length)} onPress={() => dispatch(setBusinessScreen("prices"))} />
          <SettingsRow icon={Users} tone="blue" label={lang("UI_BILLING_BIZ_STAFF")} description={lang(business.type === "job" ? "UI_BILLING_BIZ_STAFF_JOB" : "UI_BILLING_BIZ_STAFF_OWNABLE")} value={String(staffCount)} onPress={() => dispatch(setBusinessScreen("roles"))} />
          <SettingsRow icon={Palette} label={lang("UI_BILLING_BIZ_BRAND")} description={lang(business.logoPending ? "UI_BILLING_BIZ_LOGO_PENDING" : business.logoRejected ? "UI_BILLING_BIZ_LOGO_REJECTED" : "UI_BILLING_BIZ_BRAND_DESC")} onPress={() => dispatch(setBusinessScreen("brand"))} divider={false} />
        </SettingsCard>
      </SettingsGroup>
    </div>
  );
}
