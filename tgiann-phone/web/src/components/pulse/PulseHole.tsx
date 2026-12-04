import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { PULSE_HOLE, PULSE_HOLE_R, PULSE_HOLE_TOP, u } from "@/components/pulseGeometry";

/** Lens inside the hole, as on the prop's screen texture (~3/8 of the hole). */
const LENS = 7;
/** Faint rim around the cutout. */
const RIM = 0.6;

/** The idle TGI Pulse: the phone prop's round front camera hole, every pulse surface morphs out of it. */
export function PulseHole() {
  return (
    <div
      className="pointer-events-none absolute rounded-full bg-black"
      style={{
        left: u(PULSE_HOLE.cx - PULSE_HOLE_R),
        top: u(PULSE_HOLE_TOP),
        width: u(PULSE_HOLE.d),
        height: u(PULSE_HOLE.d),
        boxShadow: `0 0 0 ${u(RIM)} rgba(70, 76, 88, 0.55)`,
      }}
    />
  );
}

/** Front camera lens in the hole's middle, above the pulse while it is the hole, a capsule or the lock. */
export function PulseLens({ visible }: { visible: boolean }) {
  const anim = useAnim();
  return (
    <motion.div
      initial={false}
      animate={anim.pulseLens(visible)}
      className="pointer-events-none absolute rounded-full"
      style={{
        left: u(PULSE_HOLE.cx - LENS / 2),
        top: u(PULSE_HOLE.cy - LENS / 2),
        width: u(LENS),
        height: u(LENS),
        background: "radial-gradient(circle at 50% 50%, rgba(22,34,58,0.95) 0%, rgba(16,25,42,0.8) 55%, rgba(0,0,0,0) 100%)",
      }}
    >
      <div
        className="absolute rounded-full"
        style={{ left: u(2), top: u(2), width: u(1.6), height: u(1.6), background: "rgba(120,140,200,0.3)" }}
      />
    </motion.div>
  );
}
