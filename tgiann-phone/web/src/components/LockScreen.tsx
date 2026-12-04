import { useStreamerHides } from "@/lib/streamer";
import { useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp, requestLockEditor, requestUnlock } from "@/store/phoneSlice";
import { fetchNui } from "@/lib/nui";
import { useLang } from "@/hooks/useLang";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import NotificationList from "@/components/NotificationList";
import LockClockFace from "@/components/lock/LockClockFace";
import { clockMetrics } from "@/components/lock/clockMetrics";
import { activeLockOf } from "@/lib/lockScreen";
import { LOCK_CELL } from "@/lib/lockWidgets";
import LockWidgetRow from "@/components/lock/widgets/LockWidgetRow";
import InlineLockWidget from "@/components/lock/widgets/InlineLockWidget";
import { useLockCalendarData } from "@/components/lock/widgets/useLockCalendarData";
import LostModeLockCard from "@/components/apps/maps/find/lost/LostModeLockCard";
import chevronUpIcon from "@/assets/icons/chevron-up.svg";
import zapIcon from "@/assets/icons/zap.svg";
import cameraIcon from "@/assets/icons/camera.svg";
import { WALL_W } from "@/lib/wallpaperImage";
import { toggleFlashlight } from "@/lib/flashlight";
import { useBlurFx } from "@/hooks/useBlurFx";
import { cn } from "@/lib/utils";
import { notifGlass } from "@/components/notif/notifSurface";

const QUICK_SIZE = 44;
const HOLD_MS = 550;
const HOLD_SLOP_PX = 10;
const QUICK_TOP = 760;

/** Round quick-action button on the wallpaper: the notification glass (one material for the lock screen, the same
 *  backdrop blur as the cards so they cannot drift apart), hover and press tints on a leaf overlay. */
function QuickButton({ left, icon, iconClass, on, onPress, label }: { left: number; icon: string; iconClass: string; on?: boolean; onPress?: () => void; label?: string }) {
  const blurFx = useBlurFx();
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onPress}
      className={cn(
        "group absolute flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition-transform duration-150 [--bb-r:calc(var(--u)*22)] active:scale-92",
        on ? "bg-white" : notifGlass(blurFx),
      )}
      style={{
        left: `calc(var(--u) * ${left})`,
        top: `calc(var(--u) * ${QUICK_TOP})`,
      }}
    >
      <span className="pointer-events-none absolute inset-0 rounded-full bg-[rgba(255,255,255,0.12)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-active:bg-[rgba(255,255,255,0.18)]" />
      <img src={icon} alt="" className={`relative select-none ${iconClass}`} style={on ? { filter: "invert(1)" } : undefined} draggable={false} />
    </button>
  );
}

export default function LockScreen() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const glass = useWallpaperGlass();
  const lock = useAppSelector((s) => activeLockOf(s.settings.lockScreens, s.settings.lockScreenId));
  const metrics = clockMetrics(lock.clock);
  const listTop = Math.max(200, (lock.widgets.slots.length ? metrics.widgetTop + LOCK_CELL : metrics.bottom) + 22);
  const streamerNotifs = useStreamerHides("notifications");
  const hideNotifContent = useAppSelector((s) => s.settings.hideNotifContentOnLock) || streamerNotifs;
  const lostMode = useAppSelector((s) => s.phone.lostMode);
  const flashlight = useAppSelector((s) => s.phone.flashlight);
  const swipeStartY = useRef<number | null>(null);
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  useLockCalendarData(lock);

  // Opens behind the lock: the pin pad comes first when the phone has one
  const openCamera = () => {
    dispatch(openApp("camera"));
    fetchNui("appOpened", { app: "camera" }).catch(() => {});
    dispatch(requestUnlock());
  };

  const stopHold = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
    hold.current = null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    // Vertical drags inside the notification list belong to its scroll
    if ((e.target as HTMLElement).closest("[data-notif-scroll]")) return;
    swipeStartY.current = e.clientY;
    if ((e.target as HTMLElement).closest("button")) return;
    // Holding the bare lock screen opens the lock screen editor (after the pin when there is one)
    const timer = window.setTimeout(() => {
      hold.current = null;
      swipeStartY.current = null;
      dispatch(requestLockEditor());
    }, HOLD_MS);
    hold.current = { timer, x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > HOLD_SLOP_PX) stopHold();
  };

  const onPointerUp = (e: React.PointerEvent) => {
    stopHold();
    if (swipeStartY.current === null) return;
    const threshold = e.currentTarget.getBoundingClientRect().height * 0.07;
    if (swipeStartY.current - e.clientY > threshold) dispatch(requestUnlock());
    swipeStartY.current = null;
  };

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => {
        stopHold();
        swipeStartY.current = null;
      }}
    >
      <LockClockFace clock={lock.clock} inline={<InlineLockWidget id={lock.widgets.inline} />} />
      <LockWidgetRow lock={lock} glass={glass} />

      <button
        onClick={() => dispatch(requestUnlock())}
        className="absolute inset-x-0 top-[calc(var(--u)*772)] flex flex-col items-center gap-[calc(var(--u)*8)] cursor-pointer transition-opacity duration-150 hover:opacity-80 active:opacity-60"
      >
        <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-white/50">
          {t("UI_SWIPE_TO_UNLOCK")}
        </span>
        <img src={chevronUpIcon} alt="" className="w-[calc(var(--u)*17.5)] select-none" draggable={false} />
      </button>

      {lostMode ? <LostModeLockCard lost={lostMode} /> : <NotificationList hideContent={hideNotifContent} top={listTop} />}

      <QuickButton
        left={16}
        icon={zapIcon}
        iconClass="h-[calc(var(--u)*17)]"
        on={flashlight}
        label={t("UI_ACTION_FLASHLIGHT")}
        onPress={() => void toggleFlashlight()}
      />
      <QuickButton
        left={WALL_W - 16 - QUICK_SIZE}
        icon={cameraIcon}
        iconClass="h-[calc(var(--u)*19)]"
        label={t("UI_LOCK_OPEN_CAMERA")}
        onPress={openCamera}
      />
    </div>
  );
}
