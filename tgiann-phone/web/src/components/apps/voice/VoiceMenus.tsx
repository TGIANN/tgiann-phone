import type { ComponentProps, ReactNode } from "react";
import { Check, ChevronDown, FolderPlus, MoreHorizontal, SquareCheck, Trash2, type LucideIcon } from "lucide-react";
import type { VoiceFolder } from "@/store/voiceSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** White 44u disc header button (Figma 36:1095). */
export function RoundButton({ icon: Icon, onPress, className, ...rest }: { icon: LucideIcon; onPress?: () => void } & ComponentProps<"button">) {
  const t = useSettingsTheme();
  return (
    <button
      {...rest}
      onClick={onPress ?? rest.onClick}
      className={cn("flex size-[calc(var(--u)*44)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-95 active:scale-92", className)}
      style={{ background: t.card, color: t.text }}
    >
      <Icon className="w-[calc(var(--u)*24)]" strokeWidth={2} />
    </button>
  );
}

interface VoiceMoreMenuProps {
  /** Folder currently filtered; its delete entry shows only then. */
  folder?: VoiceFolder;
  onSelect: () => void;
  onNewFolder: () => void;
  onDeleteFolder: () => void;
}

/** "…" header menu: selection mode, folders. */
export function VoiceMoreMenu({ folder, onSelect, onNewFolder, onDeleteFolder }: VoiceMoreMenuProps) {
  const lang = useLang();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <RoundButton icon={MoreHorizontal} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onSelect}>
          <SquareCheck strokeWidth={1.9} />
          {lang("UI_VR_SELECT")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onNewFolder}>
          <FolderPlus strokeWidth={1.9} />
          {lang("UI_VR_NEW_FOLDER")}
        </DropdownMenuItem>
        {folder && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem danger onSelect={onDeleteFolder}>
              <Trash2 strokeWidth={1.9} />
              {lang("UI_VR_DELETE_FOLDER")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface VoiceFolderFilterProps {
  folders: VoiceFolder[];
  folderId: number | null;
  onChange: (folderId: number | null) => void;
}

/** "All ⌄" filter above the list (Figma 36:1176). */
export function VoiceFolderFilter({ folders, folderId, onChange }: VoiceFolderFilterProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const current = folderId === null ? lang("UI_VR_ALL") : (folders.find((f) => f.id === folderId)?.name ?? lang("UI_VR_ALL"));
  const items: { key: string; label: string; id: number | null }[] = [
    { key: "all", label: lang("UI_VR_ALL"), id: null },
    ...folders.map((f) => ({ key: String(f.id), label: f.name, id: f.id })),
  ];

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button className="flex max-w-[calc(var(--u)*200)] cursor-pointer items-center gap-[calc(var(--u)*8)] transition duration-150 hover:opacity-70 active:opacity-50" style={{ color: t.text }}>
          <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)]">{current}</span>
          <ChevronDown className="w-[calc(var(--u)*14)] shrink-0" strokeWidth={2.2} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {items.map((item) => (
          <DropdownMenuItem key={item.key} onSelect={() => onChange(item.id)} className="justify-between">
            <span className="truncate">{item.label}</span>
            {item.id === folderId && <Check className="text-[#0089ff]" strokeWidth={2.5} />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface VoiceMoveMenuProps {
  folders: VoiceFolder[];
  disabled?: boolean;
  onMove: (folderId: number | null) => void;
  children: ReactNode;
}

/** Folder picker for the selection, anchored to the bottom bar button. */
export function VoiceMoveMenu({ folders, disabled, onMove, children }: VoiceMoveMenuProps) {
  const lang = useLang();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="center">
        {folders.map((folder) => (
          <DropdownMenuItem key={folder.id} onSelect={() => onMove(folder.id)}>
            <span className="truncate">{folder.name}</span>
          </DropdownMenuItem>
        ))}
        {folders.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onSelect={() => onMove(null)}>{lang("UI_VR_NO_FOLDER")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
