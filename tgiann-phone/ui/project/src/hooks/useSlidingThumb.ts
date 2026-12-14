import { useCallback, useEffect, useRef, useState } from "react";

export interface ThumbRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type RectMap = ReadonlyMap<string, ThumbRect>;

/** Last measured item rects per item set: a remounted control places its thumb on the first render. */
const rectCache = new Map<string, RectMap>();

function sameRects(a: RectMap | null, b: RectMap): boolean {
  if (!a || a.size !== b.size) return false;
  for (const [key, r] of b) {
    const p = a.get(key);
    if (!p || p.x !== r.x || p.y !== r.y || p.width !== r.width || p.height !== r.height) return false;
  }
  return true;
}

/**
 * Position of the selected item inside a `relative` container, for one always-mounted highlight that slides between
 * items of different widths (chips, tab labels). `register(key)` goes on each item's `ref` (items are direct children
 * of the container), `rect` feeds `animate={{ x, y, width, height }}` on the thumb.
 * Items are read only inside a ResizeObserver callback, after layout, and cached per `cacheKey` (describe the items in it):
 * no forced layout on mount, none when the selection changes. An empty `cacheKey` turns measuring off.
 */
export function useSlidingThumb<K extends string>(activeKey: K | null, cacheKey: string) {
  "use no memo";
  const nodes = useRef(new Map<K, HTMLElement>());
  const [rects, setRects] = useState<RectMap | null>(() => rectCache.get(cacheKey) ?? null);

  const register = useCallback(
    (key: K) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(key, el);
      else nodes.current.delete(key);
    },
    []
  );

  useEffect(() => {
    const els = [...nodes.current.values()];
    if (!cacheKey || !els.length || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const next = new Map<string, ThumbRect>();
      for (const [key, el] of nodes.current) next.set(key, { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
      rectCache.set(cacheKey, next);
      setRects((prev) => (sameRects(prev, next) ? prev : next));
    });
    for (const el of els) observer.observe(el);
    if (els[0].parentElement) observer.observe(els[0].parentElement);
    return () => observer.disconnect();
  }, [cacheKey]);

  const rect = activeKey === null ? null : (rects?.get(activeKey) ?? null);
  return { register, rect };
}
