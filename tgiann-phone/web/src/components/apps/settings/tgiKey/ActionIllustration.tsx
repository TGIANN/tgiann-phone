import { motion, type TargetAndTransition, type Transition } from "motion/react";
import { FaIcon } from "@/components/ui/FaIcon";
import { ACTION_META } from "@/lib/tgiKeyMeta";
import type { TgiKeyAction } from "@/store/tgiKeyTypes";

const VOICE_BARS = [0.45, 0.8, 1, 0.65, 0.9, 0.5, 0.7];

/** One transform function list for every state, so Motion hands the loops to WAAPI (compositor). */
const pose = (y: number, rotate: number, scale: number) => `translateY(calc(var(--u) * ${y})) rotate(${rotate}deg) scale(${scale})`;
const REST = pose(0, 0, 1);

/**
 * Idle loop of each glyph while its page is the current one. Literal transform keyframes and no repeatDelay (it
 * forces the JS animator): the pause between runs is a held last keyframe.
 */
const LOOPS: Partial<Record<TgiKeyAction, { animate: TargetAndTransition; transition: Transition }>> = {
  silent: {
    // 0.9 s wiggle, then 1.2 s still
    animate: { transform: [0, -16, 12, -8, 4, 0, 0].map((r) => pose(0, r, 1)) },
    transition: { duration: 2.1, ease: "easeInOut", repeat: Infinity, times: [0, 0.0857, 0.1714, 0.2571, 0.3429, 0.4286, 1] },
  },
  camera: {
    // 0.35 s press, then 1.6 s still
    animate: { transform: [1, 0.86, 1, 1].map((s) => pose(0, 0, s)) },
    transition: { duration: 1.95, ease: "easeOut", repeat: Infinity, times: [0, 0.0897, 0.1795, 1] },
  },
  flashlight: {
    animate: { transform: [1, 1.08, 1].map((s) => pose(0, 0, s)) },
    transition: { duration: 1.6, ease: "easeInOut", repeat: Infinity },
  },
  controls: {
    animate: { transform: [0, 90, 90, 0].map((r) => pose(0, r, 1)) },
    transition: { duration: 2.4, ease: "easeInOut", repeat: Infinity, times: [0, 0.3, 0.7, 1] },
  },
  openApp: {
    animate: { transform: [0, -8, 0].map((y) => pose(y, 0, 1)) },
    transition: { duration: 2, ease: "easeInOut", repeat: Infinity },
  },
};

/** Big glyph of an action on the black stage: soft glow in its color and a small idle loop. */
export default function ActionIllustration({ action, active }: { action: TgiKeyAction; active: boolean }) {
  const { icon, color } = ACTION_META[action];
  const loop = active ? LOOPS[action] : undefined;
  const dim = action === "none";

  return (
    <div className="relative flex size-[calc(var(--u)*240)] items-center justify-center">
      <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${color}${dim ? "22" : "4d"} 0%, ${color}00 68%)` }} />
      {action === "flashlight" && (
        <motion.span
          className="absolute left-1/2 top-1/2 h-[calc(var(--u)*150)] w-[calc(var(--u)*180)] origin-left"
          style={{ background: `linear-gradient(90deg, ${color}55, ${color}00)`, clipPath: "polygon(0 42%, 100% 0, 100% 100%, 0 58%)", y: "-50%" }}
          animate={active ? { opacity: [0.5, 1, 0.5] } : { opacity: 0.6 }}
          transition={active ? { duration: 1.6, ease: "easeInOut", repeat: Infinity } : { duration: 0.2 }}
        />
      )}
      <span
        className="relative flex size-[calc(var(--u)*128)] items-center justify-center rounded-full"
        style={{ background: `${color}${dim ? "14" : "24"}`, boxShadow: `inset 0 0 0 calc(var(--u) * 1) ${color}40` }}
      >
        <motion.span className="flex" animate={loop?.animate ?? { transform: REST }} transition={loop?.transition ?? { duration: 0.2 }}>
          <FaIcon icon={icon} className="size-[calc(var(--u)*54)]" style={{ color }} />
        </motion.span>
      </span>
      {action === "voiceMemo" && (
        <span className="absolute bottom-[calc(var(--u)*22)] flex h-[calc(var(--u)*26)] items-center gap-[calc(var(--u)*4)]">
          {VOICE_BARS.map((peak, i) => (
            <motion.span
              key={i}
              className="h-full w-[calc(var(--u)*4)] rounded-full"
              style={{ background: color, transform: "scaleY(0.3)" }}
              animate={active ? { transform: ["scaleY(0.3)", `scaleY(${peak})`, "scaleY(0.3)"] } : { transform: "scaleY(0.3)" }}
              transition={active ? { duration: 0.7 + (i % 3) * 0.15, delay: i * 0.08, ease: "easeInOut", repeat: Infinity } : { duration: 0.2 }}
            />
          ))}
        </span>
      )}
    </div>
  );
}
