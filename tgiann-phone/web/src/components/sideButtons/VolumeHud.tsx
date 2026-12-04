import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { faBell, faBellSlash, faVolumeHigh, faVolumeLow, faVolumeXmark } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { holdVolumeHud, useVolumeHud, type VolumeHud as Hud } from "@/lib/volumeHud";
import { setVolumeFromHud } from "@/lib/sideButtons";
import { VOLUME_SPAN } from "@/components/sideButtons/sideButtonGeometry";

const iconFor = (hud: Hud) => {
  if (hud.key === "ringtone") return hud.value === 0 ? faBellSlash : faBell;
  if (hud.value === 0) return faVolumeXmark;
  return hud.value < 0.5 ? faVolumeLow : faVolumeHigh;
};

function Bar({ hud }: { hud: Hud }) {
  const [scope, animate] = useAnimate();
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  // Pushed past either end: the slider stretches that way and springs back
  useEffect(() => {
    if (!hud.bump) return;
    void animate(
      scope.current,
      { scaleY: [1, 1.07, 1], scaleX: [1, 0.9, 1], originY: hud.bump > 0 ? 1 : 0 },
      { duration: 0.32, ease: "easeOut" },
    );
  }, [hud.pressId, hud.bump, animate, scope]);

  const valueAt = (clientY: number) => {
    const rect = box.current?.getBoundingClientRect();
    return rect ? (rect.bottom - clientY) / rect.height : hud.value;
  };

  return (
    <div ref={scope} className="flex h-full flex-col items-center gap-[calc(var(--u)*8)]">
      <TgiGlass
        ref={box}
        blur={10}
        rim
        className="relative w-[calc(var(--u)*12)] flex-1 cursor-pointer touch-none overflow-hidden rounded-full [--bb-r:9999px]"
        style={{ background: "rgba(40,40,44,0.55)" }}
        onPointerEnter={() => holdVolumeHud(true)}
        onPointerLeave={() => !dragging.current && holdVolumeHud(false)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          setVolumeFromHud(hud.key, valueAt(e.clientY));
        }}
        onPointerMove={(e) => dragging.current && setVolumeFromHud(hud.key, valueAt(e.clientY))}
        onPointerUp={() => {
          dragging.current = false;
          holdVolumeHud(false);
        }}
      >
        <div
          className="absolute inset-0 origin-bottom bg-white transition-transform duration-100 ease-out"
          style={{ transform: `scaleY(${hud.value})` }}
        />
      </TgiGlass>
      <span className="drop-shadow-[0_calc(var(--u)*1)_calc(var(--u)*3)_rgba(0,0,0,0.5)]">
        <FaIcon icon={iconFor(hud)} className="size-[calc(var(--u)*13)]" style={{ color: "#ffffff" }} />
      </span>
    </div>
  );
}

/** volume slider: slides out from the left edge beside the volume buttons; drag it to set the volume. */
export default function VolumeHud() {
  const hud = useVolumeHud();
  return (
    <AnimatePresence>
      {hud && (
        <motion.div
          key="volume-hud"
          className="absolute z-[70] left-[calc(var(--u)*7)]"
          style={{ top: `${VOLUME_SPAN.top * 100}%`, height: `${(VOLUME_SPAN.bottom - VOLUME_SPAN.top) * 100}%` }}
          initial={{ x: "calc(var(--u) * -30)" }}
          animate={{ x: "calc(var(--u) * 0)" }}
          exit={{ x: "calc(var(--u) * -30)" }}
          transition={{ type: "spring", bounce: 0, duration: 0.3 }}
        >
          <Bar hud={hud} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
