import type { ReactNode } from "react";
import {
  FolderInput,
  Heart,
  ListChecks,
  Lock,
  Share2,
  Trash2,
} from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Tooltip from "@/components/Tooltip";

interface NoteActionBarProps {
  light: boolean;
  favorite: boolean;
  locked: boolean;
  inFolder: boolean;
  /** New notes save on close: only stored notes can be shared. */
  canShare: boolean;
  onChecklist: () => void;
  onFavorite: () => void;
  onLock: () => void;
  onFolder: () => void;
  onDelete: () => void;
  onShare: () => void;
}

/** Note editor bottom bar. Format and checklist keep the caret in the note. */
export default function NoteActionBar(p: NoteActionBarProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const icon = "w-[calc(var(--u)*24)]";

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*88)] items-center justify-center gap-[calc(var(--u)*6)] pb-[calc(var(--u)*30)]"
      style={{ background: p.light ? "#ffffff" : "#1f2228" }}
    >
      <Action
        label={lang("UI_NOTE_FMT_CHECKLIST")}
        onPress={p.onChecklist}
        keepFocus
        color={t.text}
      >
        <ListChecks className={icon} strokeWidth={2} />
      </Action>
      <Action
        label={lang("UI_NOTE_FAVORITE")}
        onPress={p.onFavorite}
        color={p.favorite ? "#ff453a" : t.text}
      >
        <Heart
          className={cn(icon, p.favorite && "fill-[#ff453a]")}
          strokeWidth={2}
        />
      </Action>
      <Action
        label={lang("UI_NOTE_LOCK")}
        onPress={p.onLock}
        color={p.locked ? "#0089ff" : t.text}
      >
        <Lock className={icon} strokeWidth={2} />
      </Action>
      <Action
        label={lang("UI_NOTE_MOVE_FOLDER")}
        onPress={p.onFolder}
        color={p.inFolder ? "#0089ff" : t.text}
      >
        <FolderInput className={icon} strokeWidth={2} />
      </Action>
      <Action
        label={lang("UI_NOTE_DELETE")}
        onPress={p.onDelete}
        color="#ff453a"
      >
        <Trash2 className={icon} strokeWidth={2} />
      </Action>
      <Action
        label={lang("UI_TDROP_NOTE")}
        onPress={p.onShare}
        disabled={!p.canShare}
        color={t.text}
      >
        <Share2 className={icon} strokeWidth={2} />
      </Action>
    </div>
  );
}

function Action({
  label,
  color,
  keepFocus = false,
  disabled = false,
  onPress,
  children,
}: {
  label: string;
  color: string;
  keepFocus?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip label={label} asChild>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onMouseDown={keepFocus ? (e) => e.preventDefault() : undefined}
        onClick={onPress}
        className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-80 active:opacity-60 disabled:cursor-default disabled:opacity-40"
        style={{ color }}
      >
        {children}
      </button>
    </Tooltip>
  );
}
