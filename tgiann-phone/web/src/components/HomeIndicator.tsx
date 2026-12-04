import { useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { goHome, setAppSwitcher } from "@/store/phoneSlice";
import { setCallMinimized } from "@/store/activeCallSlice";
import { useHostState } from "@/components/customApp/hostStore";
import { useLbCompatState } from "@/components/compat/lbCompatStore";
import { cn } from "@/lib/utils";
import { selectUnfolded } from "@/store/foldSelectors";

const SWIPE_UP_PX = 30;

/** home indicator: tap = home, swipe up = app switcher. With a live call
 *  screen in front, tap tucks the call into the pulse first. */
export default function HomeIndicator() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.settings.theme);
  const activeApp = useAppSelector((s) => s.phone.activeApp);
  const appSwitcherOpen = useAppSelector((s) => s.phone.appSwitcherOpen);
  // Any call screen (ringing, dialing, talking) counts as an app in front: the bar tucks it away
  const callInFront = useAppSelector((s) => (s.activeCall.call?.status === "active" || s.activeCall.call?.status === "ringing" || s.activeCall.call?.status === "voicemail") && !s.activeCall.minimized);
  const startY = useRef<number | null>(null);
  const darkBar = activeApp !== null && theme === "light" && !callInFront;

  const homeEditMode = useAppSelector((s) => s.phone.homeEditMode);
  const hiddenByApp = useHostState((s) => activeApp !== null && s.indicatorHidden[activeApp] === true);
  const hiddenByScript = useLbCompatState().homeIndicatorHidden;
  const unfolded = useAppSelector(selectUnfolded);

  // hides the indicator in the switcher — card flings must not hit its handlers
  if (appSwitcherOpen || ((hiddenByApp || hiddenByScript || unfolded) && !callInFront)) return null;

  const onPointerUp = (e: React.PointerEvent) => {
    if (startY.current === null) return;
    const delta = startY.current - e.clientY;
    startY.current = null;
    if (callInFront) {
      dispatch(setCallMinimized(true));
      return;
    }
    if (delta > SWIPE_UP_PX) {
      dispatch(setAppSwitcher(true));
      return;
    }
    if (activeApp !== null || homeEditMode) {
      // In an app (or editing the grid): tap goes home / exits edit mode
      dispatch(goHome());
    } else {
      // Already home: tap opens the app switcher
      dispatch(setAppSwitcher(true));
    }
  };

  return (
    <div
      data-capture-top
      onPointerDown={(e) => (startY.current = e.clientY)}
      onPointerUp={onPointerUp}
      onPointerLeave={() => (startY.current = null)}
      className="group absolute inset-x-0 bottom-0 z-30 flex h-[calc(var(--u)*24)] cursor-pointer items-end justify-center pb-[calc(var(--u)*8)]"
    >
      {/* Rests dim, lights up and grows while the pointer is over its strip */}
      <div
        className={cn(
          "h-[calc(var(--u)*5)] w-[calc(var(--u)*134)] rounded-full transition duration-150 group-hover:scale-x-112 group-hover:scale-y-130 group-active:scale-x-105 group-active:scale-y-110",
          darkBar
            ? "bg-black/55 group-hover:bg-black/90 group-hover:shadow-[0_0_calc(var(--u)*8)_rgba(0,0,0,0.35)]"
            : "bg-white/60 group-hover:bg-white group-hover:shadow-[0_0_calc(var(--u)*10)_rgba(255,255,255,0.55)]"
        )}
      />
    </div>
  );
}
