import { plainNote } from "@/components/apps/notes/rich/noteMarkdown";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { fetchNui } from "@/lib/nui";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { SquareCheck, Search, ArrowDownUp, Trash2, Plus, X, Lock } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  setNotesData,
  appendNotes,
  removeNotes,
  assignNotesToFolder,
  addNoteFolder,
  removeNoteFolder,
  type PhoneNote,
  type NoteFolder,
  type NotesPayload,
} from "@/store/notesSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useAnim } from "@/lib/anim";
import { MOCK_NOTES, MOCK_NOTE_FOLDER_CREATE } from "@/dev/mockNui";
import GlassButton from "@/components/GlassButton";
import GlassDropdown from "@/components/GlassDropdown";
import Dialog from "@/components/Dialog";
import PinVerify from "@/components/apps/settings/PinVerify";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import NoteList from "@/components/apps/notes/NoteList";
import NotesTabBar, { type NotesTab } from "@/components/apps/notes/NotesTabBar";
import FoldersView from "@/components/apps/notes/FoldersView";
import NoteEditor from "@/components/apps/notes/NoteEditor";
import NavStack from "@/components/nav/NavStack";
import BackChevron from "@/components/BackChevron";

type NoteSort = "newest" | "oldest" | "az";

const TAB_TITLE_KEYS: Record<NotesTab, string> = {
  home: "UI_NOTES_TITLE",
  folders: "UI_NOTES_FOLDERS",
  favorites: "UI_NOTES_FAVORITES",
  search: "UI_NOTES_SEARCH_TITLE",
  shared: "UI_NOTES_SHARED",
};

