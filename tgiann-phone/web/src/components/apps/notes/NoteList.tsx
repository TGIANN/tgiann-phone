import { plainNote } from "@/components/apps/notes/rich/noteMarkdown";
import { useRef } from "react";
import { motion } from "motion/react";
import { Heart, Lock, Check } from "lucide-react";
import type { PhoneNote } from "@/store/notesSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useAnim } from "@/lib/anim";
import { formatNoteDate } from "@/components/apps/notes/noteUtils";
import VirtualList from "@/components/VirtualList";
import { cn } from "@/lib/utils";

const LONG_PRESS_MS = 380;

interface NoteListProps {
  notes: PhoneNote[];
  selecting: boolean;
  selected: number[];
  onPress: (note: PhoneNote) => void;
  onLongPress: (note: PhoneNote) => void;
  emptyText: string;
  emptySub?: string;
  onScroll?: (e: React.UIEvent<HTMLElement>) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
}

export default function NoteList({ notes, selecting, selected, onPress, onLongPress, emptyText, emptySub, onScroll, onLoadMore, hasMore, loading }: NoteListProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const startPress = (note: PhoneNote) => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      onLongPress(note);
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <VirtualList
      items={notes}
      estimateSize={118}
      gap={8}
      paddingStart={152}
      paddingEnd={110}
      getItemKey={(note) => note.id}
      onScroll={onScroll}
      onLoadMore={onLoadMore}
      hasMore={hasMore}
      loading={loading}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={
        <div className="flex flex-col items-center gap-[calc(var(--u)*6)] pt-[calc(var(--u)*324)] text-center">
          <p className="text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
            {emptyText}
          </p>
          {emptySub && (
            <p className="px-[calc(var(--u)*40)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
              {emptySub}
            </p>
          )}
        </div>
      }
      renderItem={(note) => {
        const isSelected = selected.includes(note.id);
        return (
          <button
            onClick={() => {
              if (!longPressed.current) onPress(note);
            }}
            onPointerDown={() => startPress(note)}
            onPointerUp={cancelPress}
            onPointerLeave={cancelPress}
            className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*16)] text-left transition duration-150 active:opacity-70"
            style={{ background: t.card, boxShadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)" }}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
              <span className="flex items-center gap-[calc(var(--u)*6)]">
                <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
                  {note.title || lang("UI_NOTE_UNTITLED")}
                </span>
                {note.favorite && <Heart className="w-[calc(var(--u)*13)] shrink-0 fill-[#ff453a] text-[#ff453a]" />}
                {note.locked && <Lock className="w-[calc(var(--u)*13)] shrink-0" strokeWidth={2.2} style={{ color: t.muted }} />}
              </span>
              <span className="line-clamp-2 text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                {note.locked ? lang("UI_NOTE_LOCKED_PREVIEW") : plainNote(note.body) || lang("UI_NOTE_NO_TEXT")}
              </span>
              <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                {formatNoteDate(note.updatedAt || note.createdAt)}
              </span>
            </span>
            {selecting && (
              <motion.span
                {...anim.checkPop}
                className={cn(
                  "flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center rounded-full border-[calc(var(--u)*1.5)]",
                  isSelected ? "border-[#0089ff] bg-[#0089ff]" : "border-[rgba(128,128,128,0.45)]"
                )}
              >
                {isSelected && <Check className="w-[calc(var(--u)*14)] text-white" strokeWidth={3} />}
              </motion.span>
            )}
          </button>
        );
      }}
    />
  );
}
