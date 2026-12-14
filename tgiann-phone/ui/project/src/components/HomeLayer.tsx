import { useState } from "react";
import { motion, type TargetAndTransition } from "motion/react";
import { useAnim } from "@/lib/anim";
import HomeScreen from "@/components/home/HomeScreen";
import { useHomeCalendarData } from "@/components/home/useHomeCalendarData";

/** Home screen that stays mounted under the lock screen: parked hidden while locked, so unlocking only plays the enter animation. */
export default function HomeLayer({
  shown,
  cover,
}: {
  shown: boolean;
  cover: TargetAndTransition;
}) {
  const anim = useAnim();
  const [prevShown, setPrevShown] = useState(shown);
  const [leaving, setLeaving] = useState(false);
  if (prevShown !== shown) {
    setPrevShown(shown);
    setLeaving(!shown);
  }
  const awake = shown || leaving;
  useHomeCalendarData();

  return (
    <motion.div
      className="absolute inset-0"
      variants={anim.homeLayer}
      initial="parked"
      animate={shown ? "shown" : leaving ? "leaving" : "parked"}
      onAnimationComplete={(def) => {
        if (def === "leaving") setLeaving(false);
      }}
      style={{
        visibility: awake ? undefined : "hidden",
      }}
    >
      <motion.div className="absolute inset-0" initial={false} animate={cover}>
        <HomeScreen awake={awake} />
      </motion.div>
    </motion.div>
  );
}
