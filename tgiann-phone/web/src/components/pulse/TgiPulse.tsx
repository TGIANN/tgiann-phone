import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  type PanInfo,
  type TargetAndTransition,
} from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { fetchNui } from "@/lib/nui";
import { useAnim } from "@/lib/anim";
import type { PulseSwap } from "@/lib/anim/pulse";
import { cn } from "@/lib/utils";
import { openNotification } from "@/lib/openNotification";
import { setPulseExtent } from "@/lib/pulseExtent";
import { PulseShapeMotion, type ShapeBox } from "@/lib/pulseShapeMotion";
import { useSilentFlash } from "@/lib/pulseSilent";
import { useActionFlash } from "@/lib/pulseAction";
import { openApp } from "@/store/phoneSlice";
import { setRecorderOpen } from "@/store/voiceSlice";
import {
  PULSE_HOLE,
  PULSE_HOLE_R,
  PULSE_HOLE_TOP,
  PULSE_SHAPE_H,
  PULSE_SHAPE_W,
  PULSE_TEXT_W,
  PULSE_TOP,
  u,
} from "@/components/pulseGeometry";
import { selectIncomingBanner } from "@/components/call/callSelectors";
import { useClockPulseUp } from "@/components/apps/clock/useClockPulseUp";
import { useClockStore } from "@/components/apps/clock/clockStore";
import { openMapsAt } from "@/components/apps/maps/saved/openMapsAt";
import { useBannerClose } from "@/components/pulse/useBannerClose";
import { useBannerLines } from "@/components/pulse/useBannerLines";
import { openTDropApp, tdropLocationOf } from "@/components/pulse/tdropLocation";
import { usePulseLive } from "@/components/pulse/usePulseLive";
import { useTgiFacePhase } from "@/components/pulse/useTgiFacePhase";
import { PULSE_IDLE_BOX, resolvePulseSpec } from "@/components/pulse/pulseSpec";
import { PulseLens } from "@/components/pulse/PulseHole";
import PulsePet from "@/components/pet/PulsePet";

const REHIDE_MS = 2500;
const LIVE_OPEN_MS = 6000;
const DISMISS_OFFSET = 24;
const DISMISS_VELOCITY = 400;
/** The bouncing shape stops short of the screen edges. */
const SHAPE_MIN_SIDE = 4;
/** The hole inside the shape box. */
const HOLE_Y = PULSE_HOLE_TOP - PULSE_TOP;

const fixed = (n: number) => u(Number(n.toFixed(3)));

/** Clip of the shape box for one box; like the hardware cutout, it never shows smaller than the hole or past the screen edges. */
function clipFrame({ w, h, r, y }: ShapeBox): string {
  const width = Math.max(PULSE_HOLE.d, w);
  const top = Math.max(0, Math.min(HOLE_Y, y));
  const bottomEdge = Math.max(HOLE_Y + PULSE_HOLE.d, y + h);
  const side = Math.max(SHAPE_MIN_SIDE, (PULSE_SHAPE_W - width) / 2);
  const bottom = Math.max(0, PULSE_SHAPE_H - bottomEdge);
  return `inset(${fixed(top)} ${fixed(side)} ${fixed(bottom)} ${fixed(side)} round ${fixed(Math.max(PULSE_HOLE_R, r))})`;
}

/**
 * The TGI Pulse: one black shape showing one view at a time, at rest the
 * camera hole. The shape's box springs toward the view's box through clip-path
 * keyframes on WAAPI (no script per frame); the new content blurs in inside it
 * while an unclipped copy of the old content blurs out on top, so a shrinking
 * shape never squashes what leaves.
 */
