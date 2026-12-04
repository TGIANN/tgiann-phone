import { useRef, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { renameFolder } from "@/store/settingsSlice";
import { FOLDER_NAME_MAX } from "@/lib/homeLayout";
import { FOLDER_PANEL } from "@/lib/homeGeometry";
import { useLang } from "@/hooks/useLang";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";

interface FolderTitleProps {
  folderId: string;
  name: string;
  /** Start in rename mode (context menu "Rename Folder"). */
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}

const TEXT = "text-[calc(var(--u)*30)] leading-[calc(var(--u)*36)] font-bold tracking-[-0.02em] text-[#ffffff] [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*10)_rgba(0,0,0,0.35)]";

/** Folder name above the panel; click to rename inline (Enter or blur saves, Escape cancels). */
export default function FolderTitle({ folderId, name, editing, onEditingChange }: FolderTitleProps) {
  const dispatch = useAppDispatch();
  const sync = useSyncHomeLayout();
  const t = useLang();
  const [draft, setDraft] = useState(name);
  const cancelled = useRef(false);
  const shown = name || t("UI_HOME_FOLDER_DEFAULT");

  const commit = () => {
    if (cancelled.current) return;
    const next = draft.trim().slice(0, FOLDER_NAME_MAX);
    onEditingChange(false);
    if (!next || next === name) return;
    dispatch(renameFolder({ folderId, name: next }));
    sync();
  };

  return (
    <div
      data-home-ignore=""
      className="absolute"
      style={{
        left: `calc(var(--u) * ${FOLDER_PANEL.x - 2})`,
        top: `calc(var(--u) * ${FOLDER_PANEL.y - 14 - 36})`,
        width: `calc(var(--u) * ${FOLDER_PANEL.w + 4})`,
      }}
    >
      {editing ? (
        <input
          autoFocus
          value={draft}
          maxLength={FOLDER_NAME_MAX}
          spellCheck={false}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              cancelled.current = true;
              setDraft(name);
              onEditingChange(false);
            }
          }}
          className={`${TEXT} w-full rounded-[calc(var(--u)*10)] bg-[rgba(255,255,255,0.14)] px-[calc(var(--u)*8)] outline-none`}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            cancelled.current = false;
            setDraft(name);
            onEditingChange(true);
          }}
          className={`${TEXT} block max-w-full cursor-text truncate rounded-[calc(var(--u)*10)] px-[calc(var(--u)*8)] text-left transition-colors duration-150 outline-none hover:bg-[rgba(255,255,255,0.1)]`}
        >
          {shown}
        </button>
      )}
    </div>
  );
}
