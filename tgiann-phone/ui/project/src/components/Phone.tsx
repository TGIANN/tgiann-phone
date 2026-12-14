import { useEffect, useRef } from "react";
import { useFrameColor } from "@/lib/frameOverride";
import { motion } from "motion/react";
import { Move } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setPhonePos } from "@/store/settingsSlice";
import { foldPhone } from "@/store/foldActions";
import { selectAppEntry } from "@/store/appsSelectors";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { phoneFallsRight } from "@/lib/phoneOrientation";
import { useViewportHeight } from "@/hooks/useViewportHeight";
import { usePulseExtent } from "@/lib/pulseExtent";
import { cn } from "@/lib/utils";
import { fetchNui } from "@/lib/nui";
import Screen from "@/components/Screen";
import LookHoldHint from "@/components/LookHoldHint";
import { usePhonePark } from "@/components/usePhonePark";
import { PhoneParkedContext } from "@/components/phoneParked";
import { useNuiEvent } from "fivem-nui-react";
import { useFrameArt } from "@/lib/frameTint";
import KeyHints from "@/components/KeyHints";
import FoldStage from "@/components/fold/FoldStage";
import FoldBacking from "@/components/fold/FoldBacking";
import { FRAME_BOX, FRAME_BOX_OPEN, foldClipBox, foldContentBox } from "@/components/fold/frameBox";
import SideButtons from "@/components/sideButtons/SideButtons";
import VolumeHud from "@/components/sideButtons/VolumeHud";
import { selectUnfolded } from "@/store/foldSelectors";

/** Rounded screen (394x848u with the 2u bleed, radius = --screen-r + 2u) as a mask image. */
const SCREEN_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 394 848" preserveAspectRatio="none"><rect width="394" height="848" rx="50.95" ry="50.95" fill="#000"/></svg>',
)}")`;

/** The unfolded screen: 784x848u with the bleed. */
const SCREEN_MASK_OPEN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 784 848" preserveAspectRatio="none"><rect width="784" height="848" rx="50.95" ry="50.95" fill="#000"/></svg>',
)}")`;

/** Share of its own width the frame image adds around the unfolded screen. */
const OPEN_FRAME_SHARE = 852.558 / 780;

/** Margin under the lowest pulse content while peeking from the pocket (design units). */
const PEEK_MARGIN_U = 8;

/**
 * Sizing is screen-first: the root box IS the screen (390x844 design canvas,
 * scaled by --screen-h). The frame PNG (1530x3036, transparent cutout at
 * x 120-1410 / y 120-2916) is drawn around it with negative insets:
 * left/right 120/1290, top/bottom 120/2796. Screen corner radius 170/2796.
 * The TGI Pulse is part of the frame image, so the frame renders above
 * the screen content (pointer-events-none keeps the content clickable).
 */
