import { Folder, FolderPlus, ChevronRight } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";

interface FoldersViewProps {
  onOpenFolder: (id: number) => void;
  onCreateFolder: () => void;
}

export default function FoldersView({ onOpenFolder, onCreateFolder }: FoldersViewProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const folders = useAppSelector((s) => s.notes.folders);
  const notes = useAppSelector((s) => s.notes.notes);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      {folders.map((folder) => {
        const count = notes.filter((n) => n.folderId === folder.id).length;
        return (
          <button
            key={folder.id}
            onClick={() => onOpenFolder(folder.id)}
            className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*14)] transition duration-150 active:opacity-70"
            style={{ background: t.card, boxShadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)" }}
          >
            <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full bg-[rgba(0,137,255,0.1)]">
              <Folder className="w-[calc(var(--u)*20)] text-[#0089ff]" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1 truncate text-left text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
              {folder.name}
            </span>
            <span className="text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
              {count}
            </span>
            <ChevronRight className="w-[calc(var(--u)*18)] shrink-0" style={{ color: t.muted }} strokeWidth={2} />
          </button>
        );
      })}
      <button
        onClick={onCreateFolder}
        className="flex w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*12)] border border-dashed py-[calc(var(--u)*16)] transition duration-150 active:opacity-60"
        style={{ borderColor: t.divider, color: t.muted }}
      >
        <FolderPlus className="w-[calc(var(--u)*18)]" strokeWidth={2} />
        <span className="text-[calc(var(--u)*14)] font-medium">{lang("UI_NOTES_NEW_FOLDER")}</span>
      </button>
    </div>
  );
}
