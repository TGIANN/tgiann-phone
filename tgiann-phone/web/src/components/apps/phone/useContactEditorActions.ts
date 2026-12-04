import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { removeContact, setContactEditor, upsertContact } from "@/store/contactsSlice";
import { useLang } from "@/hooks/useLang";
import { addNotification } from "@/store/notifSlice";
import { MOCK_CONTACT_DELETE, MOCK_CONTACT_SAVE } from "@/dev/mockNui";
import type { ContactSaveResult, PhoneContact } from "@/types/phone";

export type ContactEditorFields = Omit<PhoneContact, "id" | "favorite" | "avatarUrl" | "customAvatar">;

/** Save / delete of the contact editor; the picked photo draft rides along with the save. */
export function useContactEditorActions(editing: PhoneContact | undefined) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const photoDraft = useAppSelector((s) => s.contacts.editorPhoto);
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => dispatch(setContactEditor(null));

  const save = async (fields: ContactEditorFields) => {
    if (busy) return;
    setBusy(true);
    try {
      const payload = { id: editing?.id, favorite: editing?.favorite ?? false, ...fields, ...(photoDraft !== null && { customAvatarUrl: photoDraft }) };
      const custom = photoDraft ?? (editing?.customAvatar ? (editing.avatarUrl ?? "") : "");
      const twin = MOCK_CONTACT_SAVE ? contacts.find((c) => c.number === fields.number && c.id !== editing?.id) : undefined;
      const mock = MOCK_CONTACT_SAVE?.contact && {
        ok: true,
        merged: twin !== undefined,
        removedId: twin && editing ? editing.id : undefined,
        contact: {
          ...MOCK_CONTACT_SAVE.contact,
          ...fields,
          id: twin?.id ?? editing?.id ?? Date.now(),
          favorite: payload.favorite,
          avatarUrl: custom || (editing?.customAvatar ? undefined : editing?.avatarUrl),
          customAvatar: custom !== "",
        },
      };
      const res = await fetchNui<ContactSaveResult>("contactSave", payload, { mockData: mock, mockDelay: 250 });
      if (res?.ok && res.contact) {
        if (res.removedId !== undefined) dispatch(removeContact(res.removedId));
        dispatch(upsertContact(res.contact));
        if (res.merged) dispatch(addNotification({ app: "contacts", title: lang("UI_APP_CONTACTS"), message: lang("UI_CT_MERGED", res.contact.name) }));
        close();
      } else {
        setError(lang(res?.error ?? "UI_CT_SAVE_FAILED"));
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!editing || busy) return;
    setBusy(true);
    try {
      const res = await fetchNui<{ ok?: boolean }>("contactDelete", { id: editing.id }, { mockData: MOCK_CONTACT_DELETE, mockDelay: 250 });
      if (res?.ok) {
        dispatch(removeContact(editing.id));
        close();
      }
    } finally {
      setBusy(false);
    }
  };

  return { save, remove, close, busy, error, clearError: () => setError(null) };
}
