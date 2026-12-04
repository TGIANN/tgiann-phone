import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { faMobileScreen } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useViewportHeight } from "@/hooks/useViewportHeight";
import { FaIcon } from "@/components/ui/FaIcon";
import { logViewReady, subscribeView } from "@/lib/screenShare";
import { createMirrorView } from "@lib-shared/screen/mirrorView";
import type { PhoneRect } from "@lib-shared/screen/mirror";
import type { WatchedScreen } from "@/store/screenShareSlice";
import { useFrameArt } from "@/lib/frameTint";
import { SideButtonArt } from "@/components/sideButtons/SideButtons";

/** Frame PNG around the screen box (same insets as the own phone). */
const FRAME_SIDE = 0.09302;
const GAP_VH = 1.5;

/** One phone shown to us: the owner's screen rebuilt live, in the same frame and size as our own phone. */
function NearbyScreen({ screen, right, bottom, height }: { screen: WatchedScreen; right: number; bottom: number; height: number }) {
  const t = useLang();
  const root = useRef<HTMLDivElement>(null);
  const viewportH = useViewportHeight();
  const [rect, setRect] = useState<PhoneRect | null>(null);
  const art = useFrameArt(screen.frame);
  const width = (height * 390) / 844;
  /** 2u under the bezel, like the own phone: fractional pixels would leak a seam otherwise. */
  const bleed = (height / 844) * 2;

  useEffect(() => {
    if (!root.current) return;
    let shown = false;
    const view = createMirrorView(root.current, (next) => {
      if (!shown) logViewReady(screen.owner);
      shown = true;
      setRect(next);
    });
    const unsubscribe = subscribeView(screen.owner, view.push);
    return () => {
      unsubscribe();
      view.destroy();
    };
  }, [screen.owner]);

  // The owner's .phone-screen box already includes the bleed, so it maps onto the whole bleed box here
  const scale = rect ? (((width + bleed * 2) / 100) * viewportH) / rect.w : 1;
  return (
    <motion.div
      initial={{ opacity: 0, y: "4vh" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "4vh" }}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
      className="pointer-events-none absolute"
      style={{ right: `${right}vh`, bottom: `${bottom}vh`, width: `${width}vh`, height: `${height}vh` }}
    >
      <span
        className="absolute inset-x-0 flex items-center justify-center gap-[0.6vh] text-[1.3vh] font-semibold whitespace-nowrap text-white [text-shadow:0_0.1vh_0.4vh_rgba(0,0,0,0.8)]"
        style={{ bottom: "calc(100% + 3.4vh)" }}
      >
        <FaIcon icon={faMobileScreen} className="size-[1.2vh]" />
        {t("UI_SHOW_PHONE_WATCHING", screen.name)}
      </span>
      <div
        className="absolute overflow-hidden bg-black"
        style={{ inset: `${-bleed}vh`, clipPath: `inset(0 round ${height * 0.058 + bleed}vh)` }}
      >
        <div
          ref={root}
          className="absolute top-0 left-0"
          style={{
            transformOrigin: "0 0",
            transform: rect
              ? `translate(${-rect.x * scale}px, ${-rect.y * scale}px) scale(${scale})`
              : "none",
            visibility: rect ? "visible" : "hidden",
          }}
        />
        {!rect && (
          <span className="absolute inset-0 flex items-center justify-center text-[1.3vh] text-[rgba(255,255,255,0.6)]">
            {t("UI_SHOW_PHONE_CONNECTING")}
          </span>
        )}
      </div>
      <SideButtonArt sides={art.sides} />
      <img
        src={art.frame}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none select-none"
        style={{ left: "-9.302%", top: "-4.292%", width: "118.605%", height: "108.584%" }}
      />
    </motion.div>
  );
}

/** Phones of nearby players shown to us: beside our own phone (on the side with room), or where it sits when it is
 *  put away. We keep using our own phone meanwhile. */
export default function NearbyScreens() {
  const watching = useAppSelector((s) => s.screenShare.watching);
  const phoneScale = useAppSelector((s) => s.settings.phoneScale);
  const pos = useAppSelector((s) => s.settings.phonePos);
  const ownOpen = useAppSelector((s) => s.phone.open && !s.phone.peek);
  const viewportH = useViewportHeight();
  const width = (phoneScale * 390) / 844;
  const step = width * (1 + FRAME_SIDE * 2) + GAP_VH;
  const viewportVh = (window.innerWidth / Math.max(1, viewportH)) * 100;
  const towardLeft = viewportVh - pos.right - width / 2 > viewportVh / 2;

  return (
    <div data-mirror-hide className="pointer-events-none fixed inset-0 z-[5]">
      <AnimatePresence>
        {watching.map((screen, i) => {
          const slot = ownOpen ? i + 1 : i;
          return (
            <NearbyScreen
              key={screen.owner}
              screen={screen}
              height={phoneScale}
              bottom={pos.bottom}
              right={pos.right + (towardLeft ? slot : -slot) * step}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
