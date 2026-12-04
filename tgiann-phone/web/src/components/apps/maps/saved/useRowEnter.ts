import { useCallback, useEffect, useState } from "react";
import type { MotionProps } from "motion/react";
import { useAnim } from "@/lib/anim";

/** Rows this far down the list do not wait for the stagger. */
const STAGGER_ROWS = 10;
/** Rows mounting later (scrolling) appear without the entrance. */
const FRESH_MS = 450;

/** Entrance for the rows of a list that just appeared: the first rows rise in one after another; rows scrolled in later just show. Remount the list (key) to replay. */
export function useRowEnter() {
  const anim = useAnim();
  const [fresh, setFresh] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setFresh(false), FRESH_MS);
    return () => window.clearTimeout(id);
  }, []);

  return useCallback(
    (index: number): MotionProps =>
      fresh && index < STAGGER_ROWS ? { initial: anim.mapsRow.initial, animate: anim.mapsRow.animate, transition: { ...anim.mapsRow.transition, delay: index * anim.mapsRowStagger } } : { initial: false, animate: anim.mapsRow.animate },
    [fresh, anim]
  );
}
