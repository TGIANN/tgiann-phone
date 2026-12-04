/**
 * Drag rubber band for pan-driven cards: past a bound the value moves at `elasticMin` / `elasticMax` of the pointer (0 = hard stop, 1 = free).
 * Draggable cards use onPan + this, not Motion `drag`: drag measures the element through layout projection on mount and on every re-render.
 */
export function rubberBand(value: number, min: number, max: number, elasticMin: number, elasticMax: number): number {
  if (value < min) return min + (value - min) * elasticMin;
  if (value > max) return max + (value - max) * elasticMax;
  return value;
}
