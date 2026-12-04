import { startTransition, useEffect, useRef, useState } from "react";
import { usePresence, type TargetAndTransition } from "motion/react";
import { useStore } from "react-redux";
import { useAppDispatch } from "@/app/hooks";
import type { RootState } from "@/app/store";
import { useAnim } from "@/lib/anim";
import { getHomeIconRect } from "@/lib/homeIconRects";
import { setLaunchOrigin } from "@/store/phoneSlice";
import type { LaunchHold } from "@/components/launchHold";
import { beginLaunch } from "@/lib/launchGate";
import {
  FADED,
  FULL,
  centerRect,
  iconPose,
  usableRect,
} from "@/components/launchPose";
import { LaunchMotion } from "@/components/launchMotion";

/** Home layer scale and sibling dim while an app is open: compositor tweens timed like the window's springs. */
export function useLaunchCover(covered: boolean) {
  const { cover } = useAnim().appLaunch;
  const transition = covered ? cover.open : cover.close;
  return {
    home: {
      transform: `scale(${covered ? cover.homeScale : 1})`,
      transition,
    } satisfies TargetAndTransition,
    dim: {
      opacity: covered ? cover.dim : 0,
      transition,
    } satisfies TargetAndTransition,
  };
}

/**
 * One app window: grows out of the tapped icon rect (or an icon-sized box at the center) painted as the
 * app's icon splash, mounts the app right away underneath, fades it in once painted, and on exit fades
 * the app out and shrinks back into the icon's current rect along the same path. The layers attach to
 * `motion`, which runs every move on the compositor.
 */
export function useLaunchWindow(appId: string) {
  "use no memo";
  const { appLaunch } = useAnim();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const [isPresent, safeToRemove] = usePresence();
  const [mounted, setMounted] = useState(false);
  const [painted, setPainted] = useState(false);
  const [holds, setHolds] = useState(0);
  const [holdExpired, setHoldExpired] = useState(false);
  const [delayDone, setDelayDone] = useState(false);
  const [start] = useState(() => {
    const zoom = appLaunch.zoomFromIcon.enabled && !store.getState().phone.unfolded;
    if (!zoom) return { zoom, pose: FADED };
    const rect = usableRect(store.getState().phone.launchOrigin);
    return {
      zoom,
      pose: rect
        ? iconPose(rect)
        : iconPose(centerRect(appLaunch.centerIcon.size), 0),
    };
  });
  const [motion] = useState(
    () =>
      new LaunchMotion(
        start.pose,
        start.zoom ? start.pose.scale : 1,
        appLaunch.splash.glyphEnd,
      ),
  );
  const [hold] = useState<LaunchHold>(() => () => {
    setHolds((h) => h + 1);
    return () => setHolds((h) => h - 1);
  });
  const [onPainted] = useState(() => () => setPainted(true));
  const latest = useRef({ appLaunch, safeToRemove });
  const run = useRef(0);

  useEffect(() => {
    latest.current = { appLaunch, safeToRemove };
  });

  useEffect(() => {
    const id = ++run.current;
    const t = latest.current.appLaunch;
    const phoneNow = store.getState().phone;
    const timers: number[] = [];
    let endLaunch: (() => void) | null = null;
    if (isPresent) {
      if (phoneNow.launchOrigin) dispatch(setLaunchOrigin(null));
      endLaunch = beginLaunch();
      const opened = start.zoom
        ? motion.play(
            FULL,
            t.iconOpen,
            motion.pose().opacity < 1 ? t.centerFadeIn : undefined,
          )
        : motion.play(FULL, null, t.fadeOpen);
      void opened.then(endLaunch, endLaunch);
      startTransition(() => setMounted(true));
      timers.push(
        window.setTimeout(
          () => setDelayDone(true),
          t.splash.revealDelay.seconds * 1000,
        ),
      );
      timers.push(
        window.setTimeout(
          () => setHoldExpired(true),
          t.splash.holdMax.seconds * 1000,
        ),
      );
    } else if (phoneNow.activeApp && phoneNow.lockState === "unlocked") {
      timers.push(
        window.setTimeout(
          () => latest.current.safeToRemove?.(),
          t.swapHold.seconds * 1000,
        ),
      );
    } else {
      motion.reveal(0, t.splash.conceal.duration);
      let done: Promise<void>;
      if (start.zoom && !phoneNow.unfolded) {
        const rect = !phoneNow.activeApp
          ? usableRect(getHomeIconRect(appId))
          : null;
        const target = rect
          ? iconPose(rect)
          : iconPose(centerRect(t.centerIcon.size), 0);
        motion.setGlyphFrom(target.scale);
        done = motion.play(
          target,
          t.iconClose,
          rect ? undefined : t.centerFadeOut,
        );
      } else {
        done = motion.play(FADED, null, t.fadeClose);
      }
      void done.then(() => {
        if (run.current === id) latest.current.safeToRemove?.();
      });
    }
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      endLaunch?.();
    };
  }, [isPresent, appId, dispatch, store, motion, start]);

  const ready = painted && (holds <= 0 || holdExpired);
  useEffect(() => {
    if (!isPresent || !ready || !delayDone) return;
    motion.reveal(1, latest.current.appLaunch.splash.reveal.duration);
  }, [isPresent, ready, delayDone, motion]);

  return {
    isPresent,
    mounted,
    hold,
    onPainted,
    motion,
    splash: { glyphBox: appLaunch.splash.glyphEnd },
  };
}
