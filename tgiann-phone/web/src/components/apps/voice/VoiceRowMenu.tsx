import { MoreHorizontal, FolderInput, PenLine, Share2, Trash2 } from "lucide-react";
import type { VoiceFolder, VoiceMemo } from "@/store/voiceSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface VoiceRowActions {
  onRename: (memo: VoiceMemo) => void;
  onShare: (memo: VoiceMemo) => void;
  onMove: (memo: VoiceMemo, folderId: number | null) => void;
  onDelete: (memo: VoiceMemo) => void;
}

interface VoiceRowMenuProps extends VoiceRowActions {
  memo: VoiceMemo;
  folders: VoiceFolder[];
}

/** "…" on a recording card: rename / share / move (folder sub-menu) / delete
 *  without entering selection mode. */
export default function VoiceRowMenu({ memo, folders, onRename, onShare, onMove, onDelete }: VoiceRowMenuProps) {
  const lang = useLang();
  const t = useSettingsTheme();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="flex size-[calc(var(--u)*32)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-100 active:scale-90 data-[state=open]:opacity-100"
          style={{ color: t.muted }}
        >
          <MoreHorizontal className="w-[calc(var(--u)*20)]" strokeWidth={2} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => onRename(memo)}>
          <PenLine strokeWidth={1.9} />
          {lang("UI_VR_RENAME")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onShare(memo)}>
          <Share2 strokeWidth={1.9} />
          {lang("UI_VR_SHARE")}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderInput strokeWidth={1.9} />
            {lang("UI_VR_MOVE")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {folders.map((folder) => (
              <DropdownMenuItem key={folder.id} disabled={memo.folderId === folder.id} onSelect={() => onMove(memo, folder.id)}>
                <span className="truncate">{folder.name}</span>
              </DropdownMenuItem>
            ))}
            {folders.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem disabled={!memo.folderId} onSelect={() => onMove(memo, null)}>
              {lang("UI_VR_NO_FOLDER")}
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem danger onSelect={() => onDelete(memo)}>
          <Trash2 strokeWidth={1.9} />
          {lang("UI_DELETE")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
