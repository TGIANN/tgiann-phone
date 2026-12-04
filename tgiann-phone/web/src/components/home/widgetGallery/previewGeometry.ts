import type { WidgetSize } from "@/lib/widgets";

/** Home-screen widget rects (u), same geometry as the home grid. */
export const WIDGET_RECTS: Record<WidgetSize, { w: number; h: number }> = {
  small: { w: 158, h: 158 },
  medium: { w: 338, h: 158 },
  large: { w: 338, h: 354 },
};

export const WIDGET_RADIUS = 22;

/** Largest area a gallery preview may take (u). */
export const PREVIEW_BOX = { w: 294, h: 190 };
