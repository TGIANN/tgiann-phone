import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Sheet from "@/components/Sheet";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import InlineLockWidget from "@/components/lock/widgets/InlineLockWidget";
import { LOCK_WIDGETS } from "@/lib/lockWidgets";

const OPTIONS = [null, ...Object.keys(LOCK_WIDGETS).filter((id) => LOCK_WIDGETS[id].inline)];

/** Widget beside the date: none, or one of the inline widgets with its live text. */
export default function InlineWidgetSheet({ open, value, onPick, onClose }: { open: boolean; value: string | null; onPick: (id: string | null) => void; onClose: () => void }) {
  const lang = useLang();
  const theme = useGalleryTheme();
  return (
    <Sheet open={open} onClose={onClose} height={444} background={theme.sheet} scrim={0} zClass="z-40">
      <div className="flex h-[calc(var(--u)*58)] items-center justify-between px-[calc(var(--u)*20)]">
        <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
          {lang("UI_LOCKEDIT_INLINE")}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-[calc(var(--u)*32)] cursor-pointer items-center rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold outline-none transition-opacity duration-150 hover:opacity-80 active:opacity-60"
          style={{ background: theme.segmented.track, color: theme.accent }}
        >
          {lang("UI_LOCKEDIT_DONE")}
        </button>
      </div>
      <div role="radiogroup" className="grid grid-cols-2 gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)]">
        {OPTIONS.map((id) => (
          <button
            key={id ?? "none"}
            type="button"
            role="radio"
            aria-checked={value === id}
            onClick={() => onPick(id)}
            className="relative flex h-[calc(var(--u)*58)] cursor-pointer flex-col justify-center gap-[calc(var(--u)*3)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)] text-left outline-none transition duration-150 hover:brightness-110 active:scale-98"
            style={{ background: theme.card, boxShadow: value === id ? `inset 0 0 0 calc(var(--u) * 2) ${theme.accent}` : undefined }}
          >
            <span className="truncate pr-[calc(var(--u)*18)] text-[calc(var(--u)*14)] font-semibold" style={{ color: theme.text }}>
              {lang(id ? LOCK_WIDGETS[id].label : "UI_LOCKEDIT_INLINE_NONE")}
            </span>
            <span className="flex min-w-0 text-[calc(var(--u)*12)] font-medium" style={{ color: theme.muted }}>
              <InlineLockWidget id={id} />
            </span>
            {value === id && (
              <span className="absolute top-[calc(var(--u)*8)] right-[calc(var(--u)*10)] flex" style={{ color: theme.accent }}>
                <FaIcon icon={faCheck} className="size-[calc(var(--u)*13)]" />
              </span>
            )}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
