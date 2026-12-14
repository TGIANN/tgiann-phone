import { useState } from "react";
import { UserRound } from "lucide-react";
import store from "@/app/store";
import { useAppDispatch, useAppSelector, usePhoneNumberCheck } from "@/app/hooks";
import { setEditorPhoto, stashEditorFields } from "@/store/contactsSlice";
import { useLang } from "@/hooks/useLang";
import { useProfilePhoto } from "@/hooks/useContactName";

import { openCameraForCapture } from "@/lib/cameraCapture";
import AvatarActionSheet, { type AvatarSheetTarget } from "@/components/apps/settings/avatar/AvatarActionSheet";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import type { PhoneContact } from "@/types/phone";

interface ContactPhotoButtonProps {
  contact: PhoneContact | undefined;
  name: string;
  number: string;
}

const ACCENT = "#0089ff";

/** Editor photo: the custom picture of this contact, else the person's own shared photo. Picks stay a draft until Done. */
export default function ContactPhotoButton({ contact, name, number }: ContactPhotoButtonProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const draft = useAppSelector((s) => s.contacts.editorPhoto);
  const isNumber = usePhoneNumberCheck();
  const digits = number.replace(/\D/g, "");
  const sharedPhoto = useProfilePhoto(isNumber(digits) ? digits : null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const saved = contact?.customAvatar ? (contact.avatarUrl ?? "") : "";
  const custom = draft ?? saved;
  const ownPhoto = contact && !contact.customAvatar && contact.number === digits ? contact.avatarUrl : sharedPhoto;
  const shown = custom || ownPhoto;
  const label = lang(custom ? "UI_CONTACT_EDIT_PHOTO" : "UI_CONTACT_ADD_PHOTO");

  const target: AvatarSheetTarget = {
    current: custom,
    onPick: (url) => dispatch(setEditorPhoto(url.trim())),
    onCamera: () => {
      dispatch(stashEditorFields({ name, number }));
      openCameraForCapture("phone", (url) => store.dispatch(setEditorPhoto(url)));
    },
    removeLabel: lang("UI_CONTACT_REMOVE_PHOTO"),
  };

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*8)]">
      <Tooltip label={label} side="bottom">
        <button
          type="button"
          aria-label={label}
          onClick={() => setSheetOpen(true)}
          className="cursor-pointer rounded-full outline-none transition duration-150 hover:opacity-90 active:scale-96"
        >
          {shown ? (
            <Avatar src={shown} name={name} initialSize={48} className="size-[calc(var(--u)*120)]" />
          ) : (
            <span className="flex size-[calc(var(--u)*120)] items-center justify-center rounded-full" style={{ background: dark ? "#1f2228" : "#ffffff" }}>
              <UserRound className="w-[calc(var(--u)*64)]" fill={ACCENT} color={ACCENT} strokeWidth={0} />
            </span>
          )}
        </button>
      </Tooltip>
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        className="cursor-pointer text-[calc(var(--u)*15)] font-medium transition-opacity duration-150 hover:opacity-80 active:opacity-60"
        style={{ color: ACCENT }}
      >
        {label}
      </button>
      <AvatarActionSheet open={sheetOpen} onClose={() => setSheetOpen(false)} name={name || digits} target={target} />
    </div>
  );
}
