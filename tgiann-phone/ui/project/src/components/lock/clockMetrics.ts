import type { CSSProperties } from "react";
import { rgba } from "@/components/appIcons/iconColor";
import type { LockClock } from "@/lib/lockScreen";

/** Width-filling font of the centered clock; its size stretches it taller, not wider. */
const CENTER_FONT = 112;

/** Layout numbers of a clock style, in u: where the date line sits and where the clock area ends. */
export function clockMetrics(clock: LockClock) {
  if (clock.layout === "center") {
    const bottom = 88 + CENTER_FONT * clock.size;
    return { font: CENTER_FONT, line: CENTER_FONT, top: 88, dateTop: 62, bottom, widgetTop: bottom + 12 };
  }
  const font = 68 * clock.size;
  const line = 78 * clock.size;
  const top = 68;
  return { font, line, top, dateTop: top + line * 2 + 2, bottom: top + line * 2 + 30, widgetTop: top + line * 2 + 38 };
}

const GLASS_EDGE = "0 calc(var(--u)*-0.5) 0 rgba(255,255,255,0.45), 0 calc(var(--u)*1) calc(var(--u)*10) rgba(255,255,255,0.22)";

/** Text paint of a clock style: one color or a top to bottom gradient; glass keeps glassOpacity of it with a soft
 *  light edge. */
export function clockColorStyle(clock: Pick<LockClock, "color" | "color2" | "glass" | "glassOpacity">): CSSProperties {
  const alpha = clock.glass ? clock.glassOpacity : 1;
  if (clock.color2)
    return {
      backgroundImage: `linear-gradient(180deg, ${rgba(clock.color, alpha)}, ${rgba(clock.color2, alpha)})`,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
    };
  return clock.glass ? { color: rgba(clock.color, alpha), textShadow: GLASS_EDGE } : { color: clock.color };
}
