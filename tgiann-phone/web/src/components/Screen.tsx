import { AnimatePresence, motion } from "motion/react";
import { useStore } from "react-redux";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useIdleReady } from "@/hooks/useIdleReady";
import type { RootState } from "@/app/store";
import { statusBarOff } from "@/lib/statusBar";
import Wallpaper from "@/components/Wallpaper";
import StatusBar from "@/components/StatusBar";
import LockScreen from "@/components/LockScreen";
import PinScreen from "@/components/PinScreen";
import SetupFlow from "@/components/setup/SetupFlow";
import DeviceLockedScreen from "@/components/DeviceLockedScreen";
import HomeLayer from "@/components/HomeLayer";
import IdleMount from "@/components/common/IdleMount";
import HomeIndicator from "@/components/HomeIndicator";
import AppSwitcher from "@/components/AppSwitcher";
import AppLaunchLayer from "@/components/AppLaunchLayer";
import { useLaunchCover } from "@/components/useAppLaunch";
import PulseLayer from "@/components/pulse/PulseLayer";
import TDropSheet from "@/components/TDropSheet";
import TDropPrompt from "@/components/TDropPrompt";
import CallOverlay from "@/components/call/CallOverlay";
import LbCompatLayer from "@/components/compat/LbCompatLayer";
import TgiPanel from "@/components/tgiPanel/TgiPanel";
import FoldChrome from "@/components/fold/FoldChrome";
import LockEditor from "@/components/lock/editor/LockEditor";

/** Phone slide-in settle time: a home screen mounted while the phone is visible waits past it. */
const HOME_PREMOUNT_DELAY_MS = 600;

export default function Screen() {
  const store = useStore<RootState>();
  const lockState = useAppSelector((s) => s.phone.lockState);
  const brightness = useAppSelector((s) => s.settings.brightness);
  const setupActive = useAppSelector((s) => s.setup.active);
  const deviceLockedBy = useAppSelector((s) => s.phone.deviceLockedBy);
  const activeApp = useAppSelector((s) => s.phone.activeApp);
  const appSwitcherOpen = useAppSelector((s) => s.phone.appSwitcherOpen);
  const lockEditorOpen = useAppSelector((s) => s.phone.lockEditorOpen);
  // A call screen rides over the lock screen too; the bar must be there to tuck it away
  const callInFront = useAppSelector(
    (s) =>
      (s.activeCall.call?.status === "active" ||
        s.activeCall.call?.status === "ringing") &&
      !s.activeCall.minimized,
  );
  const anim = useAnim();
  const launchCover = useLaunchCover(activeApp !== null);
  const homeReady = useIdleReady(
    !store.getState().phone.open,
    HOME_PREMOUNT_DELAY_MS,
  );

  if (deviceLockedBy !== null) {
    return (
      <div className="isolate relative size-full overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[#161513]" />
        <DeviceLockedScreen />
        <StatusBar />
        <PulseLayer />
      </div>
    );
  }

  if (setupActive) {
    return (
      <div className="phone-screen isolate relative size-full overflow-hidden">
        <SetupFlow />
        <StatusBar />
        <PulseLayer />
        <div
          className="pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-200"
          style={{ opacity: 1 - brightness }}
        />
      </div>
    );
  }

  return (
    <div className="phone-screen relative size-full overflow-hidden bg-[#161513]">
      {/* Wallpaper canvas is permanent — lock, pin and home all live on it */}
      <Wallpaper />
      {/* Content group shrinks + blurs behind the open app switcher; the
          wallpaper stays put, peeking around the scaled content as padding */}
      <motion.div
        className="absolute inset-0 overflow-hidden"
        animate={
          appSwitcherOpen
            ? anim.switcherShrink.open
            : anim.switcherShrink.closed
        }
      >
        <AnimatePresence custom={lockState}>
          {lockState === "locked" && (
            <motion.div
              key="lock"
              className="absolute inset-0"
              custom={lockState}
              {...anim.lockContent}
            >
              <LockScreen />
            </motion.div>
          )}
          {lockState === "pin" && (
            <motion.div
              key="pin"
              className="absolute inset-0 z-10"
              custom={lockState}
              {...anim.pinContent}
            >
              <PinScreen />
            </motion.div>
          )}
        </AnimatePresence>
        {(homeReady || lockState === "unlocked") && (
          <HomeLayer
            shown={lockState === "unlocked"}
            cover={launchCover.home}
          />
        )}
        <AppLaunchLayer dim={launchCover.dim} />
        {/* TDrop sheet is global — share buttons live in the phone app AND
          in Settings (profile), so it rides above whichever app is open */}
        {lockState === "unlocked" && (
          <IdleMount>
            <TDropSheet />
          </IdleMount>
        )}
      </motion.div>
      <TDropPrompt />
      {/* Calls ride above everything but the pulse: they must show on the lock screen too */}
      <CallOverlay />
      <AnimatePresence>
        {lockState === "unlocked" && appSwitcherOpen && (
          <motion.div key="switcher" className="absolute inset-0 z-20">
            <AppSwitcher />
          </motion.div>
        )}
      </AnimatePresence>
      {lockState === "unlocked" && <FoldChrome />}
      {(lockState === "unlocked" || callInFront) && <HomeIndicator />}
      {lockEditorOpen && lockState !== "pin" && <LockEditor />}
      {/* Status bar is part of the fixed canvas — it never rides screen
          transitions, but it does hide behind the app switcher. The camera
          app owns its whole viewport, no status bar there. */}
      {!statusBarOff(activeApp) && (
        <motion.div
          className="absolute inset-x-0 top-0"
          animate={
            appSwitcherOpen
              ? anim.switcherStatusBar.open
              : anim.switcherStatusBar.closed
          }
          style={{ pointerEvents: appSwitcherOpen ? "none" : "auto" }}
        >
          <StatusBar />
        </motion.div>
      )}
      <TgiPanel />
      <LbCompatLayer />
      <PulseLayer />
      {/* Screen dim from the brightness setting */}
      <div
        className="pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-200"
        style={{ opacity: 1 - brightness }}
      />
    </div>
  );
}
