import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { ScanFace, Check } from "lucide-react";

export const TGIFACE_SCAN_MS = 2000;

const TICKS = 48;
const SIZE = 210;
const RADIUS = 88;
const TICK_LEN = 12;

interface TgiFaceEnrollProps {
  scanning: boolean;
  onComplete: () => void;
  /** Idle tick / icon color. */
  color?: string;
  /** Filled tick / success color. */
  activeColor?: string;
}

/** Circular face-scan visual (setup step + settings page). Ticks fill clockwise while scanning. */
export default function TgiFaceEnroll({
  scanning,
  onComplete,
  color = "rgba(255,255,255,0.25)",
  activeColor = "#0089ff",
}: TgiFaceEnrollProps) {
  const [done, setDone] = useState(false);
  const anim = useAnim();
  // Mounting with scanning=true paints the ticks filled — arm one frame later so
  // the stroke transitions actually run
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!scanning) {
      const reset = setTimeout(() => {
        setDone(false);
        setArmed(false);
      }, 0);
      return () => clearTimeout(reset);
    }
    const arm = setTimeout(() => setArmed(true), 50);
    const timer = setTimeout(() => {
      setDone(true);
      onComplete();
    }, TGIFACE_SCAN_MS + 250);
    return () => {
      clearTimeout(arm);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  const c = SIZE / 2;

  return (
    <div className="relative" style={{ width: `calc(var(--u) * ${SIZE})`, height: `calc(var(--u) * ${SIZE})` }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full">
        {Array.from({ length: TICKS }, (_, i) => (
          <line
            key={i}
            x1={c}
            y1={c - RADIUS}
            x2={c}
            y2={c - RADIUS + TICK_LEN}
            strokeWidth={2.5}
            strokeLinecap="round"
            transform={`rotate(${(i * 360) / TICKS} ${c} ${c})`}
            style={{
              stroke: armed ? activeColor : color,
              transition: "stroke 200ms",
              transitionDelay: armed ? `${(i * TGIFACE_SCAN_MS) / TICKS}ms` : "0ms",
            }}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {done ? (
            <motion.span
              key="check"
              {...anim.popIn}
              className="flex size-[calc(var(--u)*72)] items-center justify-center rounded-full"
              style={{ background: activeColor }}
            >
              <Check className="w-[calc(var(--u)*36)] text-white" strokeWidth={2.5} />
            </motion.span>
          ) : (
            <motion.span
              key="face"
              exit={anim.popIn.exit}
            >
              <motion.span
                className="flex"
                animate={scanning && anim.dur(1) > 0 ? { transform: ["scale(1)", "scale(1.06)", "scale(1)"] } : { transform: "scale(1)" }}
                transition={scanning ? { duration: 1, repeat: Infinity, ease: "easeInOut" } : { duration: anim.dur(0.2) }}
              >
                <ScanFace
                  className="h-[calc(var(--u)*92)] w-[calc(var(--u)*92)]"
                  strokeWidth={1.2}
                  style={{ color: scanning ? activeColor : "currentColor" }}
                />
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
