import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { clockMetrics } from "@/components/lock/clockMetrics";
import type { LockClock } from "@/lib/lockScreen";

const PAD = 8;
const u = (n: number) => `calc(var(--u) * ${n})`;

/** Editable clock area of the lock screen editor: a frosted frame that opens the clock sheet. */
export default function ClockFrame({ clock, active, onOpen }: { clock: LockClock; active: boolean; onOpen: () => void }) {
  const lang = useLang();
  const m = clockMetrics(clock);
  const center = clock.layout === "center";
  const top = center ? m.top : m.top - PAD;
  const height = center ? m.bottom - m.top + PAD : m.line * 2 + 4;

  return (
    <button
      type="button"
      aria-label={lang("UI_LOCKEDIT_FONT_COLOR")}
      onClick={onOpen}
      className={cn(
        "absolute cursor-pointer rounded-[calc(var(--u)*18)] outline-none transition-colors duration-150",
        active ? "bg-[rgba(255,255,255,0.2)]" : "bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.18)]",
      )}
      style={{
        top: u(top),
        left: u(center ? 14 : 8),
        width: u(center ? 362 : Math.min(374, m.font * 1.9 + PAD * 4)),
        height: u(height),
        boxShadow: "inset 0 0 0 calc(var(--u) * 1) rgba(255,255,255,0.45)",
      }}
    />
  );
}
