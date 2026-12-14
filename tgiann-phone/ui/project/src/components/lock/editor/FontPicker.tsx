import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/apps/settings/SettingsSlider";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import { CLOCK_FONTS, clockWeight, type ClockFont, type LockClock } from "@/lib/lockScreen";

const FONTS = Object.keys(CLOCK_FONTS) as ClockFont[];

/** Slider between two end marks, safe inside a draggable sheet. */
export function SheetSlider({ value, onChange, start, end, color, disabled }: { value: number; onChange: (value: number) => void; start: ReactNode; end: ReactNode; color: string; disabled?: boolean }) {
  return (
    <div data-sheet-nodrag inert={disabled} className={cn("flex items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*4)] transition-opacity duration-200", disabled && "opacity-35")} style={{ color }}>
      {start}
      <Slider value={value} onChange={onChange} />
      {end}
    </div>
  );
}

/** Clock fonts as "12" tiles over a sliding selection card (the Customize sheet style picker). */
export default function FontPicker({ clock, theme, onChange }: { clock: LockClock; theme: GalleryTheme; onChange: (font: ClockFont) => void }) {
  const anim = useAnim();
  const lang = useLang();
  const index = FONTS.indexOf(clock.font);
  return (
    <div role="radiogroup" aria-label={lang("UI_LOCKEDIT_FONT")} className="relative flex rounded-[calc(var(--u)*20)] p-[calc(var(--u)*4)]" style={{ background: theme.segmented.track }}>
      <motion.span
        aria-hidden
        className="absolute inset-y-[calc(var(--u)*4)] left-[calc(var(--u)*4)] rounded-[calc(var(--u)*16)] shadow-[0_calc(var(--u)*2)_calc(var(--u)*8)_rgba(0,0,0,0.12)]"
        style={{ width: `calc((100% - var(--u) * 8) / ${FONTS.length})`, background: theme.segmented.thumb }}
        initial={false}
        animate={{ x: `${index * 100}%` }}
        transition={anim.homeCustomize.thumb}
      />
      {FONTS.map((font) => (
        <button
          key={font}
          type="button"
          role="radio"
          aria-checked={font === clock.font}
          aria-label={lang(`UI_LOCKEDIT_FONT_${font.toUpperCase()}`)}
          onClick={() => onChange(font)}
          className={cn(
            "relative flex h-[calc(var(--u)*56)] min-w-0 flex-1 cursor-pointer items-center justify-center text-[calc(var(--u)*25)] leading-none outline-none transition-opacity duration-150 active:opacity-70",
            font !== clock.font && "hover:opacity-80",
          )}
          style={{ fontFamily: CLOCK_FONTS[font].family, fontWeight: clockWeight({ ...clock, font }), color: font === clock.font ? theme.segmented.activeText : theme.segmented.text }}
        >
          12
        </button>
      ))}
    </div>
  );
}
