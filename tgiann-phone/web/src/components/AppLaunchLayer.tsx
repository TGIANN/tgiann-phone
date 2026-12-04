import { useEffect, useMemo } from "react";
import {
  AnimatePresence,
  motion,
  type TargetAndTransition,
} from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { APP_SCREENS } from "@/lib/appScreens";
import IconSplash from "@/components/appIcons/iconSplash";
import { LaunchHoldContext } from "@/components/launchHold";
import { useLaunchWindow } from "@/components/useAppLaunch";
import { useLaunchLayer } from "@/components/useLaunchLayer";
import { LaunchWindowContext } from "@/components/customApp/launchWindowContext";
import CustomAppFrames from "@/components/customApp/CustomAppFrames";
import NoServiceScreen from "@/components/NoServiceScreen";
import { useNoServiceFor } from "@/lib/signal";
import { u } from "@/components/pulseGeometry";
import { PHONE_PANE, PaneSizeContext, isLargeWidth, type PaneSize } from "@/lib/paneSize";
import { appHasTwoColumns, type PaneRect } from "@/lib/windows";
import { selectWindows } from "@/store/foldSelectors";
import { focusPane } from "@/store/phoneSlice";
import { cn } from "@/lib/utils";

/** Dim over the home screen plus the open app window, zooming out of and back into its home icon. */
export default function AppLaunchLayer({ dim }: { dim: TargetAndTransition }) {
  const windows = useAppSelector(selectWindows);
  const split = useAppSelector((s) => s.phone.split !== null);

  return (
    <>
      {/* Sibling dim: an opacity animation on the home layer itself would stall its frosted widgets */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 bg-black"
        initial={false}
        animate={dim}
        style={{ opacity: 0 }}
      />
      {split && windows.length > 0 && windows[0].rect && <div className="absolute inset-0 z-10 bg-black" />}
      <AnimatePresence>
        {windows.map(
          (win) =>
            APP_SCREENS[win.appId] !== undefined && (
              <LaunchWindow key={win.appId} appId={win.appId} rect={win.rect} split={split} />
            ),
        )}
      </AnimatePresence>
      <CustomAppFrames />
    </>
  );
}

/** Fires after the app's first frame reached the screen. */
function PaintProbe({ onPainted }: { onPainted: () => void }) {
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(onPainted);
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [onPainted]);
  return null;
}

function LaunchWindow({ appId, rect, split }: { appId: string; rect: PaneRect | null; split: boolean }) {
  const dispatch = useAppDispatch();
  const w = useLaunchWindow(appId);
  const pane: PaneSize = rect ? { w: rect.w, h: rect.h, large: appHasTwoColumns(appId) && isLargeWidth(rect.w), split, appId } : PHONE_PANE;
  const AppScreen = APP_SCREENS[appId];
  // Masked numbers and addresses come from plain formatters: the app content redraws (no relaunch) when streamer mode changes them; Settings reads it live
  const streamerKey = useAppSelector((s) => (s.settings.streamerMode.on ? `${+s.settings.streamerMode.numbers}${+s.settings.streamerMode.emails}` : "off"));
  const noService = useNoServiceFor(appId);
  const windowRef = useLaunchLayer(w.motion, "window");
  const unsquashRef = useLaunchLayer(w.motion, "unsquash");
  const contentRef = useLaunchLayer(w.motion, "content");
  const backdropRef = useLaunchLayer(w.motion, "backdrop");
  const slot = useMemo(
    () => ({ motion: w.motion, isPresent: w.isPresent }),
    [w.motion, w.isPresent],
  );

  return (
    <div
      ref={windowRef}
      data-pane={appId}
      onPointerDownCapture={rect ? () => dispatch(focusPane(appId)) : undefined}
      className={cn("absolute z-10 overflow-hidden [contain:layout_paint]", !rect && "inset-0")}
      style={{
        pointerEvents: w.isPresent ? "auto" : "none",
        ...(rect && { left: u(rect.x), top: u(rect.y), width: u(rect.w), height: u(rect.h) }),
      }}
    >
      <div ref={unsquashRef} className="absolute inset-0">
        <div ref={backdropRef} className="absolute inset-0 bg-[#161513]" />
        {!rect && <IconSplash appId={appId} motion={w.motion} {...w.splash} />}
        {w.mounted && AppScreen && (
          <LaunchWindowContext.Provider value={slot}>
            <LaunchHoldContext.Provider value={w.hold}>
              <div
                ref={contentRef}
                className="absolute inset-y-0"
                style={
                  rect
                    ? ({ left: 0, width: u(rect.w), "--screen-w": u(rect.w), "--screen-h": u(rect.h) } as React.CSSProperties)
                    : { left: 0, right: 0 }
                }
              >
                <PaneSizeContext.Provider value={pane}>
                  {noService ? <NoServiceScreen /> : <AppScreen key={appId === "settings" ? "settings" : streamerKey} />}
                </PaneSizeContext.Provider>
                <PaintProbe onPainted={w.onPainted} />
              </div>
            </LaunchHoldContext.Provider>
          </LaunchWindowContext.Provider>
        )}
      </div>
    </div>
  );
}
