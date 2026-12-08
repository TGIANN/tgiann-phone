import { useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Phone } from "lucide-react";
import type { ContactsListResult, PhoneContact } from "@/types/phone";
import { useAppDispatch, useAppSelector, usePhoneNumberCheck } from "@/app/hooks";
import { setContacts } from "@/store/contactsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatPhoneNumber } from "@/lib/format";
import { MOCK_CONTACTS_LIST } from "@/dev/mockNui";
import Avatar from "@/components/Avatar";
import PickSheet from "@/components/chat/PickSheet";

interface ContactPickSheetProps {
  open: boolean;
  /** Sheet title, the share-contact label by default. */
  title?: string;
  onClose: () => void;
  onPick: (contact: PhoneContact) => void;
  /** Also accept a typed number (a field appears under the title). */
  onNumber?: (number: string) => void;
}

const NUMBER_ROW_H = 52;
const MAX_NUMBER = 15;

/** Pick one of the phone's contacts (share, add to call...); optionally type a number instead. */
export default function ContactPickSheet({ open, title, onClose, onPick, onNumber }: ContactPickSheetProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const loaded = useAppSelector((s) => s.contacts.loaded);
  const isNumber = usePhoneNumberCheck();
  const [typed, setTyped] = useState("");
  const digits = typed.replace(/\D/g, "");

  const close = () => {
    setTyped("");
    onClose();
  };
  const pick = (contact: PhoneContact) => {
    setTyped("");
    onPick(contact);
  };
  const submitNumber = () => {
    if (!onNumber || !isNumber(digits)) return;
    setTyped("");
    onNumber(digits);
  };

  useEffect(() => {
    if (!open || loaded) return;
    fetchNui<ContactsListResult>("contactsList", {}, { mockData: MOCK_CONTACTS_LIST, mockDelay: 250 })
      .then((res) => {
        if (res?.ok) dispatch(setContacts(res.contacts ?? []));
      })
      .catch(() => {});
  }, [open, loaded, dispatch]);

  return (
    <PickSheet
      open={open}
      title={title ?? lang("UI_MSG_PICK_CONTACT")}
      items={contacts}
      getItemKey={(c) => c.id}
      estimateSize={60}
      emptyText={lang("UI_CT_EMPTY")}
      onClose={close}
      loading={!loaded}
      header={
        onNumber ? (
          <div className="flex h-full items-center gap-[calc(var(--u)*8)] pb-[calc(var(--u)*8)]">
            <input
              value={typed}
              inputMode="numeric"
              maxLength={MAX_NUMBER}
              placeholder={lang("UI_CALL_ENTER_NUMBER")}
              onChange={(e) => setTyped(e.target.value.replace(/[^\d\s()+-]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitNumber();
              }}
              className="h-[calc(var(--u)*40)] min-w-0 flex-1 rounded-[calc(var(--u)*12)] px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] tabular-nums outline-none placeholder:opacity-50"
              style={{ background: t.bg, color: t.text }}
            />
            <button
              onClick={submitNumber}
              disabled={!isNumber(digits)}
              className="flex size-[calc(var(--u)*40)] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#34c759] text-white transition duration-150 hover:brightness-110 active:scale-92 disabled:cursor-default disabled:opacity-40"
            >
              <Phone className="w-[calc(var(--u)*18)]" strokeWidth={2} />
            </button>
          </div>
        ) : undefined
      }
      headerHeight={onNumber ? NUMBER_ROW_H : 0}
      renderItem={(contact) => (
        <button
          onClick={() => pick(contact)}
          className="flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] transition duration-150 active:opacity-60"
        >
          <Avatar src={contact.avatarUrl} name={contact.name} initialSize={18} className="size-[calc(var(--u)*44)] shrink-0" />
          <span className="flex min-w-0 flex-col items-start">
            <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
              {contact.name}
            </span>
            <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
              {formatPhoneNumber(contact.number)}
            </span>
          </span>
        </button>
      )}
    />
  );
}
