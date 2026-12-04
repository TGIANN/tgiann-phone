import { useMemo } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { ContactStore } from "@/types/phone";

/** Contact stores this phone can save to (SIM only in SIM mode) and the one new contacts default to. */
export function useContactStores() {
  const lang = useLang();
  const simEnabled = useAppSelector((s) => s.phone.simEnabled);
  const accountEmail = useAppSelector((s) => s.phone.accountEmail);
  const preferred = useAppSelector((s) => s.settings.contactStore);

  const stores: ContactStore[] = useMemo(() => (simEnabled ? ["sim", "phone", "account"] : ["phone", "account"]), [simEnabled]);
  const defaultStore: ContactStore = stores.includes(preferred) ? preferred : "phone";
  const storeLabels: Record<ContactStore, string> = useMemo(
    () => ({
      sim: lang("UI_CT_STORE_SIM"),
      phone: lang("UI_CT_STORE_PHONE"),
      account: accountEmail ?? lang("UI_CT_STORE_ACCOUNT"),
    }),
    [lang, accountEmail]
  );
  const storeDescriptions: Record<ContactStore, string> = useMemo(
    () => ({
      sim: lang("UI_CT_STORE_SIM_DESC"),
      phone: lang("UI_CT_STORE_PHONE_DESC"),
      account: lang("UI_CT_STORE_ACCOUNT_DESC"),
    }),
    [lang]
  );

  return { stores, defaultStore, storeLabels, storeDescriptions };
}
