import { fetchNui } from "@/lib/nui";
import { Copy, PenLine, CircleAlert, CircleCheck, Trash2, type LucideIcon } from "lucide-react";
import type { PhoneContact } from "@/types/phone";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setKeypadOpen, setKeypadValue, setNumberBlocked, setPhoneTab } from "@/store/callsSlice";
import { setContactDetail } from "@/store/contactsSlice";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import { formatPhoneNumber } from "@/lib/format";
import Popover from "@/components/Popover";

const RED = "#fe4256";

interface ContactMorePopoverProps {
  open: boolean;
  onClose: () => void;
  contact: PhoneContact;
  onDelete: () => void;
}

/** More menu of the contact panel (Figma 273:5467) — anchored above the bottom bar. */
export default function ContactMorePopover({ open, onClose, contact, onDelete }: ContactMorePopoverProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const blocked = useAppSelector((s) => s.calls.blocked.includes(contact.number));
  const bg = dark ? "#212429" : "#ffffff";

  const toggleBlock = () => {
    dispatch(setNumberBlocked({ number: contact.number, blocked: !blocked }));
    fetchNui("callBlock", { number: contact.number, blocked: !blocked }, { mockData: true }).catch(() => {});
  };

  const editBeforeCall = () => {
    dispatch(setContactDetail(null));
    dispatch(setPhoneTab("calls"));
    dispatch(setKeypadValue(contact.number));
    dispatch(setKeypadOpen(true));
  };

  const item = (icon: LucideIcon, label: string, onPress: () => void, color?: string) => {
    const Icon = icon;
    return (
      <button
        onClick={() => {
          onClose();
          onPress();
        }}
        className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*6)] transition duration-100 hover:opacity-60 active:opacity-40"
        style={{ color: color ?? (dark ? "#ffffff" : "#111111") }}
      >
        <Icon className="w-[calc(var(--u)*18)] shrink-0" strokeWidth={1.8} />
        <span className="whitespace-nowrap text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">{label}</span>
      </button>
    );
  };

  return (
    <Popover
      open={open}
      onClose={onClose}
      origin="bottom right"
      className="bottom-[calc(var(--u)*104)] right-[calc(var(--u)*24)] w-max min-w-[calc(var(--u)*206)] max-w-[calc(var(--u)*330)] rounded-[calc(var(--u)*14)] p-[calc(var(--u)*16)]"
      style={{ background: bg, boxShadow: "0 calc(var(--u)*12) calc(var(--u)*36) rgba(0,0,0,0.35)" }}
    >
            {/* Tail pointing at the more button */}
            <span
              className="absolute -bottom-[calc(var(--u)*5)] right-[calc(var(--u)*28)] size-[calc(var(--u)*12)] rotate-45"
              style={{ background: bg }}
            />
            <p className="pb-[calc(var(--u)*8)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: dark ? "#ffffff" : "#111111" }}>
              {formatPhoneNumber(contact.number)}
            </p>
            {item(Copy, lang("UI_CT_COPY_NUMBER"), () => copyText(formatPhoneNumber(contact.number)))}
            {item(PenLine, lang("UI_CT_EDIT_BEFORE_CALL"), editBeforeCall)}
            {blocked ? item(CircleCheck, lang("UI_CT_UNBLOCK"), toggleBlock) : item(CircleAlert, lang("UI_CT_BLOCK"), toggleBlock, RED)}
            {item(Trash2, lang("UI_DELETE"), onDelete)}
    </Popover>
  );
}
