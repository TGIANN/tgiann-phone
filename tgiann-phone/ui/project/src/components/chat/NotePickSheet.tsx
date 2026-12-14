import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { StickyNote } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { appendNotes, setNotesData, type NotesPayload, type PhoneNote } from "@/store/notesSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatCallTime } from "@/lib/format";
import { MOCK_NOTES } from "@/dev/mockNui";
import PickSheet from "@/components/chat/PickSheet";

interface NotePickSheetProps {
  open: boolean;
  onClose: () => void;
  onPick: (note: PhoneNote) => void;
}

/** Share a note: pick one of the phone's notes (locked notes stay private). */
export default function NotePickSheet({ open, onClose, onPick }: NotePickSheetProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const notes = useAppSelector((s) => s.notes.notes);
  const loaded = useAppSelector((s) => s.notes.loaded);
  const hasMore = useAppSelector((s) => s.notes.hasMore);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;
    fetchNui<NotesPayload>("notesList", { offset: 0 }, { mockData: MOCK_NOTES, mockDelay: 250 })
      .then((data) => dispatch(setNotesData(data)))
      .catch(() => {});
  }, [open, loaded, dispatch]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await fetchNui<NotesPayload>("notesList", { offset: notes.length }, { mockData: { notes: [], hasMore: false }, mockDelay: 250 });
      dispatch(appendNotes(data));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, notes.length, dispatch]);

  const shareable = useMemo(() => notes.filter((n) => !n.locked), [notes]);

  return (
    <PickSheet
      open={open}
      title={lang("UI_MSG_PICK_NOTE")}
      items={shareable}
      getItemKey={(n) => n.id}
      estimateSize={64}
      emptyText={lang("UI_MSG_NO_NOTES")}
      onClose={onClose}
      onLoadMore={loadMore}
      hasMore={hasMore}
      loading={loadingMore || !loaded}
      renderItem={(note) => (
        <button
          onClick={() => onPick(note)}
          className="flex h-[calc(var(--u)*64)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] transition duration-150 active:opacity-60"
        >
          <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-[calc(var(--u)*12)]" style={{ background: t.bg, color: "#f6b100" }}>
            <StickyNote className="w-[calc(var(--u)*20)]" strokeWidth={1.8} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start">
            <span className="w-full truncate text-left text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
              {note.title || lang("UI_MSG_NOTE_UNTITLED")}
            </span>
            <span className="w-full truncate text-left text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
              {note.body.replace(/\s+/g, " ").trim() || formatCallTime(note.updatedAt, lang("UI_YESTERDAY"))}
            </span>
          </span>
        </button>
      )}
    />
  );
}
