import { useEffect, useRef } from "react";

/** Scroll distance over which the edge effect fades in (0 → fully visible). */
const FADE_IN_DISTANCE = 48;
/** Scroll offset after which the inline page title appears. */
const TITLE_AFTER = 12;

/**
 * scroll edge effect: pair `useScrollEdge` (attach `onScroll` to the
 * scrolling element) with `ScrollEdgeHeader` rendered above it. The blur/dim
 * and the inline title only appear once content scrolls under the status bar.
 */
export function useScrollEdge(resetKey?: unknown) {
  const dimRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (dimRef.current) dimRef.current.style.opacity = "0";
    if (titleRef.current) titleRef.current.style.opacity = "0";
  }, [resetKey]);

  // Imperative — no re-render per scroll frame. Only the dim layer fades:
  // animating opacity on a backdrop-filter parent breaks the blur in old CEF,
  // so the blur strips stay permanently on (invisible over the flat bg anyway)
  const onScroll = (e: React.UIEvent<HTMLElement>) => {
    const y = e.currentTarget.scrollTop;
    if (dimRef.current)
      dimRef.current.style.opacity = String(Math.min(1, y / FADE_IN_DISTANCE));
    if (titleRef.current)
      titleRef.current.style.opacity = y > TITLE_AFTER ? "1" : "0";
  };

  return { dimRef, titleRef, onScroll };
}
