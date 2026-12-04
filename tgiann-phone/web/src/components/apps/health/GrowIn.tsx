import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";

/** A chart bar that grows up from the baseline when the chart appears (transform only). */
export function GrowBar({ index, className, style }: { index: number; className?: string; style: CSSProperties }) {
  const anim = useAnim();
  const on = anim.dur(1) > 0;
  return (
    <motion.span
      className={className}
      style={{ ...style, originY: 1 }}
      initial={on ? { scaleY: 0 } : false}
      animate={{ scaleY: 1 }}
      transition={{ type: "spring", bounce: 0, duration: 0.55, delay: Math.min(index, 30) * 0.012 }}
    />
  );
}

/** A row that rises in with its neighbours when the page opens; rows that come in later by scrolling just show. */
export function RiseIn({ index, live, children }: { index: number; live: boolean; children: ReactNode }) {
  const anim = useAnim();
  const on = live && anim.dur(1) > 0;
  return (
    <motion.div
      initial={on ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", bounce: 0, duration: 0.45, delay: Math.min(index, 8) * 0.045 }}
    >
      {children}
    </motion.div>
  );
}
