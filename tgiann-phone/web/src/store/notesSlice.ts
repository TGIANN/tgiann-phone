import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface PhoneNote {
  id: number;
  title: string;
  body: string;
  /** Folder the note lives in; null/undefined = unfiled. */
  folderId?: number | null;
  favorite: boolean;
  /** Locked notes need the phone pin / TGI Face to open. */
  locked: boolean;
  /** Epoch ms. */
  createdAt: number;
  updatedAt: number;
}

export interface NoteFolder {
  id: number;
  name: string;
  createdAt: number;
}

export interface NotesPayload {
  notes: PhoneNote[];
  /** Only present on the first page. */
  folders?: NoteFolder[];
  hasMore?: boolean;
}

interface NotesState {
  notes: PhoneNote[];
  folders: NoteFolder[];
  loaded: boolean;
  /** More pages exist on the server (paged notesList). */
  hasMore: boolean;
}

const initialState: NotesState = {
  notes: [],
  folders: [],
  loaded: false,
  hasMore: false,
};

const slice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    setNotesData: (s, a: PayloadAction<NotesPayload | null | undefined>) => {
      s.notes = Array.isArray(a.payload?.notes) ? a.payload.notes : [];
      s.folders = Array.isArray(a.payload?.folders) ? a.payload.folders : [];
      s.hasMore = a.payload?.hasMore === true;
      s.loaded = true;
    },
    appendNotes: (s, a: PayloadAction<NotesPayload | null | undefined>) => {
      const incoming = Array.isArray(a.payload?.notes) ? a.payload.notes : [];
      const known = new Set(s.notes.map((n) => n.id));
      for (const note of incoming) {
        if (!known.has(note.id)) s.notes.push(note);
      }
      s.hasMore = a.payload?.hasMore === true;
    },
    upsertNote: (s, a: PayloadAction<PhoneNote>) => {
      const i = s.notes.findIndex((n) => n.id === a.payload.id);
      if (i === -1) s.notes.unshift(a.payload);
      else s.notes[i] = a.payload;
    },
    patchNote: (s, a: PayloadAction<{ id: number; changes: Partial<PhoneNote> }>) => {
      const note = s.notes.find((n) => n.id === a.payload.id);
      if (note) Object.assign(note, a.payload.changes);
    },
    removeNotes: (s, a: PayloadAction<number[]>) => {
      s.notes = s.notes.filter((n) => !a.payload.includes(n.id));
    },
    assignNotesToFolder: (s, a: PayloadAction<{ ids: number[]; folderId: number | null }>) => {
      for (const note of s.notes) {
        if (a.payload.ids.includes(note.id)) note.folderId = a.payload.folderId;
      }
    },
    addNoteFolder: (s, a: PayloadAction<NoteFolder>) => {
      s.folders.unshift(a.payload);
    },
    removeNoteFolder: (s, a: PayloadAction<number>) => {
      s.folders = s.folders.filter((f) => f.id !== a.payload);
      for (const note of s.notes) {
        if (note.folderId === a.payload) note.folderId = null;
      }
    },
  },
});

export const {
  setNotesData,
  appendNotes,
  upsertNote,
  patchNote,
  removeNotes,
  assignNotesToFolder,
  addNoteFolder,
  removeNoteFolder,
} = slice.actions;
export default slice.reducer;
