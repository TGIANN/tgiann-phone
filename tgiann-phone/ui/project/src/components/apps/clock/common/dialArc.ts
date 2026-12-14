import type { RefObject } from "react";

/** Writes the arc fill (0..1) straight to the SVG. */
export function setDialArc(ref: RefObject<SVGCircleElement | null>, fraction: number) {
  const el = ref.current;
  if (!el) return;
  const circumference = Number(el.dataset.c);
  const offset = (circumference * (1 - Math.min(1, Math.max(0, fraction)))).toFixed(2);
  if (el.getAttribute("stroke-dashoffset") !== offset) el.setAttribute("stroke-dashoffset", offset);
  // A zero-length dash still paints its round caps as a dot
  const visible = fraction > 0.002 ? "1" : "0";
  if (el.style.opacity !== visible) el.style.opacity = visible;
}
