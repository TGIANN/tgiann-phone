import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { POS } from "@/components/pos/device/tuning";

/** Phone components sized in u read 1u = 0.1vh here. */
const BODY_STYLE = {
  "--u": "0.1vh",
  background: POS.body,
  border: "0.1vh solid rgba(255,255,255,0.07)",
  boxShadow: "inset 0 0.2vh 0 rgba(255,255,255,0.06), inset 0 -0.5vh 1vh rgba(0,0,0,0.55), inset 0.3vh 0 0.6vh rgba(255,255,255,0.02), 0 2.4vh 6.4vh rgba(0,0,0,0.6)",
} as CSSProperties;

/** Handheld card terminal slab: card slot, label strip, power LED, then screen and keys. */
export default function DeviceShell({ screen, keys }: { screen: ReactNode; keys: ReactNode }) {
  const anim = useAnim();
  return (
    <motion.div {...anim.alertPop} className="relative flex h-[62vh] w-[34vh] flex-col rounded-[3.6vh] px-[2vh] pt-[1.4vh] pb-[2vh]" style={BODY_STYLE}>
      <span aria-hidden className="absolute inset-x-0 top-0 mx-auto h-[0.6vh] w-[16vh] rounded-b-full bg-[#050506]" style={{ boxShadow: "inset 0 0.2vh 0.3vh rgba(0,0,0,0.9), 0 0.1vh 0 rgba(255,255,255,0.05)" }} />
      <div className="flex h-[2.4vh] shrink-0 items-center justify-between px-[0.4vh]">
        <span aria-hidden className="flex h-[1.2vh] w-[7vh] items-center gap-[0.5vh] rounded-full bg-[#1d1f22] px-[0.8vh]" style={{ boxShadow: "inset 0 0.1vh 0.2vh rgba(0,0,0,0.6)" }}>
          <span className="h-[0.2vh] w-[2.4vh] rounded-full bg-[rgba(255,255,255,0.14)]" />
          <span className="h-[0.2vh] w-[1.2vh] rounded-full bg-[rgba(255,255,255,0.08)]" />
        </span>
        <span aria-hidden className="size-[0.8vh] rounded-full" style={{ background: POS.green, boxShadow: "0 0 0.8vh rgba(54,255,159,0.8)" }} />
      </div>
      <div
        className="relative mt-[0.8vh] h-[26vh] shrink-0 overflow-hidden rounded-[1.6vh]"
        style={{ background: POS.screen, border: "0.1vh solid rgba(255,255,255,0.05)", boxShadow: "inset 0 0.3vh 0.8vh rgba(0,0,0,0.7)" }}
      >
        {screen}
      </div>
      <div className="relative mt-[1.8vh] min-h-0 flex-1">{keys}</div>
    </motion.div>
  );
}
