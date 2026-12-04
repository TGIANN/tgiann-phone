import { useEffect, useRef, useState } from "react";
import { fetchNui } from "@/lib/nui";
import type { LexicalEditor } from "lexical";
import { INSERT_CHECK_LIST_COMMAND } from "@lexical/list";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { upsertNote, removeNotes, type PhoneNote } from "@/store/notesSlice";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatNoteMeta } from "@/components/apps/notes/noteUtils";
import { MOCK_NOTE_SAVE } from "@/dev/mockNui";
import GlassButton from "@/components/GlassButton";
import GlassDropdown from "@/components/GlassDropdown";
import Dialog from "@/components/Dialog";
import BackChevron from "@/components/BackChevron";
import NoteActionBar from "@/components/apps/notes/NoteActionBar";
import NoteRichEditor from "@/components/apps/notes/rich/NoteRichEditor";
import { plainNote } from "@/components/apps/notes/rich/noteMarkdown";

const MAX_TITLE = 80;

interface NoteEditorProps {
  /** null = new note. */
  note: PhoneNote | null;
  /** Folder preselected when composing from an open folder. */
  initialFolderId: number | null;
  onClose: () => void;
}

export default function NoteEditor({ note, initialFolderId, onClose }: NoteEditorProps) {
  const dispatch = useAppDispatch();
  const requestTDrop = useRequestTDrop();
  const t = useSettingsTheme();
  const lang = useLang();
  const themeName = useAppSelector((s) => s.settings.theme);
  const pin = useAppSelector((s) => s.phone.pin);
  const folders = useAppSelector((s) => s.notes.folders);
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [favorite, setFavorite] = useState(note?.favorite ?? false);
  const [locked, setLocked] = useState(note?.locked ?? false);
  const [folderId, setFolderId] = useState<number | null>(note?.folderId ?? initialFolderId);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [needPinOpen, setNeedPinOpen] = useState(false);
  const editorRef = useRef<LexicalEditor | null>(null);
  const [initialBody] = useState(note?.body ?? "");
  const skipSave = useRef(false);
  const saveRef = useRef({ title, body, favorite, locked, folderId });
  const buttonVariant = themeName === "light" ? ("white" as const) : ("glass" as const);
  const [metaTs] = useState(() => note?.updatedAt ?? Date.now());
  useEffect(() => { saveRef.current = { title, body, favorite, locked, folderId }; });

  // Persist on unmount — covers back, home gesture and the phone closing mid-edit
  useEffect(() => {
    const id = note?.id;
    const createdAt = note?.createdAt;
    return () => {
      if (skipSave.current) return;
      const s = saveRef.current;
      const cleanTitle = s.title.trim().slice(0, MAX_TITLE);
      if (id === undefined && !cleanTitle && !s.body.trim()) return;
      const now = Date.now();
      const payload = { id, title: cleanTitle, body: s.body, favorite: s.favorite, locked: s.locked, folderId: s.folderId };
      fetchNui<PhoneNote | null>("noteSave", payload, { mockData: MOCK_NOTE_SAVE, mockDelay: 100 })
        .then((saved) => {
          if (saved?.id) dispatch(upsertNote({ ...saved, title: cleanTitle, body: s.body, favorite: s.favorite, locked: s.locked, folderId: s.folderId }));
        })
        .catch(() => {});
      // Optimistic entry for existing notes so the list updates instantly
      if (id !== undefined) {
        dispatch(upsertNote({ id, title: cleanTitle, body: s.body, favorite: s.favorite, locked: s.locked, folderId: s.folderId, createdAt: createdAt ?? now, updatedAt: now }));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteNote = () => {
    skipSave.current = true;
    setDeleteOpen(false);
    if (note?.id !== undefined) {
      fetchNui("noteDelete", { ids: [note.id] }, { mockData: true }).catch(() => {});
      dispatch(removeNotes([note.id]));
    }
    onClose();
  };

  const toggleLock = () => {
    if (locked) {
      setLocked(false);
      return;
    }
    if (!pin) {
      setNeedPinOpen(true);
      return;
    }
    setLocked(true);
  };

  // TDrop the note. The server reads the STORED note, so the current
  // draft is saved first; only existing notes can be shared (new ones save
  // on close).
  const shareNote = async () => {
    if (note?.id === undefined) return;
    const s = saveRef.current;
    const cleanTitle = s.title.trim().slice(0, MAX_TITLE);
    await fetchNui("noteSave", { id: note.id, title: cleanTitle, body: s.body, favorite: s.favorite, locked: s.locked, folderId: s.folderId }, { mockData: MOCK_NOTE_SAVE, mockDelay: 100 }).catch(() => {});
    requestTDrop({ kind: "note", noteId: note.id, title: cleanTitle || lang("UI_TDROP_NOTE") });
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col" style={{ background: t.bg }}>
      <div className="absolute left-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20">
        <GlassButton variant={buttonVariant} onPress={onClose}>
          <BackChevron />
        </GlassButton>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*24)] pb-[calc(var(--u)*96)] pt-[calc(var(--u)*124)]">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE}
          placeholder={lang("UI_NOTE_TITLE_PH")}
          className="w-full bg-transparent text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-semibold outline-none"
          style={{ color: t.text }}
        />
        <p className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {formatNoteMeta(metaTs)}
          {"  |  "}
          {lang("UI_NOTE_CHARACTERS", plainNote(body).length)}
        </p>
        <NoteRichEditor
          initial={initialBody}
          onChange={setBody}
          placeholder={lang("UI_NOTE_BODY_PH")}
          color={t.text}
          muted={t.muted}
          editorRef={editorRef}
        />
      </div>

      {/* Folder picker */}
      <GlassDropdown
        open={folderMenuOpen}
        onClose={() => setFolderMenuOpen(false)}
        variant={buttonVariant}
        className="bottom-[calc(var(--u)*96)] left-1/2 -ml-[calc(var(--u)*85)]"
        selected={folderId === null ? "__none" : String(folderId)}
        onSelect={(key) => setFolderId(key === "__none" ? null : Number(key))}
        items={[
          ...folders.map((folder) => ({ key: String(folder.id), label: folder.name })),
          { key: "__none", label: lang("UI_NOTE_NO_FOLDER") },
        ]}
      />

      <NoteActionBar
        light={themeName === "light"}
        favorite={favorite}
        locked={locked}
        inFolder={folderId !== null}
        canShare={note?.id !== undefined}
        onChecklist={() => editorRef.current?.dispatchCommand(INSERT_CHECK_LIST_COMMAND, undefined)}
        onFavorite={() => setFavorite(!favorite)}
        onLock={toggleLock}
        onFolder={() => setFolderMenuOpen(true)}
        onDelete={() => setDeleteOpen(true)}
        onShare={shareNote}
      />

      <Dialog
        open={deleteOpen}
        title={lang("UI_NOTE_DELETE")}
        message={lang("UI_NOTE_DELETE_SUB")}
        onClose={() => setDeleteOpen(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setDeleteOpen(false) },
          { label: lang("UI_DELETE"), onPress: deleteNote, danger: true, bold: true },
        ]}
      />
      <Dialog
        open={needPinOpen}
        title={lang("UI_NOTE_LOCK_NEED_PIN")}
        message={lang("UI_NOTE_LOCK_NEED_PIN_SUB")}
        onClose={() => setNeedPinOpen(false)}
        actions={[{ label: lang("UI_OK"), onPress: () => setNeedPinOpen(false), bold: true }]}
      />
    </div>
  );
}