export default function Phone() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const lang = useLang();
  const open = useAppSelector((s) => s.phone.open);
  const park = usePhonePark(open);
  const phoneScale = useAppSelector((s) => s.settings.phoneScale);
  const frameArt = useFrameArt(useFrameColor());
  const motionLevel = useAppSelector((s) => s.settings.motionLevel);
  const phonePos = useAppSelector((s) => s.settings.phonePos);
  const moving = useAppSelector((s) => s.phone.movingPhone);
  const hideUi = useAppSelector((s) => s.phone.hideUi);
  const peek = useAppSelector((s) => s.phone.peek);
  const lookHold = useAppSelector((s) => s.phone.lookHold);
  const pulseBottom = usePulseExtent();
  const viewportH = useViewportHeight();
  // Slide offsets in px: the box sits at its rest position, the pocket is
  // 130% of its height below it, the peek leaves only the top strip visible
  const screenHpx = (phoneScale / 100) * viewportH;
  const closedY = screenHpx * 1.3;
  // The peek follows whatever the pulse shows: a banner, a ringing call, a pulse activity. The phone's own
  // gap to the screen bottom (phonePos.bottom) is added, so only the pulse and a thin margin stay visible
  const peekY =
    screenHpx +
    (phonePos.bottom / 100) * viewportH -
    (screenHpx / 844) * (pulseBottom + PEEK_MARGIN_U);
  const cameraLandscape = useAppSelector((s) => s.phone.cameraLandscape);
  const appLandscape = useAppSelector(
    (s) =>
      s.phone.activeApp !== null &&
      s.phone.lockState === "unlocked" &&
      selectAppEntry(s.phone.activeApp)(s)?.landscape === true,
  );
  const landscape = cameraLandscape || appLandscape;
  // The hand pose follows the phone turning sideways
  useEffect(() => {
    fetchNui("phoneLandscape", { landscape }, { mockData: "ok" }).catch(
      () => {},
    );
  }, [landscape]);
  const unfolded = useAppSelector(selectUnfolded);
  const showKeyHints = useAppSelector((s) => s.settings.showKeyHints);
  const foldClosing = useAppSelector((s) => s.phone.foldClosing);
  useNuiEvent("toggleFold", () => dispatch(foldPhone()));
  // The prop in the hand follows the phone unfolding
  useEffect(() => {
    fetchNui("phoneFolded", { unfolded }, { mockData: "ok" }).catch(() => {});
  }, [unfolded]);
  const anim = useAnim();
  const foldRef = useRef<HTMLDivElement>(null);
  const foldClipRef = useRef<HTMLDivElement>(null);
  const backingRef = useRef<HTMLDivElement>(null);
  // The phone grows to the left; near the left edge of the game window it moves over to stay on screen
  const openRightVh = Math.min(phonePos.right, Math.max(0, (window.innerWidth * 100) / viewportH - (phoneScale * 780 * OPEN_FRAME_SHARE) / 844));
  const rightVh = unfolded ? openRightVh : phonePos.right;
  const rootRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipAnimating = useRef(false);
  const prevLandscape = useRef<boolean | null>(null);
  // Any resting transform on these wrappers promotes them to composited
  // layers — backdrop-filter descendants then paint square black corners
  const clearTipTransform = () => {
    if (!tipAnimating.current && !landscape && tipRef.current) {
      tipRef.current.style.transform = "none";
    }
  };
  useEffect(() => {
    if (prevLandscape.current !== null && prevLandscape.current !== landscape) {
      tipAnimating.current = true;
    }
    prevLandscape.current = landscape;
  }, [landscape]);
  useEffect(clearTipTransform);
  const drag = useRef<{
    x: number;
    y: number;
    right: number;
    bottom: number;
    maxRight: number;
    maxBottom: number;
  } | null>(null);

  const onMovePointerDown = (e: React.PointerEvent) => {
    const root = rootRef.current;
    if (!root) return;
    // Size is fixed during a drag: measure once so moves never force a layout read after a write
    const pxPerVh = window.innerHeight / 100;
    const rect = root.getBoundingClientRect();
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      right: phonePos.right,
      bottom: phonePos.bottom,
      maxRight: (window.innerWidth - rect.width) / pxPerVh,
      maxBottom: (window.innerHeight - rect.height) / pxPerVh,
    };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onMovePointerMove = (e: React.PointerEvent) => {
    const s = drag.current;
    const root = rootRef.current;
    if (!s || !root) return;
    const pxPerVh = window.innerHeight / 100;
    const right = Math.min(
      s.maxRight,
      Math.max(0, s.right - (e.clientX - s.x) / pxPerVh),
    );
    const bottom = Math.min(
      s.maxBottom,
      Math.max(0, s.bottom - (e.clientY - s.y) / pxPerVh),
    );
    root.style.right = `${right}vh`;
    root.style.bottom = `${bottom}vh`;
  };
  const onMovePointerUp = () => {
    const root = rootRef.current;
    if (!drag.current || !root) return;
    drag.current = null;
    dispatch(
      setPhonePos({
        right: parseFloat(root.style.right),
        bottom: parseFloat(root.style.bottom),
      }),
    );
    sync();
  };

  return (
    <motion.div
      ref={rootRef}
      initial={{ transform: `translateY(${closedY}px)` }}
      animate={{
        transform: `translateY(${!open ? closedY : peek ? peekY : 0}px)`,
      }}
      transition={anim.phoneToggle.transition}
      onAnimationComplete={() => {
        if (!open) {
          park.onClosed();
          return;
        }
        // A resting transform keeps the box composited (square backdrop corners); only the fully open phone drops it
        if (rootRef.current && !peek) rootRef.current.style.transform = "none";
      }}
      data-motion={motionLevel}
      className={cn(
        "phone-active phone-root absolute h-[var(--screen-h)] w-[var(--screen-w)]",
        (peek || lookHold) && "pointer-events-none",
      )}
      style={
        {
          "--u": `calc(${phoneScale}vh / 844)`,
          ...(unfolded && { "--screen-w": "calc(var(--u) * 780)" }),
          right: `${rightVh}vh`,
          bottom: `${phonePos.bottom}vh`,
          visibility: hideUi || park.parked ? "hidden" : "visible",
        } as React.CSSProperties
      }
    >
      {foldClosing !== null && <FoldBacking closing={foldClosing} panelRef={backingRef} />}
      <div ref={foldClipRef} className="absolute" style={foldClipBox(foldClosing !== null)}>
      <div ref={foldRef} className="absolute" style={foldContentBox(foldClosing !== null)}>
      {/* Landscape camera: tips over from a bottom corner while sliding at
          the same time, so it lands anchored back at its own corner (right
          half of the screen: falls left off the bottom-left pivot, landing
          right-aligned; left half: mirrored). */}
      <motion.div
        ref={tipRef}
        className="absolute inset-0"
        onAnimationComplete={() => {
          tipAnimating.current = false;
          clearTipTransform();
        }}
        {...(() => {
          const fallsRight = phoneFallsRight(phonePos.right, phoneScale);
          return {
            // motion writes its own transform-origin — pin the pivot via originX/originY.
            // motion applies translate BEFORE rotate (screen axis): sliding one
            // phone-width sideways first puts the pivot on the outer bottom
            // corner, so the tipped phone lands aligned with its own edge.
            style: { originX: fallsRight ? 1 : 0, originY: 1 },
            animate: landscape
              ? {
                  rotate: fallsRight ? 90 : -90,
                  x: `calc(var(--u) * ${fallsRight ? -390 : 390})`,
                }
              : { rotate: 0, x: "calc(var(--u) * 0)" },
            transition: anim.phoneTip.transition,
          };
        })()}
      >
        <div
          className="absolute overflow-hidden"
          style={{
            // 2u bleed under the bezel — fractional-px rounding leaks otherwise
            inset: "calc(var(--u) * -2)",
            // backdrop root boundary — backdrop-filter children can't sample past it
            isolation: "isolate",
            // The only corner rounding of the screen. Old CEF lets blur layers escape an ancestor's overflow + radius,
            // and a radius clip over composited layers leaves hairlines along the corner arcs: the mask is one
            // bitmap that rounds every layer inside, blur and TGI Glass included
            WebkitMaskImage: unfolded ? SCREEN_MASK_OPEN : SCREEN_MASK,
            maskImage: unfolded ? SCREEN_MASK_OPEN : SCREEN_MASK,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
          }}
        >
          <PhoneParkedContext.Provider value={hideUi || park.parked}>
            {park.screenMounted && <Screen key={park.session} />}
          </PhoneParkedContext.Provider>
          <VolumeHud />
        </div>
        <SideButtons />
        <img
          src={unfolded ? frameArt.frameOpen : frameArt.frame}
          alt=""
          className="absolute max-w-none pointer-events-none select-none"
          style={unfolded ? FRAME_BOX_OPEN : FRAME_BOX}
          draggable={false}
        />
        <LookHoldHint />
      </motion.div>
      </div>
      </div>
      {foldClosing !== null && <FoldStage closing={foldClosing} art={frameArt} foldRef={foldRef} foldClipRef={foldClipRef} rootRef={rootRef} backingRef={backingRef} clampVh={phonePos.right - openRightVh} />}
      {showKeyHints && !landscape && !moving && foldClosing === null && <KeyHints onLeftOfScreen={phoneFallsRight(rightVh, phoneScale, unfolded ? 780 : 390)} />}
      {/* Reposition mode: the whole phone becomes a drag handle */}
      {moving && (
        <div
          onPointerDown={onMovePointerDown}
          onPointerMove={onMovePointerMove}
          onPointerUp={onMovePointerUp}
          className="absolute inset-0 z-50 flex cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing"
          style={{
            borderRadius: "var(--screen-r)",
            background: "rgba(0,0,0,0.55)",
          }}
        >
          <div className="pointer-events-none flex flex-col items-center gap-[calc(var(--u)*10)]">
            <span className="flex size-[calc(var(--u)*56)] items-center justify-center rounded-full bg-white/15">
              <Move
                className="w-[calc(var(--u)*26)] text-white"
                strokeWidth={2.2}
              />
            </span>
            <p className="text-[calc(var(--u)*14)] font-medium text-white/90">
              {lang("UI_SET_MOVE_HINT")}
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}
