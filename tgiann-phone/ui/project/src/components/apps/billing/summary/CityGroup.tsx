import { Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCitizenLookupOpen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { SettingsCard, SettingsGroup, SettingsRow } from "@/components/apps/bank/settingsParts";

/** City officials: entry to the citizen lookup. */
export default function CityGroup() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const official = useAppSelector((s) => s.billing.limits.cityOfficial);
  if (!official) return null;
  return (
    <SettingsGroup title={lang("UI_BILLING_CITY_LOOKUP")}>
      <SettingsCard>
        <SettingsRow icon={Search} tone="blue" label={lang("UI_BILLING_CITY_SEARCH")} description={lang("UI_BILLING_CITY_SEARCH_HINT")} onPress={() => dispatch(setCitizenLookupOpen(true))} divider={false} />
      </SettingsCard>
    </SettingsGroup>
  );
}
