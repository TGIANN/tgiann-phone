import { motion } from "motion/react";
import { faLock, faLockOpen } from "@fortawesome/free-solid-svg-icons";
import { useAnim } from "@/lib/anim";
import { FaIcon } from "@/components/ui/FaIcon";
import { u } from "@/components/pulseGeometry";
import type { FacePhase } from "@/components/pulse/useTgiFacePhase";

const FAIL = "#ff453a";
const GLYPH = 50;
const RING = 80;
const RING_R = 37;
const BAND = 14;

/** TGI Face mark: corner brackets, eyes, nose and smile. */
function FaceGlyph() {
  return (
    <svg viewBox="0 0 48 48" className="size-full" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15V9a5 5 0 0 1 5-5h6M33 4h6a5 5 0 0 1 5 5v6M44 33v6a5 5 0 0 1-5 5h-6M15 44H9a5 5 0 0 1-5-5v-6" />
      <path d="M16 17v4M32 17v4M24 17v10h-2.5M17 33c4.5 3.5 9.5 3.5 14 0" />
    </svg>
  );
}

const DOTS = 24;
const DOT = 3;
const DIM = 0.25;
/** The ring fills over the scan (it starts once the square has opened). */
const FILL_S = 0.45;

const dotAt = (i: number) => {
  const rad = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
  return { left: u(RING / 2 + RING_R * Math.cos(rad) - DOT / 2), top: u(RING / 2 + RING_R * Math.sin(rad) - DOT / 2), width: u(DOT), height: u(DOT) };
};

/** Ring of dots that light up one by one clockwise while the face is read, full once it matched (plain HTML dots:
 *  old CEF drops zero-length SVG dashes and SVG root transforms). */
function ScanRing({ full, moving }: { full: boolean; moving: boolean }) {
  return (
    <>
      {Array.from({ length: DOTS }, (_, i) =>
        full || !moving ? (
          <span key={i} className="absolute rounded-full bg-current" style={{ ...dotAt(i), opacity: full ? 1 : DIM }} />
        ) : (
          <motion.span
            key={i}
            className="absolute rounded-full bg-current"
            style={dotAt(i)}
            initial={{ opacity: DIM }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.06, delay: 0.1 + (i * FILL_S) / DOTS }}
          />
        ),
      )}
    </>
  );
}

/** Lock screen state in the pulse: the padlock ear beside the camera (springing open on a match), or the TGI Face
 *  square: the face read under a light band while its ring fills, a drawn check in the full ring on a match, a red shake on a miss. */
export default function LockFaceView({ phase }: { phase: FacePhase }) {
  const anim = useAnim();
  const moving = anim.dur(0.6) > 0;
  if (phase === "lock" || phase === "ok")
    return (
      <div className="absolute inset-y-0 flex items-center text-white" style={{ left: u(9) }}>
        <motion.span key={phase} className="flex" {...anim.popIn}>
          <FaIcon icon={phase === "ok" ? faLockOpen : faLock} className="size-[calc(var(--u)*13)]" />
        </motion.span>
      </div>
    );

  const inset = (RING - GLYPH) / 2;
  return (
    <div className="absolute inset-x-0 flex justify-center" style={{ top: u(66 - inset), color: phase === "fail" ? FAIL : "#ffffff" }}>
      <div className="relative" style={{ width: u(RING), height: u(RING) }}>
        {phase !== "fail" && <ScanRing full={phase === "match"} moving={moving} />}
        {phase === "match" ? (
          <motion.svg viewBox="0 0 48 48" className="absolute" style={{ left: u(inset), top: u(inset), width: u(GLYPH), height: u(GLYPH) }} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M11 25l9 9 17-19" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: anim.dur(0.18), ease: "easeOut" }} />
          </motion.svg>
        ) : (
          <motion.span
            className="absolute flex overflow-hidden"
            style={{ left: u(inset), top: u(inset), width: u(GLYPH), height: u(GLYPH) }}
            initial={false}
            animate={phase === "fail" ? { transform: ["translateX(0px)", "translateX(-6px)", "translateX(6px)", "translateX(-4px)", "translateX(4px)", "translateX(0px)"] } : undefined}
            transition={{ duration: anim.dur(0.4) }}
          >
            <FaceGlyph />
            {phase === "scan" && moving && (
              <motion.span
                aria-hidden
                className="absolute inset-x-0 top-0 bg-gradient-to-b from-[rgba(255,255,255,0)] via-[rgba(255,255,255,0.55)] to-[rgba(255,255,255,0)]"
                style={{ height: u(BAND) }}
                initial={{ transform: `translateY(calc(var(--u) * ${-BAND}))` }}
                animate={{ transform: `translateY(calc(var(--u) * ${GLYPH}))` }}
                transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </motion.span>
        )}
      </div>
    </div>
  );
}
