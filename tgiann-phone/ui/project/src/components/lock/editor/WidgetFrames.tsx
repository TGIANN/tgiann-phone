import { faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { clockMetrics } from "@/components/lock/clockMetrics";
import { lockWidgetBoxes } from "@/components/lock/widgets/lockWidgetBoxes";
import type { LockScreenConfig } from "@/lib/lockScreen";

const u = (n: number) => `calc(var(--u) * ${n})`;
const FRAME = "absolute cursor-pointer rounded-[calc(var(--u)*18)] outline-none transition-colors duration-150";
const RIM = { boxShadow: "inset 0 0 0 calc(var(--u) * 1) rgba(255,255,255,0.45)" };

const frameFill = (active: boolean) => (active ? "bg-[rgba(255,255,255,0.2)]" : "bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.18)]");

/** Frame around the date line: picks the inline widget beside the date. */
export function DateFrame({ lock, active, onOpen }: { lock: LockScreenConfig; active: boolean; onOpen: () => void }) {
  const lang = useLang();
  const m = clockMetrics(lock.clock);
  const center = lock.clock.layout === "center";
  return (
    <button
      type="button"
      aria-label={lang("UI_LOCKEDIT_INLINE")}
      onClick={onOpen}
      className={cn(FRAME, frameFill(active))}
      style={{ ...RIM, top: u(m.dateTop - 5), left: u(center ? 60 : 8), width: u(center ? 270 : 290), height: u(32) }}
    />
  );
}

/** Frame of the widget row under the clock: "Add Widgets" when empty, a minus badge on each placed widget. */
export function WidgetRowFrame({ lock, active, onOpen, onRemove }: { lock: LockScreenConfig; active: boolean; onOpen: () => void; onRemove: (index: number) => void }) {
  const lang = useLang();
  const top = clockMetrics(lock.clock).widgetTop;
  const center = lock.clock.layout === "center";
  const boxes = lockWidgetBoxes(lock);
  return (
    <>
      <button
        type="button"
        aria-label={lang("UI_LOCKEDIT_ADD_WIDGETS")}
        onClick={onOpen}
        className={cn(FRAME, frameFill(active), "flex items-center justify-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*15)] font-semibold text-white")}
        style={{ ...RIM, top: u(top - 6), left: u(center ? 14 : 8), width: u(center ? 362 : 340), height: u(84) }}
      >
        {boxes.length === 0 && (
          <>
            <FaIcon icon={faPlus} className="size-[calc(var(--u)*13)]" />
            {lang("UI_LOCKEDIT_ADD_WIDGETS")}
          </>
        )}
      </button>
      {boxes.map(({ widget, left }, i) => (
        <span key={`${widget.id}.${widget.size}`} className="absolute" style={{ top: u(top - 7), left: u(left - 7) }}>
          <Tooltip label={lang("UI_LOCKEDIT_REMOVE_WIDGET")}>
            <button
              type="button"
              aria-label={lang("UI_LOCKEDIT_REMOVE_WIDGET")}
              onClick={() => onRemove(i)}
              className="flex size-[calc(var(--u)*22)] cursor-pointer items-center justify-center rounded-full bg-[rgba(60,60,67,0.92)] text-white shadow-[0_calc(var(--u)*1)_calc(var(--u)*4)_rgba(0,0,0,0.3)] transition-transform duration-150 hover:scale-110 active:scale-90"
            >
              <FaIcon icon={faMinus} className="size-[calc(var(--u)*11)]" />
            </button>
          </Tooltip>
        </span>
      ))}
    </>
  );
}