export default function NotesApp() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  const notes = useAppSelector((s) => s.notes.notes);
  const folders = useAppSelector((s) => s.notes.folders);
  const loaded = useAppSelector((s) => s.notes.loaded);
  const hasMore = useAppSelector((s) => s.notes.hasMore);
  const themeName = useAppSelector((s) => s.settings.theme);
  const tgiFaceMatch = useAppSelector((s) => s.phone.tgiFaceMatch);
  const [tab, setTab] = useState<NotesTab>("home");
  const [openFolderId, setOpenFolderId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<NoteSort>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [editor, setEditor] = useState<{ note: PhoneNote | null } | null>(null);
  const [unlockNote, setUnlockNote] = useState<PhoneNote | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, { wait: 250 });
  const edge = useScrollEdge(tab);
  const buttonVariant = themeName === "light" ? ("white" as const) : ("glass" as const);
  const openFolder = openFolderId !== null ? folders.find((f) => f.id === openFolderId) : undefined;

  useEffect(() => {
    if (loaded) return;
    fetchNui<NotesPayload>("notesList", { offset: 0 }, { mockData: MOCK_NOTES, mockDelay: 300 })
      .then((data) => dispatch(setNotesData(data)))
      .catch(() => {});
  }, [loaded, dispatch]);

  const loadMore = useCallback(() => {
    if (loadingMore) return;
    setLoadingMore(true);
    fetchNui<NotesPayload>("notesList", { offset: notes.length }, { mockData: MOCK_NOTES, mockDelay: 300 })
      .then((data) => dispatch(appendNotes(data)))
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [loadingMore, notes.length, dispatch]);

  const sortNotes = useCallback(
    (list: PhoneNote[]) =>
      [...list].sort((a, b) => {
        if (sort === "az") return (a.title || "").localeCompare(b.title || "");
        const at = a.updatedAt || a.createdAt;
        const bt = b.updatedAt || b.createdAt;
        return sort === "oldest" ? at - bt : bt - at;
      }),
    [sort]
  );

  const folderNotes = useMemo(() => (openFolderId === null ? [] : sortNotes(notes.filter((note) => note.folderId === openFolderId))), [notes, openFolderId, sortNotes]);

  const visible = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = notes.filter((note) => {
      if (tab === "favorites") return note.favorite;
      if (tab === "shared") return false;
      if (tab === "search") {
        if (!query) return false;
        // Locked note bodies stay hidden from search
        const haystack = (note.locked ? note.title : `${note.title} ${plainNote(note.body)}`).toLowerCase();
        return haystack.includes(query);
      }
      return true;
    });
    return sortNotes(list);
  }, [notes, tab, debouncedSearch, sortNotes]);

  const exitSelection = () => {
    setSelecting(false);
    setSelected([]);
    setMoveMenuOpen(false);
  };

  const switchTab = (next: NotesTab) => {
    setTab(next);
    setOpenFolderId(null);
    setSearch("");
    exitSelection();
  };

  const openNote = (note: PhoneNote) => {
    if (selecting) {
      setSelected((prev) => (prev.includes(note.id) ? prev.filter((id) => id !== note.id) : [...prev, note.id]));
      return;
    }
    if (note.locked && !tgiFaceMatch) {
      setUnlockNote(note);
      return;
    }
    setEditor({ note });
  };

  const startSelection = (note?: PhoneNote) => {
    setSelecting(true);
    setSelected(note ? [note.id] : []);
  };

  const deleteSelected = () => {
    if (!selected.length) return;
    fetchNui("noteDelete", { ids: selected }, { mockData: true }).catch(() => {});
    dispatch(removeNotes(selected));
    exitSelection();
  };

  const moveSelected = (folderId: number | null) => {
    fetchNui("noteSetFolder", { ids: selected, folderId }, { mockData: true }).catch(() => {});
    dispatch(assignNotesToFolder({ ids: selected, folderId }));
    exitSelection();
  };

  const createFolder = async () => {
    const name = newFolderName.trim().slice(0, 40);
    if (!name) return;
    setNewFolderOpen(false);
    setNewFolderName("");
    const folder = await fetchNui<NoteFolder | null>("noteFolderCreate", { name }, { mockData: MOCK_NOTE_FOLDER_CREATE, mockDelay: 200 });
    if (folder?.id) dispatch(addNoteFolder({ ...folder, name: folder.name || name }));
  };

  const deleteOpenFolder = () => {
    if (openFolderId === null) return;
    fetchNui("noteFolderDelete", { id: openFolderId }, { mockData: true }).catch(() => {});
    dispatch(removeNoteFolder(openFolderId));
    setOpenFolderId(null);
  };

  const emptyText =
    tab === "favorites"
        ? { text: lang("UI_NOTES_FAV_EMPTY") }
        : tab === "shared"
          ? { text: lang("UI_NOTES_SHARED_EMPTY"), sub: lang("UI_NOTES_SHARED_EMPTY_SUB") }
          : tab === "search"
            ? { text: debouncedSearch.trim() ? lang("UI_NOTES_NO_RESULTS") : lang("UI_NOTES_SEARCH_HINT") }
            : { text: lang("UI_NOTES_EMPTY"), sub: lang("UI_NOTES_EMPTY_SUB") };

  const bar = (
    <NotesTabBar
      tab={tab}
      onTab={switchTab}
      selecting={selecting}
      selectedCount={selected.length}
      onMoveSelected={() => setMoveMenuOpen(true)}
      onDeleteSelected={deleteSelected}
    />
  );

  const compose = (
    <button
      onClick={() => setEditor({ note: null })}
      className="absolute bottom-[calc(var(--u)*104)] right-[calc(var(--u)*16)] z-10 flex size-[calc(var(--u)*52)] cursor-pointer items-center justify-center rounded-full bg-[#0089ff] text-white shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,137,255,0.4)] transition duration-150 active:scale-95"
    >
      <Plus className="w-[calc(var(--u)*26)]" strokeWidth={2.4} />
    </button>
  );

  const modal = unlockNote ? (
    <div className="absolute inset-0 flex flex-col justify-center" style={{ background: t.bg }}>
      <div className="flex flex-col items-center gap-[calc(var(--u)*10)]">
        <span className="flex size-[calc(var(--u)*56)] items-center justify-center rounded-full bg-[rgba(0,137,255,0.1)]">
          <Lock className="w-[calc(var(--u)*26)] text-[#0089ff]" strokeWidth={2} />
        </span>
        <p className="text-[calc(var(--u)*17)] font-semibold" style={{ color: t.text }}>
          {lang("UI_NOTE_LOCKED")}
        </p>
      </div>
      <PinVerify
        message={lang("UI_NOTE_UNLOCK_MSG")}
        onSuccess={() => {
          const note = unlockNote;
          setUnlockNote(null);
          setEditor({ note });
        }}
        onCancel={() => setUnlockNote(null)}
      />
    </div>
  ) : editor ? (
    <NoteEditor note={editor.note} initialFolderId={openFolderId} onClose={() => setEditor(null)} />
  ) : null;

  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-200" style={{ background: t.bg }}>
      <NavStack
        screens={
          openFolder
            ? [
                {
                  key: `folder-${openFolder.id}`,
                  node: (
                    <FolderScreen
                      folder={openFolder}
                      notes={folderNotes}
                      selecting={selecting}
                      selected={selected}
                      selectedCount={selected.length}
                      buttonVariant={buttonVariant}
                      onBack={() => setOpenFolderId(null)}
                      onDelete={deleteOpenFolder}
                      onExitSelection={exitSelection}
                      onPress={openNote}
                      onLongPress={startSelection}
                      bar={bar}
                      compose={compose}
                    />
                  ),
                },
              ]
            : []
        }
        modal={modal}
        modalKey={unlockNote ? `unlock-${unlockNote.id}` : "note-editor"}
        modalBg={t.bg}
      >
        <div className="absolute inset-0" style={{ background: t.bg }}>
          <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />

          {/* Solid band under the header: the list fades out before it reaches the buttons */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-[calc(var(--u)*150)]" style={{ background: `linear-gradient(180deg, ${t.bg} 0%, ${t.bg} 84%, transparent 100%)` }} />
          {/* Header: selection row or the tab title + actions */}
          <AnimatePresence mode="popLayout" initial={false}>
            {selecting ? (
              <SelectHeader key="hdr-select" count={selected.length} onClose={exitSelection} variant={buttonVariant} />
            ) : (
              <motion.div key={`hdr-${tab}`} {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*56)] z-20">
                <p className="text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
                  {lang(TAB_TITLE_KEYS[tab])}
                </p>
                {tab === "search" ? (
                  <div
                    className="mt-[calc(var(--u)*12)] flex h-[calc(var(--u)*40)] items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*16)]"
                    style={{ background: t.card, color: t.muted }}
                  >
                    <Search className="w-[calc(var(--u)*18)] shrink-0" strokeWidth={2} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={lang("UI_NOTES_SEARCH")}
                      autoFocus
                      className="w-full bg-transparent text-[calc(var(--u)*14)] outline-none placeholder:opacity-70"
                      style={{ color: t.text }}
                    />
                    <button
                      onClick={() => switchTab("home")}
                      className="flex size-[calc(var(--u)*22)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:opacity-50"
                      style={{ background: t.divider, color: t.muted }}
                    >
                      <X className="w-[calc(var(--u)*14)]" strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <div className="mt-[calc(var(--u)*14)] flex items-center justify-end gap-[calc(var(--u)*16)]" style={{ color: t.text }}>
                    <button onClick={() => startSelection()} className="cursor-pointer transition duration-150 active:opacity-50">
                      <SquareCheck className="w-[calc(var(--u)*22)]" strokeWidth={2} />
                    </button>
                    <button onClick={() => switchTab("search")} className="cursor-pointer transition duration-150 active:opacity-50">
                      <Search className="w-[calc(var(--u)*22)]" strokeWidth={2} />
                    </button>
                    <button onClick={() => setSortOpen(true)} className="cursor-pointer transition duration-150 active:opacity-50">
                      <ArrowDownUp className="w-[calc(var(--u)*22)]" strokeWidth={2} />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Content: tabs crossfade in place */}
          <AnimatePresence initial={false}>
            <motion.div key={tab} {...anim.tabSwitch} className="absolute inset-0">
              {tab === "folders" && !selecting ? (
                <div
                  onScroll={edge.onScroll}
                  className="absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*110)] pt-[calc(var(--u)*152)] [&::-webkit-scrollbar]:hidden"
                >
                  <FoldersView onOpenFolder={setOpenFolderId} onCreateFolder={() => setNewFolderOpen(true)} />
                </div>
              ) : (
                <NoteList
                  notes={visible}
                  selecting={selecting}
                  selected={selected}
                  onPress={openNote}
                  onLongPress={startSelection}
                  emptyText={emptyText.text}
                  emptySub={emptyText.sub}
                  onScroll={edge.onScroll}
                  onLoadMore={loadMore}
                  hasMore={hasMore && tab !== "search" && tab !== "shared"}
                  loading={loadingMore}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {!selecting && tab !== "shared" && compose}
          {bar}
        </div>
      </NavStack>

      <GlassDropdown
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        variant={buttonVariant}
        className="right-[calc(var(--u)*16)] top-[calc(var(--u)*118)]"
        selected={sort}
        onSelect={(key) => setSort(key as NoteSort)}
        items={[
          { key: "newest", label: lang("UI_NOTES_SORT_NEWEST") },
          { key: "oldest", label: lang("UI_NOTES_SORT_OLDEST") },
          { key: "az", label: lang("UI_NOTES_SORT_AZ") },
        ]}
      />

      {/* Folder picker for the current selection */}
      <GlassDropdown
        open={moveMenuOpen}
        onClose={() => setMoveMenuOpen(false)}
        variant={buttonVariant}
        className="bottom-[calc(var(--u)*96)] left-1/2 -ml-[calc(var(--u)*85)]"
        onSelect={(key) => moveSelected(key === "__none" ? null : Number(key))}
        items={[
          ...folders.map((folder) => ({ key: String(folder.id), label: folder.name })),
          { key: "__none", label: lang("UI_NOTE_NO_FOLDER") },
        ]}
      />

      {/* New folder dialog */}
      <Dialog
        open={newFolderOpen}
        title={lang("UI_NOTES_NEW_FOLDER")}
        onClose={() => setNewFolderOpen(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setNewFolderOpen(false) },
          { label: lang("UI_OK"), onPress: () => void createFolder(), bold: true },
        ]}
      >
        <input
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          maxLength={40}
          placeholder={lang("UI_NOTES_FOLDER_NAME")}
          autoFocus
          className="w-full rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
          style={{ background: t.bg, color: t.text }}
        />
      </Dialog>
    </div>
  );
}

type ButtonVariant = "glass" | "white";

/** Selection header: close on the left, "N selected" centered. */
function SelectHeader({ count, onClose, variant }: { count: number; onClose: () => void; variant: ButtonVariant }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  return (
    <motion.div {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center">
      <GlassButton onPress={onClose} variant={variant}>
        <X className="w-[calc(var(--u)*22)]" strokeWidth={2.2} />
      </GlassButton>
      <p className="pointer-events-none absolute inset-x-0 text-center text-[calc(var(--u)*18)]" style={{ color: t.text }}>
        {lang("UI_NOTES_SELECTED", count)}
      </p>
    </motion.div>
  );
}

interface FolderScreenProps {
  folder: NoteFolder;
  notes: PhoneNote[];
  selecting: boolean;
  selected: number[];
  selectedCount: number;
  buttonVariant: ButtonVariant;
  onBack: () => void;
  onDelete: () => void;
  onExitSelection: () => void;
  onPress: (note: PhoneNote) => void;
  onLongPress: (note?: PhoneNote) => void;
  bar: ReactNode;
  compose: ReactNode;
}

/** One folder, pushed over the notes list: back / name / delete header and its notes. */
function FolderScreen({ folder, notes, selecting, selected, selectedCount, buttonVariant, onBack, onDelete, onExitSelection, onPress, onLongPress, bar, compose }: FolderScreenProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  const edge = useScrollEdge(folder.id);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      <AnimatePresence mode="popLayout" initial={false}>
        {selecting ? (
          <SelectHeader key="hdr-select" count={selectedCount} onClose={onExitSelection} variant={buttonVariant} />
        ) : (
          <motion.div key="hdr-folder" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center justify-between">
            <GlassButton onPress={onBack} variant={buttonVariant}>
              <BackChevron />
            </GlassButton>
            <p className="pointer-events-none absolute inset-x-0 text-center text-[calc(var(--u)*18)] font-medium" style={{ color: t.text }}>
              {folder.name}
            </p>
            <GlassButton onPress={onDelete} active activeBg="#e03737">
              <Trash2 className="w-[calc(var(--u)*20)] text-white" strokeWidth={2.2} />
            </GlassButton>
          </motion.div>
        )}
      </AnimatePresence>
      <NoteList
        notes={notes}
        selecting={selecting}
        selected={selected}
        onPress={onPress}
        onLongPress={onLongPress}
        emptyText={lang("UI_NOTES_FOLDER_EMPTY")}
        onScroll={edge.onScroll}
      />
      {!selecting && compose}
      {bar}
    </div>
  );
}
