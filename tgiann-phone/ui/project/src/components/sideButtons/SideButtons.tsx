import { useEffect, useRef, useState } from "react";
import { useFrameColor } from "@/lib/frameOverride";
import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { lockPhone } from "@/store/phoneSlice";
import { putPhoneAway } from "@/lib/putPhoneAway";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import TgiKeyTip from "@/components/sideButtons/TgiKeyTip";
import VolumeButtonTip from "@/components/sideButtons/VolumeButtonTip";
import { ACTION_META, GESTURE_KEYS } from "@/lib/tgiKeyMeta";
import { ACTION_GESTURES } from "@/store/tgiKeyTypes";
import { tgiKeyDown, tgiKeyUp } from "@/lib/tgiKey";
import { pressVolume, stepVolume } from "@/lib/sideButtons";
import { PRESS_DEPTH, SIDE_BUTTONS, type SideButtonId, type SideButtonSpot } from "@/components/sideButtons/sideButtonGeometry";
import { useFrameArt, type FrameArt } from "@/lib/frameTint";

/** Held volume button: first repeat after this, then one step per REPEAT_MS. */
const REPEAT_DELAY_MS = 420;
const REPEAT_MS = 110;

/** The frame sprites alone (other players' mirrored phones). Drawn under the frame image. */
export function SideButtonArt({ sides }: { sides: FrameArt["sides"] }) {
  return (
    <>
      {SIDE_BUTTONS.map((b) => (
        <img
          key={b.id}
          src={sides[b.id]}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
        />
      ))}
    </>
  );
}

function SideButton({ spot, src, label }: { spot: SideButtonSpot; src: string; label: string }) {
  const dispatch = useAppDispatch();
  const unlocked = useAppSelector((s) => s.phone.lockState === "unlocked");
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const repeat = useRef<number | null>(null);

  const stopRepeat = () => {
    if (repeat.current !== null) window.clearTimeout(repeat.current);
    repeat.current = null;
  };
  useEffect(() => stopRepeat, []);

  const down = (id: SideButtonId) => {
    setPressed(true);
    // Side button: locks an unlocked phone, puts a locked one away like ESC
    if (id === "power") {
      if (unlocked) dispatch(lockPhone());
      else putPhoneAway();
      return;
    }
    if (id === "action") return tgiKeyDown();
    const dir = id === "volumeUp" ? 1 : -1;
    // A press the front app took (camera shutter) does not repeat
    if (pressVolume(dir)) return;
    const tick = () => {
      stepVolume(dir);
      repeat.current = window.setTimeout(tick, REPEAT_MS);
    };
    repeat.current = window.setTimeout(tick, REPEAT_DELAY_MS);
  };

  const up = () => {
    if (!pressed) return;
    setPressed(false);
    stopRepeat();
    if (spot.id === "action") tgiKeyUp();
  };

  return (
    <>
      <motion.img
        src={src}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none select-none"
        style={{ left: spot.left, top: spot.top, width: spot.width, height: spot.height, filter: hovered && !pressed ? "brightness(1.25)" : "none" }}
        animate={{ x: pressed ? (spot.right ? `calc(${PRESS_DEPTH} * -1)` : PRESS_DEPTH) : "calc(var(--u) * 0)" }}
        transition={pressed ? { duration: 0.06, ease: "easeOut" } : { type: "spring", bounce: 0.35, duration: 0.25 }}
      />
      <Tooltip
        label={label}
        content={spot.id === "action" ? <TgiKeyTip /> : spot.id === "power" ? undefined : <VolumeButtonTip up={spot.id === "volumeUp"} />}
        side={spot.right ? "right" : "left"}
        outside
        className="pointer-events-auto absolute block cursor-pointer touch-none"
        style={{
          // Hit area reaches well past the bump (out and over the rim) so it is easy to grab with the mouse; volume up
          // and down sit ~16u apart, so the vertical reach stays under half of that
          left: spot.right ? `calc(${spot.left} - var(--u) * 8)` : `calc(${spot.left} - var(--u) * 20)`,
          width: `calc(${spot.width} + var(--u) * 28)`,
          top: `calc(${spot.top} - var(--u) * 6)`,
          height: `calc(${spot.height} + var(--u) * 12)`,
        }}
      >
        <span
          role="button"
          aria-label={label}
          className="block size-full"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => {
            setHovered(false);
            up();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            down(spot.id);
          }}
          onPointerUp={up}
          onPointerCancel={up}
        />
      </Tooltip>
    </>
  );
}

/** Pressable Action and volume buttons on the frame's left edge. Rendered before the frame image so a pressed button
 *  slides in under the frame's rim. */
export default function SideButtons() {
  const lang = useLang();
  const config = useAppSelector((s) => s.settings.tgiKey);
  const art = useFrameArt(useFrameColor());
  // "TGI Key · Hold: Silent Mode · Double press: Flashlight", only the gestures that do something
  const gestures = ACTION_GESTURES.filter((g) => config[g].action !== "none").map((g) => `${lang(GESTURE_KEYS[g])}: ${lang(ACTION_META[config[g].action].labelKey)}`);
  const labels: Record<SideButtonId, string> = {
    action: [lang("UI_SET_TGI_KEY"), ...gestures].join(" · "),
    volumeUp: lang("UI_ACTION_VOLUME_UP"),
    volumeDown: lang("UI_ACTION_VOLUME_DOWN"),
    power: lang("UI_SIDE_BUTTON_LOCK"),
  };
  return (
    <div className="pointer-events-none absolute inset-0">
      {SIDE_BUTTONS.map((spot) => (
        <SideButton key={spot.id} spot={spot} src={art.sides[spot.id]} label={labels[spot.id]} />
      ))}
    </div>
  );
}
