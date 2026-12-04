import { useMemo, useState } from "react";
import { UserRoundX } from "lucide-react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { closePicker, pickNumber } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import VirtualList from "@/components/VirtualList";
import Avatar from "@/components/Avatar";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK, BANK_EMPTY, BANK_SEARCH } from "@/components/apps/bank/bankIcons";
import EmptyState from "@/components/common/EmptyState";
import SearchField from "@/components/common/SearchField";
import type { PhoneContact } from "@/types/phone";

/** Rows start under the header and the 40u toolbar, then scroll beneath both. */
const LIST_TOP = SUB_SCREEN_TOP + 40 + 8;

/** Contacts picker: search pill under the bar, avatar rows with name + number; a tap fills the target field. */
export default function ContactsPickerScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search, { wait: 200 });

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    if (!q) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(q) || (digits && c.number.includes(digits)));
  }, [contacts, query]);

  const title = (
    <>
      {lang("UI_BANK_CONTACTS")}{" "}
      <span className="font-normal tabular-nums" style={{ color: BANK.text50 }}>
        {contacts.length}
      </span>
    </>
  );

  return (
    <BankScreen edgeHeight={LIST_TOP + 20} title={title} onBack={() => dispatch(closePicker())}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder={lang("UI_BANK_CONTACTS_SEARCH")}
            clearLabel={lang("UI_CANCEL")}
            theme={BANK_SEARCH}
            className="absolute inset-x-0 z-20 mx-[calc(var(--u)*10)]"
            style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}
          />

          <VirtualList<PhoneContact>
            items={rows}
            getItemKey={(c) => c.id}
            estimateSize={60}
            paddingStart={LIST_TOP}
            paddingEnd={40}
            onScroll={onScroll}
            className="absolute inset-0 px-[calc(var(--u)*10)]"
            empty={
              <EmptyState
                icon={UserRoundX}
                theme={BANK_EMPTY}
                size="md"
                title={lang(query ? "UI_BANK_CONTACTS_NO_MATCH" : "UI_BANK_CONTACTS_EMPTY")}
                desc={lang("UI_BANK_CONTACTS_EMPTY_HINT")}
                style={{ paddingTop: `calc(var(--u) * ${LIST_TOP + 50})` }}
              />
            }
            renderItem={(contact) => (
              <button
                type="button"
                onClick={() => dispatch(pickNumber(contact.number))}
                className="relative flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*4)] text-left transition duration-150 hover:bg-[rgba(255,255,255,0.04)] active:bg-[rgba(255,255,255,0.08)]"
              >
                <Avatar src={contact.avatarUrl} name={contact.name} initialSize={16} className="size-[calc(var(--u)*38)] shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
                  <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{contact.name}</span>
                  <span className="text-[calc(var(--u)*13)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
                    {formatPhoneNumber(contact.number)}
                  </span>
                </span>
                <span className="text-[calc(var(--u)*13)] leading-none font-medium text-[#2f69ff]">{lang("UI_BANK_CONTACTS_PICK")}</span>
                <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*54)] h-px" style={{ background: BANK.line }} />
              </button>
            )}
          />
        </div>
      )}
    </BankScreen>
  );
}
