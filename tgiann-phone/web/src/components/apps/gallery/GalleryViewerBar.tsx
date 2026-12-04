import { faArrowUpFromBracket, faFolderPlus, faImage, faTrashCan, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { useSettingsTheme } from "@/components/apps/settings/theme";

export type ViewerAction = "share" | "wallpaper" | "album" | "delete";

const ACTIONS: { id: ViewerAction; icon: IconDefinition; label: string; imageOnly?: boolean }[] = [
  { id: "share", icon: faArrowUpFromBracket, label: "UI_GAL_SHARE" },
  { id: "wallpaper", icon: faImage, label: "UI_GAL_SET_WALLPAPER", imageOnly: true },
  { id: "album", icon: faFolderPlus, label: "UI_GAL_ADD_TO_ALBUM" },
  { id: "delete", icon: faTrashCan, label: "UI_GAL_DELETE" },
];

/** Bottom toolbar of the media page (Photos style): share, use as wallpaper, album, delete. */
export default function GalleryViewerBar({ video, onAction }: { video: boolean; onAction: (action: ViewerAction) => void }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const light = useAppSelector((s) => s.settings.theme === "light");
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*88)] items-center justify-around px-[calc(var(--u)*24)] pb-[calc(var(--u)*30)]"
      style={{ background: light ? "#ffffff" : "#1f2228" }}
    >
      {ACTIONS.filter((action) => !(video && action.imageOnly)).map((action) => (
        <Tooltip key={action.id} label={lang(action.label)} asChild>
          <button
            type="button"
            aria-label={lang(action.label)}
            onClick={() => onAction(action.id)}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:bg-[rgba(127,127,127,0.12)] active:scale-92"
            style={{ color: action.id === "delete" ? "#ff453a" : action.id === "share" ? "#0089ff" : t.text }}
          >
            <FaIcon icon={action.icon} className="size-[calc(var(--u)*20)]" />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
