import { readSlots, widgetLefts, widgetWidth, type PlacedWidget } from "@/lib/lockWidgets";
import type { LockScreenConfig } from "@/lib/lockScreen";
import { clockMetrics } from "@/components/lock/clockMetrics";

/** The widgets of a lock screen with where each one sits (u). */
export function lockWidgetBoxes(lock: LockScreenConfig): { widget: PlacedWidget; left: number; top: number; width: number }[] {
  const placed = readSlots(lock.widgets.slots);
  const lefts = widgetLefts(placed, lock.clock.layout === "center");
  const top = clockMetrics(lock.clock).widgetTop;
  return placed.map((widget, i) => ({ widget, left: lefts[i], top, width: widgetWidth(widget.size) }));
}
