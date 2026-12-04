import { Folder, Heart, House, Search, User, FolderInput, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";

export type NotesTab = "folders" | "favorites" | "home" | "search" | "shared";

const TABS: { key: NotesTab; icon: LucideIcon }[] = [
  { key: "folders", icon: Folder },
  { key: "favorites", icon: Heart },
  { key: "home", icon: House },
  { key: "search", icon: Search },
  { key: "shared", icon: User },
];

interface NotesTabBarProps {
  tab: NotesTab;
  onTab: (tab: NotesTab) => void;
  selecting: boolean;
  selectedCount: number;
  onMoveSelected: () => void;
  onDeleteSelected: () => void;
}

export default function NotesTabBar({ tab, onTab, selecting, selectedCount, onMoveSelected, onDeleteSelected }: NotesTabBarProps) {
  const t = useSettingsTheme();
  const themeName = useAppSelector((s) => s.settings.theme);

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*88)] items-center justify-center gap-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]"
      style={{ background: themeName === "light" ? "#ffffff" : "#1f2228" }}
    >
      {selecting ? (
        <>
          <button
            onClick={onMoveSelected}
            disabled={!selectedCount}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center transition duration-150 active:opacity-60 disabled:opacity-40"
            style={{ color: t.text }}
          >
            <FolderInput className="w-[calc(var(--u)*24)]" strokeWidth={2} />
          </button>
          <button
            onClick={onDeleteSelected}
            disabled={!selectedCount}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center text-[#ff453a] transition duration-150 active:opacity-60 disabled:opacity-40"
          >
            <Trash2 className="w-[calc(var(--u)*24)]" strokeWidth={2} />
          </button>
        </>
      ) : (
        TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            onClick={() => onTab(key)}
            className={cn(
              "flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150",
              tab === key ? "bg-[rgba(0,137,255,0.1)] text-[#0089ff]" : "opacity-40"
            )}
            style={tab === key ? undefined : { color: t.text }}
          >
            <Icon className={cn("w-[calc(var(--u)*24)]", key === "home" && tab === key && "fill-[#0089ff]")} strokeWidth={2} />
          </button>
        ))
      )}
    </div>
  );
}
