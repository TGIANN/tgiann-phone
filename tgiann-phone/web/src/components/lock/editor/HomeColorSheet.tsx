import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import ClockColorRow from "@/components/lock/editor/ClockColorRow";
import { HOME_COLORS } from "@/lib/lockScreen";

/** Home screen Color / Gradient: the color it is drawn from; the home screen above changes live. */
export default function HomeColorSheet({ open, title, color, onChange, onClose }: { open: boolean; title: string; color: string; onChange: (color: string) => void; onClose: () => void }) {
  const lang = useLang();
  const theme = useGalleryTheme();
  return (
    <Sheet open={open} onClose={onClose} height={196} background={theme.sheet} scrim={0} zClass="z-40">
      <div className="flex h-[calc(var(--u)*58)] items-center justify-between px-[calc(var(--u)*20)]">
        <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
          {title}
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
      <div className="px-[calc(var(--u)*16)] pt-[calc(var(--u)*2)]">
        <ClockColorRow value={{ color, color2: null }} colors={HOME_COLORS} label={title} theme={theme} onChange={(next) => onChange(next.color)} />
      </div>
    </Sheet>
  );
}
