import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";

interface AppBadgeProps {
  count: number;
  /** Icon edge length in screen units; the badge scales with it. */
  size?: number;
}

const toU = (v: number) => `calc(var(--u) * ${v})`;

/** notification count capsule on an icon's top-right corner. Badges present on mount do not pop. */
export default function AppBadge({ count, size = 60 }: AppBadgeProps) {
  return <AnimatePresence initial={false}>{count > 0 && <BadgeCapsule key="badge" count={count} size={size} />}</AnimatePresence>;
}

function BadgeCapsule({ count, size }: { count: number; size: number }) {
  const anim = useAnim();
  const t = useLang();
  const label = count > 99 ? "99+" : String(count);
  const [pop, setPop] = useState({ label, n: 0 });
  if (pop.label !== label) setPop({ label, n: pop.n + 1 });
  const k = size / 60;
  const h = 23 * k;

  return (
    <motion.span className="pointer-events-none absolute z-[5] block" style={{ top: toU(-8 * k), right: toU(-8 * k) }} {...anim.homeBadge}>
      <motion.span
        key={pop.n}
        role="img"
        aria-label={t("UI_HOME_BADGE", count)}
        className="flex items-center justify-center rounded-full bg-[#ff3b30] font-semibold whitespace-nowrap text-[#ffffff]"
        style={{
          height: toU(h),
          minWidth: toU(h),
          padding: `0 ${toU(6.5 * k)}`,
          fontSize: toU(14.5 * k),
          lineHeight: toU(h),
          letterSpacing: toU(-0.2 * k),
          boxShadow: `0 ${toU(1 * k)} ${toU(3 * k)} rgba(0,0,0,0.28), inset 0 0 0 ${toU(0.5 * k)} rgba(0,0,0,0.12)`,
        }}
        initial={pop.n === 0 ? false : anim.homeBadgeBump.initial}
        animate={anim.homeBadgeBump.animate}
        transition={anim.homeBadgeBump.transition}
      >
        {label}
      </motion.span>
    </motion.span>
  );
}
