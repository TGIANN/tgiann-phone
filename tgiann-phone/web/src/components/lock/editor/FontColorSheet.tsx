import { faCircle, faCircleHalfStroke, faTextHeight } from "@fortawesome/free-solid-svg-icons";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Sheet from "@/components/Sheet";
import Segmented from "@/components/common/Segmented";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import ClockColorRow from "@/components/lock/editor/ClockColorRow";
import FontPicker, { SheetSlider } from "@/components/lock/editor/FontPicker";
import { CLOCK_COLORS, CLOCK_FONTS, CLOCK_GRADIENTS, CLOCK_SIZE_MAX, CLOCK_SIZE_MIN, GLASS_OPACITY_MAX, GLASS_OPACITY_MIN, clockWeight, type LockClock } from "@/lib/lockScreen";

const SHEET_H = 404;
const span = GLASS_OPACITY_MAX - GLASS_OPACITY_MIN;
const sizeSpan = CLOCK_SIZE_MAX - CLOCK_SIZE_MIN;

/** Everything about the lock screen clock in one sheet: solid or glass (and how see-through), font, weight, height,
 *  color or gradient, and whether it sits at the left or across the top. The clock above changes live. */
export default function FontColorSheet({ open, clock, onChange, onClose }: { open: boolean; clock: LockClock; onChange: (clock: LockClock) => void; onClose: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const theme = useGalleryTheme();
  const range = CLOCK_FONTS[clock.font];
  const set = (patch: Partial<LockClock>) => onChange({ ...clock, ...patch });

  return (
    <Sheet open={open} onClose={onClose} height={SHEET_H} background={theme.sheet} scrim={0} zClass="z-40">
      <div className="flex h-[calc(var(--u)*52)] items-center justify-between px-[calc(var(--u)*20)]">
        <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
          {lang("UI_LOCKEDIT_FONT_COLOR")}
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
      <div className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)]">
        <div className="flex gap-[calc(var(--u)*8)]">
          <Segmented<"solid" | "glass">
            value={clock.glass ? "glass" : "solid"}
            options={[
              { value: "solid", label: lang("UI_LOCKEDIT_SOLID") },
              { value: "glass", label: lang("UI_LOCKEDIT_GLASS") },
            ]}
            onChange={(next) => set({ glass: next === "glass" })}
            theme={theme.segmented}
            size="sm"
            transition={anim.homeCustomize.thumb}
            className="flex-1"
          />
          <Segmented<LockClock["layout"]>
            value={clock.layout}
            options={[
              { value: "stack", label: lang("UI_LOCKEDIT_LAYOUT_STACK") },
              { value: "center", label: lang("UI_LOCKEDIT_LAYOUT_CENTER") },
            ]}
            onChange={(layout) => set({ layout })}
            theme={theme.segmented}
            size="sm"
            transition={anim.homeCustomize.thumb}
            className="flex-1"
          />
        </div>
        <FontPicker clock={clock} theme={theme} onChange={(font) => set({ font })} />
        <div className="flex flex-col gap-[calc(var(--u)*10)]">
          <SheetSlider
            value={(clockWeight(clock) - range.min) / (range.max - range.min)}
            onChange={(v) => set({ weight: Math.round(range.min + v * (range.max - range.min)) })}
            start={<span className="w-[calc(var(--u)*16)] text-center text-[calc(var(--u)*13)] font-light">A</span>}
            end={<span className="w-[calc(var(--u)*16)] text-center text-[calc(var(--u)*17)] font-black">A</span>}
            color={theme.muted}
          />
          <SheetSlider
            value={(clock.size - CLOCK_SIZE_MIN) / sizeSpan}
            onChange={(v) => set({ size: Math.round((CLOCK_SIZE_MIN + v * sizeSpan) * 100) / 100 })}
            start={<span className="flex w-[calc(var(--u)*16)] justify-center"><FaIcon icon={faTextHeight} className="size-[calc(var(--u)*10)]" /></span>}
            end={<span className="flex w-[calc(var(--u)*16)] justify-center"><FaIcon icon={faTextHeight} className="size-[calc(var(--u)*15)]" /></span>}
            color={theme.muted}
          />
          <SheetSlider
            value={(clock.glassOpacity - GLASS_OPACITY_MIN) / span}
            onChange={(v) => set({ glassOpacity: Math.round((GLASS_OPACITY_MIN + v * span) * 100) / 100 })}
            start={<span className="flex w-[calc(var(--u)*16)] justify-center"><FaIcon icon={faCircleHalfStroke} className="size-[calc(var(--u)*13)]" /></span>}
            end={<span className="flex w-[calc(var(--u)*16)] justify-center"><FaIcon icon={faCircle} className="size-[calc(var(--u)*13)]" /></span>}
            color={theme.muted}
            disabled={!clock.glass}
          />
        </div>
        <ClockColorRow value={clock} colors={CLOCK_COLORS} gradients={CLOCK_GRADIENTS} label={lang("UI_LOCKEDIT_COLOR")} theme={theme} onChange={(color) => set(color)} />
      </div>
    </Sheet>
  );
}
