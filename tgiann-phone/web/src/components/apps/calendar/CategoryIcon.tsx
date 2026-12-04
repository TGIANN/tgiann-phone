import { createElement } from "react";
import type { CalendarCategory } from "@/types/calendar";
import { categoryIcon } from "@/components/apps/calendar/categoryIcons";
import { textOn } from "@/components/apps/calendar/calendarTheme";
import { cn } from "@/lib/utils";

interface CategoryIconProps {
  category: CalendarCategory | null | undefined;
  /** Circle diameter in u (Figma list rows: 60). */
  size?: number;
  className?: string;
}

const FALLBACK_COLOR = "#8e8e93";

/** Colored circle with the category glyph (lucide, resolved from the icon key). */
export default function CategoryIcon({ category, size = 60, className }: CategoryIconProps) {
  const color = category?.color ?? FALLBACK_COLOR;
  const glyph = Math.max(10, Math.round(size * 0.4));
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-full", className)}
      style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, background: color, color: textOn(color).text }}
    >
      {createElement(categoryIcon(category?.icon), { strokeWidth: 1.6, style: { width: `calc(var(--u) * ${glyph})`, height: `calc(var(--u) * ${glyph})` } })}
    </span>
  );
}
