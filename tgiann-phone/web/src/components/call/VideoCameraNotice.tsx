import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Video } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { clearCameraNotice } from "@/store/activeCallSlice";
import { stopVideo } from "@/lib/videoCall";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { TgiGlass } from "@/components/glass/TgiGlass";

const NOTICE_MS = 6000;

/** "Your camera is on" right after joining a video call by invite, with a one-tap way to turn it off. */
export default function VideoCameraNotice() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const notice = useAppSelector((s) => s.activeCall.cameraNotice);

  useEffect(() => {
    if (notice === null) return;
    const timer = window.setTimeout(
      () => dispatch(clearCameraNotice(notice)),
      NOTICE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [notice, dispatch]);

  return (
    <div className="pointer-events-none absolute inset-x-[calc(var(--u)*20)] bottom-[calc(var(--u)*126)] z-20 flex justify-center">
      <AnimatePresence>
        {notice !== null && (
          <TgiGlass
            as={motion.div}
            blur={12}
            rim
            key={notice}
            {...anim.fade}
            data-camera-notice
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "pointer-events-auto flex items-center gap-[calc(var(--u)*10)] rounded-full bg-black/55 py-[calc(var(--u)*6)] pr-[calc(var(--u)*6)] pl-[calc(var(--u)*14)]",
            )}
          >
            <Video
              className="w-[calc(var(--u)*16)] shrink-0 text-[#34c759]"
              strokeWidth={2.2}
            />
            <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium text-white">
              {lang("UI_CALL_CAMERA_ON_NOTICE")}
            </span>
            <button
              onClick={() => stopVideo()}
              className="h-[calc(var(--u)*30)] cursor-pointer rounded-full bg-white px-[calc(var(--u)*12)] text-[calc(var(--u)*13)] font-semibold text-[#111111] transition duration-150 outline-none hover:brightness-90 active:scale-96"
            >
              {lang("UI_CALL_CAMERA_TURN_OFF")}
            </button>
          </TgiGlass>
        )}
      </AnimatePresence>
    </div>
  );
}