export default function TgiPulse() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const open = useAppSelector((s) => s.phone.open);
  const lockState = useAppSelector((s) => s.phone.lockState);
  const peek = useAppSelector((s) => s.phone.peek);
  const doNotDisturb = useAppSelector((s) => s.settings.doNotDisturb);
  const call = useAppSelector((s) => s.activeCall.call);
  const callRinging = useAppSelector(selectIncomingBanner);
  const appCall = useAppSelector((s) => s.appCall.call);
  const appRinging = useAppSelector((s) => {
    const c = s.appCall.call;
    return (
      c !== null &&
      c.status === "ringing" &&
      c.direction === "incoming" &&
      s.phone.open &&
      (s.phone.peek || s.phone.activeApp !== c.app)
    );
  });
  const clockUp = useClockPulseUp();
  const clockRing = useClockStore((s) => s.ring);
  const banner = useAppSelector((s) => s.notif.banner);
  const allowed =
    open &&
    (lockState === "unlocked" || peek) &&
    !doNotDisturb &&
    !callRinging &&
    !appRinging &&
    !clockUp;
  const {
    expanded: bannerUp,
    clearTimer,
    startTimer,
    close,
    dismiss,
    closeAnswered,
  } = useBannerClose(banner, allowed);
  const { measureRef, lines } = useBannerLines(banner);
  const flash = useSilentFlash();
  const actionFlash = useActionFlash();
  const live = usePulseLive();
  const lockFace = useTgiFacePhase();
  const [liveOpenKey, setLiveOpenKey] = useState<string | null>(null);
  const liveOpen = live !== null && live.expandable && liveOpenKey === live.key;

  const onBannerAction = (action: "accept" | "decline") => {
    if (!banner) return;
    fetchNui("notificationAction", { ...banner, action }).catch(() => {});
    const location =
      action === "accept" ? tdropLocationOf(banner.clickData) : null;
    if (location) openMapsAt(dispatch, location);
    else if (action === "accept") openTDropApp(banner.clickData, dispatch);
    if (banner.id > 0)
      fetchNui("notificationDismissed", {
        app: banner.app,
        ids: [banner.id],
      }).catch(() => {});
    closeAnswered(banner.id);
  };

  const spec = resolvePulseSpec({
    incoming: callRinging ? call : null,
    clockRing: clockUp ? clockRing : null,
    banner: bannerUp ? banner : null,
    bannerLines: lines,
    onBannerAction,
    silent: open ? flash : null,
    action: open ? actionFlash : null,
    live,
    liveOpen,
    call,
    appIncoming: appRinging ? appCall : null,
    appCall,
    lockFace,
  });
  if (liveOpenKey !== null && spec.kind !== "expanded") setLiveOpenKey(null);

  const [shown, setShown] = useState<{ key: string; swap: PulseSwap }>({
    key: spec.key,
    swap: { from: spec.size, to: spec.size },
  });
  if (shown.key !== spec.key)
    setShown({ key: spec.key, swap: { from: shown.swap.to, to: spec.size } });
  const swap = shown.swap;

  const [shape] = useState(() => new PulseShapeMotion(PULSE_IDLE_BOX, clipFrame));
  useEffect(() => {
    shape.to({ w: spec.w, h: spec.h, r: spec.r, y: spec.y }, anim.pulseShape(swap));
  }, [spec.w, spec.h, spec.r, spec.y, swap, anim, shape]);

  useEffect(() => {
    // The lock sits beside the camera within the status bar's middle: it pushes nothing aside
    const bottom = spec.kind === "lock" ? null : PULSE_TOP + spec.y + spec.h;
    setPulseExtent("live", spec.size === "compact" ? bottom : null);
    setPulseExtent(
      "wide",
      spec.size === "medium" || spec.size === "wide" ? bottom : null,
    );
  }, [spec.size, spec.h, spec.y, spec.kind]);
  useEffect(
    () => () => {
      setPulseExtent("live", null);
      setPulseExtent("wide", null);
    },
    [],
  );

  const pulse = useAnimationControls();
  const prevBannerRef = useRef<number | null>(null);
  useEffect(() => {
    const prev = prevBannerRef.current;
    prevBannerRef.current = bannerUp && banner ? banner.id : null;
    if (bannerUp && banner && prev !== null && prev !== banner.id)
      pulse.start(anim.pulseBubble as TargetAndTransition);
  }, [banner, bannerUp, anim, pulse]);

  const shapeRef = useRef<HTMLDivElement | null>(null);
  // Stable: a new ref callback each render would detach and reattach the shape, cutting its running morph short
  const setShapeEl = useCallback(
    (el: HTMLDivElement | null) => {
      shapeRef.current = el;
      shape.attach(el);
    },
    [shape],
  );
  const liveTimerRef = useRef<number | null>(null);
  const stopLiveTimer = () => {
    if (liveTimerRef.current !== null)
      window.clearTimeout(liveTimerRef.current);
    liveTimerRef.current = null;
  };
  const startLiveTimer = () => {
    stopLiveTimer();
    liveTimerRef.current = window.setTimeout(
      () => setLiveOpenKey(null),
      LIVE_OPEN_MS,
    );
  };
  // The expanded widget folds back on a tap elsewhere or after a while untouched
  useEffect(() => {
    if (!liveOpen) return;
    liveTimerRef.current = window.setTimeout(
      () => setLiveOpenKey(null),
      LIVE_OPEN_MS,
    );
    const outside = (e: PointerEvent) => {
      if (!shapeRef.current?.contains(e.target as Node)) setLiveOpenKey(null);
    };
    document.addEventListener("pointerdown", outside, true);
    return () => {
      if (liveTimerRef.current !== null)
        window.clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
      document.removeEventListener("pointerdown", outside, true);
    };
  }, [liveOpen]);

  const isBanner = spec.kind === "banner";
  const interactive = spec.kind !== "idle";

  const onShapeClick = () => {
    if (isBanner && banner && !banner.actions) {
      openNotification(banner, dispatch, false);
      close();
    } else if (spec.kind === "compact" && live) {
      if (live.expandable) setLiveOpenKey(live.key);
      else if (live.kind === "voice") {
        dispatch(openApp("voice"));
        dispatch(setRecorderOpen(true));
      }
    }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -DISMISS_OFFSET || info.velocity.y < -DISMISS_VELOCITY)
      dismiss();
    else startTimer(REHIDE_MS);
  };

  const box = {
    left: u((PULSE_SHAPE_W - spec.w) / 2),
    top: u(spec.y),
    width: u(spec.w),
    height: u(spec.h),
  };
  const tappable =
    (isBanner && !banner?.actions) ||
    (spec.kind === "compact" &&
      live !== null &&
      (live.expandable || live.kind === "voice"));

  return (
    <>
      <div
        ref={measureRef}
        aria-hidden
        className="invisible absolute left-0 top-0 text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tracking-[calc(var(--u)*-0.12)]"
        style={{ width: u(PULSE_TEXT_W) }}
      >
        {banner?.message ?? ""}
      </div>
      <motion.div
        animate={pulse}
        className="pointer-events-none absolute left-0"
        style={{
          top: u(PULSE_TOP),
          width: u(PULSE_SHAPE_W),
          height: u(PULSE_SHAPE_H),
          originY: (spec.y + spec.h / 2) / PULSE_SHAPE_H,
        }}
      >
        <motion.div
          ref={setShapeEl}
          drag={isBanner ? "y" : false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.4, bottom: 0.05 }}
          dragSnapToOrigin
          onDragStart={clearTimer}
          onDragEnd={onDragEnd}
          onClick={onShapeClick}
          onMouseEnter={() => {
            if (isBanner) clearTimer();
            if (liveOpen) stopLiveTimer();
          }}
          onMouseLeave={() => {
            if (isBanner) startTimer(REHIDE_MS);
            if (liveOpen) startLiveTimer();
          }}
          className={cn(
            "absolute inset-0 bg-black",
            interactive ? "pointer-events-auto" : "pointer-events-none",
            tappable && "cursor-pointer",
          )}
        >
          {spec.node && (
            <motion.div
              key={spec.key}
              {...anim.pulseEnter(swap)}
              className="absolute"
              style={box}
            >
              {spec.node}
            </motion.div>
          )}
        </motion.div>
        <div aria-hidden inert className="absolute inset-0">
          <AnimatePresence custom={swap}>
            <motion.div
              key={spec.key}
              variants={anim.pulseLeave}
              initial="initial"
              exit="exit"
              className="absolute"
              style={box}
            >
              {spec.node}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
      <PulsePet idle={spec.kind === "idle"} excite={bannerUp && banner ? banner.id : null} />
      <PulseLens visible={spec.size === "idle" || spec.size === "compact" || spec.kind === "lock"} />
    </>
  );
}
