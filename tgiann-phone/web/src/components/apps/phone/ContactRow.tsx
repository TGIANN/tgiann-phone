import { memo } from "react";
import type { PhoneContact } from "@/types/phone";
import { useAppDispatch } from "@/app/hooks";
import { setContactDetail } from "@/store/contactsSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Avatar from "@/components/Avatar";

interface ContactRowProps {
  contact: PhoneContact;
  divider: boolean;
}

/** One contacts row: avatar, name, indented divider. Tap opens the editor. */
function ContactRow({ contact, divider }: ContactRowProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();

  return (
    <div className="relative">
      <button
        onClick={() => dispatch(setContactDetail(contact.id))}
        className="flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center gap-[calc(var(--u)*8)] transition duration-150 active:opacity-60"
      >
        <Avatar src={contact.avatarUrl} name={contact.name} initialSize={15} className="size-[calc(var(--u)*32)] shrink-0" />
        <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
          {contact.name}
        </span>
      </button>
      {divider && (
        <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*40)] right-0 h-px" style={{ background: t.divider }} />
      )}
    </div>
  );
}

export default memo(ContactRow);
