import type { ComponentType } from "react";
import WeatherWidget from "@/components/home/widgets/WeatherWidget";
import CalendarWidget from "@/components/home/widgets/CalendarWidget";
import ClockWidget from "@/components/home/widgets/ClockWidget";
import ActivityWidget from "@/components/home/widgets/ActivityWidget";

export type WidgetSize = "small" | "medium" | "large";

export interface WidgetSpan {
  x: number;
  y: number;
}

/** Grid cells (cols x rows) each size occupies. */
export const WIDGET_SPANS: Record<WidgetSize, WidgetSpan> = {
  small: { x: 2, y: 2 },
  medium: { x: 4, y: 2 },
  large: { x: 4, y: 4 },
};

export interface WidgetProps {
  size: WidgetSize;
  /** Home edit mode: content is not interactive. */
  editing: boolean;
}

export interface WidgetMeta {
  /** Lang key of the widget name (shown under the widget and in the gallery). */
  label: string;
  /** Supported sizes, first = default. */
  sizes: WidgetSize[];
  component: ComponentType<WidgetProps>;
  /** App opened by tapping the widget. */
  app?: string;
}

export const WIDGETS: Record<string, WidgetMeta> = {
  weather: { label: "UI_WIDGET_WEATHER", sizes: ["small", "medium"], component: WeatherWidget, app: "weather" },
  calendar: { label: "UI_WIDGET_CALENDAR", sizes: ["small", "medium", "large"], component: CalendarWidget, app: "calendar" },
  clock: { label: "UI_WIDGET_CLOCK", sizes: ["small"], component: ClockWidget },
  activity: { label: "UI_WIDGET_ACTIVITY", sizes: ["small", "medium"], component: ActivityWidget, app: "health" },
};

/** First-boot placement on page 0. */
export const DEFAULT_WIDGETS: { id: string; cell: number; size: WidgetSize }[] = [
  { id: "weather", cell: 0, size: "small" },
  { id: "calendar", cell: 2, size: "small" },
];

export function getWidgetMeta(id: string): WidgetMeta | undefined {
  return WIDGETS[id];
}

/** Span of a widget item; unknown or missing size falls back to the widget's default size. */
export function widgetSpan(id: string, size?: WidgetSize): WidgetSpan {
  const meta = WIDGETS[id];
  const resolved = size && meta?.sizes.includes(size) ? size : (meta?.sizes[0] ?? "small");
  return WIDGET_SPANS[resolved];
}
