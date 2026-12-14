import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PhoneContact } from "@/types/phone";
import { numberRenamed } from "@/store/numberRenamed";

export interface ContactsState {
  contacts: PhoneContact[];
  /** Full snapshot fetched this session — SIM swaps invalidate it. */
  loaded: boolean;
  /** null = closed, "new" = create form, number = edit that contact. */
  editorOpen: null | "new" | number;
  /** Contact whose detail panel is open. */
  detailId: number | null;
  /** Fields the "new contact" form opens with (shared contact card). */
  editorPrefill: { name: string; number: string } | null;
  /** Photo picked in the open editor: null = untouched, "" = removed. Lives here so a camera shot survives the editor unmounting. */
  editorPhoto: string | null;
  /** Shared profile photos of numbers and emails ("" = none), fetched on demand. */
  profilePhotos: Record<string, string>;
}

const initialState: ContactsState = {
  contacts: [],
  loaded: false,
  editorOpen: null,
  detailId: null,
  editorPrefill: null,
  editorPhoto: null,
  profilePhotos: {},
};

const byName = (a: PhoneContact, b: PhoneContact) => a.name.localeCompare(b.name);

const slice = createSlice({
  name: "contacts",
  initialState,
  reducers: {
    setContacts: (s, a: PayloadAction<PhoneContact[]>) => {
      s.contacts = [...a.payload].sort(byName);
      s.loaded = true;
    },
    upsertContact: (s, a: PayloadAction<PhoneContact>) => {
      s.contacts = [...s.contacts.filter((c) => c.id !== a.payload.id), a.payload].sort(byName);
    },
    removeContact: (s, a: PayloadAction<number>) => {
      s.contacts = s.contacts.filter((c) => c.id !== a.payload);
      if (s.detailId === a.payload) s.detailId = null;
    },
    setContactDetail: (s, a: PayloadAction<number | null>) => {
      s.detailId = a.payload;
    },
    /** SIM inserted/removed — the visible contact set changed, refetch on next open. */
    invalidateContacts: (s) => {
      s.contacts = [];
      s.loaded = false;
    },
    setContactEditor: (s, a: PayloadAction<null | "new" | number>) => {
      s.editorOpen = a.payload;
      s.editorPhoto = null;
      if (a.payload !== "new") s.editorPrefill = null;
    },
    openContactEditorWith: (s, a: PayloadAction<{ name: string; number: string }>) => {
      s.editorOpen = "new";
      s.editorPrefill = a.payload;
      s.editorPhoto = null;
    },
    /** Keeps typed name/number while the camera takes the editor's photo. */
    stashEditorFields: (s, a: PayloadAction<{ name: string; number: string }>) => {
      s.editorPrefill = a.payload;
    },
    setEditorPhoto: (s, a: PayloadAction<string | null>) => {
      s.editorPhoto = a.payload;
    },
    setProfilePhotos: (s, a: PayloadAction<Record<string, string>>) => {
      Object.assign(s.profilePhotos, a.payload);
    },
    /** Someone changed their photo or its sharing: every contact without a custom photo follows. */
    profilePhotoChanged: (s, a: PayloadAction<{ number?: string; email?: string; url: string }>) => {
      const { number, email, url } = a.payload;
      if (number) {
        s.profilePhotos[number] = url;
        for (const c of s.contacts) if (c.number === number && !c.customAvatar) c.avatarUrl = url || undefined;
      }
      if (email) s.profilePhotos[email.toLowerCase()] = url;
    },
  },
  extraReducers: (b) => {
    b.addCase(numberRenamed, (s, a) => {
      const { old, new: next } = a.payload;
      // a store holding both numbers keeps the contact of the new one, like the server
      const merged = new Set(s.contacts.filter((c) => c.number === next).map((c) => c.store));
      s.contacts = s.contacts.filter((c) => !(c.number === old && merged.has(c.store)));
      for (const c of s.contacts) if (c.number === old) c.number = next;
      if (s.detailId != null && !s.contacts.some((c) => c.id === s.detailId)) s.detailId = null;
      // both photos are asked again: the old number may belong to someone else now
      delete s.profilePhotos[old];
      delete s.profilePhotos[next];
    });
  },
});

export const {
  setContacts, upsertContact, removeContact, invalidateContacts, setContactEditor, setContactDetail, openContactEditorWith,
  stashEditorFields, setEditorPhoto, setProfilePhotos, profilePhotoChanged,
} = slice.actions;
export default slice.reducer;
