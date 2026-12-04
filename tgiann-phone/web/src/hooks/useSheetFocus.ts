import { useEffect, useRef, type RefObject } from "react";

/** Focuses the element once the sheet has risen: an immediate focus scrolls the half-shown card. */
export function useSheetFocus<T extends HTMLElement>(active: boolean, delay = 350): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => ref.current?.focus({ preventScroll: true }), delay);
    return () => window.clearTimeout(id);
  }, [active, delay]);
  return ref;
}
