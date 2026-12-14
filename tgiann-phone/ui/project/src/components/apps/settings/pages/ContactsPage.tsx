import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { setContactStore } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { listTheme, useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, RadioMark, Section } from "@/components/apps/settings/parts";
import ListRow from "@/components/common/ListRow";
import { LIST_ROOMY } from "@/components/common/listTheme";
import { useContactStores } from "@/components/apps/phone/useContactStores";
import type { ContactStore } from "@/types/phone";

/** Where new contacts are saved: SIM, this phone or the email account. */
export default function ContactsPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const { stores, defaultStore, storeDescriptions } = useContactStores();

  const pick = (contactStore: ContactStore) => {
    if (contactStore === defaultStore) return;
    dispatch(setContactStore(contactStore));
    fetchNui("updateSettings", { contactStore }).catch(() => {});
  };

  const titles: Record<ContactStore, string> = {
    sim: lang("UI_CT_STORE_SIM"),
    phone: lang("UI_CT_STORE_PHONE"),
    account: lang("UI_CT_STORE_ACCOUNT"),
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Section title={lang("UI_SET_CONTACTS_DEFAULT")}>
        <Card>
          {stores.map((store, index) => (
            <ListRow
              key={store}
              theme={listTheme(t)}
              metrics={LIST_ROOMY}
              title={titles[store]}
              description={storeDescriptions[store]}
              trailing={<RadioMark selected={defaultStore === store} />}
              chevron={false}
              onPress={() => pick(store)}
              divider={index < stores.length - 1}
            />
          ))}
        </Card>
      </Section>
      <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
        {lang("UI_SET_CONTACTS_NOTE")}
      </p>
    </div>
  );
}
